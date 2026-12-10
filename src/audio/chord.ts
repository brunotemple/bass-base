/**
 * Checking a strummed chord heard by the microphone.
 *
 * Telling which chord is playing from scratch is hard on a bass, where
 * harmonics of low notes land on top of higher ones. The drills always know
 * which chord was asked for, so this only VERIFIES it: is every expected note
 * ringing, and is no other note? It looks at one long spectrum (about 0.7 s,
 * so neighbouring low notes a few Hz apart separate) and, for each note,
 * at its fundamental and first harmonics. Pure functions, no Web Audio.
 */

/** Samples analysed per check: about 0.68 s at 48 kHz, 0.74 s at 44.1 kHz. */
export const CHORD_WINDOW = 32768;
/** The spectrum is zero-padded to this length for finer frequency steps. */
const FFT_SIZE = CHORD_WINDOW * 2;
/** How far from a note's exact frequency still counts as that note, in semitones. */
const TOLERANCE = 0.25;
/** Harmonics summed into a note's strength. */
const HARMONICS = [1, 2, 3, 4];
export interface ChordThresholds {
  /** Every expected note must be at least this strong, relative to the strongest of them. */
  minNoteStrength: number;
  /** ...and have this much energy at a harmonic no other expected note shares. */
  minOwnEvidence: number;
  /** A note outside the chord this strong (relative), with a clear fundamental, is a wrong note. */
  intruderStrength: number;
  intruderFundamental: number;
}

/**
 * Tuned on chords mixed from the app's bass samples with the upper notes at a
 * fraction of the root's level, as on a real bass where the higher strings
 * often ring quieter: every chord is heard with upper notes at 0.3 of the root
 * and 93% at 0.2, while no note a fret off and under 1% of left-out notes pass.
 * An open string resonating along at a quarter of the root's level still passes 9 times in 10.
 */
export const CHORD_THRESHOLDS: ChordThresholds = {
  minNoteStrength: 0.2,
  minOwnEvidence: 0.05,
  intruderStrength: 0.45,
  intruderFundamental: 0.18,
};
/** Below this RMS level the window is treated as silence. */
export const MIN_CHORD_LEVEL = 0.005;
/** Notes considered as possible wrong notes: low B to past the 22nd fret of a high C string. */
const LOWEST_CANDIDATE = 23;
const HIGHEST_CANDIDATE = 76;

export interface ChordCheck {
  /** True when every expected note rings and no other note does. */
  heard: boolean;
  /** Expected notes that weren't heard clearly. */
  missing: number[];
  /** Notes that don't belong to the chord but were heard. */
  extra: number[];
  /** False when the window was too quiet to judge. */
  loud: boolean;
}

const midiToHz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

/** In-place iterative radix-2 FFT; `re` and `im` have a power-of-two length. */
export function fft(re: Float64Array, im: Float64Array): void {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let size = 2; size <= n; size <<= 1) {
    const step = (-2 * Math.PI) / size;
    const half = size >> 1;
    for (let start = 0; start < n; start += size) {
      for (let k = 0; k < half; k++) {
        const wr = Math.cos(step * k);
        const wi = Math.sin(step * k);
        const a = start + k;
        const b = a + half;
        const tr = re[b] * wr - im[b] * wi;
        const ti = re[b] * wi + im[b] * wr;
        re[b] = re[a] - tr;
        im[b] = im[a] - ti;
        re[a] += tr;
        im[a] += ti;
      }
    }
  }
}

/** Magnitude spectrum of a Hann-windowed frame, scaled so the largest bin is 1. */
export function magnitudeSpectrum(samples: Float32Array): Float64Array {
  const re = new Float64Array(FFT_SIZE);
  const im = new Float64Array(FFT_SIZE);
  const n = Math.min(samples.length, CHORD_WINDOW);
  for (let i = 0; i < n; i++) re[i] = samples[i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (n - 1)));
  fft(re, im);
  const mag = new Float64Array(FFT_SIZE / 2);
  let max = 0;
  for (let i = 0; i < mag.length; i++) {
    mag[i] = Math.hypot(re[i], im[i]);
    if (mag[i] > max) max = mag[i];
  }
  if (max > 0) for (let i = 0; i < mag.length; i++) mag[i] /= max;
  return mag;
}

