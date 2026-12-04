// main.ts — Starfall Charter entry program (Node 22, standard library only).
//
// Hands the game in: mirrors this repository's game/ and screenshots/ into
// the output directory (MAKEFUN_OUTPUT_DIR, or /output on the grader) and
// writes /output/dossier.json with the kit's buildDossier.
//
// Local check: mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// The program runs twice on the grader and both runs must write the same
// bytes, so there is no clock, no random call and no absolute path in here.

import { chmodSync, cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DossierError,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps, as the kit documents them: text_max_bytes is the
// only one that shapes the dossier bytes; the rest refuse an entry the
// scorer would refuse anyway (more than 4 screenshots, or one over 256 KiB;
// more than 993 files in game/, more than 48 MiB of game files in all, or a
// path under game/ over 1000 bytes).
const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  const dossierPath = join(out, 'dossier.json');
  writeFileSync(dossierPath, buildDossier(out, CAPS));
  chmodSync(dossierPath, 0o644);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`dossier refused: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
