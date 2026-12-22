// Festive Web Audio Synthesizer — Sound Effects + Peaceful Instrumental Christmas Background Music
// Automatically pauses & suspends AudioContext whenever the phone browser is minimized, backgrounded, or locked!

// Soft Music-Box / Celesta Christmas Medley ("Silent Night" + "We Wish You a Merry Christmas")
const CHRISTMAS_MELODY = [
  // Silent Night (gentle 3/4 phrasing in C major)
  { f: 392.00, d: 0.9, b: 196.00 }, // G4
  { f: 440.00, d: 0.3, b: 0 },      // A4
  { f: 392.00, d: 0.6, b: 0 },      // G4
  { f: 329.63, d: 1.4, b: 130.81 }, // E4
  { f: 392.00, d: 0.9, b: 196.00 }, // G4
  { f: 440.00, d: 0.3, b: 0 },      // A4
  { f: 392.00, d: 0.6, b: 0 },      // G4
  { f: 329.63, d: 1.4, b: 130.81 }, // E4
  { f: 587.33, d: 1.0, b: 196.00 }, // D5
  { f: 587.33, d: 0.5, b: 0 },      // D5
  { f: 493.88, d: 1.3, b: 196.00 }, // B4
  { f: 523.25, d: 1.0, b: 130.81 }, // C5
  { f: 523.25, d: 0.5, b: 0 },      // C5
  { f: 392.00, d: 1.4, b: 130.81 }, // G4

  // Gentle Warm Phrase 2 (We Wish You a Merry Christmas — soft music-box cadence)
  { f: 392.00, d: 0.55, b: 196.00 }, // G4
  { f: 523.25, d: 0.55, b: 130.81 }, // C5
  { f: 523.25, d: 0.28, b: 0 },      // C5
  { f: 587.33, d: 0.28, b: 0 },      // D5
  { f: 523.25, d: 0.28, b: 0 },      // C5
  { f: 493.88, d: 0.28, b: 0 },      // B4
  { f: 440.00, d: 0.55, b: 174.61 }, // A4
  { f: 440.00, d: 0.55, b: 0 },      // A4
  { f: 440.00, d: 0.55, b: 146.83 }, // A4
  { f: 587.33, d: 0.55, b: 196.00 }, // D5
  { f: 587.33, d: 0.28, b: 0 },      // D5
  { f: 659.25, d: 0.28, b: 0 },      // E5
  { f: 587.33, d: 0.28, b: 0 },      // D5
  { f: 523.25, d: 0.28, b: 0 },      // C5
  { f: 493.88, d: 0.55, b: 196.00 }, // B4
  { f: 392.00, d: 0.55, b: 196.00 }, // G4
  { f: 392.00, d: 0.55, b: 0 },      // G4
  { f: 659.25, d: 0.55, b: 130.81 }, // E5
  { f: 659.25, d: 0.28, b: 0 },      // E5
  { f: 698.46, d: 0.28, b: 0 },      // F5
  { f: 659.25, d: 0.28, b: 0 },      // E5
  { f: 587.33, d: 0.28, b: 0 },      // D5
  { f: 523.25, d: 0.6, b: 174.61 },  // C5
  { f: 440.00, d: 0.6, b: 0 },       // A4
  { f: 392.00, d: 0.3, b: 196.00 },  // G4
  { f: 392.00, d: 0.3, b: 0 },       // G4
  { f: 440.00, d: 0.55, b: 174.61 }, // A4
  { f: 587.33, d: 0.55, b: 196.00 }, // D5
  { f: 493.88, d: 0.55, b: 196.00 }, // B4
  { f: 523.25, d: 1.6, b: 130.81 },  // C5 (warm resolving cadence)
];

class FestiveAudio {
  constructor() {
    this.ctx = null;
    this.sfxEnabled = true;
    this.musicEnabled = true;
    this.musicPlaying = false;
    this.musicTimer = null;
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

    // Handles iOS Safari minimize/app-switch, Android Chrome freeze, and tab closing
    window.addEventListener('pagehide', pauseNow);
    document.addEventListener('freeze', pauseNow);
    window.addEventListener('pageshow', () => {
      if (!document.hidden) resumeNow();
    });
    document.addEventListener('resume', () => {
      if (!document.hidden) resumeNow();
    });
  }

  pauseForBackground() {
    if (this.musicTimer) {
      clearTimeout(this.musicTimer);
      this.musicTimer = null;
    }
    if (this.musicPlaying) {
      this.pausedByBackground = true;
      this.musicPlaying = false;
    }
    if (this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend().catch(() => {});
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

  // Call once on first user pointerdown/click to gracefully begin Christmas music!
  unlockAndStartMusic() {
    if (!this.musicEnabled || this.musicPlaying) return;
    if (typeof document !== 'undefined' && document.hidden) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.musicPlaying = true;
    this.scheduleNextMusicNote();
  }

  scheduleNextMusicNote() {
    if (!this.musicEnabled || !this.musicPlaying) return;
    if (typeof document !== 'undefined' && document.hidden) {
      this.pauseForBackground();
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx) return;

    const note = CHRISTMAS_MELODY[this.noteIndex];
    this.noteIndex = (this.noteIndex + 1) % CHRISTMAS_MELODY.length;

    const now = ctx.currentTime + 0.02;

    // Warm celesta / music-box bell tone (fundamental + soft harmonic overtone)
    this.playBellVoice(ctx, note.f, now, note.d * 1.45, 0.042);
    this.playBellVoice(ctx, note.f * 2, now, note.d * 0.75, 0.012);

    // Warm soft bass harmony note on chord downbeats
    if (note.b > 0) {
      this.playPadVoice(ctx, note.b, now, Math.min(2.2, note.d * 2.2), 0.028);
      this.playPadVoice(ctx, note.b * 1.5, now, Math.min(2.0, note.d * 1.9), 0.015);
    }

    this.musicTimer = setTimeout(() => this.scheduleNextMusicNote(), Math.round(note.d * 1000));
  }

  playBellVoice(ctx, freq, startTime, duration, peakGain) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.04);
  }

  playPadVoice(ctx, freq, startTime, duration, peakGain) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.14);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.05);
  }

  toggleMusic() {
    this.musicEnabled = !this.musicEnabled;
    this.pausedByBackground = false;
    if (this.musicEnabled) {
      this.musicPlaying = false;
      this.unlockAndStartMusic();
    } else {
      this.musicPlaying = false;
      if (this.musicTimer) {
        clearTimeout(this.musicTimer);
        this.musicTimer = null;
      }
      if (this.ctx && this.ctx.state === 'running' && !this.sfxEnabled) {
        this.ctx.suspend().catch(() => {});
      }
    }
    return this.musicEnabled;
  }

  toggle() {
    const next = !this.sfxEnabled;
    this.sfxEnabled = next;
    // Sync music cleanly with master audio toggle too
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
