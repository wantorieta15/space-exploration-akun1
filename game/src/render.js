// render.js — the canvas renderer of Starfall Charter.
// One draw per frame from state alone: no wall clock, no random calls.
// Pulses and twinkles read state.tick, so a screenshot at tick N always
// looks the same. The HUD shows the four resource figures, the mission, the
// medal count and the discovery log — everything the bounty asks a
// screenshot to show.

import { VIEW_W, VIEW_H, WORLD_W, WORLD_H } from './config.js';
import { anomalyKindById } from './anomalies.js';
import { bossById, bossPhaseName } from './bosses.js';
import { shipStats } from './ship.js';
import { chartProgress } from './galaxy.js';
import { currentSector } from './engine.js';
import { GAME_TITLE } from './config.js';
import { codexEntryForSector } from './codex.js';

let backgroundCache = null;
let backgroundSeed = null;

function buildBackground(ctx, state) {
  const off = document.createElement('canvas');
  off.width = VIEW_W;
  off.height = VIEW_H;
  const g = off.getContext('2d');
  g.fillStyle = '#04061a';
  g.fillRect(0, 0, VIEW_W, VIEW_H);
  // Nebula blobs, seeded positions from the starfield list.
  const nebulae = [
    { x: 200, y: 140, r: 260, c: 'rgba(80,40,160,0.20)' },
    { x: 1050, y: 520, r: 300, c: 'rgba(20,90,140,0.20)' },
    { x: 700, y: 80, r: 200, c: 'rgba(160,50,90,0.14)' },
    { x: 420, y: 620, r: 220, c: 'rgba(30,140,110,0.14)' },
  ];
  for (const n of nebulae) {
    const grad = g.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
    grad.addColorStop(0, n.c);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grad;
    g.fillRect(n.x - n.r, n.y - n.r, n.r * 2, n.r * 2);
  }
  for (const s of state.galaxy.stars) {
    g.globalAlpha = s.bright;
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 1;
  backgroundCache = off;
  backgroundSeed = state.seed;
}

function camera(state) {
  const ship = state.ship;
  return {
    x: Math.max(0, Math.min(WORLD_W - VIEW_W, ship.x - VIEW_W / 2)),
    y: Math.max(0, Math.min(WORLD_H - VIEW_H, ship.y - VIEW_H / 2)),
  };
}

function drawShip(ctx, state, cam) {
  const ship = state.ship;
  const x = ship.x - cam.x;
  const y = ship.y - cam.y;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ship.angle);
  if (ship.thrusting) {
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.moveTo(-14, -5);
    ctx.lineTo(-26 - ((state.tick % 6) * 2), 0);
    ctx.lineTo(-14, 5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#e8f4ff';
  ctx.beginPath();
  ctx.moveTo(22, 0);
  ctx.lineTo(-14, -12);
  ctx.lineTo(-8, 0);
  ctx.lineTo(-14, 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#37b6ff';
  ctx.beginPath();
  ctx.arc(2, 0, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Scan radius ring, faint.
  const stats = shipStats(ship);
  ctx.strokeStyle = 'rgba(94,242,214,0.25)';
  ctx.beginPath();
  ctx.arc(x, y, stats.scanRadius, 0, Math.PI * 2);
  ctx.stroke();
}

function drawSector(ctx, state, cam) {
  const sector = currentSector(state);
  const tick = state.tick;
  for (const p of sector.planets) {
    const x = p.x - cam.x;
    const y = p.y - cam.y;
    const grad = ctx.createRadialGradient(x - p.radius * 0.3, y - p.radius * 0.3, 2, x, y, p.radius);
    grad.addColorStop(0, `hsl(${p.hue},70%,65%)`);
    grad.addColorStop(1, `hsl(${p.hue},70%,28%)`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, p.radius, 0, Math.PI * 2);
    ctx.fill();
    if (p.type === 'Ringed World') {
      ctx.strokeStyle = 'rgba(232,210,122,0.7)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(x, y, p.radius * 1.7, p.radius * 0.45, -0.4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 1;
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px monospace';
    ctx.fillText(`${p.name} — ${p.type}${p.charted ? ' ✓' : ''}`, x - p.radius, y - p.radius - 8);
  }
  if (sector.station) {
    const x = sector.station.x - cam.x;
    const y = sector.station.y - cam.y;
    ctx.fillStyle = '#c9d6ff';
    ctx.fillRect(x - 34, y - 12, 68, 24);
    ctx.fillStyle = '#37b6ff';
    ctx.fillRect(x - 10, y - 26, 20, 14);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px monospace';
    ctx.fillText(sector.station.name, x - 60, y - 32);
    ctx.fillStyle = '#5ef2d6';
    ctx.font = '11px monospace';
    ctx.fillText('DOCK: press E — shop + repair', x - 70, y + 32);
  }
  for (const a of sector.anomalies) {
    const kind = anomalyKindById(a.kindId);
    const x = a.x - cam.x;
    const y = a.y - cam.y;
    const pulse = 1 + 0.18 * Math.sin(tick * 0.06 + a.kindId);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = a.scanned ? 'rgba(120,120,120,0.5)' : kind.color;
    const r = a.radius * pulse;
    ctx.fillRect(-r / 2, -r / 2, r, r);
    ctx.restore();
    ctx.fillStyle = a.scanned ? '#888888' : kind.color;
    ctx.font = '11px monospace';
    ctx.fillText(a.scanned ? `${kind.name} ✓` : kind.name, x - 40, y - a.radius - 6);
  }
  for (const rock of state.asteroids) {
    if (rock.amount <= 0) continue;
    const x = rock.x - cam.x;
    const y = rock.y - cam.y;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rock.angle);
    ctx.fillStyle = rock.ore === 'helium3' ? '#8fb8d8' : '#b09a7a';
    ctx.beginPath();
    for (let i = 0; i < 7; i++) {
      const ang = (i / 7) * Math.PI * 2;
      const rr = rock.radius * (0.75 + ((i * 37 + rock.radius) % 10) / 40);
      if (i === 0) ctx.moveTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
      else ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#ffffff';
    ctx.font = '10px monospace';
    ctx.fillText(rock.ore === 'helium3' ? 'He-3' : 'Ti', x - 10, y - rock.radius - 4);
  }
  for (const w of state.wrecks) {
    if (w.salvaged) continue;
    const x = w.x - cam.x;
    const y = w.y - cam.y;
    ctx.strokeStyle = '#e8d27a';
    ctx.lineWidth = 2;
    ctx.strokeRect(x - 16, y - 8, 32, 16);
    ctx.fillStyle = '#e8d27a';
    ctx.font = '11px monospace';
    ctx.fillText('WRECK', x - 18, y - 12);
    ctx.lineWidth = 1;
  }
  for (const d of state.drones) {
    const x = d.x - cam.x;
    const y = d.y - cam.y;
    ctx.fillStyle = '#ff5c7a';
    ctx.beginPath();
    ctx.moveTo(x, y - 12);
    ctx.lineTo(x + 11, y + 9);
    ctx.lineTo(x - 11, y + 9);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '10px monospace';
    ctx.fillText(d.kind, x - 14, y - 16);
    ctx.fillStyle = '#ff5c7a';
    ctx.fillRect(x - 12, y + 12, 24, 3);
    ctx.fillStyle = '#7dff9e';
    ctx.fillRect(x - 12, y + 12, 24 * Math.max(0, d.hull / 24), 3);
  }
  for (const p of state.projectiles) {
    ctx.fillStyle = '#ffe27a';
    ctx.beginPath();
    ctx.arc(p.x - cam.x, p.y - cam.y, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const s of state.enemyShots) {
    ctx.fillStyle = '#ff5c7a';
    ctx.beginPath();
    ctx.arc(s.x - cam.x, s.y - cam.y, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const s of state.bossShots) {
    ctx.fillStyle = '#ff9d5c';
    ctx.beginPath();
    ctx.arc(s.x - cam.x, s.y - cam.y, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  if (state.boss) {
    const boss = state.boss;
    const def = bossById(boss.id);
    const x = boss.x - cam.x;
    const y = boss.y - cam.y;
    ctx.fillStyle = def.color;
    ctx.beginPath();
    ctx.arc(x, y, boss.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a0b12';
    ctx.beginPath();
    ctx.arc(x - 18, y - 12, 8, 0, Math.PI * 2);
    ctx.arc(x + 18, y - 12, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 14px monospace';
    ctx.fillText(def.name, x - 90, y - boss.radius - 26);
    ctx.font = '12px monospace';
    ctx.fillText(bossPhaseName(boss.phase), x - 60, y - boss.radius - 8);
    ctx.fillStyle = '#40101c';
    ctx.fillRect(x - 90, y + boss.radius + 10, 180, 10);
    ctx.fillStyle = '#ff5c7a';
    ctx.fillRect(x - 90, y + boss.radius + 10, 180 * Math.max(0, boss.hull / boss.hullMax), 10);
  }
}

function drawHud(ctx, state) {
  const r = state.resources;
  const sector = currentSector(state);
  const prog = chartProgress(sector);
  ctx.fillStyle = 'rgba(2,6,24,0.82)';
  ctx.fillRect(0, 0, VIEW_W, 46);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px monospace';
  ctx.fillText('STARFALL CHARTER', 12, 20);
  ctx.font = '13px monospace';
  ctx.fillText(`Sector ${sector.name} · ${sector.regionName}`, 12, 38);
  ctx.font = 'bold 14px monospace';
  ctx.fillStyle = '#ffd23f';
  ctx.fillText(`CR ${r.credits}`, 330, 20);
  ctx.fillStyle = '#7fd4ff';
  ctx.fillText(`He-3 ${r.helium3}`, 470, 20);
  ctx.fillStyle = '#d8b48a';
  ctx.fillText(`Ti ${r.titanium}`, 580, 20);
  ctx.fillStyle = '#5ef2d6';
  ctx.fillText(`Xe ${r.xenocrystal}`, 680, 20);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`Medals ${state.medalsEarned}/240`, 800, 20);
  ctx.fillText(`Score ${state.score}`, 940, 20);
  ctx.fillText(`Hull ${Math.ceil(state.ship.hull)}/${state.ship.hullMax}`, 1080, 20);
  ctx.fillStyle = '#40101c';
  ctx.fillRect(1080, 26, 150, 8);
  ctx.fillStyle = state.ship.hull > 40 ? '#7dff9e' : '#ff5c7a';
  ctx.fillRect(1080, 26, 150 * Math.max(0, state.ship.hull / state.ship.hullMax), 8);
  ctx.fillStyle = '#9db8d8';
  ctx.font = '12px monospace';
  ctx.fillText(`Chart ${prog.done}/${prog.total} · Mode ${state.modeName} · Kills ${state.kills}`, 330, 38);
  if (state.raceClock !== null && state.raceClock !== undefined) {
    ctx.fillStyle = '#ffd23f';
    ctx.font = 'bold 14px monospace';
    ctx.fillText(`CLOCK ${Math.ceil(state.raceClock)}s`, 1080, 44);
  }
  // Boss warning banner: a red strip under the HUD in boss sectors.
  if (sector.bossId !== null && state.boss) {
    const def = bossById(sector.bossId);
    ctx.fillStyle = 'rgba(120,10,26,0.85)';
    ctx.fillRect(VIEW_W / 2 - 260, 52, 520, 26);
    ctx.fillStyle = '#ffd7de';
    ctx.font = 'bold 14px monospace';
    ctx.fillText(`BOSS SECTOR — ${def.name} · ${bossPhaseName(state.boss.phase)}`, VIEW_W / 2 - 248, 70);
  }
  // Mission tracker, top-left under the bar.
  const m = state.mission;
  if (m) {
    ctx.fillStyle = 'rgba(2,6,24,0.78)';
    ctx.fillRect(12, 56, 330, 74);
    ctx.fillStyle = '#ffd23f';
    ctx.font = 'bold 13px monospace';
    ctx.fillText(`MISSION: ${m.title}`, 22, 76);
    ctx.fillStyle = '#ffffff';
    ctx.font = '12px monospace';
    ctx.fillText(m.brief, 22, 94);
    ctx.fillStyle = '#7dff9e';
    ctx.fillText(`Progress ${m.progress}/${m.goal} · Reward ${m.rewardCredits} CR${m.rewardXeno ? ` + ${m.rewardXeno} Xe` : ''}`, 22, 112);
    ctx.fillStyle = '#5ef2d6';
    ctx.fillRect(22, 118, 310 * (m.progress / m.goal), 5);
  }
  // Discovery log, bottom-left.
  ctx.fillStyle = 'rgba(2,6,24,0.78)';
  ctx.fillRect(12, VIEW_H - 148, 560, 136);
  ctx.fillStyle = '#5ef2d6';
  ctx.font = 'bold 13px monospace';
  ctx.fillText('DISCOVERY LOG — what was found', 22, VIEW_H - 126);
  ctx.fillStyle = '#d8e6ff';
  ctx.font = '12px monospace';
  const lines = state.log.slice(-5);
  lines.forEach((entry, i) => {
    ctx.fillText(entry.text.slice(0, 72), 22, VIEW_H - 106 + i * 20);
  });
  // Controls hint, bottom-right.
  ctx.fillStyle = 'rgba(2,6,24,0.78)';
  ctx.fillRect(VIEW_W - 330, VIEW_H - 92, 318, 80);
  ctx.fillStyle = '#ffffff';
  ctx.font = '12px monospace';
  ctx.fillText('WASD thrust · Mouse aim · Click fire', VIEW_W - 318, VIEW_H - 68);
  ctx.fillText('E scan · Q mine · M galaxy map', VIEW_W - 318, VIEW_H - 48);
  ctx.fillText('[ / ] jump sector · 1-8 mode · Enter launch', VIEW_W - 318, VIEW_H - 28);
  // Minimap, top-right under the bar.
  drawMinimap(ctx, state);
  if (state.gameOver) {
    ctx.fillStyle = 'rgba(4,6,26,0.72)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#ff5c7a';
    ctx.font = 'bold 44px monospace';
    ctx.fillText('SHIP LOST', 490, 320);
    ctx.fillStyle = '#ffffff';
    ctx.font = '16px monospace';
    ctx.fillText(`Score ${state.score} · Medals ${state.medalsEarned}/240 · Sectors charted ${state.sectorsCharted}`, 380, 360);
    ctx.fillText('Press R to fly again — the galaxy remembers your chart.', 360, 390);
  }
}

function drawMinimap(ctx, state) {
  const x0 = VIEW_W - 216;
  const y0 = 56;
  const w = 204;
  const h = 118;
  ctx.fillStyle = 'rgba(2,6,24,0.78)';
  ctx.fillRect(x0, y0, w, h);
  ctx.fillStyle = '#9db8d8';
  ctx.font = '11px monospace';
  ctx.fillText('GALAXY — 240 SECTORS', x0 + 8, y0 + 16);
  for (const s of state.galaxy.sectors) {
    const px = x0 + 10 + (s.id % 20) * 9.4;
    const py = y0 + 26 + Math.floor(s.id / 20) * 7.2;
    ctx.fillStyle = s.medalAwarded ? '#ffd23f' : s.visited ? '#5ef2d6' : s.bossId !== null ? '#ff5c7a' : '#4a6a9a';
    ctx.fillRect(px, py, 5, 5);
  }
  const cur = currentSector(state);
  ctx.strokeStyle = '#ffffff';
  ctx.strokeRect(x0 + 10 + (cur.id % 20) * 9.4 - 2, y0 + 26 + Math.floor(cur.id / 20) * 7.2 - 2, 9, 9);
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(4,6,26,0.66)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 52px monospace';
  ctx.fillText('STARFALL CHARTER', 300, 150);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 21px monospace';
  ctx.fillText('240 sectors · 100 anomaly kinds · 80 mission patterns', 300, 196);
  ctx.fillText('12 bosses · 240 medals · 8 modes · 5 ship systems', 300, 226);
  ctx.fillStyle = '#5ef2d6';
  ctx.font = '16px monospace';
  ctx.fillText('Chart the galaxy. Scan the strange. Bring the medals home.', 300, 262);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px monospace';
  ctx.fillText('PICK A MODE  (keys 1-8, then Enter to launch)', 300, 310);
  const modes = [
    ['1', 'Survey', 'Classic charter'],
    ['2', 'Salvage', 'Wreck fields everywhere'],
    ['3', 'Escort', 'Guard the slow convoy'],
    ['4', 'Hunt', 'Double drones, double bounties'],
    ['5', 'Race', 'Chart 5 sectors in 300s'],
    ['6', 'Defense', 'Hold the station 12 waves'],
    ['7', 'Trade', 'Prices swing 1.8x'],
    ['8', 'Boss Rush', 'All 12 bosses, back to back'],
  ];
  modes.forEach((row, i) => {
    const y = 340 + i * 30;
    const selected = state.selectedMode === i;
    ctx.fillStyle = selected ? '#ffd23f' : '#d8e6ff';
    ctx.font = (selected ? 'bold ' : '') + '15px monospace';
    ctx.fillText(`${selected ? '▶ ' : '  '}${row[0]}  ${row[1]} — ${row[2]}`, 320, y);
  });
  ctx.fillStyle = '#9db8d8';
  ctx.font = '13px monospace';
  ctx.fillText('WASD fly · mouse aim · click fire · E scan · Q mine · M map · [ ] jump', 300, 600);
  ctx.fillText('A seeded galaxy: the same seed always builds the same 240 sectors.', 300, 624);
}

function drawMap(ctx, state) {
  ctx.fillStyle = 'rgba(4,6,26,0.9)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 26px monospace';
  ctx.fillText('GALAXY ATLAS — 240 SECTORS, 12 REGIONS', 300, 64);
  for (const s of state.galaxy.sectors) {
    ctx.fillStyle = s.medalAwarded ? '#ffd23f' : s.visited ? '#5ef2d6' : s.bossId !== null ? '#ff5c7a' : '#4a6a9a';
    ctx.beginPath();
    ctx.arc(s.mapX, s.mapY, s.id === state.sectorId ? 9 : 6, 0, Math.PI * 2);
    ctx.fill();
  }
  const cur = currentSector(state);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cur.mapX, cur.mapY, 13, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 1;
  ctx.fillStyle = '#ffffff';
  ctx.font = '15px monospace';
  ctx.fillText(`You are here: ${cur.name} — ${cur.regionName}`, 60, 690);
  ctx.fillText(`Medals ${state.medalsEarned}/240 · Sectors charted ${state.sectorsCharted} · Score ${state.score}`, 640, 690);
  ctx.fillStyle = '#9db8d8';
  ctx.font = '13px monospace';
  ctx.fillText('Gold = medal earned · Teal = visited · Red = boss sector · M to close', 60, 28);
}

function drawCodex(ctx, state) {
  const entry = codexEntryForSector(currentSector(state));
  ctx.fillStyle = 'rgba(4,6,26,0.92)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 26px monospace';
  ctx.fillText(`CHARTER CODEX — ${entry.sector} · ${entry.region}`, 60, 60);
  ctx.fillStyle = '#ffffff';
  ctx.font = '15px monospace';
  ctx.fillText(entry.guide, 60, 96);
  ctx.fillStyle = '#5ef2d6';
  ctx.font = 'bold 15px monospace';
  ctx.fillText('PLANETS IN THIS SECTOR', 60, 140);
  ctx.fillStyle = '#d8e6ff';
  ctx.font = '14px monospace';
  entry.planets.forEach((p, i) => ctx.fillText(`• ${p}`, 80, 166 + i * 24));
  ctx.fillStyle = '#5ef2d6';
  ctx.font = 'bold 15px monospace';
  ctx.fillText('ANOMALY FIELD NOTES', 60, 280);
  ctx.fillStyle = '#d8e6ff';
  ctx.font = '13px monospace';
  entry.anomalies.forEach((a, i) => ctx.fillText(`• ${a.slice(0, 110)}`, 80, 306 + i * 22));
  if (entry.boss) {
    ctx.fillStyle = '#ff5c7a';
    ctx.font = 'bold 15px monospace';
    ctx.fillText('BOSS DOSSIER', 60, 420);
    ctx.fillStyle = '#ffffff';
    ctx.font = '14px monospace';
    ctx.fillText(entry.boss.slice(0, 120), 80, 446);
  }
  ctx.fillStyle = '#9db8d8';
  ctx.font = '13px monospace';
  ctx.fillText('C to close · the codex is written from your own scans', 60, 690);
}

function drawEnd(ctx, state) {
  ctx.fillStyle = 'rgba(4,6,26,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 40px monospace';
  ctx.fillText('CHARTER REPORT', 430, 130);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 18px monospace';
  const rows = [
    `Final score: ${state.score}`,
    `Medals earned: ${state.medalsEarned} / 240`,
    `Sectors charted: ${state.sectorsCharted} / 240`,
    `Anomalies scanned: ${state.scannedCount} kinds found`,
    `Asteroids mined: ${state.minedCount}`,
    `Drones destroyed: ${state.kills}`,
    `Credits banked: ${state.resources.credits} CR`,
    `Xenocrystals banked: ${state.resources.xenocrystal} Xe`,
  ];
  rows.forEach((row, i) => ctx.fillText(row, 430, 180 + i * 32));
  ctx.fillStyle = '#5ef2d6';
  ctx.font = '15px monospace';
  ctx.fillText('The galaxy is still out there. Press R to fly again.', 430, 470);
  const medals = state.medals.slice(-6);
  medals.forEach((medal, i) => {
    ctx.fillStyle = '#ffd23f';
    ctx.font = '13px monospace';
    ctx.fillText(`★ ${medal.name} — ${medal.region}`, 430, 500 + i * 22);
  });
}

export function drawGame(canvas, state) {
  const ctx = canvas.getContext('2d');
  if (backgroundCache === null || backgroundSeed !== state.seed) buildBackground(ctx, state);
  ctx.drawImage(backgroundCache, 0, 0);
  if (state.view === 'title') {
    drawTitle(ctx, state);
    return;
  }
  const cam = camera(state);
  drawSector(ctx, state, cam);
  drawShip(ctx, state, cam);
  drawHud(ctx, state);
  if (state.view === 'map') drawMap(ctx, state);
  if (state.view === 'codex') drawCodex(ctx, state);
  if (state.view === 'end') drawEnd(ctx, state);
}
