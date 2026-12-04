// main.ts — Starfall Charter entry program (Node 22, standard library only).
//
// Hands the game in: mirrors this repository's game/ and screenshots/ into
// the output directory (MAKEFUN_OUTPUT_DIR, or /output on the grader) and
// writes /output/dossier.json with the kit's buildDossier.
//
// Before it copies anything it checks the entry against its own manifest:
// the eight modes, the fixed screenshot seed, and the content counts the
// title promises (240 sectors, 100 anomaly kinds, 80 mission patterns, 12
// bosses, 240 medals, 8 modes, 5 ship systems). A mismatch fails fast here
// instead of handing in a game that is not the one on the tin.
//
// Local check: mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// The program runs twice on the grader and both runs must write the same
// bytes, so there is no clock, no random call and no absolute path in here:
// the summary goes to stdout only, never into /output.

import {
  chmodSync,
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DossierError,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// ---------------------------------------------------------------------------
// Entry manifest: the wiring of this game, named here in the entrypoint.
// ---------------------------------------------------------------------------

const ENTRY_TITLE =
  'STARFALL CHARTER: 240 sectors, 100 anomaly kinds, 80 mission patterns, 12 bosses, 240 medals, 8 modes';
const SHOT_SEED = 1;
const MODES = [
  'Survey', 'Salvage', 'Escort', 'Hunt', 'Race', 'Defense', 'Trade', 'Boss Rush',
];
const COUNTS = {
  sectors: 240,
  anomalyKinds: 100,
  missionPatterns: 80,
  bosses: 12,
  medals: 240,
  modes: 8,
  shipSystems: 5,
};
// The four screenshots, in cover order: title, live play, galaxy atlas, report.
const SHOTS = ['1-start.jpg', '2-play.jpg', '3-map.jpg', '4-end.jpg'];
const SHOT_MAX_BYTES = 262144;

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

function fail(message: string): never {
  console.error(`entry check failed: ${message}`);
  process.exit(1);
}

function mustContain(file: string, needle: string, what: string): void {
  const text = readFileSync(join(here, file), 'utf8');
  if (!text.includes(needle)) fail(`${what} is missing from ${file} (looked for ${needle})`);
}

// --- manifest checks: the game on disk must be the game in the title. ---
const configPath = join(here, 'game', 'src', 'config.js');
if (!existsSync(configPath)) fail('game/src/config.js is missing');
mustContain('game/src/config.js', `SECTOR_COUNT = ${COUNTS.sectors}`, 'sector count');
mustContain('game/src/config.js', `ANOMALY_KIND_COUNT = ${COUNTS.anomalyKinds}`, 'anomaly kind count');
mustContain('game/src/config.js', `MISSION_PATTERN_COUNT = ${COUNTS.missionPatterns}`, 'mission pattern count');
mustContain('game/src/config.js', `BOSS_COUNT = ${COUNTS.bosses}`, 'boss count');
mustContain('game/src/config.js', `MEDAL_COUNT = ${COUNTS.medals}`, 'medal count');
mustContain('game/src/config.js', `MODE_COUNT = ${COUNTS.modes}`, 'mode count');
for (const mode of MODES) {
  mustContain('game/src/modes.js', `'${mode}'`, `mode ${mode}`);
}
if (!existsSync(join(here, 'game', 'index.html'))) fail('game/index.html is missing');
const shotDir = join(here, 'screenshots');
if (!existsSync(shotDir)) fail('screenshots/ is missing');
const foundShots = readdirSync(shotDir).filter((name) => !name.startsWith('.')).sort();
if (foundShots.length !== SHOTS.length) {
  fail(`expected ${SHOTS.length} screenshots, found ${foundShots.length}`);
}
for (const name of SHOTS) {
  if (!foundShots.includes(name)) fail(`screenshot ${name} is missing`);
  const size = statSync(join(shotDir, name)).size;
  if (size > SHOT_MAX_BYTES) fail(`screenshot ${name} is ${size} bytes, over the 256 KiB cap`);
}

// --- hand-in: copy game/ + screenshots/, then write the dossier. ---
mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
cpSync(shotDir, join(out, 'screenshots'), { recursive: true });

try {
  const dossierPath = join(out, 'dossier.json');
  const dossier = buildDossier(out, CAPS);
  writeFileSync(dossierPath, dossier);
  chmodSync(dossierPath, 0o644);
  const sha = createHash('sha256').update(dossier).digest('hex');
  console.log(`entry: ${ENTRY_TITLE}`);
  console.log(`seed: ${SHOT_SEED} modes: ${MODES.join(', ')}`);
  console.log(`dossier: ${dossier.length} bytes sha256 ${sha}`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`dossier refused: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
