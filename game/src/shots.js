// The screenshot scenes behind ?shot=start|mid|dim|breath (with &seed=N).
// Each one sets the real session to a fixed moment — the same seed always
// gives the same frame — so the screenshots are true renders of the app:
// the puzzle near its start, the scene dimmed later on, and the closing
// breathing cue, each readable at a glance when shrunk.
import { SCREEN_BREATH, SCREEN_PLAY, SCREEN_TITLE } from './config.js';
import { createPuzzle } from './puzzle.js';

/**
 * Stage the named scene on `puzzle` (mutated in place) and return the
 * screen to draw. Unknown names fall back to the start scene.
 */
export function stageShot(name, puzzle, random) {
  if (name === 'mid') {
    // One ring settled, dusk halfway: the session in full swing.
    puzzle.rings[0].angle = -Math.PI / 2;
    puzzle.rings[0].settled = true;
    puzzle.rings[0].settleGlow = 1;
    puzzle.settledCount = 1;
    puzzle.rings[1].angle = -Math.PI / 2 + 0.55;
    puzzle.rings[2].angle = -Math.PI / 2 - 1.1;
    puzzle.dusk = 0.45;
    puzzle.elapsed = 95;
    return { screen: SCREEN_PLAY };
  }
  if (name === 'dim') {
    // Two rings settled, dusk deep: the night nearly complete.
    for (const index of [0, 1]) {
      puzzle.rings[index].angle = -Math.PI / 2;
      puzzle.rings[index].settled = true;
      puzzle.rings[index].settleGlow = 1;
    }
    puzzle.settledCount = 2;
    puzzle.rings[2].angle = -Math.PI / 2 + 0.18;
    puzzle.dusk = 0.85;
    puzzle.elapsed = 180;
    return { screen: SCREEN_PLAY };
  }
  if (name === 'breath') {
    // All settled, fully dim, mid breath: the closing cue.
    for (const ring of puzzle.rings) {
      ring.angle = -Math.PI / 2;
      ring.settled = true;
      ring.settleGlow = 1;
    }
    puzzle.settledCount = 3;
    puzzle.complete = true;
    puzzle.dusk = 1;
    puzzle.breathRound = 0;
    puzzle.breathPhase = 'in';
    puzzle.breathTime = 2.4;
    return { screen: SCREEN_BREATH };
  }
  // start: fresh rings, bright opening, title screen.
  const fresh = createPuzzle(random);
  puzzle.rings = fresh.rings;
  puzzle.elapsed = 0;
  puzzle.dusk = 0;
  puzzle.settledCount = 0;
  puzzle.complete = false;
  return { screen: SCREEN_TITLE };
}

export { SCREEN_BREATH, SCREEN_PLAY, SCREEN_TITLE };
