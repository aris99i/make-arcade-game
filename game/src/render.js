// EMBERKEEPER — render: everything the eye sees, drawn on one canvas.
// One file, one job: background, entities, particles, HUD and screens.
// It reads state only; it never changes it. All art is drawn code — no images.

import { FIELD, PLAYER, EMBER, COLORS } from './config.js';
import { PHASE_TITLE, PHASE_BANNER, PHASE_PLAY, PHASE_OVER } from './world.js';

function polygon(ctx, x, y, radius, sides, rot) {
  ctx.beginPath();
  for (let i = 0; i < sides; i += 1) {
    const a = rot + (i / sides) * Math.PI * 2;
    const px = x + Math.cos(a) * radius;
    const py = y + Math.sin(a) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function flame(ctx, x, y, r, time) {
  // A teardrop flame: the lives icon and the Keeper share one shape.
  const flick = 1 + Math.sin(time * 9 + x) * 0.08;
  ctx.beginPath();
  ctx.moveTo(x, y - r * 1.25 * flick);
  ctx.bezierCurveTo(x + r * 0.95, y - r * 0.25, x + r * 0.7, y + r * 0.85, x, y + r * 0.85);
  ctx.bezierCurveTo(x - r * 0.7, y + r * 0.85, x - r * 0.95, y - r * 0.25, x, y - r * 1.25 * flick);
  ctx.closePath();
}

function drawBackground(ctx, state) {
  const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  g.addColorStop(0, COLORS.backgroundTop);
  g.addColorStop(1, COLORS.backgroundBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  // Two slow nebula blooms drifting with time.
  for (const [cx, cy, r, color] of [
    [FIELD.width * 0.22 + Math.sin(state.time * 0.05) * 30, FIELD.height * 0.3, 260, 'rgba(120, 70, 220, 0.16)'],
    [FIELD.width * 0.8 + Math.cos(state.time * 0.04) * 30, FIELD.height * 0.68, 300, 'rgba(40, 140, 220, 0.13)'],
  ]) {
    const rg = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    rg.addColorStop(0, color);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  }
  // Twinkling stars.
  for (const s of state.stars) {
    const a = 0.35 + 0.45 * (0.5 + 0.5 * Math.sin(state.time * s.speed + s.phase));
    ctx.globalAlpha = a;
    ctx.fillStyle = '#dfe6ff';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawEmbers(ctx, state) {
  for (const em of state.embers) {
    const blink = em.life < 2 ? (Math.sin(state.time * 12) > 0 ? 1 : 0.35) : 1;
    ctx.globalAlpha = blink;
    ctx.shadowColor = COLORS.ember;
    ctx.shadowBlur = 16;
    ctx.fillStyle = COLORS.ember;
    ctx.beginPath();
    ctx.arc(em.x, em.y, EMBER.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(em.x, em.y, EMBER.radius * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

const ENEMY_FILL = {
  shard: COLORS.shard, dart: COLORS.dart, weaver: COLORS.weaver,
  splitter: COLORS.splitter, mini: COLORS.mini, herald: COLORS.herald,
};

function drawEnemies(ctx, state) {
  for (const e of state.enemies) {
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.shadowColor = ENEMY_FILL[e.kind];
    ctx.shadowBlur = 14;
    ctx.fillStyle = ENEMY_FILL[e.kind];
    if (e.kind === 'herald') {
      // A ringed elite: outer gear, dark core, health arc on top.
      polygon(ctx, 0, 0, e.radius, 8, e.rot * 0.5);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#2a0710';
      ctx.beginPath();
      ctx.arc(0, 0, e.radius * 0.55, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd7de';
      ctx.beginPath();
      ctx.arc(0, 0, e.radius * 0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffd7de';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, e.radius + 6, -Math.PI / 2, -Math.PI / 2 + (e.hp / e.maxHp) * Math.PI * 2);
      ctx.stroke();
    } else {
      polygon(ctx, 0, 0, e.radius, e.sides, e.rot);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath();
      ctx.arc(0, 0, e.radius * 0.3, 0, Math.PI * 2);
      ctx.fill();
      if (e.maxHp > 1) {
        // Pips for two-hit enemies, so the player reads their toughness.
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 11px "Trebuchet MS", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(e.hp), 0, 1);
      }
    }
    ctx.restore();
  }
}

function drawBullets(ctx, state) {
  ctx.strokeStyle = COLORS.bullet;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.shadowColor = COLORS.bullet;
  ctx.shadowBlur = 8;
  for (const b of state.bullets) {
    ctx.beginPath();
    ctx.moveTo(b.x - b.vx * 0.02, b.y - b.vy * 0.02);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  ctx.shadowBlur = 0;
}

function drawPlayer(ctx, state) {
  const p = state.player;
  // Trail embers: the Keeper sheds light as it moves.
  if (state.time % 0.05 < 0.02) {
    state.particles.push({
      x: p.x, y: p.y, vx: 0, vy: 0, life: 0.25, maxLife: 0.25, size: 3, color: COLORS.playerMid,
    });
  }
  const blink = p.invuln > 0 && Math.sin(state.time * 24) > 0;
  ctx.save();
  if (blink) ctx.globalAlpha = 0.35;
  ctx.shadowColor = COLORS.playerGlow;
  ctx.shadowBlur = 26;
  ctx.fillStyle = COLORS.playerMid;
  ctx.beginPath();
  ctx.arc(p.x, p.y, PLAYER.radius + Math.sin(state.time * 6) * 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.playerCore;
  ctx.beginPath();
  ctx.arc(p.x, p.y, PLAYER.radius * 0.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Aim tick: a short line toward where shots go, so firing feels deliberate.
  const dx = p.aimX - p.x;
  const dy = p.aimY - p.y;
  const len = Math.hypot(dx, dy) || 1;
  ctx.strokeStyle = 'rgba(255, 217, 77, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(p.x + (dx / len) * (PLAYER.radius + 4), p.y + (dy / len) * (PLAYER.radius + 4));
  ctx.lineTo(p.x + (dx / len) * (PLAYER.radius + 16), p.y + (dy / len) * (PLAYER.radius + 16));
  ctx.stroke();
}

function drawParticles(ctx, state) {
  for (const pt of state.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawFloats(ctx, state) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const f of state.floats) {
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
    ctx.font = `bold ${f.size}px "Trebuchet MS", system-ui, sans-serif`;
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx, state, mult) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  // Score, dead centre at the top — the first thing the eye finds.
  ctx.fillStyle = COLORS.dim;
  ctx.font = 'bold 12px "Trebuchet MS", system-ui, sans-serif';
  ctx.fillText('S C O R E', FIELD.width / 2, 24);
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 34px "Trebuchet MS", system-ui, sans-serif';
  ctx.fillText(String(state.score).padStart(6, '0'), FIELD.width / 2, 56);
  // Combo sits under the score, so risk-taking reads at a glance.
  if (state.combo >= 3) {
    ctx.fillStyle = '#7df9ff';
    ctx.font = 'bold 15px "Trebuchet MS", system-ui, sans-serif';
    ctx.fillText(`COMBO x${mult.toFixed(1)}  (${state.combo})`, FIELD.width / 2, 78);
  }
  // Lives, top-left corner, as flames.
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.dim;
  ctx.font = 'bold 12px "Trebuchet MS", system-ui, sans-serif';
  ctx.fillText('L I V E S', 18, 24);
  for (let i = 0; i < state.lives; i += 1) {
    ctx.fillStyle = COLORS.playerMid;
    ctx.save();
    ctx.translate(30 + i * 26, 44);
    flame(ctx, 0, 0, 9, state.time + i);
    ctx.fill();
    ctx.restore();
  }
  // Wave, top-right corner.
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.dim;
  ctx.font = 'bold 12px "Trebuchet MS", system-ui, sans-serif';
  ctx.fillText('W A V E', FIELD.width - 18, 24);
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 28px "Trebuchet MS", system-ui, sans-serif';
  ctx.fillText(String(state.wave).padStart(2, '0'), FIELD.width - 18, 54);
  // Hint line along the bottom, small and out of the action's way.
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(154, 148, 199, 0.75)';
  ctx.font = '13px "Trebuchet MS", system-ui, sans-serif';
  ctx.fillText('Move: mouse or WASD  ·  Hold click / Space to fire  ·  P pause  ·  M mute', FIELD.width / 2, FIELD.height - 12);
}

function drawBanner(ctx, state) {
  const pop = 1 + Math.max(0, 0.25 - state.phaseTime) * 1.2;
  ctx.save();
  ctx.translate(FIELD.width / 2, FIELD.height * 0.42);
  ctx.scale(pop, pop);
  ctx.textAlign = 'center';
  ctx.shadowColor = COLORS.playerGlow;
  ctx.shadowBlur = 30;
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 64px "Trebuchet MS", system-ui, sans-serif';
  ctx.fillText(`WAVE ${state.wave}`, 0, 0);
  ctx.restore();
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.dim;
  ctx.font = 'bold 16px "Trebuchet MS", system-ui, sans-serif';
  const herald = state.wave % 5 === 0;
  ctx.fillText(herald ? 'Something big is coming…' : 'GET READY', FIELD.width / 2, FIELD.height * 0.42 + 44);
}

function drawTitle(ctx, state) {
  ctx.textAlign = 'center';
  const cx = FIELD.width / 2;
  const grad = ctx.createLinearGradient(cx - 260, 0, cx + 260, 0);
  grad.addColorStop(0, '#ffc53d');
  grad.addColorStop(0.5, '#fff6c9');
  grad.addColorStop(1, '#ff7a1a');
  ctx.fillStyle = grad;
  ctx.shadowColor = COLORS.playerGlow;
  ctx.shadowBlur = 34;
  ctx.font = 'bold 76px "Trebuchet MS", system-ui, sans-serif';
  ctx.fillText('EMBERKEEPER', cx, 168);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.text;
  ctx.font = '20px "Trebuchet MS", system-ui, sans-serif';
  ctx.fillText('Keep the last light burning.', cx, 208);
  ctx.fillStyle = COLORS.dim;
  ctx.font = '15px "Trebuchet MS", system-ui, sans-serif';
  ctx.fillText('Catch the falling embers. Blast the gloomshards. Graze danger for double points.', cx, 252);
  ctx.fillText('Every wave comes faster — and every fifth wave brings a Herald.', cx, 276);
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 15px "Trebuchet MS", system-ui, sans-serif';
  ctx.fillText('Move: mouse or WASD   ·   Fire: hold click or Space', cx, 330);
  if (state.best > 0) {
    ctx.fillStyle = COLORS.dim;
    ctx.font = '15px "Trebuchet MS", system-ui, sans-serif';
    ctx.fillText(`Best score: ${state.best}`, cx, 364);
  }
  const pulse = 0.65 + 0.35 * Math.sin(state.time * 4);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = COLORS.playerMid;
  ctx.font = 'bold 24px "Trebuchet MS", system-ui, sans-serif';
  ctx.fillText('— CLICK TO START —', cx, 430);
  ctx.globalAlpha = 1;
}

function drawOver(ctx, state) {
  ctx.fillStyle = 'rgba(6, 6, 18, 0.74)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  const cx = FIELD.width / 2;
  ctx.textAlign = 'center';
  ctx.shadowColor = COLORS.danger;
  ctx.shadowBlur = 28;
  ctx.fillStyle = '#ff8fa3';
  ctx.font = 'bold 62px "Trebuchet MS", system-ui, sans-serif';
  ctx.fillText('GAME OVER', cx, 150);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.dim;
  ctx.font = 'bold 14px "Trebuchet MS", system-ui, sans-serif';
  ctx.fillText('F I N A L   S C O R E', cx, 196);
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 52px "Trebuchet MS", system-ui, sans-serif';
  ctx.fillText(String(state.score), cx, 252);
  ctx.fillStyle = COLORS.dim;
  ctx.font = '17px "Trebuchet MS", system-ui, sans-serif';
  ctx.fillText(`Waves cleared: ${state.stats.wavesCleared}    ·    Best combo: x${(1 + Math.min(state.bestCombo, 20) * 0.1).toFixed(1)} (${state.bestCombo})`, cx, 300);
  ctx.fillText(`Embers gathered: ${state.stats.embers}    ·    Grazes: ${state.stats.grazes}    ·    Shards blasted: ${state.stats.kills}`, cx, 328);
  if (state.score >= state.best && state.score > 0) {
    ctx.fillStyle = '#8dff9e';
    ctx.font = 'bold 18px "Trebuchet MS", system-ui, sans-serif';
    ctx.fillText('★ NEW BEST SCORE ★', cx, 372);
  }
  const pulse = 0.65 + 0.35 * Math.sin(state.time * 4);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = COLORS.playerMid;
  ctx.font = 'bold 22px "Trebuchet MS", system-ui, sans-serif';
  ctx.fillText('R OR CLICK — PLAY AGAIN', cx, 432);
  ctx.globalAlpha = 1;
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(6, 6, 18, 0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 44px "Trebuchet MS", system-ui, sans-serif';
  ctx.fillText('PAUSED', FIELD.width / 2, FIELD.height / 2 - 8);
  ctx.fillStyle = COLORS.dim;
  ctx.font = '16px "Trebuchet MS", system-ui, sans-serif';
  ctx.fillText('Press P to keep playing', FIELD.width / 2, FIELD.height / 2 + 30);
}

// The one entry point main.js calls each frame. `mult` is the combo multiplier.
export function draw(ctx, state, mult) {
  ctx.save();
  if (state.shake > 0.3) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  }
  drawBackground(ctx, state);
  drawEmbers(ctx, state);
  drawEnemies(ctx, state);
  drawBullets(ctx, state);
  if (state.phase !== PHASE_TITLE) drawPlayer(ctx, state);
  drawParticles(ctx, state);
  drawFloats(ctx, state);
  if (state.phase === PHASE_PLAY || state.phase === PHASE_BANNER) drawHud(ctx, state, mult);
  if (state.phase === PHASE_BANNER) drawBanner(ctx, state);
  if (state.phase === PHASE_TITLE) drawTitle(ctx, state);
  if (state.phase === PHASE_OVER) drawOver(ctx, state);
  if (state.paused) drawPaused(ctx);
  // A red edge-flash on damage, so every death has a visible reason.
  if (state.flash > 0) {
    ctx.fillStyle = `rgba(255, 60, 80, ${state.flash * 0.16})`;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }
  ctx.restore();
}
