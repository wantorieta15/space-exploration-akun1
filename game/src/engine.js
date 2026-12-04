// engine.js — the fixed-step simulation of Starfall Charter.
// One step is exactly 1/60 s. The engine owns the whole game state: ship,
// galaxy, drones, asteroids, projectiles, boss, mission, log, medals and
// timer. It reads only the seed and the scripted or live input, never the
// clock, so two runs with the same seed and inputs hash identically.
// Headless use: import createGame + stepGame + hashState from Node and run.

import { STEP, WORLD_W, WORLD_H, START_RESOURCES, BOSS_SECTORS } from './config.js';
import { makeRng, fnv1a } from './random.js';
import { generateGalaxy, sectorById, isSectorFullyCharted, chartProgress } from './galaxy.js';
import { anomalyKindById } from './anomalies.js';
import { bossById, bossPhase } from './bosses.js';
import { missionPatternById, instantiateMission } from './missions.js';
import { medalForSector } from './medals.js';
import { modeById } from './modes.js';
import { createShip, stepShip, shipStats, damageShip } from './ship.js';

export function createGame(seed, modeId) {
  const mode = modeById(modeId || 0);
  const galaxy = generateGalaxy(seed);
  const rng = makeRng(seed * 7919 + 13);
  const state = {
    seed,
    modeId: mode.id,
    modeName: mode.name,
    tick: 0,
    timeSec: 0,
    view: 'title',
    galaxy,
    sectorId: 0,
    ship: createShip(),
    resources: { ...START_RESOURCES },
    log: [],
    drones: [],
    asteroids: [],
    projectiles: [],
    enemyShots: [],
    wrecks: [],
    boss: null,
    bossShots: [],
    mission: null,
    missionIndex: 0,
    medals: [],
    medalsEarned: 0,
    score: 0,
    kills: 0,
    scannedCount: 0,
    minedCount: 0,
    sectorsCharted: 0,
    gameOver: false,
    victory: false,
    raceClock: mode.timerSec,
    defenseWave: 0,
    selectedMode: mode.id,
    rngState: 0,
    _rng: rng,
    _spawnTick: 0,
  };
  spawnSectorActors(state);
  assignMission(state);
  logLine(state, `Charter opened. Sector ${galaxy.sectors[0].name} — ${galaxy.sectors[0].regionName}.`);
  logLine(state, `Mode: ${mode.name}. ${mode.blurb}`);
  return state;
}

export function logLine(state, text) {
  state.log.push({ tick: state.tick, text });
  if (state.log.length > 40) state.log.shift();
}

export function currentSector(state) {
  return sectorById(state.galaxy, state.sectorId);
}

function spawnSectorActors(state) {
  const mode = modeById(state.modeId);
  const rng = state._rng;
  const sector = currentSector(state);
  state.drones = [];
  state.asteroids = [];
  state.wrecks = [];
  state.projectiles = [];
  state.enemyShots = [];
  const droneCount = Math.round((3 + Math.floor(rng.next() * 4)) * mode.enemyMul);
  for (let i = 0; i < droneCount; i++) {
    state.drones.push({
      x: rng.range(200, WORLD_W - 200), y: rng.range(200, WORLD_H - 200),
      vx: 0, vy: 0, hull: 24, radius: 14,
      kind: rng.pick(['Stinger', 'Lancer', 'Mite']),
      shootTick: state.tick + Math.floor(rng.range(60, 240)),
    });
  }
  const rockCount = 10 + Math.floor(rng.next() * 6);
  for (let i = 0; i < rockCount; i++) {
    state.asteroids.push({
      x: rng.range(120, WORLD_W - 120), y: rng.range(120, WORLD_H - 120),
      vx: rng.range(-14, 14), vy: rng.range(-10, 10),
      radius: 12 + rng.range(0, 22), ore: rng.pick(['helium3', 'titanium']),
      amount: 2 + Math.floor(rng.next() * 4), angle: rng.range(0, 6.28),
    });
  }
  const wreckCount = Math.round((2 + Math.floor(rng.next() * 3)) * mode.wreckMul);
  for (let i = 0; i < wreckCount; i++) {
    state.wrecks.push({
      x: rng.range(200, WORLD_W - 200), y: rng.range(200, WORLD_H - 200),
      radius: 18, salvaged: false,
      value: 25 + Math.floor(rng.next() * 60),
    });
  }
  if (sector.bossId !== null) {
    const boss = bossById(sector.bossId);
    state.boss = {
      id: boss.id, name: boss.name, hull: boss.hull, hullMax: boss.hull,
      x: WORLD_W / 2, y: 320, vx: 0, vy: 0, radius: 54,
      phase: 1, attackTick: state.tick + 90, patternIdx: 0,
    };
    logLine(state, `WARNING: ${boss.name} guards this sector. ${boss.lore}`);
  } else {
    state.boss = null;
  }
  sector.visited = true;
}

