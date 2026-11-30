import type * as ToneModule from 'tone';

type Tone = typeof ToneModule;

/**
 * Sampled electric bass playback.
 *
 * Tone.js and the samples are loaded lazily on first use, after a user
 * gesture: browsers only allow audio to start from one, and importing Tone
 * eagerly creates an AudioContext on page load. All pitches passed in are
 * SOUNDING MIDI numbers; see `src/music/fretboard.ts`.
 */

const SAMPLE_FILES: Record<string, string> = {
  E1: 'E1.mp3',
  G1: 'G1.mp3',
  'A#1': 'As1.mp3',
  'C#2': 'Cs2.mp3',
  E2: 'E2.mp3',
  G2: 'G2.mp3',
  'A#2': 'As2.mp3',
  'C#3': 'Cs3.mp3',
  E3: 'E3.mp3',
  G3: 'G3.mp3',
  'A#3': 'As3.mp3',
  'C#4': 'Cs4.mp3',
  E4: 'E4.mp3',
};

let tonePromise: Promise<Tone> | null = null;
let samplerPromise: Promise<ToneModule.Sampler> | null = null;
let octaveShift = 0;

/**
 * Laptop and phone speakers barely reproduce the low E (41 Hz). Shifting
 * playback up an octave keeps every exercise audible on small speakers.
 */
export function setOctaveShift(octaves: number): void {
  octaveShift = octaves;
}

function loadTone(): Promise<Tone> {
  tonePromise ??= import('tone');
  return tonePromise;
}

function loadSampler(Tone: Tone): Promise<ToneModule.Sampler> {
  if (!samplerPromise) {
    samplerPromise = new Promise<ToneModule.Sampler>((resolve, reject) => {
      const sampler = new Tone.Sampler({
        urls: SAMPLE_FILES,
        baseUrl: `${import.meta.env.BASE_URL}samples/bass-electric/`,
        release: 0.6,
        onload: () => resolve(sampler),
        onerror: (error) => {
          samplerPromise = null;
          reject(error);
        },
      }).toDestination();
    });
  }
  return samplerPromise;
}

/** Start the audio context and load samples. Call from a click handler. */
export async function ensureAudio(): Promise<{ Tone: Tone; sampler: ToneModule.Sampler }> {
  const Tone = await loadTone();
  await Tone.start();
  return { Tone, sampler: await loadSampler(Tone) };
}

export interface PlayOptions {
  /** Seconds between note starts. */
  gap?: number;
  /** Seconds each note rings. */
  duration?: number;
  /** Called as each note starts, with its index. */
  onNote?: (index: number) => void;
}

let pendingTimers: number[] = [];
/** performance.now() until which the app's own sound may still be ringing. */
let busyUntil = 0;
const RELEASE_TAIL_MS = 800;

/**
 * True while the app is making sound. The microphone ignores input during
 * this time so it doesn't mistake the app's notes for the learner's.
 */
export function isAppAudioPlaying(now: number = performance.now()): boolean {
  return now < busyUntil;
}
let pendingFinishes: (() => void)[] = [];

/** Mark the app as making sound until `untilMs` (performance.now() clock) plus the release tail. */
export function markAppAudio(untilMs: number): void {
  busyUntil = Math.max(busyUntil, untilMs + RELEASE_TAIL_MS);
}

/** The sampler note name for a SOUNDING MIDI number, with small speakers mode applied. */
export function samplerNote(Tone: Tone, midi: number): string {
  return Tone.Frequency(midi + 12 * octaveShift, 'midi').toNote();
}

/** Stop any scheduled callbacks and silence ringing notes. */
export function stopAll(): void {
  pendingTimers.forEach((id) => window.clearTimeout(id));
  pendingTimers = [];
  busyUntil = Math.min(busyUntil, performance.now() + RELEASE_TAIL_MS);
  // Settle anything awaiting a sequence that was cut short.
  const finishes = pendingFinishes;
  pendingFinishes = [];
  finishes.forEach((finish) => finish());
  samplerPromise?.then((s) => s.releaseAll()).catch(() => undefined);
}

/**
 * Start fetching Tone.js on the first touch or click anywhere, so it is ready
 * by the time a click handler needs to start audio.
 */
export function preloadAudioOnFirstGesture(): void {
  if (typeof window === 'undefined') return;
  window.addEventListener('pointerdown', () => void loadTone(), { once: true, capture: true });
}

/** Play notes one after another. Resolves when the last one has started. */
export async function playSequence(midis: readonly number[], options: PlayOptions = {}): Promise<void> {
  const { gap = 0.6, duration = Math.max(gap, 0.8), onNote } = options;
  const { Tone, sampler } = await ensureAudio();
  stopAll();
  const start = Tone.now() + 0.05;
  busyUntil = performance.now() + (0.05 + (midis.length - 1) * gap + duration) * 1000 + RELEASE_TAIL_MS;
  midis.forEach((midi, i) => {
    const note = samplerNote(Tone, midi);
    sampler.triggerAttackRelease(note, duration, start + i * gap);
    if (onNote) {
      pendingTimers.push(window.setTimeout(() => onNote(i), (0.05 + i * gap) * 1000));
    }
  });
  await new Promise<void>((resolve) => {
    pendingFinishes.push(resolve);
    pendingTimers.push(window.setTimeout(resolve, (0.05 + (midis.length - 1) * gap) * 1000));
  });
}

/** Seconds between strings when the app strums a chord. */
const STRUM_GAP = 0.025;

/**
 * Play a chord: strummed, or first as an arpeggio (one note at a time) and
 * then strummed, so the ear hears each note and then the whole sound.
 */
export async function playChord(midis: readonly number[], { arpeggio = false } = {}): Promise<void> {
  if (!arpeggio) return playSequence(midis, { gap: STRUM_GAP, duration: 1.8 });
  const { Tone, sampler } = await ensureAudio();
  stopAll();
  const gap = 0.45;
  const start = Tone.now() + 0.05;
  const strumAt = midis.length * gap + 0.3;
  midis.forEach((midi, i) => {
    const note = samplerNote(Tone, midi);
    sampler.triggerAttackRelease(note, 0.6, start + i * gap);
    sampler.triggerAttackRelease(note, 1.8, start + strumAt + i * STRUM_GAP);
  });
  const endSeconds = 0.05 + strumAt + midis.length * STRUM_GAP + 1.8;
  busyUntil = performance.now() + endSeconds * 1000 + RELEASE_TAIL_MS;
  await new Promise<void>((resolve) => {
    pendingFinishes.push(resolve);
    pendingTimers.push(window.setTimeout(resolve, (0.05 + strumAt) * 1000));
  });
}

export function playNote(midi: number, duration = 1.2): Promise<void> {
  return playSequence([midi], { duration });
}
