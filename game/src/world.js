// EMBERKEEPER — world: the whole game state and its rules.
// One file, one job: entities, waves, collisions and scoring. It draws nothing
// (render.js does) and hears nothing (main.js passes the sound bank in).

import { FIELD, PLAYER, BULLET, EMBER, COMBO, ENEMY, WAVES } from './config.js';

export const PHASE_TITLE = 'title';
export const PHASE_BANNER = 'banner';
export const PHASE_PLAY = 'play';
export const PHASE_OVER = 'over';

let nextId = 1;

function makeStars(rng) {
  const stars = [];
  for (let i = 0; i < 120; i += 1) {
    stars.push({
      x: rng.range(0, FIELD.width),
      y: rng.range(0, FIELD.height),
      r: rng.range(0.6, 2.0),
      phase: rng.range(0, Math.PI * 2),
      speed: rng.range(0.4, 1.6),
    });
  }
  return stars;
}

export function createWorld(rng) {
  const state = {
    rng,
    time: 0,
    phase: PHASE_TITLE,
    phaseTime: 0,
    paused: false,
    score: 0,
    best: 0,
    combo: 0,
    bestCombo: 0,
    lives: PLAYER.maxLives,
    wave: 0,
    player: {
      x: FIELD.width / 2, y: FIELD.height * 0.62,
      fireTimer: 0, invuln: 0, aimX: FIELD.width / 2, aimY: 0,
    },
    bullets: [],
    enemies: [],
    embers: [],
    particles: [],
    floats: [],
    spawnQueue: [],
    spawnTimer: 0,
    stars: makeStars(rng),
    stats: { kills: 0, embers: 0, grazes: 0, wavesCleared: 0, shots: 0 },
    shake: 0,
    flash: 0,
  };

  function reset() {
    state.time = 0;
    state.phase = PHASE_TITLE;
    state.phaseTime = 0;
    state.paused = false;
    state.score = 0;
    state.combo = 0;
    state.bestCombo = 0;
    state.lives = PLAYER.maxLives;
    state.wave = 0;
    state.player.x = FIELD.width / 2;
    state.player.y = FIELD.height * 0.62;
    state.player.fireTimer = 0;
    state.player.invuln = 0;
    state.bullets = [];
    state.enemies = [];
    state.embers = [];
    state.particles = [];
    state.floats = [];
    state.spawnQueue = [];
    state.spawnTimer = 0;
    state.stats = { kills: 0, embers: 0, grazes: 0, wavesCleared: 0, shots: 0 };
    state.shake = 0;
    state.flash = 0;
  }

  function multiplier() {
    return 1 + Math.min(state.combo, COMBO.cap) * COMBO.step;
  }

  function addFloat(x, y, text, color, size) {
    state.floats.push({ x, y, text, color: color || '#f4f1ff', size: size || 16, life: 1.1 });
  }

  function burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const a = state.rng.angle();
      const v = state.rng.range(speed * 0.3, speed);
      state.particles.push({
        x, y,
        vx: Math.cos(a) * v, vy: Math.sin(a) * v,
        life: state.rng.range(0.3, 0.7), maxLife: 0.7,
        size: state.rng.range(1.5, 3.5), color,
      });
    }
  }

  function dropEmber(x, y, count) {
    for (let i = 0; i < count; i += 1) {
      state.embers.push({
        x: x + state.rng.range(-14, 14),
        y: y + state.rng.range(-10, 10),
        vx: state.rng.range(-12, 12),
        vy: EMBER.fallSpeed * state.rng.range(0.7, 1.3),
        life: EMBER.lifeSeconds,
        wobble: state.rng.range(0, Math.PI * 2),
      });
    }
  }

  // Where a kind enters the field, by the wave's pattern.
  function spawnPosition(kind, index, total) {
    const m = 30;
    if (kind === 'herald') return { x: FIELD.width / 2, y: -40 };
    const pattern = state.wave % 3;
    if (pattern === 0) {
      // Ring: spread along the top edge.
      return { x: m + (index / Math.max(1, total - 1)) * (FIELD.width - 2 * m), y: -24 };
    }
    if (pattern === 1) {
      // Stream: a column from one side, staggered.
      const side = index % 2 === 0;
      return { x: side ? -24 : FIELD.width + 24, y: 40 + (index * 47) % 220 };
    }
    // Spiral: alternating corners, falling inward.
    const corner = index % 4;
    return [
      { x: -24, y: -24 },
      { x: FIELD.width + 24, y: -24 },
      { x: -24, y: 120 },
      { x: FIELD.width + 24, y: 120 },
    ][corner];
  }

  function spawnEnemy(kind) {
    const total = state.spawnQueue.length + state.enemies.length + 1;
    const index = state.spawnQueue.length;
    const pos = spawnPosition(kind, index, total);
    const def = ENEMY[kind];
    const enemy = {
      id: nextId,
      kind,
      x: pos.x, y: pos.y,
      vx: 0, vy: 0,
      hp: def.hp, maxHp: def.hp,
      radius: def.radius,
      // Later waves press harder: every wave adds 5% speed.
      speed: def.speed * (1 + (state.wave - 1) * 0.05) * state.rng.range(0.9, 1.12),
      score: def.score,
      sides: def.sides,
      rot: state.rng.angle(),
      spin: state.rng.range(-1.6, 1.6),
      wobble: state.rng.range(0, Math.PI * 2),
      wobbleSpeed: state.rng.range(1.4, 2.6),
      burstTimer: 4,
      bornAt: state.time,
    };
    nextId += 1;
    if (kind === 'dart') {
      // Darts cross the field toward a point on the far side.
      const tx = state.rng.range(80, FIELD.width - 80);
      const ty = state.rng.range(FIELD.height * 0.4, FIELD.height - 60);
      const dx = tx - pos.x;
      const dy = ty - pos.y;
      const len = Math.hypot(dx, dy) || 1;
      enemy.vx = (dx / len) * enemy.speed;
      enemy.vy = (dy / len) * enemy.speed;
    }
    state.enemies.push(enemy);
    return enemy;
  }

  function buildWave(n) {
    const count = WAVES.baseCount + WAVES.perWave * (n - 1);
    const kinds = ['shard', 'dart', 'weaver', 'splitter'];
    const queue = [];
    for (let i = 0; i < count; i += 1) {
      // Later waves lean heavier: darts and weavers join from wave 2, splitters from 3.
      let pool = ['shard'];
      if (n >= 2) pool = pool.concat(['dart', 'weaver']);
      if (n >= 3) pool = pool.concat(['splitter']);
      if (n >= 4) pool = pool.concat(['dart', 'weaver']);
      queue.push(state.rng.pick(pool));
    }
    if (n % 5 === 0) queue.push('herald');
    // Keep the first spawn kind simple so every wave opens readably.
    if (queue[0] !== 'shard' && queue[0] !== 'dart') queue[0] = 'shard';
    return queue;
  }

  function beginWave(n) {
    state.wave = n;
    state.spawnQueue = buildWave(n);
    state.spawnTimer = 0.7;
    state.phase = PHASE_BANNER;
    state.phaseTime = 0;
  }

  function startGame() {
    reset();
    beginWave(1);
  }

  function damagePlayer(sound) {
    if (state.player.invuln > 0 || state.phase !== PHASE_PLAY) return;
    state.lives -= 1;
    state.combo = 0;
    state.player.invuln = PLAYER.invulnSeconds;
    state.shake = 16;
    state.flash = 1;
    burst(state.player.x, state.player.y, '#ff5a6e', 26, 260);
    if (sound) sound.hurt();
    if (state.lives <= 0) {
      state.phase = PHASE_OVER;
      state.phaseTime = 0;
      state.best = Math.max(state.best, state.score);
      burst(state.player.x, state.player.y, '#ffc53d', 60, 340);
      if (sound) sound.over();
    }
  }

  function killEnemy(enemy, sound) {
    const mult = multiplier();
    const gained = Math.round(enemy.score * mult);
    state.score += gained;
    state.stats.kills += 1;
    addFloat(enemy.x, enemy.y, `+${gained}`, '#ffd94d', 15);
    burst(enemy.x, enemy.y, enemyColor(enemy.kind), 18, 220);
    if (sound) sound.boom();
    if (enemy.kind === 'splitter') {
      for (let i = 0; i < 2; i += 1) {
        const mini = spawnEnemy('mini');
        mini.x = enemy.x + (i === 0 ? -16 : 16);
        mini.y = enemy.y;
      }
    } else if (enemy.kind === 'herald') {
      dropEmber(enemy.x, enemy.y, 5);
      addFloat(enemy.x, enemy.y - 30, 'HERALD DOWN!', '#ff8fa3', 20);
    } else if (state.rng.chance(0.65)) {
      dropEmber(enemy.x, enemy.y, 1);
    }
  }

  function enemyColor(kind) {
    return {
      shard: '#ff4d8d', dart: '#37e0ff', weaver: '#b78cff',
      splitter: '#ff9a3d', mini: '#ff6b6b', herald: '#ff3b4e',
    }[kind];
  }

  function nearestEnemy(x, y) {
    let best = null;
    let bestD = Infinity;
    for (const e of state.enemies) {
      const d = Math.hypot(e.x - x, e.y - y);
      if (d < bestD) { bestD = d; best = e; }
    }
    return best;
  }

  function stepPlayer(dt, ctrl, sound) {
    const p = state.player;
    p.invuln = Math.max(0, p.invuln - dt);
    p.fireTimer -= dt;
    // Keyboard steers with velocity; the mouse pulls the Keeper toward the pointer.
    if (ctrl.mx !== 0 || ctrl.my !== 0) {
      const len = Math.hypot(ctrl.mx, ctrl.my) || 1;
      p.x += (ctrl.mx / len) * PLAYER.speed * dt;
      p.y += (ctrl.my / len) * PLAYER.speed * dt;
    } else if (ctrl.pointerActive) {
      p.x += (ctrl.ax - p.x) * Math.min(1, PLAYER.mouseFollow * dt);
      p.y += (ctrl.ay - p.y) * Math.min(1, PLAYER.mouseFollow * dt);
    }
    p.x = Math.max(PLAYER.radius, Math.min(FIELD.width - PLAYER.radius, p.x));
    p.y = Math.max(PLAYER.radius, Math.min(FIELD.height - PLAYER.radius, p.y));
    // Aim: the pointer when the mouse is live, else the nearest threat.
    if (ctrl.pointerActive) {
      p.aimX = ctrl.ax;
      p.aimY = ctrl.ay;
    } else {
      const target = nearestEnemy(p.x, p.y);
      if (target) { p.aimX = target.x; p.aimY = target.y; }
    }
    if (ctrl.firing && p.fireTimer <= 0) {
      const dx = p.aimX - p.x;
      const dy = p.aimY - p.y;
      const len = Math.hypot(dx, dy) || 1;
      state.bullets.push({
        x: p.x + (dx / len) * (PLAYER.radius + 6),
        y: p.y + (dy / len) * (PLAYER.radius + 6),
        vx: (dx / len) * BULLET.speed,
        vy: (dy / len) * BULLET.speed,
      });
      p.fireTimer = PLAYER.fireCooldown;
      state.stats.shots += 1;
      if (sound) sound.shoot();
    }
  }

  function stepEnemies(dt) {
    const p = state.player;
    for (const e of state.enemies) {
      e.rot += e.spin * dt;
      const dx = p.x - e.x;
      const dy = p.y - e.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (e.kind === 'dart') {
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        // Darts drift gently toward the Keeper as they cross.
        e.vx += (dx / dist) * 26 * dt;
        e.vy += (dy / dist) * 26 * dt;
      } else if (e.kind === 'weaver') {
        e.x += (dx / dist) * e.speed * dt + Math.cos(state.time * e.wobbleSpeed + e.wobble) * 90 * dt;
        e.y += (dy / dist) * e.speed * dt + Math.sin(state.time * e.wobbleSpeed + e.wobble) * 40 * dt;
      } else {
        e.x += (dx / dist) * e.speed * dt;
        e.y += (dy / dist) * e.speed * dt;
      }
      if (e.kind === 'herald') {
        e.burstTimer -= dt;
        if (e.burstTimer <= 0 && state.enemies.length < 14) {
          e.burstTimer = 4;
          const shard = spawnEnemy('shard');
          shard.x = e.x;
          shard.y = e.y + e.radius;
        }
      }
    }
    // Cull darts that flew off the field.
    state.enemies = state.enemies.filter((e) => (
      e.x > -80 && e.x < FIELD.width + 80 && e.y > -80 && e.y < FIELD.height + 80
    ));
  }

  function stepBullets(dt, sound) {
    for (const b of state.bullets) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
    }
    state.bullets = state.bullets.filter((b) => (
      b.x > -20 && b.x < FIELD.width + 20 && b.y > -20 && b.y < FIELD.height + 20
    ));
    // Bullets vs enemies: first hit kills the bullet; a dead enemy may split or drop.
    const dead = [];
    for (const b of state.bullets) {
      for (const e of state.enemies) {
        if (Math.hypot(b.x - e.x, b.y - e.y) < e.radius + BULLET.radius) {
          b.dead = true;
          e.hp -= 1;
          burst(b.x, b.y, '#ffd94d', 4, 120);
          if (e.hp <= 0) dead.push(e);
          break;
        }
      }
    }
    state.bullets = state.bullets.filter((b) => !b.dead);
    if (dead.length > 0) {
      const deadIds = new Set(dead.map((e) => e.id));
      state.enemies = state.enemies.filter((e) => !deadIds.has(e.id));
      for (const e of dead) killEnemy(e, sound);
    }
  }

  function stepEmbers(dt, sound) {
    const p = state.player;
    for (const em of state.embers) {
      em.wobble += dt * 2;
      em.x += em.vx * dt + Math.sin(em.wobble) * 12 * dt;
      em.y += em.vy * dt;
      em.life -= dt;
      // The pickup radius comes from the EMBER tuning table: dropped embers
      // carry no radius of their own, so reading one here would be NaN and
      // no ember could ever be collected.
      if (Math.hypot(em.x - p.x, em.y - p.y) < EMBER.radius + PLAYER.radius + 4) {
        em.taken = true;
        const graze = state.enemies.some((e) => Math.hypot(e.x - em.x, e.y - em.y) < EMBER.grazeRadius);
        const mult = multiplier();
        const gained = Math.round(EMBER.value * mult * (graze ? 2 : 1));
        state.score += gained;
        state.combo += COMBO.perPickup;
        state.bestCombo = Math.max(state.bestCombo, state.combo);
        state.stats.embers += 1;
        if (graze) state.stats.grazes += 1;
        addFloat(em.x, em.y - 12, graze ? `GRAZE +${gained}` : `+${gained}`, graze ? '#7df9ff' : '#ffb020', graze ? 17 : 14);
        burst(em.x, em.y, '#ffb020', 8, 140);
        if (sound) sound.pickup(state.combo);
      }
    }
    state.embers = state.embers.filter((em) => !em.taken && em.life > 0 && em.y < FIELD.height + 20);
  }

  function stepPlayerHits(sound) {
    if (state.player.invuln > 0) return;
    const p = state.player;
    for (const e of state.enemies) {
      if (Math.hypot(e.x - p.x, e.y - p.y) < e.radius + PLAYER.radius - 2) {
        damagePlayer(sound);
        return;
      }
    }
  }

  function stepParticles(dt) {
    for (const pt of state.particles) {
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.96;
      pt.vy *= 0.96;
      pt.life -= dt;
    }
    state.particles = state.particles.filter((pt) => pt.life > 0);
    for (const f of state.floats) {
      f.y -= 34 * dt;
      f.life -= dt;
    }
    state.floats = state.floats.filter((f) => f.life > 0);
    state.shake = Math.max(0, state.shake - dt * 34);
    state.flash = Math.max(0, state.flash - dt * 2.2);
  }

  function step(dt, ctrl, sound) {
    state.time += dt;
    if (state.paused) return;
    if (state.phase === PHASE_TITLE) {
      // Ambient drift: a few embers wander the title screen for life.
      if (state.embers.length < 6 && state.rng.chance(dt * 0.5)) {
        dropEmber(state.rng.range(60, FIELD.width - 60), -10, 1);
      }
      stepParticles(dt);
      return;
    }
    if (state.phase === PHASE_BANNER) {
      state.phaseTime += dt;
      stepParticles(dt);
      if (state.phaseTime >= WAVES.bannerSeconds) {
        state.phase = PHASE_PLAY;
        state.phaseTime = 0;
      }
      return;
    }
    if (state.phase === PHASE_OVER) {
      stepParticles(dt);
      return;
    }
    // PHASE_PLAY
    if (state.spawnQueue.length > 0) {
      state.spawnTimer -= dt;
      if (state.spawnTimer <= 0) {
        spawnEnemy(state.spawnQueue.shift());
        state.spawnTimer = WAVES.spawnInterval * state.rng.range(0.8, 1.2);
      }
    }
    stepPlayer(dt, ctrl, sound);
    stepEnemies(dt);
    stepBullets(dt, sound);
    stepEmbers(dt, sound);
    stepPlayerHits(sound);
    stepParticles(dt);
    // Wave clear: queue empty, field empty, still playing.
    if (state.phase === PHASE_PLAY && state.spawnQueue.length === 0 && state.enemies.length === 0) {
      const bonus = WAVES.clearBonus * state.wave;
      state.score += bonus;
      state.stats.wavesCleared += 1;
      addFloat(FIELD.width / 2, FIELD.height * 0.4, `WAVE ${state.wave} CLEAR  +${bonus}`, '#8dff9e', 22);
      if (sound) sound.wave();
      beginWave(state.wave + 1);
    }
  }

  return {
    state,
    reset,
    startGame,
    step,
    multiplier,
    nearestEnemy,
  };
}
