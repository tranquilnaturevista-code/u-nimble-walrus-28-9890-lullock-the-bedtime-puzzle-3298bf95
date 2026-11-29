[![make.fun](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/tranquilnaturevista-code/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/rank.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/tranquilnaturevista-code/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/reward.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)

# Lullock — the bedtime puzzle that dims you to sleep

A slow rotating puzzle for switching off. Three rings turn around a sleepy
moon, each carrying a golden moonbeam. Drag a ring — gently, it never turns
fast — and line each beam up to the top. As the session goes, the night
deepens: the scene dims, the stars come out, and the soft synthesized pad
quiets with it. When all three beams line up, the night is complete and the
session closes on three slow breaths — in, hold, out — then goodnight.

There is no score, no timer, no fail state and no fast action. The whole
point is a calm wind down for an adult who plays to switch off.

**Entry for the [make.fun bounty "Lullock: the bedtime puzzle that dims you to sleep"](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)** ($2, winner takes all, closes 2026-11-30 15:00 UTC).

## How to open it

Open `game/index.html` in desktop Chrome (or run `node serve.ts` and open
http://localhost:8080). No network, no install, no build step — every file
the app loads lives under `game/`, and the sound is synthesized live with
the Web Audio API.

## How to play

- **Turn a ring:** drag it with the mouse, or press **1 / 2 / 3** to choose
  a ring and nudge it with **← →**. Rings turn at a gentle pace by design.
- **Settle a beam:** when a ring's golden beam rests at the top, it locks
  in with a soft glow and a quiet chime.
- **Finish:** line up all three beams and the night is complete. Breathe
  with the circle — in, hold, out, three times — then goodnight.
- **Start:** click **Begin drifting** or press **Space**. Sound starts on
  that first click (browsers need a gesture) and quiets as the dusk deepens.

## How it works

- `game/src/puzzle.js` — the three rings, settling, the dusk that only ever
  deepens, and the breathing cue's phases.
- `game/src/render.js` — the night sky, the sleepy moon, the rings and the
  breathing circle, all drawn on one canvas in plain 2D.
- `game/src/audio.js` — a soft synthesized pad (C major 7) and a settling
  chime, made with the Web Audio API; gain follows the dusk.
- `game/src/input.js` — pointer dragging and keyboard nudges, capped at a
  gentle turning speed.
- `game/src/shots.js` — the four screenshot scenes (`?shot=start|mid|dim|breath`),
  staged deterministically from the real session.
- `game/src/config.js` — the session's pace: turn speeds, dusk rate, breath timings.
- `game/src/random.js` — a seeded generator, so the sky and the rings match
  for a given seed.
- `main.ts` — hands the app in: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` with the vendored make.fun library.
