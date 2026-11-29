// Tumbleworks — audio.js
// Synthesized sound effects with plain WebAudio oscillators and noise.
// No audio files, no network: every sound is built at run time.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.master = null;
  }

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.25;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return true;
  }

  toggle() {
    this.enabled = !this.enabled;
    return this.enabled;
  }

  blip(freq, dur, type, vol) {
    if (!this.enabled || !this.ensure()) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * 0.5), t + dur);
    g.gain.setValueAtTime(vol || 0.5, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g);
    g.connect(this.master);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  thud(strength) {
    const v = Math.min(1, strength / 18);
    if (v < 0.08) return;
    this.blip(90 + v * 40, 0.12, 'triangle', v * 0.7);
  }

  pop() {
    this.blip(520, 0.09, 'square', 0.35);
    this.blip(880, 0.12, 'sine', 0.25);
  }

  boom() {
    if (!this.enabled || !this.ensure()) return;
    const t = this.ctx.currentTime;
    const dur = 0.5;
    const buffer = this.ctx.createBuffer(1, this.ctx.sampleRate * dur, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.9, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 700;
    src.connect(f);
    f.connect(g);
    g.connect(this.master);
    src.start(t);
    this.blip(60, 0.4, 'sine', 0.8);
  }

  chime() {
    this.blip(660, 0.15, 'sine', 0.4);
    setTimeout(() => this.blip(880, 0.2, 'sine', 0.4), 110);
    setTimeout(() => this.blip(1320, 0.3, 'sine', 0.35), 220);
  }

  launch() {
    this.blip(180, 0.35, 'sawtooth', 0.3);
    setTimeout(() => this.blip(360, 0.3, 'sawtooth', 0.25), 120);
  }
}