export function assignMission(state) {
  const sector = currentSector(state);
  const pattern = missionPatternById(state.missionIndex % 80);
  state.mission = instantiateMission(pattern, state.sectorId, sector.name);
  logLine(state, `New mission: ${pattern.title} — ${pattern.brief}`);
}

function completeMission(state) {
  const m = state.mission;
  if (!m || m.done) return;
  m.done = true;
  const mode = modeById(state.modeId);
  const credits = Math.round(m.rewardCredits * mode.tradeMul);
  state.resources.credits += credits;
  state.resources.xenocrystal += m.rewardXeno;
  state.score += 100 + m.rewardCredits;
  logLine(state, `Mission complete: ${m.title}. +${credits} CR${m.rewardXeno ? `, +${m.rewardXeno} Xe` : ''}.`);
  state.missionIndex++;
  assignMission(state);
}

export function jumpSector(state, direction) {
  const next = (state.sectorId + direction + 240) % 240;
  state.sectorId = next;
  state.ship.x = WORLD_W / 2;
  state.ship.y = WORLD_H / 2;
  state.ship.vx = 0;
  state.ship.vy = 0;
  const sector = currentSector(state);
  logLine(state, `Jumped to sector ${sector.name} — ${sector.regionName}.`);
  spawnSectorActors(state);
  assignMission(state);
}

function awardMedalIfCharted(state) {
  const sector = currentSector(state);
  if (sector.medalAwarded) return;
  if (!isSectorFullyCharted(sector)) return;
  sector.medalAwarded = true;
  sector.charted = true;
  const medal = medalForSector(sector.id);
  state.medals.push(medal);
  state.medalsEarned++;
  state.sectorsCharted++;
  state.score += 250;
  logLine(state, `MEDAL EARNED: ${medal.name} (${medal.region}). ${medal.motto}`);
}

function scanNearby(state) {
  const ship = state.ship;
  const stats = shipStats(ship);
  const sector = currentSector(state);
  for (const a of sector.anomalies) {
    if (a.scanned) continue;
    const d = Math.hypot(a.x - ship.x, a.y - ship.y);
    if (d < stats.scanRadius + a.radius) {
      a.scanned = true;
      const kind = anomalyKindById(a.kindId);
      const gain = kind.value + stats.scanBonus;
      state.resources.xenocrystal += gain;
      state.scannedCount++;
      ship.scanned++;
      state.score += 40 + kind.value;
      logLine(state, `Scanned ${kind.name} (${kind.rarity}): +${gain} Xe. ${kind.blurb}`);
      bumpMission(state, 'Scan');
    }
  }
  for (const p of sector.planets) {
    if (p.charted) continue;
    const d = Math.hypot(p.x - ship.x, p.y - ship.y);
    if (d < stats.scanRadius + p.radius + 40) {
      p.charted = true;
      state.score += 60;
      logLine(state, `Charted planet ${p.name}, a ${p.type}.`);
      bumpMission(state, 'Chart');
      awardMedalIfCharted(state);
    }
  }
}

function bumpMission(state, verb) {
  const m = state.mission;
  if (!m || m.done) return;
  const pattern = missionPatternById(m.patternId);
  if (pattern.verb !== verb) return;
  m.progress++;
  if (m.progress >= m.goal) completeMission(state);
}

