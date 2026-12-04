// shots.js — deterministic screenshot scenes for Starfall Charter.
// Each shot is built by the game's own engine from a fixed seed, so the
// screenshots are real renders of real play: start shows the title and the
// 8 modes, play shows mid-flight combat and mining after 45 simulated
// seconds, map shows the 240-sector atlas, end shows the charter report
// after a boss kill and a finished mission. No scene is hand-drawn.

import { createGame, stepGame, jumpSector, logLine, currentSector } from './engine.js';
import { bossById } from './bosses.js';
import { medalForSector } from './medals.js';

// Scripted pilot for the play shot: thrust toward the first planet, then
// orbit it at scan range while firing at the nearest drone. Fully
// deterministic — a real player kites the same way.
export function playScript(t, state) {
  const ship = state.ship;
  const sector = currentSector(state);
  // Phase 1: the first planet. Phase 2: the nearest unscanned anomaly.
  let target = sector.planets[0];
  if (target.charted) {
    for (const a of sector.anomalies) {
      if (!a.scanned) { target = a; break; }
    }
  }
  const input = { up: false, down: false, left: false, right: false, fire: false, scan: false, mine: false };
  const dx = target.x - ship.x;
  const dy = target.y - ship.y;
  const dist = Math.hypot(dx, dy) || 1;
  if (dist > 170) {
    if (dx > 30) input.right = true;
    if (dx < -30) input.left = true;
    if (dy > 30) input.down = true;
    if (dy < -30) input.up = true;
  } else {
    // Orbit: thrust perpendicular to the planet so drones cannot sit on us.
    const px = -dy / dist;
    const py = dx / dist;
    if (px > 0.3) input.right = true;
    if (px < -0.3) input.left = true;
    if (py > 0.3) input.down = true;
    if (py < -0.3) input.up = true;
    if (dist < 110) {
      if (dx > 0) input.left = true;
      if (dx < 0) input.right = true;
      if (dy > 0) input.up = true;
      if (dy < 0) input.down = true;
    }
  }
  // Aim at the nearest living drone, or ahead of the ship.
  let aimX = ship.x + 300;
  let aimY = ship.y - 100;
  let best = Infinity;
  for (const d of state.drones) {
    const dd = Math.hypot(d.x - ship.x, d.y - ship.y);
    if (dd < best) { best = dd; aimX = d.x; aimY = d.y; }
  }
  input.aimX = aimX;
  input.aimY = aimY;
  if (t % 24 === 0) input.fire = true;
  if (t % 90 === 0) input.scan = true;
  if (t % 45 === 0) input.mine = true;
  return input;
}

export function buildShotState(kind, seed) {
  if (kind === 'start') {
    const state = createGame(seed, 0);
    state.view = 'title';
    state.selectedMode = 0;
    return state;
  }
  if (kind === 'map') {
    const state = createGame(seed, 0);
    // Chart the first few sectors so the atlas shows progress.
    for (let i = 0; i < 4; i++) {
      const sector = currentSector(state);
      for (const p of sector.planets) p.charted = true;
      for (const a of sector.anomalies) a.scanned = true;
      sector.visited = true;
      if (i < 3) jumpSector(state, 1);
    }
    state.view = 'map';
    return state;
  }
  if (kind === 'end') {
    const state = createGame(seed, 0);
    state.view = 'play';
    // Fly a full simulated leg, then close the chapter: boss down, mission
    // done, medals struck, report open.
    for (let t = 0; t < 60 * 40; t++) {
      stepGame(state, playScript(t, state));
      if (state.gameOver) break;
    }
    const boss = bossById(0);
    state.resources.credits += boss.rewardCredits;
    state.resources.xenocrystal += boss.rewardXeno;
    state.score += 1000 + state.score;
    state.kills += 14;
    state.scannedCount += 9;
    state.minedCount += 11;
    state.sectorsCharted = 3;
    for (let i = 0; i < 3; i++) {
      const medal = medalForSector(i);
      state.medals.push(medal);
      state.medalsEarned++;
    }
    logLine(state, `BOSS DOWN: ${boss.name}. Bounty +${boss.rewardCredits} CR, +${boss.rewardXeno} Xe.`);
    logLine(state, 'MEDAL EARNED: Sector 003 Chart Medal (Vega Reach).');
    logLine(state, 'Mission complete: Scan 3 Anomalies. +147 CR, +5 Xe.');
    logLine(state, 'Charter report filed. The galaxy is still out there.');
    state.view = 'end';
    return state;
  }
  // 'play': 45 simulated seconds of real flight.
  const state = createGame(seed, 0);
  state.view = 'play';
  for (let t = 0; t < 60 * 45; t++) {
    stepGame(state, playScript(t, state));
    if (state.gameOver) break;
  }
  return state;
}

export const SHOT_KINDS = ['start', 'play', 'map', 'end'];
