import { peakOf } from './input';

/**
 * Pure helpers for turning pitch-detector frames into played notes.
 * No browser APIs here, so everything is unit tested.
 */

/** Fractional MIDI number of a frequency (A4 = 440 Hz = 69). */
export function frequencyToMidi(frequency: number): number {
  return 69 + 12 * Math.log2(frequency / 440);
}

export interface NearestNote {
  midi: number;
  /** Distance from the nearest note in cents, -50 to +50. */
  cents: number;
}

export function nearestNote(frequency: number): NearestNote {
  const exact = frequencyToMidi(frequency);
  const midi = Math.round(exact);
  return { midi, cents: Math.round((exact - midi) * 100) || 0 };
}

/** Root-mean-square level of a block of samples, 0 to 1. */
export function rms(samples: ArrayLike<number>): number {
  let sum = 0;
  for (let i = 0; i < samples.length; i++) sum += samples[i] * samples[i];
  return Math.sqrt(sum / Math.max(1, samples.length));
}

export interface PitchFrame {
  /** Detected frequency in Hz (ignored when unclear or quiet). */
  frequency: number;
  /** Detector confidence, 0 to 1. */
  clarity: number;
  /** Signal level, 0 to 1. */
  level: number;
  /** Timestamp in milliseconds. */
  time: number;
}

export interface TrackerOptions {
  minClarity: number;
  minLevel: number;
  /** How long a pitch must hold before it counts as a played note. */
  stableMs: number;
  /** How long silence must last before the same note can be counted again. */
  releaseMs: number;
  /** Ignore pitches outside this MIDI range: low B (B0) of a 5-string to past the 22nd fret of a high C string (A♯3), with margin. */
  lowestMidi: number;
  highestMidi: number;
}

export const DEFAULT_TRACKER_OPTIONS: TrackerOptions = {
  minClarity: 0.9,
  minLevel: 0.01,
  stableMs: 80,
  releaseMs: 150,
  lowestMidi: 21,
  highestMidi: 74,
};

/** A pitch detector: frequency (Hz) and clarity (0 to 1) of a window of samples. */
export type FindPitch = (samples: Float32Array, sampleRate: number) => readonly [number, number];

export interface FrameReading extends Omit<PitchFrame, 'time'> {
  /** Highest absolute sample, 0 to 1; 1 means clipping. */
  peak: number;
  /** Nearest note and cents when the pitch is clear, else null and 0. */
  midi: number | null;
  cents: number;
}

/**
 * Level, peak and pitch of one window of microphone samples. The detector
 * runs only when the level reaches `minLevel`, and a note is named only at
 * `minClarity`, the same thresholds the NoteTracker applies.
 */
export function analyseFrame(
  samples: Float32Array,
  sampleRate: number,
  findPitch: FindPitch,
  { minLevel, minClarity }: Pick<TrackerOptions, 'minLevel' | 'minClarity'> = DEFAULT_TRACKER_OPTIONS,
): FrameReading {
  const level = rms(samples);
  const peak = peakOf(samples);
  if (level < minLevel) return { level, peak, frequency: 0, clarity: 0, midi: null, cents: 0 };
  const [frequency, clarity] = findPitch(samples, sampleRate);
  if (clarity < minClarity || frequency <= 0)
    return { level, peak, frequency, clarity, midi: null, cents: 0 };
  return { level, peak, frequency, clarity, ...nearestNote(frequency) };
}

/**
 * Turns a stream of detector frames into note onsets.
 *
 * A note is reported once when the same pitch holds for `stableMs`. It is not
 * reported again while it keeps ringing, but it can be after `releaseMs` of
 * silence or after a different note.
 */
export class NoteTracker {
  private readonly options: TrackerOptions;
  private pending: number | null = null;
  private pendingSince = 0;
  private held: number | null = null;
  private silentSince: number | null = null;

  constructor(options: Partial<TrackerOptions> = {}) {
    this.options = { ...DEFAULT_TRACKER_OPTIONS, ...options };
  }

  /** The note currently held, if any. */
  get current(): number | null {
    return this.held;
  }

  reset(): void {
    this.pending = null;
    this.held = null;
    this.silentSince = null;
  }

  /** Feed one frame. Returns the MIDI number of a new note onset, or null. */
  push(frame: PitchFrame): number | null {
    const o = this.options;
    let candidate: number | null = null;
    if (frame.clarity >= o.minClarity && frame.level >= o.minLevel && frame.frequency > 0) {
      const midi = Math.round(frequencyToMidi(frame.frequency));
      if (midi >= o.lowestMidi && midi <= o.highestMidi) candidate = midi;
    }

    if (candidate === null) {
      this.pending = null;
      this.silentSince ??= frame.time;
      if (frame.time - this.silentSince >= o.releaseMs) this.held = null;
      return null;
    }
    this.silentSince = null;

    if (candidate === this.held) {
      this.pending = null;
      return null;
    }
    if (candidate !== this.pending) {
      this.pending = candidate;
      this.pendingSince = frame.time;
    }
    if (frame.time - this.pendingSince >= o.stableMs) {
      this.held = candidate;
      this.pending = null;
      return candidate;
    }
    return null;
  }
}

/**
 * How long after a pluck the note it starts can be reported: the pitch window
 * must fill with the new note and hold for `stableMs`, which takes longest on
 * the low strings.
 */
export const PLUCK_WINDOW_MS = 600;

/**
 * Whether a note the tracker reports at `noteMs` was plucked: an attack was
 * heard at most `windowMs` before it. A pitch with no attack is a string
 * still ringing or resonating, or hum, and must not count as an answer.
 */
export function followsPluck(noteMs: number, pluckMs: number | null, windowMs = PLUCK_WINDOW_MS): boolean {
  return pluckMs !== null && pluckMs <= noteMs && noteMs - pluckMs <= windowMs;
}

export type PlayedVerdict = 'correct' | 'octave' | 'wrong';

/** Compare a played pitch with the target. Octave mistakes are wrong but named separately. */
export function judgePlayed(target: number, played: number): PlayedVerdict {
  if (played === target) return 'correct';
  return (played - target) % 12 === 0 ? 'octave' : 'wrong';
}

/** A detected pitch at a moment, e.g. a microphone reading. */
export interface TimedPitch {
  /** performance.now() time. */
  time: number;
  midi: number | null;
}

/** Highest note drills ask for is well below this (G string 24th fret); anything above is the metronome or noise. */
const HIGHEST_BASS_MIDI = 67;

/**
 * The note heard most often between `from` and `to` (ms), or null if none.
 * Used to find which note was played at an attack: readings start to show the
 * new note a little after it, once it fills most of the analysis window.
 */
export function pitchDuring(readings: readonly TimedPitch[], from: number, to: number): number | null {
  const counts = new Map<number, number>();
  for (const r of readings) {
    if (r.time < from || r.time > to || r.midi === null || r.midi > HIGHEST_BASS_MIDI) continue;
    counts.set(r.midi, (counts.get(r.midi) ?? 0) + 1);
  }
  let best: number | null = null;
  let bestCount = 0;
  counts.forEach((count, midi) => {
    if (count > bestCount) {
      best = midi;
      bestCount = count;
    }
  });
  return best;
}
