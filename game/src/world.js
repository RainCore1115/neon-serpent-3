// NEON SERPENT — game state and rules. Pure logic: no DOM, no canvas.
// The snake lives on a grid; this module owns movement, eating, waves,
// lives, bonus orbs and particles. Rendering and input live elsewhere.

import {
  GRID_COLS,
  GRID_ROWS,
  CELL_PX,
  START_LIVES,
  START_LENGTH,
  ORBS_PER_WAVE,
  BONUS_EVERY_MS,
  BONUS_LIFETIME_MS,
  DEATH_FLASH_MS,
  COLORS,
  stepMsForWave,
  pointsForOrb,
  pointsForBonus,
} from './config.js';
import { makeRng, pickInt } from './random.js';

export const MODES = {
  TITLE: 'title',
  PLAYING: 'playing',
  PAUSED: 'paused',
  DYING: 'dying',
  OVER: 'over',
};

export function createWorld(seed) {
  const world = {
    seed: seed ?? 0,
    rng: makeRng(seed),
    mode: MODES.TITLE,
    snake: [],
    direction: { x: 1, y: 0 },
    queuedDirections: [],
    food: null,
    bonus: null,
    bonusCountdownMs: BONUS_EVERY_MS,
    score: 0,
    best: 0,
    wave: 1,
    orbsEaten: 0,
    orbsThisWave: 0,
    lives: START_LIVES,
    particles: [],
    flashMs: 0,
    deathReason: '',
    stepMs: stepMsForWave(1),
    stepAccMs: 0,
    elapsedMs: 0,
    lastTickMs: 0,
  };
  placeSnakeAtCenter(world);
  spawnFood(world);
  return world;
}

export function centerCell() {
  return { x: Math.floor(GRID_COLS / 2), y: Math.floor(GRID_ROWS / 2) };
}

export function placeSnakeAtCenter(world) {
  const c = centerCell();
  world.snake = [];
  for (let i = 0; i < START_LENGTH; i += 1) {
    world.snake.push({ x: c.x - i, y: c.y });
  }
  world.direction = { x: 1, y: 0 };
  world.queuedDirections = [];
  world.stepAccMs = 0;
}

export function startGame(world) {
  world.score = 0;
  world.wave = 1;
  world.orbsEaten = 0;
  world.orbsThisWave = 0;
  world.lives = START_LIVES;
  world.particles = [];
  world.bonus = null;
  world.bonusCountdownMs = BONUS_EVERY_MS;
  world.flashMs = 0;
  world.deathReason = '';
  world.stepMs = stepMsForWave(1);
  placeSnakeAtCenter(world);
  spawnFood(world);
  world.mode = MODES.PLAYING;
  world.lastTickMs = 0;
}

export function isCellFree(world, x, y) {
  if (x < 0 || y < 0 || x >= GRID_COLS || y >= GRID_ROWS) return false;
  for (const segment of world.snake) {
    if (segment.x === x && segment.y === y) return false;
  }
  if (world.food && world.food.x === x && world.food.y === y) return false;
  if (world.bonus && world.bonus.x === x && world.bonus.y === y) return false;
  return true;
}

export function randomFreeCell(world) {
  for (let tries = 0; tries < 400; tries += 1) {
    const x = pickInt(world.rng, 0, GRID_COLS);
    const y = pickInt(world.rng, 0, GRID_ROWS);
    if (isCellFree(world, x, y)) return { x, y };
  }
  for (let y = 0; y < GRID_ROWS; y += 1) {
    for (let x = 0; x < GRID_COLS; x += 1) {
      if (isCellFree(world, x, y)) return { x, y };
    }
  }
  return null;
}

export function spawnFood(world) {
  world.food = randomFreeCell(world);
}

export function spawnBonus(world) {
  const cell = randomFreeCell(world);
  if (!cell) return;
  world.bonus = { x: cell.x, y: cell.y, leftMs: BONUS_LIFETIME_MS };
}

export function queueDirection(world, dx, dy) {
  if (dx === 0 && dy === 0) return;
  const last = world.queuedDirections.length > 0
    ? world.queuedDirections[world.queuedDirections.length - 1]
    : world.direction;
  if (dx === -last.x && dy === -last.y) return;
  if (dx === last.x && dy === last.y) return;
  if (world.queuedDirections.length < 3) {
    world.queuedDirections.push({ x: dx, y: dy });
  }
}

export function burstParticles(world, cellX, cellY, color, count, speed) {
  const px = (cellX + 0.5) * CELL_PX;
  const py = (cellY + 0.5) * CELL_PX;
  for (let i = 0; i < count; i += 1) {
    const angle = world.rng() * Math.PI * 2;
    const power = speed * (0.35 + world.rng() * 0.85);
    world.particles.push({
      x: px,
      y: py,
      vx: Math.cos(angle) * power,
      vy: Math.sin(angle) * power,
      lifeMs: 0,
      maxLifeMs: 420 + world.rng() * 480,
      size: 2 + world.rng() * 3.5,
      color,
    });
  }
  if (world.particles.length > 420) {
    world.particles.splice(0, world.particles.length - 420);
  }
}

