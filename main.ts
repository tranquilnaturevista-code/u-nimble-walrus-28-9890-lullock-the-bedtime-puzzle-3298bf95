// Lullock — the hand-in program.
//
// This file is the repository's entrypoint. It gathers the game and its
// screenshots into the output directory the grader provides, then asks the
// dossier house library to describe them and writes that description out as
// dossier.json.
//
// The grader runs it as `node main.ts` in a fresh container with no network:
// /bot holds this repository read-only, /output is writable, and the program
// has ten seconds on one CPU. Outside the grader, MAKEFUN_OUTPUT_DIR stands
// in for /output, so `MAKEFUN_OUTPUT_DIR=/tmp/out node main.ts` builds a
// dossier locally for a quick look.
//
// Only the Node standard library is used here. The dossier itself is written
// by vendor/makefun-game.ts, the house library — this file only carries the
// game to it and the dossier out.

import * as fs from 'node:fs';
import * as path from 'node:path';
import * as dossierHouse from './vendor/makefun-game.ts';

// The repository's root is the directory this file sits in.
const repoRoot = decodeURIComponent(new URL('.', import.meta.url).pathname);

// The grader hands us /output; a local run may point somewhere else.
const outDir = process.env['MAKEFUN_OUTPUT_DIR'] ?? '/output';

// The caps the bounty's gate.json gives buildDossier: the text's cap in
// bytes, the screenshot caps, and the game tree's caps. They are the same
// numbers the gate itself enforces, so the program refuses exactly where
// the gate would.
const dossierCaps = {
  text_max_bytes: 160 * 1024,
  screenshots: { max: 4, max_bytes: 256 * 1024 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
};

// Carry one of the repository's trees (game/ or screenshots/) into the
// output directory, whole.
function carryTree(name: string): void {
  const from = path.join(repoRoot, name);
  const to = path.join(outDir, name);
  fs.cpSync(from, to, { recursive: true });
}

fs.mkdirSync(outDir, { recursive: true });
carryTree('game');
carryTree('screenshots');

// The house library reads the copies back and describes them; its bytes
// are the dossier, written out beside them.
const dossier = dossierHouse.buildDossier(outDir, dossierCaps);
fs.writeFileSync(path.join(outDir, 'dossier.json'), dossier);
