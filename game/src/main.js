// Boot and the one loop: input is read every frame, the puzzle advances in
// fixed 1/60 s steps, and the renderer paints what is there. The session
// moves through four screens: title, play, breathing cue, done.
//
// ?seed=N fixes the night's layout. ?shot=start|mid|dim|breath (with
// &seed=N) stages that scene instead of running the loop, paints it twice
// and sets window.__shotReady for a screenshot.
import { SCREEN_BREATH, SCREEN_DONE, SCREEN_PLAY, SCREEN_TITLE, STEP } from './config.js';
import { createRandom } from './random.js';
import { breathsFinished, createPuzzle, turnRingToward, updatePuzzle } from './puzzle.js';
import { createLullaby } from './audio.js';
import { ACTION_BEGIN, createInput } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;
/** A short pause after the last beam lines up, before the breathing cue. */
const COMPLETE_PAUSE_SECONDS = 2.5;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const random = createRandom(seed);
const puzzle = createPuzzle(random);
const renderer = createRenderer(canvas);
renderer.setSky(createRandom(seed ^ 0x9e3779b9));

function runShot(name) {
  const scene = stageShot(name, puzzle, createRandom(seed));
  let painted = 0;
  function paint() {
    // Fixed time, so twinkling stars are identical in every screenshot.
    renderer.draw(puzzle, scene.screen, 3.0, 0);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, renderer.layoutForInput());
  let screen = SCREEN_TITLE;
  let lullaby = null;
  let completePause = 0;
  let lastChimeCount = 0;
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startSession() {
    const fresh = createPuzzle(createRandom(Math.floor(Math.random() * 4294967296)));
    puzzle.rings = fresh.rings;
    puzzle.elapsed = 0;
    puzzle.dusk = 0;
    puzzle.settledCount = 0;
    puzzle.complete = false;
    puzzle.breathRound = 0;
    puzzle.breathPhase = 'in';
    puzzle.breathTime = 0;
    completePause = 0;
    lastChimeCount = 0;
    accumulator = 0;
    screen = SCREEN_PLAY;
    if (!lullaby) lullaby = createLullaby();
    announce('Drifting. Drag a ring to turn it, slowly. Line each golden beam up to the top.');
  }

  function step(dt) {
    if (screen === SCREEN_TITLE) {
      // The rings drift on their own, barely, behind the title.
      for (const ring of puzzle.rings) ring.angle += 0.02 * dt;
      return;
    }
    if (screen === SCREEN_PLAY) {
      const dragged = input.draggedRing();
      if (dragged !== null) {
        const ring = puzzle.rings[dragged.index];
        if (ring) turnRingToward(puzzle, ring, input.dragAngle(), dt);
      }
      input.keyboardTurn(puzzle, dt);
      updatePuzzle(puzzle, dt, screen);
      if (puzzle.settledCount > lastChimeCount) {
        lastChimeCount = puzzle.settledCount;
        if (lullaby) lullaby.chime();
      }
      if (lullaby) lullaby.setDusk(puzzle.dusk);
      if (puzzle.complete) {
        completePause += dt;
        if (completePause >= COMPLETE_PAUSE_SECONDS) {
          screen = SCREEN_BREATH;
          announce('The night is complete. Breathe in… and out. Three slow breaths.');
        }
      }
      return;
    }
    if (screen === SCREEN_BREATH) {
      updatePuzzle(puzzle, dt, screen);
      if (lullaby) lullaby.setDusk(1);
      if (breathsFinished(puzzle)) {
        screen = SCREEN_DONE;
        announce('Goodnight. The session is done; drift again whenever you like.');
      }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    const actions = input.takeActions();
    if (actions & ACTION_BEGIN && (screen === SCREEN_TITLE || screen === SCREEN_DONE)) startSession();
    while (accumulator >= STEP) {
      step(STEP);
      accumulator -= STEP;
    }
    renderer.draw(puzzle, screen, performance.now() / 1000, input.selectedRing());
  }

  // Leaving the tab pauses nothing — there is nothing to lose — but the
  // pad keeps its level; the session simply waits for the player.
  announce('Lullock. Press Space or click Begin drifting to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
