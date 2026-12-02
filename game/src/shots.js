// NEON SERPENT — deterministic screenshot scenes.
// When the page URL carries ?shot=start|play|end&seed=N, main.js renders one
// static frame from here instead of running the game loop. Every scene is
// built from the same world logic as live play, so the pictures are real.

import { MODES, createWorld, startGame, spawnBonus, burstParticles } from './world.js';
import { COLORS } from './config.js';

function windingSnake(world, length) {
  // A handsome S-shaped snake that reads well in a still frame.
  const path = [];
  let x = 6;
  let y = 10;
  let dx = 1;
  let dy = 0;
  path.push({ x, y });
  const turns = [
    { at: 8, dx: 0, dy: -1 },
    { at: 5, dx: -1, dy: 0 },
    { at: 8, dx: 0, dy: 1 },
    { at: 5, dx: 1, dy: 0 },
    { at: 8, dx: 0, dy: -1 },
    { at: 5, dx: -1, dy: 0 },
  ];
  let turnIndex = 0;
  let run = 0;
  while (path.length < length) {
    if (turnIndex < turns.length && run >= turns[turnIndex].at) {
      dx = turns[turnIndex].dx;
      dy = turns[turnIndex].dy;
      turnIndex += 1;
      run = 0;
    }
    x += dx;
    y += dy;
    run += 1;
    if (x < 1 || x > 26 || y < 2 || y > 19) break;
    path.push({ x, y });
  }
  // The path is built tail-first; the head (last point) must lead.
  return path.reverse();
}

export function buildShotWorld(kind, seed) {
  const world = createWorld(seed);
  if (kind === 'start') {
    world.best = 1240;
    world.snake = windingSnake(world, 9);
    world.direction = { x: 0, y: -1 };
    world.food = { x: 20, y: 5 };
    world.mode = MODES.TITLE;
    return world;
  }

  if (kind === 'play') {
    startGame(world);
    world.snake = windingSnake(world, 13);
    world.direction = { x: 0, y: -1 };
    world.score = 240;
    world.wave = 2;
    world.orbsEaten = 12;
    world.orbsThisWave = 2;
    world.lives = 3;
    world.stepMs = 144;
    world.food = { x: 21, y: 6 };
    spawnBonus(world);
    if (world.bonus) world.bonus.leftMs = 3600;
    burstParticles(world, 21, 6, COLORS.particlePink, 16, 170);
    burstParticles(world, 14, 10, COLORS.particleGreen, 8, 120);
    world.mode = MODES.PLAYING;
    return world;
  }

  // 'end'
  startGame(world);
  world.snake = windingSnake(world, 16);
  world.direction = { x: -1, y: 0 };
  world.score = 480;
  world.best = 480;
  world.wave = 3;
  world.orbsEaten = 23;
  world.lives = 0;
  world.deathReason = 'You hit the wall!';
  world.food = { x: 5, y: 16 };
  burstParticles(world, 14, 12, COLORS.danger, 26, 210);
  world.mode = MODES.OVER;
  return world;
}

export function shotKindFromUrl(url) {
  const params = new URLSearchParams(url.search);
  const shot = params.get('shot');
  if (shot === 'start' || shot === 'play' || shot === 'end') return shot;
  return null;
}

export function shotSeedFromUrl(url) {
  const params = new URLSearchParams(url.search);
  const raw = Number.parseInt(params.get('seed') ?? '1', 10);
  return Number.isFinite(raw) ? raw : 1;
}
