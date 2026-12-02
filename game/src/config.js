// EMBERKEEPER — tuning: every number that shapes how the game feels lives here.
// One file, one job: constants only. The world reads them; nothing else writes them.

export const FIELD = { width: 960, height: 600 };
export const STEP = 1 / 60;

export const PLAYER = {
  radius: 14,
  speed: 360,
  mouseFollow: 14, // lerp rate toward the pointer, per second
  fireCooldown: 0.15,
  maxLives: 3,
  invulnSeconds: 1.6,
};

export const BULLET = { speed: 640, radius: 4 };

export const EMBER = {
  // radius is the single source of truth for the ember size: render.js draws
  // with it and world.js measures pickups with it. Dropped embers carry no
  // radius of their own, so nothing else may read one off the entity.
  radius: 9,
  value: 10,
  lifeSeconds: 9,
  fallSpeed: 26,
  grazeRadius: 120, // collecting this close to a live enemy doubles the pickup
};

export const COMBO = { perPickup: 1, step: 0.1, cap: 20 };

export const COLORS = {
  backgroundTop: '#0b1030',
  backgroundBottom: '#180a33',
  playerCore: '#fff6c9',
  playerMid: '#ffc53d',
  playerGlow: '#ff7a1a',
  bullet: '#ffd94d',
  ember: '#ffb020',
  shard: '#ff4d8d',
  dart: '#37e0ff',
  weaver: '#b78cff',
  splitter: '#ff9a3d',
  mini: '#ff6b6b',
  herald: '#ff3b4e',
  text: '#f4f1ff',
  dim: '#9a94c7',
  danger: '#ff5a6e',
};

// One entry per enemy kind: health, speed, size, score, polygon sides.
export const ENEMY = {
  shard: { hp: 1, speed: 58, radius: 13, score: 25, sides: 3 },
  dart: { hp: 1, speed: 175, radius: 10, score: 40, sides: 4 },
  weaver: { hp: 2, speed: 82, radius: 14, score: 50, sides: 6 },
  splitter: { hp: 2, speed: 46, radius: 18, score: 60, sides: 4 },
  mini: { hp: 1, speed: 125, radius: 8, score: 15, sides: 3 },
  herald: { hp: 14, speed: 34, radius: 34, score: 500, sides: 8 },
};

export const WAVES = {
  baseCount: 4, // enemies in wave 1
  perWave: 2, // extra enemies per later wave
  bannerSeconds: 2.4,
  clearBonus: 50, // times the wave number
  spawnInterval: 0.55,
};
