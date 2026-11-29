// Pointer and keyboard input for Lullock.
//
// Drag a ring to turn it — the ring follows the pointer, but never faster
// than the session's gentle pace. Arrow keys nudge the selected ring; keys
// 1, 2, 3 choose a ring; Space or Enter begins, and later drifts again.
// A click (not a drag) on the big soft button does the same as Space.
import { KEY_TURN_SPEED, SCREEN_BREATH, SCREEN_DONE, SCREEN_PLAY, SCREEN_TITLE } from './config.js';
import { nudgeRing } from './puzzle.js';

export const ACTION_BEGIN = 1;
export const ACTION_DRIFT_AGAIN = 2;

/**
 * Attach input to `canvas`. `layout` maps a point to the ring under it and
 * reports the begin button's bounds; both come from the renderer so input
 * and drawing always agree.
 */
export function createInput(canvas, layout) {
  const state = {
    keys: new Set(),
    actions: 0,
    draggingRing: null,
    dragAngle: 0,
    selectedRing: 0,
    pointerDown: null,
  };

  function pointerAngle(event) {
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    return { x, y, angle: Math.atan2(y - layout.centreY, x - layout.centreX) };
  }

  canvas.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    const point = pointerAngle(event);
    const button = layout.beginButton();
    if (button && point.x >= button.x && point.x <= button.x + button.width && point.y >= button.y && point.y <= button.y + button.height) {
      state.actions |= ACTION_BEGIN;
      return;
    }
    const ring = layout.ringAt(point.x, point.y);
    state.pointerDown = { x: point.x, y: point.y };
    if (ring) {
      state.draggingRing = ring;
      state.selectedRing = ring.index;
      state.dragAngle = point.angle;
      canvas.setPointerCapture(event.pointerId);
    }
  });

  canvas.addEventListener('pointermove', (event) => {
    if (state.draggingRing === null) return;
    const point = pointerAngle(event);
    state.dragAngle = point.angle;
  });

  function endDrag() {
    state.draggingRing = null;
    state.pointerDown = null;
  }
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    if (event.key === ' ' || event.key === 'Enter') {
      state.actions |= ACTION_BEGIN;
      event.preventDefault();
    }
    if (event.key === '1' || event.key === '2' || event.key === '3') {
      state.selectedRing = Number(event.key) - 1;
    }
    state.keys.add(event.key);
  });
  window.addEventListener('keyup', (event) => {
    state.keys.delete(event.key);
  });

  return {
    /** Actions pressed since the last call (begin / drift again). */
    takeActions() {
      const actions = state.actions;
      state.actions = 0;
      return actions;
    },
    /** The ring currently being dragged, or null. */
    draggedRing() {
      return state.draggingRing;
    },
    /** The pointer's current angle around the centre, while dragging. */
    dragAngle() {
      return state.dragAngle;
    },
    /** Nudge the selected ring with held arrow keys; returns the amount turned. */
    keyboardTurn(puzzle, dt) {
      if (state.draggingRing !== null) return;
      let direction = 0;
      if (state.keys.has('ArrowLeft')) direction -= 1;
      if (state.keys.has('ArrowRight')) direction += 1;
      if (direction === 0) return;
      const ring = puzzle.rings[state.selectedRing];
      if (ring) nudgeRing(puzzle, ring, direction * KEY_TURN_SPEED * dt);
    },
    selectedRing() {
      return state.selectedRing;
    },
  };
}

export { SCREEN_BREATH, SCREEN_DONE, SCREEN_PLAY, SCREEN_TITLE };