function tradeAtStation(state) {
  const sector = currentSector(state);
  if (!sector.station) return;
  const ship = state.ship;
  const d = Math.hypot(sector.station.x - ship.x, sector.station.y - ship.y);
  if (d > 220) return;
  if (ship.cargo > 0) {
    const mode = modeById(state.modeId);
    const payout = Math.round(ship.cargo * 8 * mode.tradeMul);
    state.resources.credits += payout;
    state.score += ship.cargo * 5;
    logLine(state, `Sold ${ship.cargo} ore at ${sector.station.name}: +${payout} CR.`);
    ship.cargo = 0;
  }
  if (ship.hull < ship.hullMax) {
    const cost = 20;
    if (state.resources.credits >= cost) {
      state.resources.credits -= cost;
      ship.hull = ship.hullMax;
      logLine(state, `Hull repaired at ${sector.station.name} (-${cost} CR).`);
    }
  }
}

function mineNearby(state) {
  const ship = state.ship;
  for (const rock of state.asteroids) {
    if (rock.amount <= 0) continue;
    const d = Math.hypot(rock.x - ship.x, rock.y - ship.y);
    if (d < rock.radius + 46 && ship.cargo < ship.cargoMax) {
      rock.amount--;
      ship.cargo++;
      ship.mined++;
      state.minedCount++;
      state.resources[rock.ore]++;
      if (rock.amount === 0) {
        state.score += 25;
        logLine(state, `Asteroid depleted. Ore secured: ${rock.ore}.`);
        bumpMission(state, 'Mine');
      }
    }
  }
  for (const w of state.wrecks) {
    if (w.salvaged) continue;
    const d = Math.hypot(w.x - ship.x, w.y - ship.y);
    if (d < w.radius + 46) {
      w.salvaged = true;
      state.resources.credits += w.value;
      state.resources.titanium += 3;
      state.score += 50;
      logLine(state, `Salvaged a wreck: +${w.value} CR, +3 Ti.`);
      bumpMission(state, 'Recover');
    }
  }
}

function stepDrones(state, dt) {
  const ship = state.ship;
  for (const d of state.drones) {
    const dx = ship.x - d.x;
    const dy = ship.y - d.y;
    const dist = Math.hypot(dx, dy) || 1;
    d.vx += (dx / dist) * 52 * dt;
    d.vy += (dy / dist) * 52 * dt;
    d.vx *= Math.pow(0.5, dt);
    d.vy *= Math.pow(0.5, dt);
    d.x += d.vx * dt;
    d.y += d.vy * dt;
    if (dist < d.radius + 22) {
      if (damageShip(ship, 8 * dt)) {
        state.gameOver = true;
        logLine(state, 'Hull breached. The Charter recovers your black box.');
      }
    }
    if (state.tick >= d.shootTick && dist < 520) {
      d.shootTick = state.tick + 150;
      state.enemyShots.push({
        x: d.x, y: d.y,
        vx: (dx / dist) * 230, vy: (dy / dist) * 230,
        life: 200,
      });
    }
  }
}

function stepBoss(state, dt) {
  const boss = state.boss;
  if (!boss) return;
  const ship = state.ship;
  const def = bossById(boss.id);
  const phase = bossPhase(def, boss.hull);
  if (phase !== boss.phase) {
    boss.phase = phase;
    logLine(state, `${def.name} shifts to ${phase === 2 ? 'Phase II — Enraged' : 'Phase III — Desperate'}!`);
  }
  const speed = def.speed * (1 + (phase - 1) * 0.35);
  const dx = ship.x - boss.x;
  const dy = ship.y - boss.y;
  const dist = Math.hypot(dx, dy) || 1;
  boss.vx += (dx / dist) * speed * dt * 0.4;
  boss.vy += (dy / dist) * speed * dt * 0.4;
  boss.vx *= Math.pow(0.6, dt);
  boss.vy *= Math.pow(0.6, dt);
  boss.x += boss.vx * dt;
  boss.y += boss.vy * dt;
  if (boss.x < 90) boss.x = 90;
  if (boss.x > WORLD_W - 90) boss.x = WORLD_W - 90;
  if (boss.y < 90) boss.y = 90;
  if (boss.y > WORLD_H - 90) boss.y = WORLD_H - 90;
  if (state.tick >= boss.attackTick) {
    boss.attackTick = state.tick + Math.max(50, 130 - phase * 25);
    const pattern = def.patterns[boss.patternIdx % def.patterns.length];
    boss.patternIdx++;
    const count = pattern === 'ring' ? 10 : pattern === 'spiral' ? 5 : 3;
    for (let i = 0; i < count; i++) {
      const ang = pattern === 'ring'
        ? (i / count) * Math.PI * 2
        : Math.atan2(dy, dx) + (i - (count - 1) / 2) * 0.35;
      state.bossShots.push({
        x: boss.x, y: boss.y,
        vx: Math.cos(ang) * 200, vy: Math.sin(ang) * 200,
        life: 240,
      });
    }
  }
  if (dist < boss.radius + 24) {
    if (damageShip(ship, 20 * dt)) {
      state.gameOver = true;
      logLine(state, `${def.name} crushed your hull. The Charter recovers your black box.`);
    }
  }
}

