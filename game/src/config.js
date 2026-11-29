// Lullock: one slow rotating puzzle that dims you to sleep.
// Shared constants: the session's pace, the rings, the dusk and the breath.
// Nothing here is a score, a timer or a fail state — the whole point is calm.

/** Fixed step for the world update, seconds. */
export const STEP = 1 / 60;
/** The angle the moonbeam segments must point at to settle: straight up. */
export const TARGET_ANGLE = -Math.PI / 2;
/** How close a ring's beam must be to the target to settle, radians. */
export const SETTLE_TOLERANCE = 0.1;
/** The fastest a ring may turn, radians per second — gentle by design. */
export const MAX_TURN_SPEED = 0.55;
/** Keyboard nudge speed, radians per second. */
export const KEY_TURN_SPEED = 0.3;
/** Seconds for dusk to deepen fully on time alone (settling rings hurry it). */
export const DUSK_FULL_SECONDS = 210;
/** Dusk gained each time a ring settles. */
export const DUSK_PER_SETTLED_RING = 0.16;
/** The three rings, innermost first: radius fraction of the play circle. */
export const RING_RADII = [0.3, 0.55, 0.8];
/** Breathing cue: in, hold, out — seconds per breath, repeated three times. */
export const BREATH_IN_SECONDS = 4;
export const BREATH_HOLD_SECONDS = 2;
export const BREATH_OUT_SECONDS = 6;
export const BREATH_ROUNDS = 3;
/** Screens the session moves through. */
export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_BREATH = 'breath';
export const SCREEN_DONE = 'done';
