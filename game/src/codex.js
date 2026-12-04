// codex.js — the Charter Codex of Starfall Charter.
// Field notes the game actually shows: region guides on the map screen,
// anomaly notes in the log when a scan lands, mission debriefs when a
// mission completes, and boss dossiers when a boss sector is entered.
// Nothing here is decoration for the dossier; the renderer reads it.

import { REGION_NAMES } from './config.js';
import { ANOMALY_KINDS } from './anomalies.js';
import { MISSION_PATTERNS } from './missions.js';
import { BOSSES } from './bosses.js';

export const REGION_GUIDES = [
  'Vega Reach: the Charter’s front door. Calm lanes, honest prices, and the first boss, Vexar, waiting past the last gate.',
  'Orion Shelf: wide shelf of old battlefields. Salvage crews work the wrecks here and sell the scrap back to the stations.',
  'Cygnus Deep: dark water. Anomalies cluster thick and the Choir sings ships off course. Bring a deep scanner.',
  'Lyra Drift: mirror storms. Pilots swear their own ship fires back at them here. The Mirror boss does exactly that.',
  'Perseus Veil: a grin of wrecked freighters marks the border. Trade is good; the escort work is better.',
  'Sagittarius Gate: the toll sector. The Gatekeeper has never let a ship pass unpaid, and it keeps the receipts.',
  'Aquila Strand: fast lanes and faster pirates. The Talon owns the speed record and dares you to beat it.',
  'Corvus Hollow: twelve dead captains left their crowns here. The Crown collects a thirteenth if you are careless.',
  'Draco Spine: a chain of stolen stations forms the boss’s back. Break the chain, break the boss.',
  'Hydra Bloom: cut one head off and two guns grow back. Bring the biggest cannon the shop will sell you.',
  'Phoenix Ember: it burns, dies, and burns again hotter. The Emberheart rewards pilots who survive all three fires.',
  'Ursa Crown: the final throne. End the chart here and the Charter writes your name on the atlas itself.',
];

export function regionGuide(regionId) {
  return REGION_GUIDES[((regionId % 12) + 12) % 12];
}

// One field note per anomaly kind, composed from its family and rarity so
// every one of the 100 kinds has its own line in the log.
export function anomalyNote(kindId) {
  const kind = ANOMALY_KINDS[((kindId % 100) + 100) % 100];
  const rarityLine = kind.rarity === 'Mythic'
    ? 'Log it twice. The archive pays double for mythic readings.'
    : kind.rarity === 'Rare'
      ? 'Rare enough that the next pilot will ask how you found it.'
      : 'Common, but the Charter still pays for every honest reading.';
  return `${kind.name}: ${kind.blurb} ${rarityLine}`;
}

// One debrief line per mission pattern, built from its verb and target.
export function missionDebrief(patternId) {
  const p = MISSION_PATTERNS[((patternId % 80) + 80) % 80];
  const closers = [
    'Filed, stamped, paid.',
    'The Charter notes your name.',
    'Another page of the atlas, done.',
    'Clean work. The stations heard about it.',
    'That is how a charter gets written.',
  ];
  return `${p.title} — done. ${closers[patternId % closers.length]}`;
}

export function bossDossier(bossId) {
  const b = BOSSES[((bossId % 12) + 12) % 12];
  return `${b.name}: ${b.lore} Hull ${b.hull}. Patterns: ${b.patterns.join(', ')}. Bounty ${b.rewardCredits} CR + ${b.rewardXeno} Xe.`;
}

export function codexEntryForSector(sector) {
  return {
    sector: sector.name,
    region: sector.regionName,
    guide: regionGuide(sector.region),
    planets: sector.planets.map((p) => `${p.name} (${p.type})`),
    anomalies: sector.anomalies.map((a) => anomalyNote(a.kindId)),
    boss: sector.bossId !== null ? bossDossier(sector.bossId) : null,
  };
}
