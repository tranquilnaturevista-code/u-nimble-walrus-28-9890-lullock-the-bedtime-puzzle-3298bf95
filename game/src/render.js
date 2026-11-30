// The look of Lullock: a night sky in soft indigo, a sleepy moon at the
// centre, three rings carrying little stars and one warm moonbeam segment
// each. Everything is drawn on one canvas, in plain 2D, with no images
// and no network — the art is code, so the screenshots are honest renders.
//
// As dusk deepens the scene darkens smoothly, the stars come out, and the
// text stays readable at low contrast. The breathing cue is a circle that
// grows as you breathe in and shrinks as you breathe out.
import {
  BREATH_ROUNDS,
  SCREEN_BREATH,
  SCREEN_DONE,
  SCREEN_PLAY,
  SCREEN_TITLE,
  TARGET_ANGLE,
} from './config.js';
import { breathProgress } from './puzzle.js';

const INK = '#e8e4d8';
const INK_DIM = '#b9b4a6';
const BEAM = '#f2c879';
const RING_TRACK = 'rgba(232, 228, 216, 0.20)';
const RING_LINE = 'rgba(232, 228, 216, 0.55)';

/** Blend two #rrggbb colours; `t` 0 gives `a`, 1 gives `b`. */
function mixColor(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const pc = pa.map((v, i) => Math.round(v + (pb[i] - v) * t));
  return `rgb(${pc[0]}, ${pc[1]}, ${pc[2]})`;
}

