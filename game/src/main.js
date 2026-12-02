// EMBERKEEPER — main: the loop, the screens, and the wiring.
// One file, one job: own the canvas, turn input into the world's control vector,
// and run the game. Run it from game/index.html in a desktop browser.
// Screenshots: open ?shot=start|play|herald|end — the scene stages itself and
// holds still for the shot.

import { FIELD } from './config.js';
import { Rng } from './random.js';
import { SoundBank } from './audio.js';
import { Input } from './input.js';
import { createWorld, PHASE_TITLE, PHASE_OVER, PHASE_PLAY } from './world.js';
import { draw } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const rng = new Rng((Date.now() % 2147483647) || 7);
const world = createWorld(rng);
const sound = new SoundBank();
const input = new Input();
input.attach(canvas);

let view = { scale: 1, ox: 0, oy: 0, dpr: 1 };

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = Math.floor(w * dpr);
  canvas.height = Math.floor(h * dpr);
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  const scale = Math.min(w / FIELD.width, h / FIELD.height);
  view = {
    scale,
    ox: (w - FIELD.width * scale) / 2,
    oy: (h - FIELD.height * scale) / 2,
    dpr,
  };
}
window.addEventListener('resize', resize);
resize();

function render() {
  ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
  ctx.fillStyle = '#05060f';
  ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);
  ctx.setTransform(view.dpr * view.scale, 0, 0, view.dpr * view.scale, view.dpr * view.ox, view.dpr * view.oy);
  draw(ctx, world.state, world.multiplier());
}

// Build the control vector the world steps with: keyboard axis, firing, aim.
// The pointer is stored canvas-relative; undo the letterbox to get field space.
function control() {
  const axis = input.axis();
  const p = {
    x: (input.pointer.x - view.ox) / view.scale,
    y: (input.pointer.y - view.oy) / view.scale,
  };
  return {
    mx: axis.x,
    my: axis.y,
    firing: input.firing,
    ax: p.x,
    ay: p.y,
    pointerActive: input.pointer.seen,
  };
}

function startPlaying() {
  sound.init();
  sound.click();
  world.startGame();
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, Math.max(0, (now - last) / 1000));
  last = now;
  const s = world.state;

  if (input.pressed('KeyM')) {
    sound.init();
    sound.toggleMute();
  }
  if (s.phase === PHASE_PLAY || s.phase === 'banner') {
    if (input.pressed('KeyP')) s.paused = !s.paused;
  }
  if (s.phase === PHASE_TITLE && (input.pointer.down || input.pressed('Space') || input.pressed('Enter'))) {
    startPlaying();
  } else if (s.phase === PHASE_OVER && (input.pointer.down || input.pressed('KeyR') || input.pressed('Space') || input.pressed('Enter'))) {
    startPlaying();
  } else if (input.pressed('KeyR') && s.phase === PHASE_PLAY) {
    // Instant restart, mid-run: arcade games never make you wait.
    startPlaying();
  }

  if (!s.paused) world.step(dt, control(), sound);
  render();
  input.endFrame();
  requestAnimationFrame(frame);
}

// A staged scene for screenshots: run the whole scene synchronously, draw it
// once, and hold still. Headless Chrome's --screenshot then captures it.
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  const staged = stageShot(shot, world);
  world.state.best = staged.best;
  render();
  // A resize (for example a metrics override from the screenshot driver)
  // resets the canvas bitmap, so repaint after one: the staged frame must be
  // the pixels on screen whenever the shot is taken, not just at load.
  window.addEventListener('resize', render);
  setTimeout(render, 600);
  window.__emberkeeperShot = staged.screen;
  document.title = `EMBERKEEPER — shot ${staged.screen}`;
} else {
  requestAnimationFrame(frame);
}

// A handle for play-testing from the console.
window.__emberkeeper = { world, sound, input };
