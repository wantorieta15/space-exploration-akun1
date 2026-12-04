// audio.js — tiny WebAudio bleeps for Starfall Charter.
// No audio files: every sound is a short oscillator blip made at runtime.
// The context is created on the first user gesture only, so the game stays
// silent (and deterministic) in screenshots and headless runs.

let audioCtx = null;

export function ensureAudio() {
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
  } catch {
    audioCtx = null;
  }
}

function blip(freq, dur, type, gain) {
  if (!audioCtx) return;
  try {
    const osc = audioCtx.createOscillator();
    const amp = audioCtx.createGain();
    osc.type = type || 'square';
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(gain || 0.04, audioCtx.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + dur);
    osc.connect(amp);
    amp.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + dur);
  } catch {
    // Sound is garnish; a failure must never break the game.
  }
}

export const sfx = {
  shoot() { blip(720, 0.07, 'square', 0.03); },
  hit() { blip(180, 0.09, 'sawtooth', 0.05); },
  pickup() { blip(990, 0.12, 'sine', 0.05); },
  scan() { blip(1320, 0.18, 'sine', 0.05); },
  complete() { blip(523, 0.12, 'sine', 0.06); setTimeout(() => blip(784, 0.2, 'sine', 0.06), 110); },
  boss() { blip(110, 0.4, 'sawtooth', 0.07); },
};
