// ship.js — the pilot's ship in Starfall Charter.
// Position, velocity, hull, cargo and upgrades. Physics is fixed-step:
// thrust accelerates, drag bleeds speed, the world bounds bounce. Firing
// spends nothing but time: a cooldown gated by the cannon tier. Everything
// here is pure numbers, so the headless sim and the browser run the same code.

import { WORLD_W, WORLD_H } from './config.js';
import { computeUpgradeStats } from './upgrades.js';

export function createShip() {
  return {
    x: WORLD_W / 2, y: WORLD_H / 2,
    vx: 0, vy: 0, angle: -Math.PI / 2,
    hull: 100, hullMax: 100,
    cargo: 0, cargoMax: 50,
    upgrades: { hull: 0, engine: 0, scanner: 0, cannon: 0, cargo: 0 },
    fireCooldown: 0,
    thrusting: false,
    kills: 0,
    mined: 0,
    scanned: 0,
  };
}

export function shipStats(ship) {
  const up = computeUpgradeStats(ship.upgrades);
  return {
    hullMax: 100 + up.hullMaxBonus,
    thrust: 260 * up.thrustMul,
    scanRadius: 170 + up.scanRadiusBonus,
    scanBonus: up.scanBonus,
    damage: 12 * up.damageMul,
    fireInterval: 0.28 / up.fireRateMul,
    cargoMax: 50 + up.cargoMaxBonus,
  };
}

export function stepShip(ship, input, dt) {
  const stats = shipStats(ship);
  ship.hullMax = stats.hullMax;
  ship.cargoMax = stats.cargoMax;
  ship.thrusting = false;
  let ax = 0;
  let ay = 0;
  if (input.up) { ay -= 1; ship.thrusting = true; }
  if (input.down) { ay += 1; ship.thrusting = true; }
  if (input.left) { ax -= 1; ship.thrusting = true; }
  if (input.right) { ax += 1; ship.thrusting = true; }
  if (ax !== 0 || ay !== 0) {
    const len = Math.hypot(ax, ay);
    ax /= len;
    ay /= len;
    ship.vx += ax * stats.thrust * dt;
    ship.vy += ay * stats.thrust * dt;
    ship.angle = Math.atan2(ay, ax);
  }
  // Drag: space is not quite empty in the Charter's charts.
  ship.vx *= Math.pow(0.4, dt);
  ship.vy *= Math.pow(0.4, dt);
  const speed = Math.hypot(ship.vx, ship.vy);
  const maxSpeed = 340;
  if (speed > maxSpeed) {
    ship.vx = (ship.vx / speed) * maxSpeed;
    ship.vy = (ship.vy / speed) * maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  // Bounce off the sector bounds; the jump gate is the only way out.
  if (ship.x < 40) { ship.x = 40; ship.vx = Math.abs(ship.vx) * 0.6; }
  if (ship.x > WORLD_W - 40) { ship.x = WORLD_W - 40; ship.vx = -Math.abs(ship.vx) * 0.6; }
  if (ship.y < 40) { ship.y = 40; ship.vy = Math.abs(ship.vy) * 0.6; }
  if (ship.y > WORLD_H - 40) { ship.y = WORLD_H - 40; ship.vy = -Math.abs(ship.vy) * 0.6; }
  if (ship.fireCooldown > 0) ship.fireCooldown -= dt;
  return stats;
}

export function damageShip(ship, amount) {
  ship.hull = Math.max(0, ship.hull - amount);
  return ship.hull <= 0;
}

export function repairShip(ship, amount) {
  ship.hull = Math.min(ship.hullMax, ship.hull + amount);
}
