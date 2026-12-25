// Festive Web Audio Synthesizer — Sound Effects + Silky-Smooth Christmas Background Music
// Uses hardware-clock lookahead scheduling (zero 3D frame jitter), warm reverb bus,
// and automatic background pause/suspend when minimized or locked on mobile.

// Smooth Legato Christmas Medley ("Silent Night" + "We Wish You a Merry Christmas")
const CHRISTMAS_MELODY = [
  // Silent Night (gentle 3/4 phrasing in C major)
  { f: 392.00, d: 0.96, b: 130.81, c: 261.63 }, // G4 (C maj)
  { f: 440.00, d: 0.32, b: 0,      c: 0 },      // A4
  { f: 392.00, d: 0.64, b: 0,      c: 0 },      // G4
  { f: 329.63, d: 1.50, b: 130.81, c: 196.00 }, // E4
  { f: 392.00, d: 0.96, b: 130.81, c: 261.63 }, // G4
  { f: 440.00, d: 0.32, b: 0,      c: 0 },      // A4
  { f: 392.00, d: 0.64, b: 0,      c: 0 },      // G4
  { f: 329.63, d: 1.50, b: 130.81, c: 196.00 }, // E4
  { f: 587.33, d: 1.05, b: 196.00, c: 293.66 }, // D5 (G7)
  { f: 587.33, d: 0.52, b: 0,      c: 0 },      // D5
  { f: 493.88, d: 1.45, b: 196.00, c: 246.94 }, // B4
  { f: 523.25, d: 1.05, b: 130.81, c: 261.63 }, // C5 (C maj)
  { f: 523.25, d: 0.52, b: 0,      c: 0 },      // C5
  { f: 392.00, d: 1.60, b: 130.81, c: 196.00 }, // G4

  // Gentle Warm Phrase 2 ("We Wish You a Merry Christmas" — smooth music-box cadence)
  { f: 392.00, d: 0.56, b: 196.00, c: 246.94 }, // G4
  { f: 523.25, d: 0.56, b: 130.81, c: 261.63 }, // C5
  { f: 523.25, d: 0.28, b: 0,      c: 0 },      // C5
  { f: 587.33, d: 0.28, b: 0,      c: 0 },      // D5
  { f: 523.25, d: 0.28, b: 0,      c: 0 },      // C5
  { f: 493.88, d: 0.28, b: 0,      c: 0 },      // B4
  { f: 440.00, d: 0.56, b: 174.61, c: 261.63 }, // A4 (F maj)
  { f: 440.00, d: 0.56, b: 0,      c: 0 },      // A4
  { f: 440.00, d: 0.56, b: 146.83, c: 220.00 }, // A4 (Dm)
  { f: 587.33, d: 0.56, b: 196.00, c: 293.66 }, // D5 (G maj)
  { f: 587.33, d: 0.28, b: 0,      c: 0 },      // D5
  { f: 659.25, d: 0.28, b: 0,      c: 0 },      // E5
  { f: 587.33, d: 0.28, b: 0,      c: 0 },      // D5
  { f: 523.25, d: 0.28, b: 0,      c: 0 },      // C5
  { f: 493.88, d: 0.56, b: 196.00, c: 246.94 }, // B4
  { f: 392.00, d: 0.56, b: 196.00, c: 0 },      // G4
  { f: 392.00, d: 0.56, b: 0,      c: 0 },      // G4
  { f: 659.25, d: 0.56, b: 130.81, c: 261.63 }, // E5 (C maj)
  { f: 659.25, d: 0.28, b: 0,      c: 0 },      // E5
  { f: 698.46, d: 0.28, b: 0,      c: 0 },      // F5
  { f: 659.25, d: 0.28, b: 0,      c: 0 },      // E5
  { f: 587.33, d: 0.28, b: 0,      c: 0 },      // D5
  { f: 523.25, d: 0.62, b: 174.61, c: 261.63 }, // C5 (F maj)
  { f: 440.00, d: 0.62, b: 0,      c: 0 },      // A4
  { f: 392.00, d: 0.30, b: 196.00, c: 246.94 }, // G4
  { f: 392.00, d: 0.30, b: 0,      c: 0 },      // G4
  { f: 440.00, d: 0.56, b: 174.61, c: 261.63 }, // A4
  { f: 587.33, d: 0.56, b: 196.00, c: 293.66 }, // D5
  { f: 493.88, d: 0.56, b: 196.00, c: 246.94 }, // B4
  { f: 523.25, d: 1.85, b: 130.81, c: 261.63 }, // C5 (warm resolving cadence)
];