/** A soft rounded button, drawn on canvas and hit-tested by input. */
function drawButton(ctx, x, y, width, height, label, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = 'rgba(232, 228, 216, 0.12)';
  ctx.strokeStyle = 'rgba(232, 228, 216, 0.65)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, height / 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = '500 17px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + width / 2, y + height / 2 + 1);
  ctx.restore();
  return { x, y, width, height };
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let stars = [];
  let seed = 0;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const scale = window.devicePixelRatio || 1;
    canvas.width = Math.max(1, Math.round(rect.width * scale));
    canvas.height = Math.max(1, Math.round(rect.height * scale));
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
  }

  function layout() {
    const width = canvas.getBoundingClientRect().width;
    const height = canvas.getBoundingClientRect().height;
    const centreX = width / 2;
    const centreY = height * 0.44;
    const playRadius = Math.min(width, height) * 0.38;
    return { width, height, centreX, centreY, playRadius };
  }

  /**
   * One layout object, shared with the input layer and updated on every
   * paint, so input and drawing always agree about the centre, the rings
   * and the button.
   */
  const sharedLayout = {
    centreX: 0,
    centreY: 0,
    playRadius: 0,
    width: 0,
    height: 0,
    button: null,
    ringAt(x, y) {
      const distance = Math.hypot(x - this.centreX, y - this.centreY);
      let best = null;
      let bestGap = Infinity;
      for (let i = 0; i < 3; i += 1) {
        const radius = this.playRadius * [0.3, 0.55, 0.8][i];
        const gap = Math.abs(distance - radius);
        if (gap < bestGap && gap < 26) {
          bestGap = gap;
          best = i;
        }
      }
      return best === null ? null : { index: best };
    },
    beginButton() {
      return this.button;
    },
  };

  function layoutForInput() {
    return sharedLayout;
  }

  /** Rebuild the background stars for a seed; call once per session. */
  function setSky(random) {
    seed = random;
    stars = [];
    const next = random;
    for (let i = 0; i < 110; i += 1) {
      stars.push({
        x: next(),
        y: next() * 0.9,
        size: 0.6 + next() * 1.4,
        twinkle: next() * Math.PI * 2,
        speed: 0.4 + next() * 0.8,
      });
    }
  }

  function drawSky(box, dusk, time) {
    // The sky itself deepens with dusk: a soft twilight at the start, so
    // the dimming is visible frame to frame, falling to near-black night.
    const gradient = ctx.createLinearGradient(0, 0, 0, box.height);
    gradient.addColorStop(0, mixColor('#39417a', '#1b2340', dusk));
    gradient.addColorStop(0.6, mixColor('#2c345e', '#141a30', dusk));
    gradient.addColorStop(1, mixColor('#20264a', '#0d1122', dusk));
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, box.width, box.height);
    // Stars come out as the night deepens.
    for (const star of stars) {
      const twinkle = 0.55 + 0.45 * Math.sin(time * star.speed + star.twinkle);
      ctx.globalAlpha = (0.06 + 0.84 * dusk) * twinkle;
      ctx.fillStyle = '#f4efdd';
      ctx.beginPath();
      ctx.arc(star.x * box.width, star.y * box.height, star.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // Low rolling hills along the bottom, darker than the sky, with two tiny
  // warm windows in a far cottage — the frame's floor, so the wide shots
  // are not empty dark space, and the night has somewhere to be. The
  // windows glow a little stronger as the night deepens.
  function drawHills(box, dusk) {
    const base = box.height * 0.97;
    ctx.fillStyle = 'rgba(9, 12, 26, 0.55)';
    ctx.beginPath();
    ctx.moveTo(0, box.height);
    ctx.lineTo(0, base - box.height * 0.06);
    ctx.quadraticCurveTo(box.width * 0.28, base - box.height * 0.13, box.width * 0.55, base - box.height * 0.05);
    ctx.quadraticCurveTo(box.width * 0.8, base - box.height * 0.11, box.width, base - box.height * 0.04);
    ctx.lineTo(box.width, box.height);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = `rgba(242, 200, 121, ${0.3 + 0.45 * dusk})`;
    for (const x of [0.14, 0.86]) {
      ctx.beginPath();
      ctx.arc(box.width * x, box.height * 0.925, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawMoon(box, dusk) {
    const glow = ctx.createRadialGradient(box.centreX, box.centreY, 4, box.centreX, box.centreY, box.playRadius * 0.26);
    glow.addColorStop(0, 'rgba(244, 239, 221, 0.95)');
    glow.addColorStop(0.55, 'rgba(244, 239, 221, 0.28)');
    glow.addColorStop(1, 'rgba(244, 239, 221, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(box.centreX, box.centreY, box.playRadius * 0.26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f4efdd';
    ctx.beginPath();
    ctx.arc(box.centreX, box.centreY, box.playRadius * 0.1, 0, Math.PI * 2);
    ctx.fill();
    // A sleepy face: two closed eyes, nothing more.
    ctx.strokeStyle = '#8a8468';
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    const r = box.playRadius * 0.1;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(box.centreX + side * r * 0.38, box.centreY - r * 0.08, r * 0.22, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    }
    void dusk;
  }

  function drawRings(box, puzzle, time, selectedRing) {
    for (const ring of puzzle.rings) {
      const radius = box.playRadius * [0.3, 0.55, 0.8][ring.index];
      const isSelected = selectedRing === ring.index && !ring.settled;
      // Track.
      ctx.strokeStyle = RING_TRACK;
      ctx.lineWidth = isSelected ? 3 : 1.5;
      ctx.beginPath();
      ctx.arc(box.centreX, box.centreY, radius, 0, Math.PI * 2);
      ctx.stroke();
      // Little stars the ring carries.
      for (const star of ring.stars) {
        const angle = ring.angle + star.angle;
        const x = box.centreX + Math.cos(angle) * radius;
        const y = box.centreY + Math.sin(angle) * radius;
        const twinkle = 0.6 + 0.4 * Math.sin(time * 0.7 + star.twinkle);
        ctx.globalAlpha = 0.5 * twinkle + (ring.settled ? 0.25 : 0);
        ctx.fillStyle = '#f4efdd';
        ctx.beginPath();
        ctx.arc(x, y, box.playRadius * star.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      // The moonbeam segment: a warm arc that must point straight up.
      // Unsettled beams are pale moon-silver, so a settled beam reads at
      // a glance as warm gold — the goal is visible, not a guessing game.
      const beamHalf = 0.26;
      const beamAlpha = ring.settled ? 0.65 + 0.35 * ring.settleGlow : 0.45;
      ctx.strokeStyle = ring.settled ? BEAM : 'rgba(207, 212, 230, 0.8)';
      ctx.globalAlpha = beamAlpha;
      ctx.lineWidth = ring.settled ? 10 : 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(box.centreX, box.centreY, radius, ring.angle - beamHalf, ring.angle + beamHalf);
      ctx.stroke();
      ctx.globalAlpha = 1;
      // A soft glow where a settled beam rests.
      if (ring.settled) {
        ctx.strokeStyle = `rgba(242, 200, 121, ${0.22 * ring.settleGlow})`;
        ctx.lineWidth = 16;
        ctx.beginPath();
        ctx.arc(box.centreX, box.centreY, radius, ring.angle - beamHalf, ring.angle + beamHalf);
        ctx.stroke();
      }
    }
    // A small star marks the top of the circle, where every beam belongs.
    const starX = box.centreX;
    const starY = box.centreY - box.playRadius * 0.8;
    ctx.save();
    ctx.globalAlpha = 0.6;
    ctx.fillStyle = BEAM;
    const s = 7;
    ctx.beginPath();
    ctx.moveTo(starX, starY - s);
    ctx.quadraticCurveTo(starX, starY, starX + s, starY);
    ctx.quadraticCurveTo(starX, starY, starX, starY + s);
    ctx.quadraticCurveTo(starX, starY, starX - s, starY);
    ctx.quadraticCurveTo(starX, starY, starX, starY - s);
    ctx.fill();
    ctx.restore();
    // When every beam lines up, one quiet beam runs from the moon outward.
    if (puzzle.settledCount === puzzle.rings.length) {
      const outer = box.playRadius * 0.8;
      const gradient = ctx.createLinearGradient(
        box.centreX, box.centreY,
        box.centreX + Math.cos(TARGET_ANGLE) * outer,
        box.centreY + Math.sin(TARGET_ANGLE) * outer,
      );
      gradient.addColorStop(0, 'rgba(242, 200, 121, 0.55)');
      gradient.addColorStop(1, 'rgba(242, 200, 121, 0.05)');
      ctx.strokeStyle = gradient;
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(box.centreX, box.centreY);
      ctx.lineTo(box.centreX + Math.cos(TARGET_ANGLE) * outer, box.centreY + Math.sin(TARGET_ANGLE) * outer);
      ctx.stroke();
    }
  }

  function drawDusk(box, dusk) {
    if (dusk <= 0) return;
    ctx.fillStyle = `rgba(5, 7, 18, ${dusk * 0.52})`;
    ctx.fillRect(0, 0, box.width, box.height);
  }

  function drawText(box, puzzle, screen) {
    const textAlpha = 1 - puzzle.dusk * 0.25;
    ctx.save();
    ctx.globalAlpha = textAlpha;
    ctx.fillStyle = INK;
    ctx.textAlign = 'center';
    if (screen === SCREEN_TITLE) {
      ctx.font = '300 64px Georgia, "Times New Roman", serif';
      ctx.fillText('Lullock', box.centreX, box.height * 0.1);
      ctx.font = 'italic 18px Georgia, "Times New Roman", serif';
      ctx.fillStyle = INK_DIM;
      ctx.fillText('a slow puzzle for switching off', box.centreX, box.height * 0.1 + 32);
    } else if (screen === SCREEN_PLAY) {
      ctx.font = '300 30px Georgia, "Times New Roman", serif';
      ctx.fillText('Lullock', box.centreX, 44);
      ctx.font = '15px Georgia, "Times New Roman", serif';
      ctx.fillStyle = INK_DIM;
      const settled = puzzle.settledCount;
      const remaining = 3 - settled;
      const hint =
        settled === 0
          ? 'Drag a ring to turn it — line each beam up to the top star.'
          : settled < 3
            ? `Softly does it — ${remaining === 1 ? 'one last beam' : 'two more beams'} to line up.`
            : 'The night is complete. Breathe with it.';
      ctx.fillText(hint, box.centreX, box.height - 56);
      ctx.fillText('Keys 1 2 3 choose a ring · ← → nudge it · no hurry', box.centreX, box.height - 30);
    } else if (screen === SCREEN_BREATH) {
      // Drawn after the dusk overlay, so the cue stays readable at full dusk.
      const words = { in: 'breathe in…', hold: 'hold…', out: 'breathe out…' };
      ctx.font = '300 34px Georgia, "Times New Roman", serif';
      ctx.fillText(words[puzzle.breathPhase], box.centreX, box.centreY + 12);
      ctx.font = '15px Georgia, "Times New Roman", serif';
      ctx.fillStyle = INK_DIM;
      ctx.fillText(
        `breath ${Math.min(puzzle.breathRound + 1, BREATH_ROUNDS)} of ${BREATH_ROUNDS}`,
        box.centreX,
        box.height - 40,
      );
      // Three small dots under the counter: filled for breaths already
      // taken, hollow for the ones still to come.
      const dotY = box.height - 64;
      for (let i = 0; i < BREATH_ROUNDS; i += 1) {
        const dotX = box.centreX + (i - 1) * 20;
        ctx.beginPath();
        ctx.arc(dotX, dotY, 4, 0, Math.PI * 2);
        if (i < puzzle.breathRound) {
          ctx.fillStyle = BEAM;
          ctx.fill();
        } else {
          ctx.strokeStyle = INK_DIM;
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }
      }
    }
    ctx.restore();
    // The night deepening: a small moon that fills with dark as dusk grows.
    if (screen === SCREEN_PLAY) {
      const x = box.width - 52;
      const y = 46;
      ctx.save();
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = '#f4efdd';
      ctx.beginPath();
      ctx.arc(x, y, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(13, 17, 34, ${0.25 + 0.7 * puzzle.dusk})`;
      ctx.beginPath();
      ctx.arc(x + 15 * puzzle.dusk, y - 4 * puzzle.dusk, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = INK_DIM;
      ctx.font = '13px Georgia, "Times New Roman", serif';
      ctx.textAlign = 'center';
      ctx.fillText('the night deepens', x, y + 32);
      ctx.restore();
    }
  }

  // The breathing circle only — its words are drawn with the other text,
  // after the dusk overlay, so they stay readable at full dusk.
  function drawBreath(box, puzzle) {
    const progress = breathProgress(puzzle);
    const phase = puzzle.breathPhase;
    const radius =
      phase === 'in'
        ? box.playRadius * (0.34 + 0.32 * progress)
        : phase === 'hold'
          ? box.playRadius * 0.66
          : box.playRadius * (0.66 - 0.32 * progress);
    // The completed night, faint behind the cue: the outermost ring the
    // three beams lined up on, kept as a quiet golden halo.
    ctx.strokeStyle = 'rgba(242, 200, 121, 0.18)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(box.centreX, box.centreY, box.playRadius * 0.8, 0, Math.PI * 2);
    ctx.stroke();
    const glow = ctx.createRadialGradient(box.centreX, box.centreY, radius * 0.2, box.centreX, box.centreY, radius);
    glow.addColorStop(0, 'rgba(242, 200, 121, 0.30)');
    glow.addColorStop(1, 'rgba(242, 200, 121, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(box.centreX, box.centreY, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(232, 228, 216, 0.8)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(box.centreX, box.centreY, radius, 0, Math.PI * 2);
    ctx.stroke();
  }

  function drawDone(box) {
    ctx.fillStyle = INK;
    ctx.textAlign = 'center';
    ctx.font = '300 44px Georgia, "Times New Roman", serif';
    ctx.fillText('Goodnight.', box.centreX, box.centreY - 10);
    ctx.font = 'italic 18px Georgia, "Times New Roman", serif';
    ctx.fillStyle = INK_DIM;
    ctx.fillText('The night is yours now. Sleep well.', box.centreX, box.centreY + 28);
  }

  return {
    resize,
    layoutForInput,
    setSky,
    /**
     * Paint the session. `time` is seconds for twinkling; shots pass a fixed
     * value so the frame is identical every time.
     */
    draw(puzzle, screen, time, selectedRing, beginButtonLabel) {
      resize();
      const box = layout();
      sharedLayout.centreX = box.centreX;
      sharedLayout.centreY = box.centreY;
      sharedLayout.playRadius = box.playRadius;
      sharedLayout.width = box.width;
      sharedLayout.height = box.height;
      drawSky(box, puzzle.dusk, time);
      drawHills(box, puzzle.dusk);
      // The moon keeps the title and play screens company; the breathing
      // cue and goodnight have the centre to themselves.
      if (screen !== SCREEN_BREATH && screen !== SCREEN_DONE) drawMoon(box, puzzle.dusk);
      if (screen !== SCREEN_BREATH && screen !== SCREEN_DONE) {
        drawRings(box, puzzle, time, selectedRing);
      }
      if (screen === SCREEN_BREATH) drawBreath(box, puzzle);
      if (screen === SCREEN_DONE) drawDone(box);
      drawDusk(box, puzzle.dusk);
      drawText(box, puzzle, screen);
      // The one button: begin on the title, drift again when done.
      if (screen === SCREEN_TITLE || screen === SCREEN_DONE) {
        const label = beginButtonLabel ?? (screen === SCREEN_TITLE ? 'Begin drifting' : 'Drift again');
        const width = 210;
        const height = 48;
        sharedLayout.button = drawButton(
          ctx,
          box.centreX - width / 2,
          screen === SCREEN_TITLE ? box.height * 0.82 : box.centreY + 64,
          width,
          height,
          label,
          1 - puzzle.dusk * 0.2,
        );
      } else {
        sharedLayout.button = null;
      }
      return sharedLayout;
    },
  };
}

export { SCREEN_BREATH, SCREEN_DONE, SCREEN_PLAY, SCREEN_TITLE };
