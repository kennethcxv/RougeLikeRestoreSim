/**
 * All audio is synthesized at runtime via the Web Audio API — no asset files.
 * A master bus splits into music + sfx sub-buses so the Settings sliders can
 * mix them independently. The AudioContext is created lazily and resumed on the
 * first user gesture (browser autoplay policy).
 */

type Volumes = { master: number; music: number; sfx: number };

// Hopeful, "dawn" chord progression (frequencies, A-based just-ish tuning).
const CHORDS = [
  [261.63, 329.63, 392.0], // C major
  [392.0, 493.88, 587.33], // G major
  [220.0, 329.63, 440.0], // A minor
  [349.23, 440.0, 523.25], // F major
];
const PENTATONIC = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private vols: Volumes = { master: 0.8, music: 0.6, sfx: 0.8 };
  private musicOn = false;
  private musicTimer: number | null = null;
  private step = 0;
  private intensity = 0.2;
  private dusk = 0;

  /** Create/resume the context. Call from a user gesture. */
  unlock(): void {
    if (!this.ctx) {
      const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.musicBus = this.ctx.createGain();
      this.sfxBus = this.ctx.createGain();
      this.musicBus.connect(this.master);
      this.sfxBus.connect(this.master);
      this.master.connect(this.ctx.destination);
      this.applyVolumes();
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  setVolumes(v: Volumes): void {
    this.vols = v;
    this.applyVolumes();
  }

  private applyVolumes(): void {
    if (!this.master || !this.musicBus || !this.sfxBus || !this.ctx) return;
    const t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(this.vols.master, t, 0.05);
    this.musicBus.gain.setTargetAtTime(this.vols.music * 0.5, t, 0.05);
    this.sfxBus.gain.setTargetAtTime(this.vols.sfx, t, 0.05);
  }

  /** Drive music mood: restoration intensity (0..1) and dusk amount (0..1). */
  setMood(intensity: number, dusk: number): void {
    this.intensity = Math.max(0, Math.min(1, intensity));
    this.dusk = Math.max(0, Math.min(1, dusk));
  }

  // ---- SFX ---------------------------------------------------------------

  private blip(freq: number, dur: number, type: OscillatorType, gain: number, glideTo?: number): void {
    if (!this.ctx || !this.sfxBus) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (glideTo) osc.frequency.exponentialRampToValueAtTime(glideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(this.sfxBus);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  /** Restoration chime — pitch climbs with the combo/chain index. */
  chime(combo = 0): void {
    if (!this.ctx) return;
    const semis = Math.min(combo, 16);
    const base = 523.25 * Math.pow(2, semis / 12);
    this.bell(base, 0.6, 0.18);
    this.bell(base * 2, 0.5, 0.08);
  }

  private bell(freq: number, dur: number, gain: number): void {
    if (!this.ctx || !this.sfxBus) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(this.sfxBus);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  /** Rising swell as a cascade escalates. */
  cascadeSwell(step: number): void {
    if (!this.ctx || !this.sfxBus) return;
    const t = this.ctx.currentTime;
    const from = 220 * Math.pow(2, Math.min(step, 18) / 14);
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.value = from * 2;
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(from * 1.5, t + 0.18);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.06, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    osc.connect(filt);
    filt.connect(g);
    g.connect(this.sfxBus);
    osc.start(t);
    osc.stop(t + 0.24);
  }

  click(): void {
    this.blip(420, 0.06, 'triangle', 0.08, 520);
  }
  hover(): void {
    this.blip(680, 0.04, 'sine', 0.03);
  }
  place(): void {
    this.blip(180, 0.16, 'square', 0.06, 120);
    this.blip(360, 0.1, 'sine', 0.05);
  }
  clearHazard(): void {
    this.blip(140, 0.3, 'sawtooth', 0.05, 90);
  }
  coin(): void {
    this.blip(880, 0.08, 'square', 0.04, 1180);
  }
  error(): void {
    this.blip(160, 0.16, 'sawtooth', 0.06, 110);
  }

  /** Completion fanfare on district / run win. */
  win(): void {
    if (!this.ctx) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => {
      window.setTimeout(() => this.bell(f, 0.7, 0.16), i * 110);
    });
  }
  fail(): void {
    if (!this.ctx) return;
    const notes = [440, 392, 311.13];
    notes.forEach((f, i) => window.setTimeout(() => this.blip(f, 0.4, 'triangle', 0.1, f * 0.8), i * 150));
  }

  // ---- Generative ambient music -----------------------------------------

  startMusic(): void {
    if (this.musicOn || !this.ctx) return;
    this.musicOn = true;
    const tick = () => {
      if (!this.musicOn) return;
      this.musicStep();
      this.musicTimer = window.setTimeout(tick, 1700);
    };
    tick();
  }

  stopMusic(): void {
    this.musicOn = false;
    if (this.musicTimer != null) window.clearTimeout(this.musicTimer);
    this.musicTimer = null;
  }

  private musicStep(): void {
    if (!this.ctx || !this.musicBus) return;
    const t = this.ctx.currentTime;
    const chord = CHORDS[this.step % CHORDS.length];
    const duskDetune = 1 - this.dusk * 0.06; // slightly flatten into dusk

    // Pad chord
    for (const f of chord) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.value = 700 + this.intensity * 1800;
      osc.type = 'triangle';
      osc.frequency.value = f * duskDetune;
      const peak = 0.05 + this.intensity * 0.04;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(peak, t + 0.6);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.9);
      osc.connect(filt);
      filt.connect(g);
      g.connect(this.musicBus);
      osc.start(t);
      osc.stop(t + 2.0);
    }

    // Gentle arpeggio whose presence grows with intensity
    const arpCount = 2 + Math.round(this.intensity * 4);
    for (let i = 0; i < arpCount; i++) {
      const note = pentaNote(this.step + i);
      const at = t + 0.2 + i * 0.22;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = note * 2 * duskDetune;
      const peak = 0.02 + this.intensity * 0.05;
      g.gain.setValueAtTime(0.0001, at);
      g.gain.exponentialRampToValueAtTime(peak, at + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, at + 0.5);
      osc.connect(g);
      g.connect(this.musicBus);
      osc.start(at);
      osc.stop(at + 0.55);
    }

    this.step++;
  }
}

function pentaNote(i: number): number {
  const n = PENTATONIC.length;
  return PENTATONIC[((i % n) + n) % n];
}

export const audio = new AudioEngine();
