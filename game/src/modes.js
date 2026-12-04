// modes.js — the 8 game modes of Starfall Charter.
// The mode is picked on the title screen and changes what the galaxy throws
// at the pilot: enemy pressure, wreck density, a race clock, a defense wave
// count, trade prices, or a straight run at all 12 bosses.

export const MODES = [
  {
    id: 0, name: 'Survey', blurb: 'Classic charter: chart sectors, scan anomalies, finish missions.',
    enemyMul: 1.0, wreckMul: 1.0, timerSec: null, tradeMul: 1.0, bossRush: false,
  },
  {
    id: 1, name: 'Salvage', blurb: 'Wreck fields everywhere. Strip them for titanium and credits.',
    enemyMul: 0.8, wreckMul: 2.5, timerSec: null, tradeMul: 1.0, bossRush: false,
  },
  {
    id: 2, name: 'Escort', blurb: 'A slow convoy trails you. Keep it alive through every sector.',
    enemyMul: 1.4, wreckMul: 1.0, timerSec: null, tradeMul: 1.0, bossRush: false,
  },
  {
    id: 3, name: 'Hunt', blurb: 'Double drones, double bounties. The Charter pays per kill.',
    enemyMul: 2.0, wreckMul: 0.8, timerSec: null, tradeMul: 1.0, bossRush: false,
  },
  {
    id: 4, name: 'Race', blurb: 'Chart 5 sectors before the 300-second clock runs out.',
    enemyMul: 0.7, wreckMul: 1.0, timerSec: 300, tradeMul: 1.0, bossRush: false,
  },
  {
    id: 5, name: 'Defense', blurb: 'Waves of drones attack the station. Hold for 12 waves.',
    enemyMul: 1.6, wreckMul: 1.0, timerSec: null, tradeMul: 1.0, bossRush: false,
  },
  {
    id: 6, name: 'Trade', blurb: 'Prices swing wildly. Buy low in one region, sell high in the next.',
    enemyMul: 0.9, wreckMul: 1.2, timerSec: null, tradeMul: 1.8, bossRush: false,
  },
  {
    id: 7, name: 'Boss Rush', blurb: 'All 12 bosses, back to back. No charting, no mercy.',
    enemyMul: 0.5, wreckMul: 0.5, timerSec: null, tradeMul: 1.0, bossRush: true,
  },
];

export function modeById(id) {
  return MODES[((id % 8) + 8) % 8];
}

export function modeName(id) {
  return modeById(id).name;
}
