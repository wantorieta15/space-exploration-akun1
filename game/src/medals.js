// medals.js — the 240 chart medals of Starfall Charter.
// One medal per sector. Charting a sector means visiting every one of its
// sites: its planets, its station if it has one, and its anomalies. When the
// last site is charted the medal is struck, the log records it, and the
// medal count in the HUD ticks up. 240 medals is a full chart.

import { REGION_NAMES } from './config.js';

export function medalForSector(sectorId) {
  const region = Math.floor(sectorId / 20);
  return {
    id: sectorId,
    name: `Sector ${sectorId + 1} Chart Medal`,
    region: REGION_NAMES[region],
    regionId: region,
    motto: medalMotto(sectorId),
  };
}

function medalMotto(sectorId) {
  const mottos = [
    'First light on a new dark.',
    'Mapped, measured, remembered.',
    'No star left uncounted.',
    'The Charter flies further.',
    'Another page of the atlas.',
    'Found what the void was hiding.',
  ];
  return mottos[sectorId % mottos.length];
}

export function medalName(sectorId) {
  return medalForSector(sectorId).name;
}
