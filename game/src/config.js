// NEON SERPENT — shared tuning constants.
// One file, one job: every number the game balances on lives here.

export const GRID_COLS = 28;
export const GRID_ROWS = 21;
export const CELL_PX = 30;

export const HUD_HEIGHT_PX = 76;

export const PLAY_WIDTH_PX = GRID_COLS * CELL_PX;
export const PLAY_HEIGHT_PX = GRID_ROWS * CELL_PX;
export const CANVAS_WIDTH_PX = PLAY_WIDTH_PX;
export const CANVAS_HEIGHT_PX = HUD_HEIGHT_PX + PLAY_HEIGHT_PX;

export const START_LIVES = 3;
export const START_LENGTH = 4;

export const BASE_STEP_MS = 155;
export const MIN_STEP_MS = 68;
export const STEP_MS_PER_WAVE = 11;

export const ORBS_PER_WAVE = 5;
export const ORB_POINTS = 10;
export const BONUS_POINTS = 50;
export const BONUS_EVERY_MS = 12000;
export const BONUS_LIFETIME_MS = 5200;
export const DEATH_FLASH_MS = 650;

export const COLORS = {
  background: '#04050d',
  backgroundEdge: '#0a0d24',
  gridLine: 'rgba(64, 224, 255, 0.07)',
  gridLineStrong: 'rgba(64, 224, 255, 0.13)',
  hudText: '#e8fbff',
  hudDim: '#7fd8e8',
  snakeHead: '#b6ff5e',
  snakeBodyStart: '#39ff88',
  snakeBodyEnd: '#00c8d8',
  snakeBelly: 'rgba(255,255,255,0.16)',
  orb: '#ff2fb3',
  orbCore: '#ffd7ef',
  bonus: '#ffc93c',
  bonusCore: '#fff6cf',
  particleGreen: '#5cff9d',
  particleCyan: '#37e6ff',
  particlePink: '#ff4fc3',
  particleGold: '#ffd94a',
  heart: '#ff3d7e',
  heartEmpty: 'rgba(255,61,126,0.22)',
  titleA: '#39ff88',
  titleB: '#37e6ff',
  titleC: '#ff2fb3',
  danger: '#ff4d6d',
};

export function stepMsForWave(wave) {
  return Math.max(MIN_STEP_MS, BASE_STEP_MS - (wave - 1) * STEP_MS_PER_WAVE);
}

export function pointsForOrb(wave) {
  return ORB_POINTS * wave;
}

export function pointsForBonus(wave) {
  return BONUS_POINTS * wave;
}