function stepProjectiles(state, dt) {
  const ship = state.ship;
  const stats = shipStats(ship);
  for (const p of state.projectiles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life--;
    for (const d of state.drones) {
      if (d.hull <= 0) continue;
      if (Math.hypot(p.x - d.x, p.y - d.y) < d.radius + 6) {
        d.hull -= stats.damage;
        p.life = 0;
        if (d.hull <= 0) {
          state.kills++;
          ship.kills++;
          state.resources.credits += 15;
          state.score += 50;
          logLine(state, `Drone destroyed (+15 CR). Kills: ${state.kills}.`);
          bumpMission(state, 'Defend');
        }
        break;
      }
    }
    const boss = state.boss;
    if (boss && p.life > 0 && Math.hypot(p.x - boss.x, p.y - boss.y) < boss.radius + 6) {
      boss.hull -= stats.damage;
      p.life = 0;
      if (boss.hull <= 0) {
        const def = bossById(boss.id);
        state.resources.credits += def.rewardCredits;
        state.resources.xenocrystal += def.rewardXeno;
        state.score += 1000;
        logLine(state, `BOSS DOWN: ${def.name}. Bounty +${def.rewardCredits} CR, +${def.rewardXeno} Xe.`);
        state.boss = null;
        state.victory = state.medalsEarned >= 1;
        bumpMission(state, 'Defend');
      }
    }
  }
  state.projectiles = state.projectiles.filter((p) => p.life > 0 && p.x > -50 && p.x < WORLD_W + 50 && p.y > -50 && p.y < WORLD_H + 50);
  for (const s of state.enemyShots) {
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.life--;
    if (Math.hypot(s.x - ship.x, s.y - ship.y) < 20) {
      s.life = 0;
      damageShip(ship, 5);
      if (ship.hull <= 0) {
        state.gameOver = true;
        logLine(state, 'Hull breached. The Charter recovers your black box.');
      }
    }
  }
  state.enemyShots = state.enemyShots.filter((s) => s.life > 0);
  for (const s of state.bossShots) {
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.life--;
    if (Math.hypot(s.x - ship.x, s.y - ship.y) < 20) {
      s.life = 0;
      damageShip(ship, 8);
      if (ship.hull <= 0) {
        state.gameOver = true;
        logLine(state, 'Hull breached. The Charter recovers your black box.');
      }
    }
  }
  state.bossShots = state.bossShots.filter((s) => s.life > 0);
  state.drones = state.drones.filter((d) => d.hull > 0);
}

function stepAsteroids(state, dt) {
  for (const rock of state.asteroids) {
    rock.x += rock.vx * dt;
    rock.y += rock.vy * dt;
    rock.angle += dt * 0.2;
    if (rock.x < 60 || rock.x > WORLD_W - 60) rock.vx *= -1;
    if (rock.y < 60 || rock.y > WORLD_H - 60) rock.vy *= -1;
  }
}

