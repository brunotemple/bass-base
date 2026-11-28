/**
 * Rhythm model for reading drills. Bars are 4/4 and built from beat-sized
 * chunks, so every bar adds up and beams stay within a beat.
 */

import { pick, type Rng } from './random';

export type BaseDuration = 'w' | 'h' | 'q' | '8';

export interface RhythmEvent {
  duration: BaseDuration;
  dotted?: boolean;
  rest?: boolean;
  /** Tied to the next event: the next one is held, not played again. */
  tie?: boolean;
}

export const BEATS_PER_BAR = 4;

const BASE_BEATS: Record<BaseDuration, number> = { w: 4, h: 2, q: 1, '8': 0.5 };

export function beatsOf(event: RhythmEvent): number {
  return BASE_BEATS[event.duration] * (event.dotted ? 1.5 : 1);
}

const n = (duration: BaseDuration, extra: Partial<RhythmEvent> = {}): RhythmEvent => ({ duration, ...extra });

/** Named chunks of one bar. Each fills a whole number of beats. */
const CHUNKS = {
  whole: [n('w')],
  half: [n('h')],
  quarter: [n('q')],
  quarterRest: [n('q', { rest: true })],
  halfRest: [n('h', { rest: true })],
  eighths: [n('8'), n('8')],
  offbeat: [n('8', { rest: true }), n('8')],
  dottedQuarter: [n('q', { dotted: true }), n('8')],
  syncopation: [n('8'), n('q'), n('8')],
  tiedOffbeat: [n('8'), n('8', { tie: true }), n('8'), n('8')],
} satisfies Record<string, RhythmEvent[]>;

type ChunkName = keyof typeof CHUNKS;

export interface RhythmLevel {
  level: number;
  name: string;
  chunks: ChunkName[];
  /** Default tempo in beats per minute. */
  bpm: number;
}

export const RHYTHM_LEVELS: readonly RhythmLevel[] = [
  { level: 1, name: 'Whole, half and quarter notes', chunks: ['whole', 'half', 'quarter'], bpm: 70 },
  { level: 2, name: 'Add rests', chunks: ['half', 'quarter', 'quarterRest', 'halfRest'], bpm: 70 },
  { level: 3, name: 'Eighth notes', chunks: ['half', 'quarter', 'quarterRest', 'eighths'], bpm: 70 },
  {
    level: 4,
    name: 'Off-beats and dotted quarters',
    chunks: ['quarter', 'quarterRest', 'eighths', 'offbeat', 'dottedQuarter'],
    bpm: 70,
  },
  {
    level: 5,
    name: 'Syncopation and ties',
    chunks: ['quarter', 'eighths', 'offbeat', 'dottedQuarter', 'syncopation', 'tiedOffbeat'],
    bpm: 75,
  },
];

export function rhythmLevel(level: number): RhythmLevel {
  const found = RHYTHM_LEVELS.find((l) => l.level === level);
  if (!found) throw new Error(`Unknown rhythm level ${level}`);
  return found;
}

function chunkBeats(chunk: RhythmEvent[]): number {
  return chunk.reduce((sum, e) => sum + beatsOf(e), 0);
}

/**
 * One 4/4 bar. The newest chunk type of the level appears in every bar when it
 * fits, so each level actually practises what it introduces.
 */
export function generateBar(level: number, rng: Rng): RhythmEvent[] {
  const def = rhythmLevel(level);
  const chunks = def.chunks.map((name) => ({ name, events: CHUNKS[name] }));
  const featured = chunks[chunks.length - 1];
  const bar: RhythmEvent[][] = [];
  let remaining = BEATS_PER_BAR;
  let featuredUsed = false;
  while (remaining > 0) {
    const fitting = chunks.filter((c) => chunkBeats(c.events) <= remaining);
    // Chunks longer than one beat must start on beat 1 or 3 so they read clearly.
    const position = BEATS_PER_BAR - remaining;
    const allowed = fitting.filter((c) => chunkBeats(c.events) === 1 || position % 2 === 0);
    const options = allowed.length > 0 ? allowed : fitting;
    const choice = !featuredUsed && options.includes(featured) && rng() < 0.6 ? featured : pick(options, rng);
    if (choice === featured) featuredUsed = true;
    bar.push(choice.events.map((e) => ({ ...e })));
    remaining -= chunkBeats(choice.events);
  }
  const events = bar.flat();
  // A bar of only rests teaches nothing.
  if (events.every((e) => e.rest)) return generateBar(level, rng);
  return events;
}

export interface Onset {
  /** Index of the event in the flattened line. */
  index: number;
  /** Beats from the start of the line. */
  beat: number;
}

/** Played attacks: every non-rest event that isn't the held end of a tie. */
export function onsetsOf(events: readonly RhythmEvent[]): Onset[] {
  const onsets: Onset[] = [];
  let beat = 0;
  events.forEach((e, i) => {
    const tiedFromPrevious = i > 0 && events[i - 1].tie === true;
    if (!e.rest && !tiedFromPrevious) onsets.push({ index: i, beat });
    beat += beatsOf(e);
  });
  return onsets;
}

