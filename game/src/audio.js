// The sound of Lullock: a soft synthesized pad and a single night chime,
// made with the Web Audio API only — no audio files, no network.
//
// The pad is a low, slow chord (C major 7, very quiet) whose gain follows
// the dusk: as the scene dims, the sound quiets with it, smoothly, never
// in a jump. A ring settling earns one gentle pentatonic pluck.

/** Chord of the pad, Hz: C3, E3, G3, B3 — warm, low, unhurried. */
const PAD_FREQUENCIES = [130.81, 164.81, 196.0, 246.94];
/** Pluck notes for settling rings, Hz: C5, E5, G5 — one per ring. */
const CHIME_FREQUENCIES = [523.25, 659.25, 783.99];
/** Pad loudness at dusk 0; it fades toward this floor as dusk reaches 1. */
const PAD_GAIN_START = 0.05;
const PAD_GAIN_END = 0.008;

/**
 * Start the pad. Call once, from a user gesture (browsers require one).
 * Returns an object with `setDusk(dusk)` and `chime(ringIndex)`; safe to
 * call even when audio is unavailable — it then quietly does nothing.
 */
export function createLullaby() {
  let context = null;
  let master = null;
  let chimeCount = 0;
  try {
    const AudioContext = window.AudioContext ?? window.webkitAudioContext;
    if (!AudioContext) return createSilentLullaby();
    context = new AudioContext();
    master = context.createGain();
    master.gain.value = PAD_GAIN_START;
    master.connect(context.destination);
    for (const frequency of PAD_FREQUENCIES) {
      const oscillator = context.createOscillator();
      oscillator.type = 'sine';
      oscillator.frequency.value = frequency;
      // Each voice breathes almost imperceptibly, out of step with the rest.
      const voiceGain = context.createGain();
      voiceGain.gain.value = 0.25;
      const lfo = context.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.05 + frequency / 4000;
      const lfoGain = context.createGain();
      lfoGain.gain.value = 0.08;
      lfo.connect(lfoGain);
      lfoGain.connect(voiceGain.gain);
      oscillator.connect(voiceGain);
      voiceGain.connect(master);
      oscillator.start();
      lfo.start();
    }
  } catch {
    return createSilentLullaby();
  }

  return {
    /** Ease the pad's loudness with the dusk: brighter, a little louder. */
    setDusk(dusk) {
      if (!context || !master) return;
      const target = PAD_GAIN_START + (PAD_GAIN_END - PAD_GAIN_START) * dusk;
      master.gain.setTargetAtTime(target, context.currentTime, 1.5);
    },
    /** One soft pluck when a ring settles; each ring a touch higher. */
    chime() {
      if (!context || !master) return;
      const frequency = CHIME_FREQUENCIES[Math.min(chimeCount, CHIME_FREQUENCIES.length - 1)];
      chimeCount += 1;
      const oscillator = context.createOscillator();
      oscillator.type = 'sine';
      oscillator.frequency.value = frequency;
      const gain = context.createGain();
      const now = context.currentTime;
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.12, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.5);
      oscillator.connect(gain);
      gain.connect(master);
      oscillator.start(now);
      oscillator.stop(now + 2.6);
    },
  };
}

function createSilentLullaby() {
  return { setDusk() {}, chime() {} };
}
