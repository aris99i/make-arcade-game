// EMBERKEEPER — sound: every effect is synthesized live with WebAudio.
// No audio files are shipped; the game loads nothing over the network.
// The context is created lazily on the first player gesture (browsers demand it)
// and every method is a safe no-op until then, so headless runs stay quiet.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.noiseBuf = null;
  }

  // Call from a click or keypress. Safe to call twice.
  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return;
    this.ctx = new Ctor();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.4;
    this.master.connect(this.ctx.destination);
    const len = Math.floor(this.ctx.sampleRate * 0.4);
    this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  noise(dur, vol, filterFreq) {
    // The buffer only exists after init(); without it there is nothing to play.
    if (!this.ctx || this.muted || !this.noiseBuf) return;
    const t0 = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(t0);
    src.stop(t0 + dur + 0.02);
  }

  // A short golden blip, one per shot.
  shoot() {
    this.tone(880, 0.07, 'square', 0.10, 520);
  }

  // A burst of filtered noise plus a low thump.
  boom() {
    this.noise(0.22, 0.30, 900);
    this.tone(160, 0.18, 'sine', 0.25, 50);
  }

  // A chime that climbs with the combo: risk pays, and you hear it pay.
  pickup(combo) {
    const step = Math.min(combo, 16);
    this.tone(520 + step * 32, 0.12, 'sine', 0.20, 780 + step * 32);
  }

  // Two-note horn when a wave clears.
  wave() {
    this.tone(392, 0.14, 'triangle', 0.22);
    setTimeout(() => this.tone(523, 0.2, 'triangle', 0.22), 130);
  }

  // A harsh low saw when the Keeper is hit.
  hurt() {
    this.tone(220, 0.25, 'sawtooth', 0.25, 70);
    this.noise(0.15, 0.20, 500);
  }

  // Four descending notes for game over.
  over() {
    [392, 330, 262, 196].forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.3, 'triangle', 0.22), i * 170);
    });
  }

  click() {
    this.tone(660, 0.06, 'sine', 0.15);
  }
}

// A bank that stays silent: used by the deterministic screenshot scenes.
export const silentSound = {
  init() {},
  toggleMute() { return true; },
  shoot() {},
  boom() {},
  pickup() {},
  wave() {},
  hurt() {},
  over() {},
  click() {},
};
