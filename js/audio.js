/**
 * Zero-dependency Web Audio synthesizer for Glyph Bolometer.
 * Generates ambient desert wind, tactile sensor/node cues, rail conflict alerts,
 * and harmonic chimes for glyph locks and mapped heat sources.
 */
export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.windGain = null;
    this.windFilter = null;
    this.initialized = false;
  }

  unlock() {
    if (this.initialized) {
      if (this.ctx?.state === 'suspended') this.ctx.resume();
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.initialized = true;
    this._setupWindBed();
  }

  _setupWindBed() {
    const bufferSize = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.45;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    this.windFilter = this.ctx.createBiquadFilter();
    this.windFilter.type = 'bandpass';
    this.windFilter.frequency.value = 320;
    this.windFilter.Q.value = 0.9;

    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0;

    noise.connect(this.windFilter);
    this.windFilter.connect(this.windGain);
    this.windGain.connect(this.ctx.destination);
    noise.start();
  }

  updateWind(wind) {
    if (!this.ctx || !this.windGain || !this.windFilter) return;
    const target = this.muted || !wind.enabled
      ? 0
      : Math.min(0.14, wind.gust * (wind.surgeActive ? 0.11 : 0.045));
    const freq = wind.surgeActive ? 540 : 280 + wind.gust * 160;
    this.windGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.25);
    this.windFilter.frequency.setTargetAtTime(freq, this.ctx.currentTime, 0.25);
  }

  _tone(freq, duration = 0.18, type = 'sine', volume = 0.08, delay = 0) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playBandSwitch(bandIndex) {
    const freqs = [392, 493.88, 587.33];
    this._tone(freqs[bandIndex] || 440, 0.14, 'triangle', 0.06);
  }

  playNodeSelect() {
    this._tone(330, 0.09, 'sine', 0.05);
  }

  playChargeAdjust(charge) {
    const freq = 240 + Math.min(1, charge) * 320;
    this._tone(freq, 0.08, 'triangle', 0.045);
  }

  playHeatMapped() {
    this._tone(523.25, 0.36, 'sine', 0.09, 0);
    this._tone(659.25, 0.42, 'sine', 0.08, 0.09);
    this._tone(783.99, 0.55, 'triangle', 0.07, 0.18);
  }

  playGlyphLocked() {
    this._tone(440, 0.28, 'sine', 0.08, 0);
    this._tone(659.25, 0.38, 'triangle', 0.08, 0.08);
    this._tone(880, 0.5, 'sine', 0.07, 0.16);
  }

  playConflict() {
    this._tone(135, 0.22, 'sawtooth', 0.05, 0);
    this._tone(120, 0.25, 'sawtooth', 0.045, 0.1);
  }
}