class FestiveAudio {
  constructor() {
    this.ctx = null;
    this.musicBus = null;
    this.recordDest = null;
    this.sfxEnabled = true;
    this.musicEnabled = true;
    this.musicPlaying = false;
    this.schedulerInterval = null;
    this.nextNoteTime = 0;
    this.noteIndex = 0;
    this.pausedByBackground = false;

    this.bindLifecycleHandlers();
  }

  bindLifecycleHandlers() {
    if (typeof document === 'undefined' || typeof window === 'undefined') return;

    const pauseNow = () => this.pauseForBackground();
    const resumeNow = () => this.resumeFromBackground();

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) pauseNow();
      else resumeNow();
    });

    window.addEventListener('pagehide', pauseNow);
    document.addEventListener('freeze', pauseNow);
    window.addEventListener('pageshow', () => {
      if (!document.hidden) resumeNow();
    });
    document.addEventListener('resume', () => {
      if (!document.hidden) resumeNow();
    });
  }

  createWarmReverbBuffer(ctx, seconds = 2.1, decay = 2.6) {
    const rate = ctx.sampleRate;
    const length = Math.floor(rate * seconds);
    const buffer = ctx.createBuffer(2, length, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        const env = Math.pow(1 - i / length, decay);
        data[i] = (Math.random() * 2 - 1) * env;
      }
    }
    return buffer;
  }

  initMusicBus(ctx) {
    if (this.musicBus) return this.musicBus;

    const masterGain = ctx.createGain();
    masterGain.gain.value = 0.85;

    const warmthFilter = ctx.createBiquadFilter();
    warmthFilter.type = 'lowpass';
    warmthFilter.frequency.value = 2400;
    warmthFilter.Q.value = 0.6;

    const dryGain = ctx.createGain();
    dryGain.gain.value = 0.72;

    const wetGain = ctx.createGain();
    wetGain.gain.value = 0.36;

    const convolver = ctx.createConvolver();
    convolver.buffer = this.createWarmReverbBuffer(ctx, 2.0, 2.8);

    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -14;
    limiter.knee.value = 20;
    limiter.ratio.value = 4;

    masterGain.connect(warmthFilter);
    warmthFilter.connect(dryGain);
    warmthFilter.connect(convolver);
    convolver.connect(wetGain);

    dryGain.connect(limiter);
    wetGain.connect(limiter);
    limiter.connect(ctx.destination);
    this.musicLimiter = limiter;

    this.musicBus = masterGain;
    return masterGain;
  }

  // Exposes a live MediaStream of the Christmas music for Admin 9:16 Finale Video recording!
  getRecordingStream() {
    const ctx = this.ensureContext();
    if (!ctx || typeof ctx.createMediaStreamDestination !== 'function') return null;
    this.initMusicBus(ctx);
    if (!this.recordDest) {
      this.recordDest = ctx.createMediaStreamDestination();
      this.musicLimiter.connect(this.recordDest);
    }
    if (!this.musicPlaying) {
      this.musicEnabled = true;
      this.unlockAndStartMusic();
    }
    return this.recordDest.stream;
  }

  pauseForBackground() {
    this.stopScheduler();
    if (this.musicPlaying) {
      this.pausedByBackground = true;
      this.musicPlaying = false;
    }
    if (this.ctx && this.musicBus) {
      const now = this.ctx.currentTime;
      this.musicBus.gain.cancelScheduledValues(now);
      this.musicBus.gain.setTargetAtTime(0.0001, now, 0.04);
    }
    if (this.ctx && this.ctx.state === 'running') {
      setTimeout(() => {
        if (document.hidden && this.ctx && this.ctx.state === 'running') {
          this.ctx.suspend().catch(() => {});
        }
      }, 90);
    }
  }

  resumeFromBackground() {
    if (document.hidden) return;
    if (this.ctx && this.ctx.state === 'suspended' && (this.musicEnabled || this.sfxEnabled)) {
      this.ctx.resume().catch(() => {});
    }
    if (this.pausedByBackground && this.musicEnabled) {
      this.pausedByBackground = false;
      this.unlockAndStartMusic();
    }
  }

  ensureContext() {
    if (typeof document !== 'undefined' && document.hidden) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  stopScheduler() {
    if (this.schedulerInterval) {
      clearInterval(this.schedulerInterval);
      this.schedulerInterval = null;
    }
  }

  unlockAndStartMusic() {
    if (!this.musicEnabled || this.musicPlaying) return;
    if (typeof document !== 'undefined' && document.hidden) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const bus = this.initMusicBus(ctx);
    const now = ctx.currentTime;
    bus.gain.cancelScheduledValues(now);
    bus.gain.setValueAtTime(Math.max(0.0001, bus.gain.value), now);
    bus.gain.setTargetAtTime(0.85, now, 0.22);

    this.musicPlaying = true;
    this.nextNoteTime = now + 0.08;

    this.stopScheduler();
    this.runLookaheadScheduler();
    this.schedulerInterval = setInterval(() => this.runLookaheadScheduler(), 100);
  }

  runLookaheadScheduler() {
    if (!this.musicEnabled || !this.musicPlaying) return;
    if (typeof document !== 'undefined' && document.hidden) {
      this.pauseForBackground();
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const lookaheadSec = 0.42;
    if (this.nextNoteTime < ctx.currentTime - 0.1) {
      this.nextNoteTime = ctx.currentTime + 0.06;
    }

    while (this.nextNoteTime < ctx.currentTime + lookaheadSec) {
      const note = CHRISTMAS_MELODY[this.noteIndex];
      this.scheduleSingleNote(ctx, note, this.nextNoteTime);
      this.nextNoteTime += note.d;
      this.noteIndex = (this.noteIndex + 1) % CHRISTMAS_MELODY.length;
    }
  }

  scheduleSingleNote(ctx, note, startTime) {
    const bus = this.initMusicBus(ctx);

    const sustain = Math.max(0.75, note.d * 1.9);
    this.playBellVoice(ctx, bus, note.f, startTime, sustain, 0.044);
    this.playBellVoice(ctx, bus, note.f * 2, startTime, sustain * 0.55, 0.011);

    if (note.b > 0) {
      const padDur = Math.min(2.8, note.d * 2.6 + 0.8);
      this.playPadVoice(ctx, bus, note.b, startTime, padDur, 0.032);
      if (note.c > 0) {
        this.playPadVoice(ctx, bus, note.c, startTime, padDur * 0.92, 0.018);
      }
    }
  }

  playBellVoice(ctx, dest, freq, startTime, duration, peakGain) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.045);
    gain.gain.exponentialRampToValueAtTime(peakGain * 0.45, startTime + duration * 0.4);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.05);
  }

  playPadVoice(ctx, dest, freq, startTime, duration, peakGain) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.24);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.06);
  }

  toggleMusic() {
    this.musicEnabled = !this.musicEnabled;
    this.pausedByBackground = false;
    if (this.musicEnabled) {
      this.musicPlaying = false;
      this.unlockAndStartMusic();
    } else {
      this.musicPlaying = false;
      this.stopScheduler();
      if (this.ctx && this.musicBus) {
        const now = this.ctx.currentTime;
        this.musicBus.gain.cancelScheduledValues(now);
        this.musicBus.gain.setTargetAtTime(0.0001, now, 0.06);
      }
    }
    return this.musicEnabled;
  }

  toggle() {
    const next = !this.sfxEnabled;
    this.sfxEnabled = next;
    if (!next && this.musicEnabled) {
      this.toggleMusic();
    } else if (next && !this.musicEnabled) {
      this.toggleMusic();
    }
    return next;
  }

  playTone(freq, startOffset, duration, type = 'sine', gainVal = 0.075) {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playHangSuccess() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.playTone(n, i * 0.075, 0.5, 'triangle', 0.07);
      this.playTone(n * 2, i * 0.075 + 0.02, 0.3, 'sine', 0.025);
    });
  }

  playInspectChime() {
    this.playTone(880, 0, 0.3, 'sine', 0.045);
    this.playTone(1318.5, 0.06, 0.36, 'triangle', 0.038);
  }

  playGiftLocked() {
    this.playTone(260, 0, 0.12, 'triangle', 0.055);
    this.playTone(210, 0.09, 0.16, 'triangle', 0.045);
  }

  playGiftOpen() {
    const melody = [
      { f: 523.25, t: 0.0, d: 0.25 },
      { f: 659.25, t: 0.1, d: 0.25 },
      { f: 783.99, t: 0.2, d: 0.25 },
      { f: 1046.5, t: 0.32, d: 0.65 },
      { f: 1318.51, t: 0.5, d: 0.8 },
    ];
    melody.forEach((m) => {
      this.playTone(m.f, m.t, m.d, 'triangle', 0.075);
    });
  }

  playShutter() {
    this.playTone(1150, 0, 0.045, 'square', 0.025);
    this.playTone(680, 0.05, 0.07, 'sine', 0.03);
  }
}

export const festiveAudio = new FestiveAudio();
