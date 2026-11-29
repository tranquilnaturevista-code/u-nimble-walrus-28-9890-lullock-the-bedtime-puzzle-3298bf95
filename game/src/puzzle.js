// The puzzle itself: three slow rings around a sleepy moon, the dusk that
// deepens as the session goes, and the closing breathing cue.
//
// One session: drag a ring (or nudge it with the arrow keys) to turn its
// moonbeam segment to the top of the circle. A ring that lines up settles
// with a soft glow and stays put. When all three beams line up, the night
// is complete and the session closes on three slow breaths. There is no
// score, no timer and no fail state; dusk only ever deepens.
import {
  BREATH_HOLD_SECONDS,
  BREATH_IN_SECONDS,
  BREATH_OUT_SECONDS,
  BREATH_ROUNDS,
  DUSK_FULL_SECONDS,
  DUSK_PER_SETTLED_RING,
  MAX_TURN_SPEED,
  RING_RADII,
  SETTLE_TOLERANCE,
  TARGET_ANGLE,
} from './config.js';

/** A ring settles when its beam is this close; then it eases to exact. */
const SNAP_SPEED = 1.2;
/** Small stars each ring carries, placed by seed so every session matches. */
const STARS_PER_RING = 6;

/** Shortest signed distance from angle `a` to angle `b`, in (-PI, PI]. */
export function angleDistance(a, b) {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d <= -Math.PI) d += Math.PI * 2;
  return d;
}

/**
 * Build a fresh session. `random` seeds the rings' starting angles and the
 * little stars each ring carries.
 */
export function createPuzzle(random) {
  const rings = RING_RADII.map((radius, index) => {
    const stars = [];
    for (let i = 0; i < STARS_PER_RING; i += 1) {
      stars.push({
        // Evenly spread with a little seeded jitter, never on the beam.
        angle: (i / STARS_PER_RING) * Math.PI * 2 + 0.35 + random() * 0.5,
        size: 0.012 + random() * 0.014,
        twinkle: random() * Math.PI * 2,
      });
    }
    return {
      index,
      radius,
      // Start turned away from the target, each ring a different amount.
      angle: TARGET_ANGLE + (0.9 + index * 0.85 + random() * 0.5) * (index % 2 === 0 ? 1 : -1),
      targetAngle: null,
      settled: false,
      settleGlow: 0,
      stars,
    };
  });
  return {
    rings,
    // Seconds the session has been running (play only).
    elapsed: 0,
    // 0 = bright opening, 1 = fully dimmed night. Only ever rises.
    dusk: 0,
    settledCount: 0,
    // Breath cue state once the puzzle is complete.
    breathRound: 0,
    breathPhase: 'in',
    breathTime: 0,
    complete: false,
  };
}

/** Turn `ring` toward `angle` at the session's gentle pace. */
export function turnRingToward(puzzle, ring, angle, dt) {
  if (ring.settled) return;
  const distance = angleDistance(ring.angle, angle);
  const step = Math.max(-MAX_TURN_SPEED * dt, Math.min(MAX_TURN_SPEED * dt, distance));
  ring.angle += step;
  checkSettled(puzzle, ring);
}

/** Nudge a ring by a small signed amount, at keyboard pace. */
export function nudgeRing(puzzle, ring, amount) {
  if (ring.settled) return;
  ring.angle += amount;
  checkSettled(puzzle, ring);
}

/** A ring settles when its beam rests near the top; it then locks in place. */
function checkSettled(puzzle, ring) {
  if (ring.settled) return;
  if (Math.abs(angleDistance(ring.angle, TARGET_ANGLE)) <= SETTLE_TOLERANCE) {
    ring.settled = true;
    ring.angle = TARGET_ANGLE;
    puzzle.settledCount += 1;
    puzzle.dusk = Math.min(1, puzzle.dusk + DUSK_PER_SETTLED_RING);
  }
}

/** Advance the session: dusk deepens with time, settled rings glow, breaths run. */
export function updatePuzzle(puzzle, dt, screen) {
  if (screen === 'play') {
    puzzle.elapsed += dt;
    const timeDusk = Math.min(1, puzzle.elapsed / DUSK_FULL_SECONDS);
    puzzle.dusk = Math.max(puzzle.dusk, timeDusk);
    if (puzzle.settledCount === puzzle.rings.length && !puzzle.complete) {
      puzzle.complete = true;
    }
  }
  for (const ring of puzzle.rings) {
    if (ring.settled && ring.settleGlow < 1) {
      ring.settleGlow = Math.min(1, ring.settleGlow + dt * 0.8);
    }
    if (ring.settled && ring.angle !== TARGET_ANGLE) {
      const distance = angleDistance(ring.angle, TARGET_ANGLE);
      const step = Math.max(-SNAP_SPEED * dt, Math.min(SNAP_SPEED * dt, distance));
      ring.angle += step;
    }
  }
  if (screen === 'breath') {
    puzzle.breathTime += dt;
    const phaseLength =
      puzzle.breathPhase === 'in'
        ? BREATH_IN_SECONDS
        : puzzle.breathPhase === 'hold'
          ? BREATH_HOLD_SECONDS
          : BREATH_OUT_SECONDS;
    if (puzzle.breathTime >= phaseLength) {
      puzzle.breathTime = 0;
      if (puzzle.breathPhase === 'in') puzzle.breathPhase = 'hold';
      else if (puzzle.breathPhase === 'hold') puzzle.breathPhase = 'out';
      else {
        puzzle.breathPhase = 'in';
        puzzle.breathRound += 1;
      }
    }
  }
}

/** True once the three breaths are done and the session may rest. */
export function breathsFinished(puzzle) {
  return puzzle.breathRound >= BREATH_ROUNDS;
}

/** 0..1 through the current breath phase, for the breathing circle. */
export function breathProgress(puzzle) {
  const phaseLength =
    puzzle.breathPhase === 'in'
      ? BREATH_IN_SECONDS
      : puzzle.breathPhase === 'hold'
        ? BREATH_HOLD_SECONDS
        : BREATH_OUT_SECONDS;
  return Math.min(1, puzzle.breathTime / phaseLength);
}
