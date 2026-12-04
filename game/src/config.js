// config.js — Starfall Charter: fixed numbers, sizes and names.
// Every count in the title is a real constant here: 240 sectors, 100 anomaly
// kinds, 80 mission patterns, 12 bosses, 240 medals, 8 modes.

export const STEP = 1 / 60;
export const WORLD_W = 2600;
export const WORLD_H = 1800;
export const VIEW_W = 1280;
export const VIEW_H = 720;

export const SECTOR_COUNT = 240;
export const REGION_COUNT = 12;
export const SECTORS_PER_REGION = 20;
export const ANOMALY_KIND_COUNT = 100;
export const MISSION_PATTERN_COUNT = 80;
export const BOSS_COUNT = 12;
export const MEDAL_COUNT = 240;
export const MODE_COUNT = 8;

export const GAME_TITLE =
  'STARFALL CHARTER: 240 sectors, 100 anomaly kinds, 80 mission patterns, 12 bosses, 240 medals, 8 modes';

export const REGION_NAMES = [
  'Vega Reach',
  'Orion Shelf',
  'Cygnus Deep',
  'Lyra Drift',
  'Perseus Veil',
  'Sagittarius Gate',
  'Aquila Strand',
  'Corvus Hollow',
  'Draco Spine',
  'Hydra Bloom',
  'Phoenix Ember',
  'Ursa Crown',
];

export const RESOURCE_NAMES = ['credits', 'helium3', 'titanium', 'xenocrystal'];
export const RESOURCE_LABELS = {
  credits: 'CR',
  helium3: 'He-3',
  titanium: 'Ti',
  xenocrystal: 'Xe',
};

export const SHIP_SYSTEMS = ['Hull', 'Engine', 'Scanner', 'Cannon', 'Cargo'];
export const UPGRADE_TIERS = 5;

// Starting resources: enough to fly, never enough to skip the grind.
export const START_RESOURCES = { credits: 120, helium3: 8, titanium: 6, xenocrystal: 0 };

export const BOSS_SECTORS = [19, 39, 59, 79, 99, 119, 139, 159, 179, 199, 219, 239];

export const SECTOR_PREFIXES = [
  'Vega', 'Rigel', 'Altair', 'Deneb', 'Sirius', 'Betel', 'Aldebaran', 'Capella',
  'Pollux', 'Castor', 'Regulus', 'Spica', 'Antares', 'Arcturus', 'Procyon', 'Vela',
];

export const PLANET_SYLLABLES_A = [
  'Ke', 'Zor', 'Ta', 'Mi', 'Ra', 'No', 'Vel', 'Xan', 'O', 'I', 'Bel', 'Cor',
];
export const PLANET_SYLLABLES_B = [
  'pler', 'gath', ' Prime', ' Minor', ' IV', ' IX', 'tos', 'mar', 'dune', 'ara', 'eth', 'os',
];
export const PLANET_TYPES = [
  'Ocean World', 'Desert World', 'Ice World', 'Jungle World', 'Volcanic World',
  'Gas Giant', 'Rocky World', 'Crystal World', 'Swamp World', 'Ringed World',
];

export const MODE_NAMES = [
  'Survey', 'Salvage', 'Escort', 'Hunt', 'Race', 'Defense', 'Trade', 'Boss Rush',
];
