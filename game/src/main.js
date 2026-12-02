// NEON SERPENT — wiring: canvas sizing, the animation loop, sound, shots.
// One file, one job: connect world, render and input, and keep time.

import { CANVAS_WIDTH_PX, CANVAS_HEIGHT_PX, COLORS } from './config.js';
import { MODES, createWorld, startGame, tickWorld, queueDirection } from './world.js';
import { drawScene } from './render.js';
import { bindInput } from './input.js';
import { buildShotWorld, shotKindFromUrl, shotSeedFromUrl } from './shots.js';

const canvas = document.getElementById('game');
const statusLine = document.getElementById('status');
const ctx = canvas.getContext('2d');

let world = createWorld();
let audioCtx = null;

function fitCanvas() {
  const dpr = Math.min(2.5, window.devicePixelRatio || 1);
  const scale = Math.min(
    window.innerWidth / CANVAS_WIDTH_PX,
    window.innerHeight / CANVAS_HEIGHT_PX,
    1.35,
  );
  const cssW = Math.floor(CANVAS_WIDTH_PX * scale);
  const cssH = Math.floor(CANVAS_HEIGHT_PX * scale);
  canvas.style.width = `${cssW}px`;
  canvas.style.height = `${cssH}px`;
  canvas.width = Math.floor(cssW * dpr);
  canvas.height = Math.floor(cssH * dpr);
  ctx.setTransform(canvas.width / CANVAS_WIDTH_PX, 0, 0, canvas.height / CANVAS_HEIGHT_PX, 0, 0);
}

function ensureAudio() {
  if (audioCtx) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) audioCtx = new AC();
  } catch {
    audioCtx = null;
  }
}

function beep(freq, durationMs, type, gain) {
  if (!audioCtx) return;
  try {
    const osc = audioCtx.createOscillator();
    const amp = audioCtx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(gain, audioCtx.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + durationMs / 1000);
    osc.connect(amp);
    amp.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + durationMs / 1000);
  } catch {
    // Sound is garnish; never let it break the game.
  }
}

function playEventSound(events) {
  if (events.includes('eat')) beep(660, 90, 'square', 0.05);
  if (events.includes('bonus')) {
    beep(880, 110, 'sine', 0.07);
    window.setTimeout(() => beep(1320, 140, 'sine', 0.07), 90);
  }
  if (events.includes('wave')) {
    beep(523, 100, 'triangle', 0.06);
    window.setTimeout(() => beep(784, 140, 'triangle', 0.06), 100);
  }
  if (events.includes('die-wall') || events.includes('die-self')) beep(140, 320, 'sawtooth', 0.08);
}

function updateStatusLine() {
  if (!statusLine) return;
  const modeText = world.mode === MODES.TITLE
    ? 'Title screen. Press Enter to play.'
    : world.mode === MODES.OVER
      ? `Game over. Final score ${world.score}, wave ${world.wave}. Press R to play again.`
      : world.mode === MODES.PAUSED
        ? 'Paused.'
        : `Playing. Score ${world.score}, wave ${world.wave}, lives ${world.lives}.`;
  statusLine.textContent = `Neon Serpent. ${modeText} Best score ${world.best}.`;
}

function handleConfirm() {
  ensureAudio();
  if (world.mode === MODES.TITLE || world.mode === MODES.OVER) {
    startGame(world);
    updateStatusLine();
  }
}

function handleRestart() {
  ensureAudio();
  if (world.mode !== MODES.TITLE) {
    startGame(world);
    updateStatusLine();
  }
}

function handlePause() {
  if (world.mode === MODES.PLAYING) world.mode = MODES.PAUSED;
  else if (world.mode === MODES.PAUSED) world.mode = MODES.PLAYING;
  updateStatusLine();
}

function startLoop() {
  let lastMs = performance.now();
  function frame(nowMs) {
    const dtMs = Math.min(100, nowMs - lastMs);
    lastMs = nowMs;
    if (world.mode !== MODES.PAUSED) {
      const events = tickWorld(world, dtMs);
      if (events.length > 0) {
        playEventSound(events);
        updateStatusLine();
      }
    }
    drawScene(ctx, world, nowMs);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

function runShotMode(kind, seed) {
  world = buildShotWorld(kind, seed);
  fitCanvas();
  drawScene(ctx, world, 1200);
  updateStatusLine();
}

function init() {
  fitCanvas();
  window.addEventListener('resize', fitCanvas);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && world.mode === MODES.PLAYING) {
      world.mode = MODES.PAUSED;
      updateStatusLine();
    }
  });

  const shotKind = shotKindFromUrl(window.location);
  if (shotKind) {
    runShotMode(shotKind, shotSeedFromUrl(window.location));
    return;
  }

  bindInput({
    onDirection: (dx, dy) => {
      if (world.mode === MODES.PLAYING) queueDirection(world, dx, dy);
    },
    onConfirm: handleConfirm,
    onRestart: handleRestart,
    onPause: handlePause,
  });
  updateStatusLine();
  startLoop();
}

init();
