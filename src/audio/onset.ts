/**
 * Note-attack (onset) detection for rhythm drills. Pure and dependency-free so
 * it can run inside an AudioWorklet and in tests; it takes the raw mic signal
 * in small blocks (128 samples, about 3 ms) and filters it itself.
 *
 * Two bands vote, and either can report an attack:
 * - Low band (under 400 Hz): the note's body. A new note after a rest or a
 *   decayed note shows as a clear rise in level.
 * - Mid band (1 to 2 kHz): the pluck. Re-plucking a note that is still ringing
 *   barely changes the low band, but the pick or finger noise is a sharp burst
 *   here. A mid burst only counts while a bass note sounds.
 *
 * The metronome click must stay out of both bands: it is a smooth 5 kHz tone
 * (see metronome.ts). A 2.5 kHz click leaks into the mid band and fires.
 * Very quiet playing (peaks under about 0.05) can lose re-plucks in the mic
 * noise, so the mic check asks for a healthy level.
 *
 * Levels are peak envelopes (instant attack, slow release) rather than block
 * RMS: a low E has a 24 ms period, longer than a block, so block RMS ripples
 * with the waveform and looks like a new attack every cycle.
 */

/** Name the onset AudioWorklet processor registers under. */
export const ONSET_PROCESSOR = 'bass-base-onsets';

export interface OnsetOptions {
  /** Minimum low-band peak level for any attack. */
  minLevel: number;
  /** Low-band level must rise to this multiple of its lowest level in the look-back window. */
  ratio: number;
  /** Minimum mid-band peak level for a pluck. */
  midMinLevel: number;
  /** Mid-band level must rise to this multiple of its lowest level in the look-back window. */
  midRatio: number;
  /** How far back to look for the level before a rise, in seconds. */
  lookback: number;
  /** Ignore new attacks for this long after one, in seconds. */
  refractory: number;
}

export const DEFAULT_ONSET_OPTIONS: OnsetOptions = {
  minLevel: 0.02,
  ratio: 1.8,
  midMinLevel: 0.002,
  midRatio: 3,
  lookback: 0.02,
  refractory: 0.09,
};

/** A second-order section (RBJ cookbook), Q = 1/√2. */
class Biquad {
  private x1 = 0;
  private x2 = 0;
  private y1 = 0;
  private y2 = 0;
  private readonly b0: number;
  private readonly b1: number;
  private readonly b2: number;
  private readonly a1: number;
  private readonly a2: number;

  constructor(type: 'lowpass' | 'highpass', frequency: number, sampleRate: number) {
    const w = (2 * Math.PI * frequency) / sampleRate;
    const alpha = Math.sin(w) / Math.SQRT2;
    const cos = Math.cos(w);
    const a0 = 1 + alpha;
    const b = type === 'lowpass' ? (1 - cos) / 2 : (1 + cos) / 2;
    this.b0 = b / a0;
    this.b1 = (type === 'lowpass' ? 2 * b : -2 * b) / a0;
    this.b2 = b / a0;
    this.a1 = (-2 * cos) / a0;
    this.a2 = (1 - alpha) / a0;
  }

  step(x: number): number {
    const y = this.b0 * x + this.b1 * this.x1 + this.b2 * this.x2 - this.a1 * this.y1 - this.a2 * this.y2;
    this.x2 = this.x1;
    this.x1 = x;
    this.y2 = this.y1;
    this.y1 = y;
    return y;
  }
}

/** Peak envelope of one band, with the recent per-block history for rise detection. */
class Band {
  env = 0;
  armed = true;
  private history: number[] = [];
  private readonly filters: Biquad[];
  private readonly decay: number;

  constructor(filters: Biquad[], decay: number) {
    this.filters = filters;
    this.decay = decay;
  }

  /** Filters the block and returns the lowest envelope in the look-back window before it. */
  process(block: ArrayLike<number>, lookbackBlocks: number): number {
    let env = this.env;
    for (let i = 0; i < block.length; i++) {
      let v = block[i];
      for (const f of this.filters) v = f.step(v);
      const a = Math.abs(v);
      env = a > env ? a : env * this.decay;
    }
    this.env = env;
    const before = this.history.length > 0 ? Math.min(...this.history) : 0;
    this.history.push(env);
    if (this.history.length > lookbackBlocks) this.history.shift();
    return before;
  }

  /** True when the band rose by `ratio` and wasn't already counted for this rise. */
  rose(before: number, ratio: number, minLevel: number): boolean {
    // Re-arm once the level has stopped rising, so one attack counts once.
    if (!this.armed && this.env < before * 1.2) this.armed = true;
    return this.armed && this.env >= minLevel && this.env >= before * ratio;
  }
}

export class OnsetDetector {
  private readonly o: OnsetOptions;
  private bands: { low: Band; mid: Band } | null = null;
  private sampleRate = 0;
  private lastOnset = -Infinity;

  constructor(options: Partial<OnsetOptions> = {}) {
    this.o = { ...DEFAULT_ONSET_OPTIONS, ...options };
  }

  private setup(sampleRate: number): { low: Band; mid: Band } {
    if (this.bands && this.sampleRate === sampleRate) return this.bands;
    const sr = sampleRate;
    const decay = (seconds: number) => Math.exp(-1 / (seconds * sr));
    this.sampleRate = sr;
    this.bands = {
      low: new Band([new Biquad('lowpass', 400, sr), new Biquad('lowpass', 400, sr)], decay(0.06)),
      mid: new Band(
        [
          new Biquad('highpass', 1000, sr),
          new Biquad('highpass', 1000, sr),
          new Biquad('lowpass', 2000, sr),
          new Biquad('lowpass', 2000, sr),
          new Biquad('lowpass', 2000, sr),
          new Biquad('lowpass', 2000, sr),
        ],
        decay(0.03),
      ),
    };
    return this.bands;
  }

  /**
   * Feed one block of the raw signal. `time` is the block's start in seconds.
   * Returns true if an attack starts in this block.
   */
  process(block: ArrayLike<number>, sampleRate: number, time: number): boolean {
    const { low, mid } = this.setup(sampleRate);
    const lookbackBlocks = Math.max(
      1,
      Math.round((this.o.lookback * sampleRate) / Math.max(1, block.length)),
    );
    const lowBefore = low.process(block, lookbackBlocks);
    const midBefore = mid.process(block, lookbackBlocks);
    const lowRose = low.rose(lowBefore, this.o.ratio, this.o.minLevel);
    const midRose = mid.rose(midBefore, this.o.midRatio, this.o.midMinLevel) && low.env >= this.o.minLevel;
    if ((lowRose || midRose) && time - this.lastOnset >= this.o.refractory) {
      this.lastOnset = time;
      low.armed = false;
      mid.armed = false;
      return true;
    }
    return false;
  }
}
