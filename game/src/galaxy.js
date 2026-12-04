// galaxy.js — the 240-sector galaxy of Starfall Charter.
// Generated once from the seed: 12 regions of 20 sectors, each sector with
// a name, map position, 1-3 planets, an optional station, 1-3 anomalies and
// a boss in every region's last sector. The same seed always rebuilds the
// same galaxy, so a charted sector stays charted and a screenshot can be
// reproduced exactly.

import {
  REGION_NAMES, SECTOR_COUNT, SECTORS_PER_REGION,
  SECTOR_PREFIXES, PLANET_SYLLABLES_A, PLANET_SYLLABLES_B, PLANET_TYPES,
  BOSS_SECTORS,
} from './config.js';
import { makeRng } from './random.js';

export function sectorName(rng, id) {
  const prefix = rng.pick(SECTOR_PREFIXES);
  return `${prefix}-${String(id + 1).padStart(3, '0')}`;
}

export function planetName(rng) {
  return rng.pick(PLANET_SYLLABLES_A) + rng.pick(PLANET_SYLLABLES_B);
}

export function generateGalaxy(seed) {
  const rng = makeRng(seed);
  const sectors = [];
  for (let id = 0; id < SECTOR_COUNT; id++) {
    const region = Math.floor(id / SECTORS_PER_REGION);
    const inRegion = id % SECTORS_PER_REGION;
    const planets = [];
    const planetCount = 1 + Math.floor(rng.next() * 3);
    for (let p = 0; p < planetCount; p++) {
      planets.push({
        name: planetName(rng),
        type: rng.pick(PLANET_TYPES),
        x: 320 + rng.range(0, 1960),
        y: 260 + rng.range(0, 1280),
        radius: 26 + rng.range(0, 42),
        hue: Math.floor(rng.range(0, 360)),
        charted: false,
      });
    }
    const anomalies = [];
    const anomalyCount = 1 + Math.floor(rng.next() * 3);
    for (let a = 0; a < anomalyCount; a++) {
      anomalies.push({
        kindId: Math.floor(rng.next() * 100),
        x: 200 + rng.range(0, 2200),
        y: 200 + rng.range(0, 1400),
        radius: 14 + rng.range(0, 16),
        scanned: false,
      });
    }
    sectors.push({
      id,
      region,
      regionName: REGION_NAMES[region],
      name: sectorName(rng, id),
      // Map grid: 20 columns x 12 rows, so the galaxy map is a real atlas.
      // Rows start at y=110 so the atlas title and legend never cover them.
      mapX: (id % 20) * 58 + 60,
      mapY: Math.floor(id / 20) * 50 + 110,
      planets,
      station: rng.chance(0.45)
        ? { name: `${REGION_NAMES[region]} Station ${inRegion + 1}`, x: 1300, y: 900 }
        : null,
      anomalies,
      bossId: BOSS_SECTORS.includes(id) ? Math.floor(id / 20) : null,
      charted: false,
      visited: false,
      medalAwarded: false,
    });
  }
  // Background starfield for the renderer, also seeded.
  const stars = [];
  for (let i = 0; i < 420; i++) {
    stars.push({
      x: rng.range(0, 1280), y: rng.range(0, 720),
      r: rng.range(0.5, 2.1), tw: rng.range(0, 6.28), bright: rng.range(0.35, 1),
    });
  }
  return { seed, sectors, stars };
}

export function sectorById(galaxy, id) {
  return galaxy.sectors[((id % SECTOR_COUNT) + SECTOR_COUNT) % SECTOR_COUNT];
}

export function chartProgress(sector) {
  const total = sector.planets.length + sector.anomalies.length + (sector.station ? 1 : 0);
  let done = 0;
  for (const p of sector.planets) if (p.charted) done++;
  for (const a of sector.anomalies) if (a.scanned) done++;
  if (sector.station && sector.visited) done++;
  return { done, total };
}

export function isSectorFullyCharted(sector) {
  const { done, total } = chartProgress(sector);
  return total > 0 && done >= total;
}
