/**
 * Pure Web Audio API Vehicle Horn & Rev Sound Synthesizer (zero external audio files!)
 * Supports bicycle bell, e-scooter beep, motorcycle horn, sporty car horn, and Rolls-Royce dual-chord luxury horn!
 */
export class VehicleAudio {
  constructor() {
    this.ctx = null;
  }

  _ensureCtx() {
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return this.ctx;
    } catch {
      return null;
    }
  }

  playHorn(hornType = 'car') {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      if (hornType === 'bell') {
        // Classic bicycle "Ding-Ding!" bell
        for (let i = 0; i < 2; i++) {
          const t0 = now + i * 0.16;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(2180, t0);
          gain.gain.setValueAtTime(0.001, t0);
          gain.gain.linearRampToValueAtTime(0.11, t0 + 0.01);
          gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.34);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(t0);
          osc.stop(t0 + 0.36);
        }
      } else if (hornType === 'beep') {
        // Cute E-Scooter "Di-Di!"
        for (let i = 0; i < 2; i++) {
          const t0 = now + i * 0.15;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'square';
          osc.frequency.setValueAtTime(980, t0);
          gain.gain.setValueAtTime(0.001, t0);
          gain.gain.linearRampToValueAtTime(0.045, t0 + 0.015);
          gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.11);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(t0);
          osc.stop(t0 + 0.12);
        }
      } else if (hornType === 'luxury') {
        // Rolls-Royce dignified deep dual-tone F/A major chord horn!
        for (const freq of [349.2, 440.0]) {
          const osc = ctx.createOscillator();
          const filter = ctx.createBiquadFilter();
          const gain = ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(freq, now);
          filter.type = 'lowpass';
          filter.frequency.value = 1100;
          gain.gain.setValueAtTime(0.001, now);
          gain.gain.linearRampToValueAtTime(0.065, now + 0.04);
          gain.gain.setValueAtTime(0.06, now + 0.36);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.52);
          osc.connect(filter);
          filter.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.54);
        }
      } else {
        // Sporty dual-tone car/supercar/moto horn
        const freqs = hornType === 'sport' ? [466, 587] : hornType === 'moto' ? [520, 660] : [415, 523];
        for (const freq of freqs) {
          const osc = ctx.createOscillator();
          const filter = ctx.createBiquadFilter();
          const gain = ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(freq, now);
          filter.type = 'lowpass';
          filter.frequency.value = 1500;
          gain.gain.setValueAtTime(0.001, now);
          gain.gain.linearRampToValueAtTime(0.055, now + 0.025);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
          osc.connect(filter);
          filter.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.38);
        }
      }
    } catch {
      // Ignore WebAudio restrictions
    }
  }
}