function rmsOf(samples: Float32Array): number {
  let sum = 0;
  for (const s of samples) sum += s * s;
  return Math.sqrt(sum / Math.max(1, samples.length));
}

/** True if `hz` sits on a harmonic (1st to 8th) of any of the MIDI `notes`. */
function onHarmonicOf(hz: number, notes: readonly number[]): boolean {
  return notes.some((n) => {
    for (let h = 1; h <= 8; h++) if (Math.abs(12 * Math.log2(hz / (midiToHz(n) * h))) < 0.3) return true;
    return false;
  });
}

/**
 * Check a window of samples (the latest `CHORD_WINDOW`, after the chord's
 * attack) against the SOUNDING notes expected.
 */
export function checkChord(
  samples: Float32Array,
  sampleRate: number,
  expected: readonly number[],
  {
    minNoteStrength,
    minOwnEvidence,
    intruderStrength,
    intruderFundamental,
  }: ChordThresholds = CHORD_THRESHOLDS,
): ChordCheck {
  const window = samples.subarray(Math.max(0, samples.length - CHORD_WINDOW));
  if (rmsOf(window) < MIN_CHORD_LEVEL)
    return { heard: false, missing: [...expected], extra: [], loud: false };
  const mag = magnitudeSpectrum(window);
  const binHz = sampleRate / FFT_SIZE;

  const energy = (hz: number) => {
    const lo = Math.max(0, Math.floor((hz * 2 ** (-TOLERANCE / 12)) / binHz));
    const hi = Math.min(mag.length - 1, Math.ceil((hz * 2 ** (TOLERANCE / 12)) / binHz));
    let best = 0;
    for (let i = lo; i <= hi; i++) if (mag[i] > best) best = mag[i];
    return best;
  };
  const strength = (midi: number) =>
    HARMONICS.reduce((sum, h) => sum + energy(midiToHz(midi) * h) / h ** 0.3, 0);
  /** Strongest harmonic of `midi` that no other expected note also has. */
  const ownEvidence = (midi: number) => {
    const others = expected.filter((e) => e !== midi);
    const own = HARMONICS.filter((h) => !onHarmonicOf(midiToHz(midi) * h, others));
    return Math.max(0, ...own.map((h) => energy(midiToHz(midi) * h)));
  };

  const strengths = new Map(expected.map((m) => [m, strength(m)]));
  const top = Math.max(...strengths.values());
  const missing = expected.filter(
    (m) => (strengths.get(m) ?? 0) < minNoteStrength * top || ownEvidence(m) < minOwnEvidence,
  );
  const extra: number[] = [];
  for (let m = LOWEST_CANDIDATE; m <= HIGHEST_CANDIDATE; m++) {
    if (expected.includes(m) || onHarmonicOf(midiToHz(m), expected)) continue;
    if (strength(m) > intruderStrength * top && energy(midiToHz(m)) > intruderFundamental) extra.push(m);
  }
  return { heard: missing.length === 0 && extra.length === 0, missing, extra, loud: true };
}

/**
 * When to check after a strum, in ms: first once the window no longer holds
 * the attack (the first 170 ms, while the strings are still being hit), then
 * twice more as the chord rings, in case a string came in late.
 */
export function chordCheckDelays(sampleRate: number): number[] {
  const windowMs = (CHORD_WINDOW / sampleRate) * 1000;
  return [windowMs + 170, windowMs + 420, windowMs + 670];
}

/** The closer of two checks: the one with fewer missing and wrong notes (the first on a tie). */
export function closerCheck(a: ChordCheck, b: ChordCheck): ChordCheck {
  if (a.loud !== b.loud) return a.loud ? a : b;
  return b.missing.length + b.extra.length < a.missing.length + a.extra.length ? b : a;
}
