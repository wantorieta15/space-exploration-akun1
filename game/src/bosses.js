// bosses.js — the 12 bosses of Starfall Charter.
// One boss guards the last sector of each of the 12 regions. Each has three
// phases: at 66% and 33% hull it changes speed, pattern and colour, and the
// log warns the pilot. Defeating a boss pays a bounty, unlocks its region
// medal set and opens the jump gate to the next region.

export const BOSSES = [
  { id: 0, name: 'VEXAR, THE HOLLOW STAR', region: 0, hull: 420, speed: 46, patterns: ['spiral', 'burst'], rewardCredits: 900, rewardXeno: 24, color: '#ff5c7a', lore: 'It ate the first survey fleet of Vega Reach.' },
  { id: 1, name: 'ORION MAW', region: 1, hull: 480, speed: 50, patterns: ['burst', 'ring'], rewardCredits: 1000, rewardXeno: 28, color: '#ff8c42', lore: 'A living asteroid that learned to hunt.' },
  { id: 2, name: 'THE CYGNUS CHOIR', region: 2, hull: 540, speed: 54, patterns: ['spiral', 'ring'], rewardCredits: 1100, rewardXeno: 32, color: '#b388ff', lore: 'Three minds singing one ambush song.' },
  { id: 3, name: 'LYRA’S MIRROR', region: 3, hull: 600, speed: 58, patterns: ['mirror', 'burst'], rewardCredits: 1200, rewardXeno: 36, color: '#7fd4ff', lore: 'It flies your own moves back at you.' },
  { id: 4, name: 'PERSEUS GRIN', region: 4, hull: 660, speed: 62, patterns: ['spiral', 'mirror'], rewardCredits: 1300, rewardXeno: 40, color: '#ffd23f', lore: 'A grin made of wrecked freighters.' },
  { id: 5, name: 'GATEKEEPER SAGITTARIUS', region: 5, hull: 720, speed: 66, patterns: ['ring', 'burst'], rewardCredits: 1450, rewardXeno: 44, color: '#ff6b81', lore: 'It has never once let a ship pass unpaid.' },
  { id: 6, name: 'AQUILA TALON', region: 6, hull: 780, speed: 70, patterns: ['spiral', 'ring', 'burst'], rewardCredits: 1600, rewardXeno: 48, color: '#ff9d5c', lore: 'Fastest thing in the Strand. Do not race it.' },
  { id: 7, name: 'CORVUS CROWN', region: 7, hull: 840, speed: 74, patterns: ['mirror', 'ring'], rewardCredits: 1750, rewardXeno: 52, color: '#9d7bff', lore: 'It wears the crowns of twelve dead captains.' },
  { id: 8, name: 'DRACO SPINEBREAKER', region: 8, hull: 900, speed: 78, patterns: ['spiral', 'mirror', 'burst'], rewardCredits: 1900, rewardXeno: 56, color: '#5ef2d6', lore: 'Its spine is a chain of stolen stations.' },
  { id: 9, name: 'HYDRA BLOOM', region: 9, hull: 960, speed: 82, patterns: ['ring', 'mirror', 'spiral'], rewardCredits: 2050, rewardXeno: 60, color: '#7dff9e', lore: 'Cut one head off and two guns grow back.' },
  { id: 10, name: 'PHOENIX EMBERHEART', region: 10, hull: 1020, speed: 86, patterns: ['burst', 'spiral', 'ring'], rewardCredits: 2200, rewardXeno: 64, color: '#ffb347', lore: 'It burns, dies, and burns again hotter.' },
  { id: 11, name: 'THE URSA THRONE', region: 11, hull: 1200, speed: 90, patterns: ['mirror', 'burst', 'ring', 'spiral'], rewardCredits: 3000, rewardXeno: 80, color: '#e8d27a', lore: 'Final throne of the Charter. End the chart here.' },
];

export function bossById(id) {
  return BOSSES[((id % 12) + 12) % 12];
}

export function bossPhase(boss, hullNow) {
  const frac = hullNow / boss.hull;
  if (frac > 0.66) return 1;
  if (frac > 0.33) return 2;
  return 3;
}

export function bossPhaseName(phase) {
  return phase === 1 ? 'Phase I — Patrol' : phase === 2 ? 'Phase II — Enraged' : 'Phase III — Desperate';
}
