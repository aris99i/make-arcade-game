// EMBERKEEPER — shots: the screenshot scenes behind ?shot=start|play|herald|end.
// Each one plays the real rules forward from a fresh world for a fixed number of
// steps, steered by a simple autopilot, so the frame is what a short game really
// looks like — and the same seed always gives the same frame.

import { STEP } from './config.js';
import { PHASE_OVER, PHASE_PLAY } from './world.js';
import { silentSound } from './audio.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 26;
const END_LIMIT_SECONDS = 600;
const HERALD_LIMIT_SECONDS = 300;
const SAMPLE = 1 / 30;

/**
 * The autopilot's control vector: where to move, whether to fire, and at what.
 * Good pilot: chase the nearest ember, keep clear of the nearest shard.
 * Weak pilot: chase embers only, and fire late — it gets caught out, as a
 * hurried player is.
 */
function autopilot(state, good) {
  const p = state.player;
  let mx = 0;
  let my = 0;
  // Seek the nearest ember.
  let ember = null;
  let emberD = Infinity;
  for (const em of state.embers) {
    const d = Math.hypot(em.x - p.x, em.y - p.y);
    if (d < emberD) { emberD = d; ember = em; }
  }
  if (ember) {
    mx += (ember.x - p.x) / (emberD || 1);
    my += (ember.y - p.y) / (emberD || 1);
  }
  // Flee the nearest enemy when it gets close (good pilot only).
  let foe = null;
  let foeD = Infinity;
  for (const e of state.enemies) {
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    if (d < foeD) { foeD = d; foe = e; }
  }
  if (good && foe && foeD < 150) {
    mx += ((p.x - foe.x) / (foeD || 1)) * 1.6;
    my += ((p.y - foe.y) / (foeD || 1)) * 1.6;
  }
  const len = Math.hypot(mx, my) || 1;
  const range = good ? 520 : 200;
  const firing = foe !== null && foeD < range;
  return {
    mx: mx / len, my: my / len,
    firing,
    ax: foe ? foe.x : p.x,
    ay: foe ? foe.y : p.y - 100,
    pointerActive: false,
  };
}

function idleCtrl() {
  return { mx: 0, my: 0, firing: false, ax: 480, ay: 0, pointerActive: false };
}

/**
 * Set `world` to the named scene (start, play, herald or end; any other name is
 * start) and return the screen to draw and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'herald' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, idleCtrl(), silentSound);
    return { screen: 'title', best: 0 };
  }
  world.startGame();
  if (name === 'herald') {
    // Fast-forward with the good pilot until wave 5 fields its Herald, then
    // hold the frame a couple of seconds into the fight.
    for (let i = 0; i < HERALD_LIMIT_SECONDS / STEP; i += 1) {
      const s = world.state;
      const herald = s.enemies.some((e) => e.kind === 'herald');
      if (s.wave === 5 && herald) break;
      if (s.phase === PHASE_OVER) break;
      world.step(STEP, autopilot(s, true), silentSound);
    }
    for (let i = 0; i < 2.5 / STEP; i += 1) {
      world.step(STEP, autopilot(world.state, true), silentSound);
    }
    return { screen: PHASE_PLAY, best: world.state.score };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  const good = name !== 'end';
  if (name === 'play') {
    // Hold the frame mid-wave, with the field busy: wait until wave 2 fields
    // at least five live enemies, then a beat more for bullets and particles.
    for (let i = 0; i < 40 / STEP; i += 1) {
      world.step(STEP, autopilot(world.state, true), silentSound);
      const s = world.state;
      if (s.wave >= 2 && s.enemies.length >= 5) break;
      if (s.phase === PHASE_OVER) break;
    }
    for (let i = 0; i < 1.5 / STEP; i += 1) {
      world.step(STEP, autopilot(world.state, true), silentSound);
    }
    return { screen: world.state.phase === PHASE_OVER ? PHASE_OVER : PHASE_PLAY, best: world.state.score };
  }
  for (let i = 0; i < limit / STEP; i += 1) {
    world.step(STEP, autopilot(world.state, good), silentSound);
    if (world.state.phase === PHASE_OVER) break;
  }
  const over = world.state.phase === PHASE_OVER;
  return { screen: over ? PHASE_OVER : PHASE_PLAY, best: world.state.score };
}
