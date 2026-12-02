// NEON SERPENT — all drawing. Canvas 2D only, no images, no fonts fetched.
// One file, one job: turn a world state into a glowing neon picture.

import {
  GRID_COLS,
  GRID_ROWS,
  CELL_PX,
  HUD_HEIGHT_PX,
  PLAY_WIDTH_PX,
  PLAY_HEIGHT_PX,
  COLORS,
} from './config.js';
import { MODES } from './world.js';

const FONT_TITLE = '800 64px "Segoe UI", system-ui, sans-serif';
const FONT_BIG = '800 44px "Segoe UI", system-ui, sans-serif';
const FONT_MED = '700 26px "Segoe UI", system-ui, sans-serif';
const FONT_SMALL = '600 17px "Segoe UI", system-ui, sans-serif';
const FONT_TINY = '600 14px "Segoe UI", system-ui, sans-serif';

function rr(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawBackground(ctx, nowMs) {
  const grad = ctx.createRadialGradient(
    PLAY_WIDTH_PX / 2, HUD_HEIGHT_PX + PLAY_HEIGHT_PX / 2, 80,
    PLAY_WIDTH_PX / 2, HUD_HEIGHT_PX + PLAY_HEIGHT_PX / 2, PLAY_WIDTH_PX * 0.75,
  );
  grad.addColorStop(0, '#0b1030');
  grad.addColorStop(1, COLORS.background);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, PLAY_WIDTH_PX, HUD_HEIGHT_PX + PLAY_HEIGHT_PX);

  ctx.save();
  ctx.strokeStyle = COLORS.gridLine;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 1; x < GRID_COLS; x += 1) {
    ctx.moveTo(x * CELL_PX + 0.5, HUD_HEIGHT_PX);
    ctx.lineTo(x * CELL_PX + 0.5, HUD_HEIGHT_PX + PLAY_HEIGHT_PX);
  }
  for (let y = 1; y < GRID_ROWS; y += 1) {
    ctx.moveTo(0, HUD_HEIGHT_PX + y * CELL_PX + 0.5);
    ctx.lineTo(PLAY_WIDTH_PX, HUD_HEIGHT_PX + y * CELL_PX + 0.5);
  }
  ctx.stroke();
  ctx.strokeStyle = COLORS.gridLineStrong;
  ctx.strokeRect(1, HUD_HEIGHT_PX + 1, PLAY_WIDTH_PX - 2, PLAY_HEIGHT_PX - 2);
  ctx.restore();

  // Slow drifting glow blobs for depth.
  const t = nowMs / 1000;
  ctx.save();
  ctx.globalAlpha = 0.05;
  ctx.fillStyle = '#37e6ff';
  ctx.beginPath();
  ctx.arc(PLAY_WIDTH_PX * (0.5 + 0.28 * Math.sin(t * 0.23)), HUD_HEIGHT_PX + PLAY_HEIGHT_PX * 0.3, 130, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ff2fb3';
  ctx.beginPath();
  ctx.arc(PLAY_WIDTH_PX * (0.5 + 0.3 * Math.cos(t * 0.19)), HUD_HEIGHT_PX + PLAY_HEIGHT_PX * 0.75, 110, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHeart(ctx, cx, cy, size, filled) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(size / 16, size / 16);
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.bezierCurveTo(-9, -3, -5, -10, 0, -5);
  ctx.bezierCurveTo(5, -10, 9, -3, 0, 5);
  ctx.closePath();
  ctx.fillStyle = filled ? COLORS.heart : COLORS.heartEmpty;
  ctx.shadowColor = filled ? COLORS.heart : 'transparent';
  ctx.shadowBlur = filled ? 12 : 0;
  ctx.fill();
  ctx.restore();
}

export function drawHud(ctx, world) {
  ctx.save();
  ctx.textBaseline = 'middle';

  ctx.textAlign = 'left';
  ctx.font = FONT_SMALL;
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText('WAVE', 22, 26);
  ctx.font = FONT_MED;
  ctx.fillStyle = COLORS.hudText;
  ctx.fillText(String(world.wave), 22, 52);

  ctx.textAlign = 'center';
  ctx.font = FONT_SMALL;
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText('SCORE', PLAY_WIDTH_PX / 2, 24);
  ctx.font = '800 34px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = COLORS.hudText;
  ctx.shadowColor = COLORS.titleB;
  ctx.shadowBlur = 14;
  ctx.fillText(String(world.score).padStart(4, '0'), PLAY_WIDTH_PX / 2, 52);
  ctx.shadowBlur = 0;

  ctx.textAlign = 'right';
  ctx.font = FONT_SMALL;
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText('LIVES', PLAY_WIDTH_PX - 22, 24);
  for (let i = 0; i < 3; i += 1) {
    drawHeart(ctx, PLAY_WIDTH_PX - 34 - i * 34, 50, 22, i < world.lives);
  }
  ctx.restore();
}

function drawOrb(ctx, x, y, radius, color, core, nowMs, pulsePhase) {
  const pulse = 1 + 0.16 * Math.sin(nowMs / 260 + pulsePhase);
  const r = radius * pulse;
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = 22;
  const grad = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
  grad.addColorStop(0, core);
  grad.addColorStop(0.55, color);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSnake(ctx, world) {
  const n = world.snake.length;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let i = n - 1; i >= 1; i -= 1) {
    const s = world.snake[i];
    const t = i / Math.max(1, n - 1);
    const x = s.x * CELL_PX + CELL_PX / 2;
    const y = HUD_HEIGHT_PX + s.y * CELL_PX + CELL_PX / 2;
    const w = CELL_PX * (0.82 - 0.34 * t);
    ctx.strokeStyle = i % 2 === 0 ? COLORS.snakeBodyStart : COLORS.snakeBodyEnd;
    ctx.globalAlpha = 0.55 + 0.45 * (1 - t);
    ctx.lineWidth = w;
    const prev = world.snake[i - 1];
    const px = prev.x * CELL_PX + CELL_PX / 2;
    const py = HUD_HEIGHT_PX + prev.y * CELL_PX + CELL_PX / 2;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(x, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // Head with glow and eyes.
  const head = world.snake[0];
  const hx = head.x * CELL_PX + CELL_PX / 2;
  const hy = HUD_HEIGHT_PX + head.y * CELL_PX + CELL_PX / 2;
  ctx.shadowColor = COLORS.snakeHead;
  ctx.shadowBlur = 24;
  ctx.fillStyle = COLORS.snakeHead;
  ctx.beginPath();
  ctx.arc(hx, hy, CELL_PX * 0.44, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  // Eyes look along the direction of travel.
  const d = world.direction;
  const ex = -d.y;
  const ey = d.x;
  for (const side of [-1, 1]) {
    const eyeX = hx + d.x * 7 + ex * side * 7;
    const eyeY = hy + d.y * 7 + ey * side * 7;
    ctx.fillStyle = '#04120a';
    ctx.beginPath();
    ctx.arc(eyeX, eyeY, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(eyeX + d.x * 1.4, eyeY + d.y * 1.4, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawParticles(ctx, world) {
  ctx.save();
  for (const p of world.particles) {
    const life = p.lifeMs / p.maxLifeMs;
    ctx.globalAlpha = Math.max(0, 1 - life);
    ctx.fillStyle = p.color;
    ctx.shadowColor = p.color;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(p.x, HUD_HEIGHT_PX + p.y, p.size * (1 - life * 0.5), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawField(ctx, world, nowMs) {
  drawBackground(ctx, nowMs);
  if (world.food) {
    drawOrb(
      ctx,
      world.food.x * CELL_PX + CELL_PX / 2,
      HUD_HEIGHT_PX + world.food.y * CELL_PX + CELL_PX / 2,
      11, COLORS.orb, COLORS.orbCore, nowMs, 0,
    );
  }
  if (world.bonus) {
    const frac = Math.max(0, world.bonus.leftMs / 5200);
    const bx = world.bonus.x * CELL_PX + CELL_PX / 2;
    const by = HUD_HEIGHT_PX + world.bonus.y * CELL_PX + CELL_PX / 2;
    drawOrb(ctx, bx, by, 13, COLORS.bonus, COLORS.bonusCore, nowMs, 2.1);
    ctx.save();
    ctx.strokeStyle = COLORS.bonus;
    ctx.globalAlpha = 0.85;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(bx, by, 21, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac);
    ctx.stroke();
    ctx.restore();
  }
  if (world.snake.length > 0) drawSnake(ctx, world);
  drawParticles(ctx, world);
  if (world.mode === MODES.DYING && world.flashMs > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(0.55, world.flashMs / 650);
    ctx.fillStyle = COLORS.danger;
    ctx.fillRect(0, HUD_HEIGHT_PX, PLAY_WIDTH_PX, PLAY_HEIGHT_PX);
    ctx.restore();
  }
}

function centeredText(ctx, text, y, font, color, glow, glowBlur) {
  ctx.save();
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (glow) {
    ctx.shadowColor = glow;
    ctx.shadowBlur = glowBlur;
  }
  ctx.fillStyle = color;
  ctx.fillText(text, PLAY_WIDTH_PX / 2, y);
  ctx.restore();
}

function dimField(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(3, 4, 12, 0.72)';
  ctx.fillRect(0, 0, PLAY_WIDTH_PX, HUD_HEIGHT_PX + PLAY_HEIGHT_PX);
  ctx.restore();
}

export function drawTitleScreen(ctx, world, nowMs) {
  drawField(ctx, world, nowMs);
  dimField(ctx);
  const blink = 0.55 + 0.45 * Math.sin(nowMs / 320);
  centeredText(ctx, 'NEON', 218, FONT_TITLE, COLORS.titleA, COLORS.titleA, 34);
  centeredText(ctx, 'SERPENT', 282, FONT_TITLE, COLORS.titleB, COLORS.titleB, 34);
  centeredText(ctx, 'A FAST NEON SNAKE ARCADE', 340, FONT_SMALL, COLORS.hudDim, null, 0);
  ctx.save();
  ctx.globalAlpha = blink;
  centeredText(ctx, 'PRESS ENTER OR CLICK TO PLAY', 445, FONT_MED, COLORS.hudText, COLORS.titleC, 18);
  ctx.restore();
  centeredText(ctx, 'ARROWS / WASD — steer      SPACE — start      P — pause      R — restart', 492, FONT_TINY, COLORS.hudDim, null, 0);
  centeredText(ctx, 'Eat magenta orbs to grow  •  Every 5 orbs the wave rises and the snake speeds up', 522, FONT_TINY, COLORS.hudDim, null, 0);
  centeredText(ctx, 'Golden bonus orbs are worth 50 × wave  •  3 lives — walls and your own tail are deadly', 546, FONT_TINY, COLORS.hudDim, null, 0);
  if (world.best > 0) {
    centeredText(ctx, `BEST  ${world.best}`, 602, FONT_SMALL, COLORS.bonus, COLORS.bonus, 12);
  }
}

export function drawGameOverScreen(ctx, world) {
  drawField(ctx, world, 0);
  dimField(ctx);
  centeredText(ctx, 'GAME OVER', 220, FONT_BIG, COLORS.danger, COLORS.danger, 30);
  if (world.deathReason) {
    centeredText(ctx, world.deathReason, 272, FONT_SMALL, COLORS.hudDim, null, 0);
  }
  centeredText(ctx, 'FINAL SCORE', 340, FONT_SMALL, COLORS.hudDim, null, 0);
  centeredText(ctx, String(world.score), 388, '800 56px "Segoe UI", system-ui, sans-serif', COLORS.hudText, COLORS.titleB, 22);
  centeredText(ctx, `BEST  ${world.best}      WAVE REACHED  ${world.wave}      ORBS EATEN  ${world.orbsEaten}`, 452, FONT_SMALL, COLORS.hudDim, null, 0);
  centeredText(ctx, 'PRESS R TO PLAY AGAIN', 520, FONT_MED, COLORS.hudText, COLORS.titleC, 16);
}

export function drawPausedOverlay(ctx) {
  dimField(ctx);
  centeredText(ctx, 'PAUSED', 330, FONT_BIG, COLORS.hudText, COLORS.titleB, 24);
  centeredText(ctx, 'Press P to resume', 396, FONT_SMALL, COLORS.hudDim, null, 0);
}

export function drawScene(ctx, world, nowMs) {
  ctx.clearRect(0, 0, PLAY_WIDTH_PX, HUD_HEIGHT_PX + PLAY_HEIGHT_PX);
  if (world.mode === MODES.TITLE) {
    drawTitleScreen(ctx, world, nowMs);
  } else if (world.mode === MODES.OVER) {
    drawGameOverScreen(ctx, world);
  } else {
    drawField(ctx, world, nowMs);
    if (world.mode === MODES.PAUSED) drawPausedOverlay(ctx);
  }
  drawHud(ctx, world);
}