// One fixed step. Input: {up,down,left,right,fire,aimX,aimY,scan,mine,jump,map}.
export function stepGame(state, input) {
  if (state.gameOver) return state;
  const dt = STEP;
  state.tick++;
  state.timeSec = state.tick * STEP;
  const mode = modeById(state.modeId);
  if (mode.timerSec !== null && state.raceClock !== null) {
    state.raceClock -= dt;
    if (state.raceClock <= 0) {
      state.raceClock = 0;
      state.gameOver = true;
      logLine(state, 'Race clock expired. The Charter files your partial chart.');
    }
  }
  const ship = state.ship;
  const stats = stepShip(ship, input, dt);
  // Nanobot repair: a slow trickle that keeps a careful pilot alive, but
  // never out-heals focused fire.
  if (ship.hull > 0 && ship.hull < ship.hullMax) {
    ship.hull = Math.min(ship.hullMax, ship.hull + 2 * dt);
  }
  if (input.fire && ship.fireCooldown <= 0) {
    ship.fireCooldown = stats.fireInterval;
    const aimX = input.aimX !== undefined ? input.aimX : ship.x + Math.cos(ship.angle) * 100;
    const aimY = input.aimY !== undefined ? input.aimY : ship.y + Math.sin(ship.angle) * 100;
    const ang = Math.atan2(aimY - ship.y, aimX - ship.x);
    state.projectiles.push({
      x: ship.x + Math.cos(ang) * 26, y: ship.y + Math.sin(ang) * 26,
      vx: Math.cos(ang) * 520 + ship.vx * 0.4,
      vy: Math.sin(ang) * 520 + ship.vy * 0.4,
      life: 90,
    });
  }
  if (input.scan) scanNearby(state);
  if (input.mine) { mineNearby(state); tradeAtStation(state); }
  if (input.jump) jumpSector(state, input.jump);
  stepDrones(state, dt);
  stepBoss(state, dt);
  stepProjectiles(state, dt);
  stepAsteroids(state, dt);
  // Reinforcements: the field never stays empty for long.
  if (state.tick % 900 === 0 && state.drones.length < 4) {
    const rng = state._rng;
    for (let i = 0; i < 2; i++) {
      state.drones.push({
        x: rng.range(200, WORLD_W - 200), y: rng.range(200, WORLD_H - 200),
        vx: 0, vy: 0, hull: 24, radius: 14,
        kind: rng.pick(['Stinger', 'Lancer', 'Mite']),
        shootTick: state.tick + Math.floor(rng.range(60, 240)),
      });
    }
    logLine(state, 'Drone reinforcements jumped in.');
  }
  // Passive trickle: the Charter pays a survey stipend per charted planet.
  if (state.tick % 3600 === 0 && state.sectorsCharted > 0) {
    state.resources.credits += state.sectorsCharted * 10;
  }
  if (ship.hull <= 0) state.gameOver = true;
  return state;
}

// Canonical snapshot for hashing: rounded numbers, fixed key order.
export function snapshotState(state) {
  const ship = state.ship;
  const round6 = (n) => Math.round(n * 1e6) / 1e6;
  return JSON.stringify({
    tick: state.tick,
    sectorId: state.sectorId,
    ship: {
      x: round6(ship.x), y: round6(ship.y),
      vx: round6(ship.vx), vy: round6(ship.vy),
      hull: ship.hull, cargo: ship.cargo, kills: ship.kills,
    },
    resources: state.resources,
    kills: state.kills,
    score: state.score,
    medals: state.medalsEarned,
    scanned: state.scannedCount,
    mined: state.minedCount,
    drones: state.drones.map((d) => [Math.round(d.x), Math.round(d.y), d.hull]),
    asteroids: state.asteroids.map((a) => [Math.round(a.x), Math.round(a.y), a.amount]),
    boss: state.boss ? [Math.round(state.boss.x), Math.round(state.boss.y), state.boss.hull] : null,
    mission: state.mission ? [state.mission.patternId, state.mission.progress, state.mission.done] : null,
    logLen: state.log.length,
  });
}

export function hashState(state) {
  return fnv1a(snapshotState(state));
}

// Headless run: same seed + same scripted inputs => same hash. Used by the
// determinism proof and by the screenshot builder.
export function runHeadless(seed, modeId, ticks, inputScript) {
  const state = createGame(seed, modeId);
  state.view = 'play';
  for (let t = 0; t < ticks; t++) {
    const input = inputScript ? inputScript(t, state) : {};
    stepGame(state, input);
    if (state.gameOver) break;
  }
  return state;
}

export { BOSS_SECTORS };
