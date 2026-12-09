// Web Audio API Christmas Sound & Jingle Bells Synthesizer
// Strictly non-autoplaying: only initializes/plays after explicit user interaction.

const NOTE_FREQS: Record<string, number> = {
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  F4: 349.23,
  G4: 392.0,
  A4: 440.0,
  B4: 493.88,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  F5: 698.46,
  G5: 783.99,
  A5: 880.0,
  C6: 1046.5,
};

// Jingle Bells gentle music-box arrangement [note, beats]
const JINGLE_MELODY: Array<[string | null, number]> = [
  ['E5', 1], ['E5', 1], ['E5', 2],
  ['E5', 1], ['E5', 1], ['E5', 2],
  ['E5', 1], ['G5', 1], ['C5', 1.5], ['D5', 0.5],
  ['E5', 4],
  ['F5', 1], ['F5', 1], ['F5', 1.5], ['F5', 0.5],
  ['F5', 1], ['E5', 1], ['E5', 1], ['E5', 0.5], ['E5', 0.5],
  ['E5', 1], ['D5', 1], ['D5', 1], ['E5', 1],
  ['D5', 2], ['G5', 2],
  ['E5', 1], ['E5', 1], ['E5', 2],
  ['E5', 1], ['E5', 1], ['E5', 2],
  ['E5', 1], ['G5', 1], ['C5', 1.5], ['D5', 0.5],
  ['E5', 4],
  ['F5', 1], ['F5', 1], ['F5', 1.5], ['F5', 0.5],
  ['F5', 1], ['E5', 1], ['E5', 1], ['E5', 0.5], ['E5', 0.5],
  ['G5', 1], ['G5', 1], ['F5', 1], ['D5', 1],
  ['C5', 4],
];

class ChristmasAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private isPlaying = false;
  private volume = 0.45;
  private stepTimer: number | null = null;
  private melodyIndex = 0;

  constructor() {
    try {
      const savedVol = localStorage.getItem('vs_audio_volume');
      if (savedVol !== null) {
        const parsed = parseFloat(savedVol);
        if (!Number.isNaN(parsed) && parsed >= 0 && parsed <= 1) {
          this.volume = parsed;
        }
      }
    } catch {
      // Ignore storage errors
    }
  }

  public isSupported(): boolean {
    return typeof window !== 'undefined' && (
      'AudioContext' in window || 'webkitAudioContext' in window
    );
  }

  private ensureContext(): AudioContext | null {
    if (!this.isSupported()) return null;
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.setValueAtTime(this.volume, this.ctx.currentTime);
        this.masterGain.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  public getIsPlaying(): boolean {
    return this.isPlaying;
  }

  public getVolume(): number {
    return this.volume;
  }

  public setVolume(val: number): void {
    this.volume = Math.max(0, Math.min(1, val));
    try {
      localStorage.setItem('vs_audio_volume', String(this.volume));
    } catch {
      // Ignore storage errors
    }
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.05);
    }
  }

  public toggleMusic(): boolean {
    if (this.isPlaying) {
      this.stopMusic();
      return false;
    } else {
      this.startMusic();
      return true;
    }
  }

  public startMusic(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (this.isPlaying) return;

    this.isPlaying = true;
    this.melodyIndex = 0;
    this.scheduleNextNote();
  }

  public stopMusic(): void {
    this.isPlaying = false;
    if (this.stepTimer !== null) {
      window.clearTimeout(this.stepTimer);
      this.stepTimer = null;
    }
  }

  private scheduleNextNote(): void {
    if (!this.isPlaying || !this.ctx || !this.masterGain) return;

    const [note, beats] = JINGLE_MELODY[this.melodyIndex];
    const beatMs = 340;
    const durationMs = beats * beatMs;

    if (note && NOTE_FREQS[note]) {
      this.playCelestaTone(NOTE_FREQS[note], (durationMs / 1000) * 1.15, 0.14);
      // Add subtle warm winter bass harmony on downbeats
      if (this.melodyIndex % 4 === 0) {
        this.playWarmPad(NOTE_FREQS[note] / 2, (durationMs / 1000) * 1.8, 0.06);
      }
    }

    this.melodyIndex = (this.melodyIndex + 1) % JINGLE_MELODY.length;
    this.stepTimer = window.setTimeout(() => this.scheduleNextNote(), durationMs);
  }

  private playCelestaTone(freq: number, durationSec: number, gainLevel: number): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;

    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const env = this.ctx.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);

    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, now);

    const osc2Gain = this.ctx.createGain();
    osc2Gain.gain.setValueAtTime(0.18, now);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(gainLevel, now + 0.015);
    env.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(0.2, durationSec));

    osc1.connect(env);
    osc2.connect(osc2Gain);
    osc2Gain.connect(env);
    env.connect(this.masterGain);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + durationSec + 0.05);
    osc2.stop(now + durationSec + 0.05);
  }

  private playWarmPad(freq: number, durationSec: number, gainLevel: number): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(gainLevel, now + 0.12);
    env.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(env);
    env.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + durationSec + 0.05);
  }

  // Interactive SFX triggered only on explicit tap/open gestures
  public playBoxTap(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.playCelestaTone(NOTE_FREQS.G5, 0.35, 0.18);
    window.setTimeout(() => this.playCelestaTone(NOTE_FREQS.C6, 0.4, 0.16), 85);
  }

  public playAnticipation(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const sparkleNotes = [523.25, 659.25, 783.99, 987.77, 1046.5];
    sparkleNotes.forEach((f, idx) => {
      window.setTimeout(() => this.playCelestaTone(f, 0.5, 0.12), idx * 90);
    });
  }

  public playBurst(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const notes = [NOTE_FREQS.C5, NOTE_FREQS.E5, NOTE_FREQS.G5, NOTE_FREQS.C6];
    notes.forEach((f, idx) => {
      window.setTimeout(() => this.playCelestaTone(f, 0.75, 0.18), idx * 55);
    });
  }

  public playReveal(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const chord = [NOTE_FREQS.C5, NOTE_FREQS.E5, NOTE_FREQS.G5, NOTE_FREQS.B4, NOTE_FREQS.C6];
    chord.forEach((f, idx) => {
      window.setTimeout(() => this.playCelestaTone(f, 1.3, 0.16), idx * 70);
    });
  }
}

export const audioEngine = new ChristmasAudioEngine();