/** Notes to play a line: one per attack, held through any ties. */
export function timedNotes(
  events: readonly RhythmEvent[],
  midiFor: (index: number) => number,
): { midi: number; beat: number; beats: number }[] {
  const notes: { midi: number; beat: number; beats: number }[] = [];
  let beat = 0;
  events.forEach((e, i) => {
    const tiedFromPrevious = i > 0 && events[i - 1].tie === true && notes.length > 0;
    if (tiedFromPrevious) notes[notes.length - 1].beats += beatsOf(e);
    else if (!e.rest) notes.push({ midi: midiFor(i), beat, beats: beatsOf(e) });
    beat += beatsOf(e);
  });
  return notes;
}

export function totalBeats(events: readonly RhythmEvent[]): number {
  return events.reduce((sum, e) => sum + beatsOf(e), 0);
}

/**
 * Parse a compact rhythm, e.g. "q q. 8 | h hr" or "8 8~ 8 8": a duration
 * (w, h, q, 8), then "." for dotted, "r" for a rest, "~" to tie to the next.
 * Bar lines ("|") are only for readability.
 */
export function parseRhythm(text: string): RhythmEvent[] {
  return text
    .split(/\s+/)
    .filter((t) => t && t !== '|')
    .map((token) => {
      const m = /^(w|h|q|8)(\.?)(r?)(~?)$/.exec(token);
      if (!m) throw new Error(`Bad rhythm token "${token}"`);
      const event: RhythmEvent = { duration: m[1] as BaseDuration };
      if (m[2]) event.dotted = true;
      if (m[3]) event.rest = true;
      if (m[4]) event.tie = true;
      return event;
    });
}

/** A line of whole bars for one drill question. */
export function rhythmLine(level: number, bars: number, rng: Rng): RhythmEvent[] {
  return Array.from({ length: bars }, () => generateBar(level, rng)).flat();
}

export function beatMs(bpm: number): number {
  return 60_000 / bpm;
}

export interface TimingResult {
  /** For each expected onset: the tap's offset in ms (negative = early), or null if missed. */
  offsets: (number | null)[];
  /** For each expected onset: the index of the matched tap, or null if missed. */
  matches: (number | null)[];
  /** Taps that matched no expected onset. */
  extras: number;
  correct: boolean;
}

/** Timing window that scales with tempo: about a fifth of a beat, between 70 and 130 ms. */
export function toleranceFor(bpm: number): number {
  return Math.min(130, Math.max(70, (60_000 / bpm) * 0.2));
}

/**
 * Match taps to expected onset times (both in ms on the same clock). Each
 * expected onset takes the closest unused tap within the tolerance.
 */
export function gradeTiming(
  expected: readonly number[],
  taps: readonly number[],
  toleranceMs: number,
): TimingResult {
  const used = new Set<number>();
  const matches = expected.map((t) => {
    let best: number | null = null;
    taps.forEach((tap, i) => {
      if (used.has(i)) return;
      const d = tap - t;
      if (Math.abs(d) <= toleranceMs && (best === null || Math.abs(d) < Math.abs(taps[best] - t))) best = i;
    });
    if (best !== null) used.add(best);
    return best;
  });
  const offsets = matches.map((m, k) => (m === null ? null : Math.round(taps[m] - expected[k])));
  const extras = taps.length - used.size;
  return { offsets, matches, extras, correct: extras === 0 && offsets.every((o) => o !== null) };
}

/**
 * Typical delay between a click and the learner's response to it, from a
 * play-along: the median offset of each tap from its nearest click, ignoring
 * taps more than `windowMs` away. Null when fewer than `minTaps` match.
 */
export function estimateLatency(
  clicks: readonly number[],
  taps: readonly number[],
  windowMs = 250,
  minTaps = 4,
): number | null {
  const offsets: number[] = [];
  for (const tap of taps) {
    let best: number | null = null;
    for (const click of clicks) {
      const d = tap - click;
      if (Math.abs(d) <= windowMs && (best === null || Math.abs(d) < Math.abs(best))) best = d;
    }
    if (best !== null) offsets.push(best);
  }
  if (offsets.length < minTaps) return null;
  offsets.sort((a, b) => a - b);
  const mid = Math.floor(offsets.length / 2);
  const median = offsets.length % 2 ? offsets[mid] : (offsets[mid - 1] + offsets[mid]) / 2;
  return Math.round(median);
}

/** Plain description of an event for screen readers, e.g. "dotted quarter note". */
export function describeEvent(e: RhythmEvent): string {
  const names: Record<BaseDuration, string> = { w: 'whole', h: 'half', q: 'quarter', '8': 'eighth' };
  return `${e.dotted ? 'dotted ' : ''}${names[e.duration]} ${e.rest ? 'rest' : 'note'}${e.tie ? ' tied to the next' : ''}`;
}
