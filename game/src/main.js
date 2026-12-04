// main.js — boot and fixed-timestep loop for Starfall Charter.
// Reads ?seed= and ?shot= from the URL. A shot scene is built synchronously
// and drawn once before the loop starts, so a headless screenshot always
// catches the finished frame. Live play runs the engine at exactly 60
// fixed steps per second with an accumulator; rendering never feeds the sim.

import { STEP, VIEW_W, VIEW_H, WORLD_W, WORLD_H } from './config.js';
import { createGame, stepGame } from './engine.js';
import { drawGame } from './render.js';
import { createInput } from './input.js';
import { ensureAudio, sfx } from './audio.js';
import { buildShotState } from './shots.js';
import { buyUpgrade } from './upgrades.js';

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '1') || 1;
const shot = params.get('shot') || '';

const canvas = document.getElementById('game');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

let state;
if (shot) {
  state = buildShotState(shot, seed);
  // Screenshot mode: the canvas alone fills the frame, no page chrome.
  document.querySelectorAll('h1, p').forEach((el) => { el.style.display = 'none'; });
} else {
  state = createGame(seed, 0);
  state.view = 'title';
}

const input = createInput(canvas);
drawGame(canvas, state);

let last = 0;
let acc = 0;

function cameraFor(state) {
  return {
    x: Math.max(0, Math.min(WORLD_W - VIEW_W, state.ship.x - VIEW_W / 2)),
    y: Math.max(0, Math.min(WORLD_H - VIEW_H, state.ship.y - VIEW_H / 2)),
  };
}

function frame(now) {
  requestAnimationFrame(frame);
  if (!last) last = now;
  let elapsed = (now - last) / 1000;
  last = now;
  if (elapsed > 0.25) elapsed = 0.25;
  acc += elapsed;
  const cam = cameraFor(state);
  const frameInput = input.read(cam.x, cam.y);
  if (frameInput.launch && state.view === 'title') {
    ensureAudio();
    state.modeId = state.selectedMode;
    state.view = 'play';
    sfx.complete();
  }
  if (frameInput.modeKey !== null && state.view === 'title') {
    state.selectedMode = frameInput.modeKey;
  }
  if (frameInput.map && state.view === 'play') state.view = 'map';
  else if (frameInput.map && state.view === 'map') state.view = 'play';
  if (frameInput.codex && state.view === 'play') state.view = 'codex';
  else if (frameInput.codex && state.view === 'codex') state.view = 'play';
  if (frameInput.restart && (state.gameOver || state.view === 'end')) {
    state = createGame(seed, state.modeId);
    state.view = 'play';
  }
  if (frameInput.scan) sfx.scan();
  if (frameInput.fire) sfx.shoot();
  while (acc >= STEP) {
    acc -= STEP;
    if (state.view === 'play') stepGame(state, frameInput);
  }
  if (state.view === 'play' && state.boss) sfx.boss();
  drawGame(canvas, state);
}

// Station shop keys: U buys the next hull tier when docked near a station.
window.addEventListener('keydown', (event) => {
  if (event.code !== 'KeyU' || state.view !== 'play') return;
  const sector = state.galaxy.sectors[state.sectorId];
  if (!sector.station) return;
  const d = Math.hypot(sector.station.x - state.ship.x, sector.station.y - state.ship.y);
  if (d > 220) return;
  const res = buyUpgrade(state, 'hull');
  if (res.ok) sfx.pickup();
});

requestAnimationFrame(frame);