export function updateParticles(world, dtMs) {
  const dt = dtMs / 1000;
  for (const p of world.particles) {
    p.lifeMs += dtMs;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.96;
    p.vy *= 0.96;
  }
  world.particles = world.particles.filter((p) => p.lifeMs < p.maxLifeMs);
}

// One grid step. Returns a list of events: 'eat' | 'bonus' | 'wave' | 'die-wall' | 'die-self'.
export function stepSnake(world) {
  if (world.queuedDirections.length > 0) {
    world.direction = world.queuedDirections.shift();
  }
  const head = world.snake[0];
  const next = { x: head.x + world.direction.x, y: head.y + world.direction.y };
  const events = [];

  if (next.x < 0 || next.y < 0 || next.x >= GRID_COLS || next.y >= GRID_ROWS) {
    return ['die-wall'];
  }
  // Moving into the tail cell is fine: the tail vacates this step, unless
  // we are about to eat and grow.
  const eatingFood = world.food && next.x === world.food.x && next.y === world.food.y;
  const eatingBonus = world.bonus && next.x === world.bonus.x && next.y === world.bonus.y;
  const bodyToCheck = eatingFood || eatingBonus ? world.snake : world.snake.slice(0, -1);
  for (const segment of bodyToCheck) {
    if (segment.x === next.x && segment.y === next.y) return ['die-self'];
  }

  world.snake.unshift(next);

  if (eatingFood) {
    world.orbsEaten += 1;
    world.orbsThisWave += 1;
    world.score += pointsForOrb(world.wave);
    burstParticles(world, next.x, next.y, COLORS.particlePink, 22, 190);
    burstParticles(world, next.x, next.y, COLORS.particleGreen, 10, 130);
    events.push('eat');
    if (world.orbsThisWave >= ORBS_PER_WAVE) {
      world.orbsThisWave = 0;
      world.wave += 1;
      world.stepMs = stepMsForWave(world.wave);
      events.push('wave');
    }
    spawnFood(world);
  } else if (eatingBonus) {
    world.score += pointsForBonus(world.wave);
    burstParticles(world, next.x, next.y, COLORS.particleGold, 34, 240);
    world.bonus = null;
    world.bonusCountdownMs = BONUS_EVERY_MS;
    events.push('bonus');
  } else {
    world.snake.pop();
  }
  return events;
}

export function handleDeath(world, reason) {
  world.lives -= 1;
  world.deathReason = reason === 'die-wall' ? 'You hit the wall!' : 'You bit yourself!';
  world.flashMs = DEATH_FLASH_MS;
  if (world.score > world.best) world.best = world.score;
  const head = world.snake[0];
  if (head) burstParticles(world, head.x, head.y, COLORS.danger, 30, 220);
  if (world.lives <= 0) {
    world.mode = MODES.OVER;
    return 'over';
  }
  world.mode = MODES.DYING;
  return 'dying';
}

export function reviveAfterDeath(world) {
  placeSnakeAtCenter(world);
  world.mode = MODES.PLAYING;
}

// Advance timers and the snake by dtMs of real time. Returns events.
export function tickWorld(world, dtMs) {
  const events = [];
  if (world.mode === MODES.DYING) {
    world.flashMs -= dtMs;
    updateParticles(world, dtMs);
    if (world.flashMs <= 0) reviveAfterDeath(world);
    return events;
  }
  if (world.mode !== MODES.PLAYING) {
    updateParticles(world, dtMs);
    return events;
  }

  world.elapsedMs += dtMs;
  if (world.bonus) {
    world.bonus.leftMs -= dtMs;
    if (world.bonus.leftMs <= 0) {
      world.bonus = null;
      world.bonusCountdownMs = BONUS_EVERY_MS;
    }
  } else {
    world.bonusCountdownMs -= dtMs;
    if (world.bonusCountdownMs <= 0) spawnBonus(world);
  }

  updateParticles(world, dtMs);
  world.stepAccMs += dtMs;
  while (world.stepAccMs >= world.stepMs) {
    world.stepAccMs -= world.stepMs;
    const stepEvents = stepSnake(world);
    events.push(...stepEvents);
    if (stepEvents.includes('die-wall') || stepEvents.includes('die-self')) {
      handleDeath(world, stepEvents[0]);
      world.stepAccMs = 0;
      break;
    }
    if (world.mode !== MODES.PLAYING) break;
  }
  return events;
}

export function cellCenterPx(cellX, cellY) {
  return { x: (cellX + 0.5) * CELL_PX, y: (cellY + 0.5) * CELL_PX };
}
