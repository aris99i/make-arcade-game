// EMBERKEEPER — input: keyboard plus mouse, kept as plain state.
// The world reads this each step; main.js turns it into the control vector.
// Pointer coordinates are stored in canvas CSS pixels; main.js converts them
// to field space (960x600) using the view scale and offsets.

export class Input {
  constructor() {
    this.keys = new Set();
    this.justPressed = new Set();
    this.pointer = { x: 480, y: 300, down: false, seen: false };
    this._onKeyDown = (e) => {
      if (e.repeat) return;
      this.keys.add(e.code);
      this.justPressed.add(e.code);
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    };
    this._onKeyUp = (e) => this.keys.delete(e.code);
    this._onBlur = () => {
      this.keys.clear();
      this.pointer.down = false;
    };
  }

  attach(target) {
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);
    target.addEventListener('pointermove', (e) => {
      const r = target.getBoundingClientRect();
      this.pointer.x = e.clientX - r.left;
      this.pointer.y = e.clientY - r.top;
      this.pointer.seen = true;
    });
    target.addEventListener('pointerdown', (e) => {
      const r = target.getBoundingClientRect();
      this.pointer.x = e.clientX - r.left;
      this.pointer.y = e.clientY - r.top;
      this.pointer.down = true;
      this.pointer.seen = true;
    });
    target.addEventListener('pointerup', () => { this.pointer.down = false; });
    // A touch interrupted by the OS (call, notification) must release the
    // trigger just like a normal pointerup, or the Keeper keeps firing.
    target.addEventListener('pointercancel', () => { this.pointer.down = false; });
    target.addEventListener('pointerleave', () => { this.pointer.down = false; });
    target.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  // -1/0/1 on each axis from WASD or the arrow keys.
  axis() {
    let x = 0;
    let y = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) x -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) x += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) y -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) y += 1;
    return { x, y };
  }

  get firing() {
    return this.pointer.down || this.keys.has('Space');
  }

  // Edge-triggered keys: true once per physical press, cleared each frame.
  pressed(code) {
    return this.justPressed.has(code);
  }

  endFrame() {
    this.justPressed.clear();
  }
}
