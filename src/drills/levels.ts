import type { ChordId, VoicingId } from '../music/chords';
import { parseNote, type SpelledNote } from '../music/notes';
import type { ScaleId } from '../music/scales';

/**
 * Difficulty levels for each drill family. Levels are 1-based and ordered
 * from easiest to hardest. Reading pitches are WRITTEN pitches.
 */

export interface ReadingLevel {
  level: number;
  name: string;
  notes: SpelledNote[];
  /** When true, notes may carry a sharp or flat. */
  accidentals: boolean;
}

const notes = (...names: string[]) => names.map(parseNote);

const STAFF = ['G2', 'A2', 'B2', 'C3', 'D3', 'E3', 'F3', 'G3', 'A3'];

export const READING_LEVELS: readonly ReadingLevel[] = [
  { level: 1, name: 'Lines', notes: notes('G2', 'B2', 'D3', 'F3', 'A3'), accidentals: false },
  { level: 2, name: 'Spaces', notes: notes('A2', 'C3', 'E3', 'G3'), accidentals: false },
  { level: 3, name: 'The whole staff', notes: notes(...STAFF), accidentals: false },
  { level: 4, name: 'Below the staff', notes: notes('E2', 'F2', ...STAFF), accidentals: false },
  { level: 5, name: 'Above the staff', notes: notes(...STAFF, 'B3', 'C4', 'D4'), accidentals: false },
  {
    level: 6,
    name: 'Full first-position range',
    notes: notes('E2', 'F2', ...STAFF, 'B3', 'C4', 'D4'),
    accidentals: false,
  },
  {
    level: 7,
    name: 'Sharps and flats',
    notes: notes('E2', 'F2', ...STAFF, 'B3', 'C4'),
    accidentals: true,
  },
];

export interface IntervalLevel {
  level: number;
  name: string;
  semitones: number[];
  /** Which way the second note goes: up from the root, down from it, or either. */
  direction: 'up' | 'down' | 'both';
  /** The interval this level adds: asked more often than the others, so it gets practised. */
  newest?: number;
}

const ALL_INTERVALS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

/**
 * Interval naming builds up one interval at a time: two very different ones first, then each new
 * interval joins the ones already known. Descending intervals come after every interval is known
 * going up, again a few at a time.
 */
export const INTERVAL_LEVELS: readonly IntervalLevel[] = [
  { level: 1, name: 'Fifths and octaves', semitones: [7, 12], direction: 'up' },
  { level: 2, name: 'Add the 4th', semitones: [5, 7, 12], direction: 'up', newest: 5 },
  { level: 3, name: 'Add the major 3rd', semitones: [4, 5, 7, 12], direction: 'up', newest: 4 },
  { level: 4, name: 'Add the minor 3rd', semitones: [3, 4, 5, 7, 12], direction: 'up', newest: 3 },
  { level: 5, name: 'Add the major 2nd', semitones: [2, 3, 4, 5, 7, 12], direction: 'up', newest: 2 },
  { level: 6, name: 'Add the major 6th', semitones: [2, 3, 4, 5, 7, 9, 12], direction: 'up', newest: 9 },
  {
    level: 7,
    name: 'Add the minor 7th',
    semitones: [2, 3, 4, 5, 7, 9, 10, 12],
    direction: 'up',
    newest: 10,
  },
  {
    level: 8,
    name: 'Add the major 7th',
    semitones: [2, 3, 4, 5, 7, 9, 10, 11, 12],
    direction: 'up',
    newest: 11,
  },
  {
    level: 9,
    name: 'Add the minor 6th',
    semitones: [2, 3, 4, 5, 7, 8, 9, 10, 11, 12],
    direction: 'up',
    newest: 8,
  },
  {
    level: 10,
    name: 'Add the minor 2nd',
    semitones: [1, 2, 3, 4, 5, 7, 8, 9, 10, 11, 12],
    direction: 'up',
    newest: 1,
  },
  {
    level: 11,
    name: 'Every interval (add the tritone)',
    semitones: ALL_INTERVALS,
    direction: 'up',
    newest: 6,
  },
  { level: 12, name: 'Down: 4ths, 5ths and octaves', semitones: [5, 7, 12], direction: 'down' },
  { level: 13, name: 'Down: add the 3rds', semitones: [3, 4, 5, 7, 12], direction: 'down' },
  { level: 14, name: 'Down: every interval', semitones: ALL_INTERVALS, direction: 'down' },
  { level: 15, name: 'Every interval, up and down', semitones: ALL_INTERVALS, direction: 'both' },
];

export interface ScaleQualityLevel {
  level: number;
  name: string;
  scales: ScaleId[];
}

export const SCALE_QUALITY_LEVELS: readonly ScaleQualityLevel[] = [
  { level: 1, name: 'Major or minor', scales: ['major', 'natural-minor'] },
  {
    level: 2,
    name: 'Add the pentatonics',
    scales: ['major', 'natural-minor', 'major-pentatonic', 'minor-pentatonic'],
  },
  {
    level: 3,
    name: 'Blues and modes',
    scales: ['major', 'natural-minor', 'minor-pentatonic', 'blues', 'dorian', 'mixolydian'],
  },
];

export interface EarFretLevel {
  level: number;
  name: string;
  /** Semitones above the root that the target note may be. */
  semitones: number[];
}

export const EAR_FRET_LEVELS: readonly EarFretLevel[] = [
  { level: 1, name: 'Root, 3rd, 5th, octave', semitones: [0, 4, 7, 12] },
  { level: 2, name: 'Major scale notes', semitones: [0, 2, 4, 5, 7, 9, 11, 12] },
  { level: 3, name: 'Any note in the octave', semitones: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] },
];

export interface ReadPlayLevel {
  level: number;
  name: string;
  /** Level in RHYTHM_LEVELS (music/rhythm.ts) for the rhythms. */
  rhythmLevel: number;
  /** Level in READING_LEVELS for the notes. */
  readingLevel: number;
  bpm: number;
}

/** Reading and playing a line: real notes with real rhythms, slower than rhythm-only drills. */
export const READ_PLAY_LEVELS: readonly ReadPlayLevel[] = [
  { level: 1, name: 'Quarter and half notes on the staff', rhythmLevel: 1, readingLevel: 3, bpm: 60 },
  { level: 2, name: 'Add rests', rhythmLevel: 2, readingLevel: 3, bpm: 60 },
  { level: 3, name: 'Eighth notes, down to open E', rhythmLevel: 3, readingLevel: 4, bpm: 60 },
  { level: 4, name: 'Off-beats, full range', rhythmLevel: 4, readingLevel: 6, bpm: 65 },
];

export interface ChordDegreeLevel {
  level: number;
  name: string;
  sevenths: boolean;
}

/** Naming the chord on a degree of a major key. */
export const CHORD_DEGREE_LEVELS: readonly ChordDegreeLevel[] = [
  { level: 1, name: 'Triads of the major scale', sevenths: false },
  { level: 2, name: '7th chords of the major scale', sevenths: true },
];

export interface ChordSetLevel {
  level: number;
  name: string;
  chords: ChordId[];
}

/** Spelling chord tones. */
export const CHORD_SPELL_LEVELS: readonly ChordSetLevel[] = [
  { level: 1, name: 'Major and minor triads', chords: ['maj', 'min'] },
  { level: 2, name: 'All triads', chords: ['maj', 'min', 'dim'] },
  { level: 3, name: '7th chords', chords: ['maj7', '7', 'm7', 'm7b5'] },
];

/** Naming a chord by ear. */
export const CHORD_QUALITY_LEVELS: readonly ChordSetLevel[] = [
  { level: 1, name: 'Major or minor', chords: ['maj', 'min'] },
  { level: 2, name: 'Major, minor or diminished', chords: ['maj', 'min', 'dim'] },
  { level: 3, name: 'maj7, 7 or m7', chords: ['maj7', '7', 'm7'] },
  { level: 4, name: 'All four 7th chords', chords: ['maj7', '7', 'm7', 'm7b5'] },
];

export interface ChordShapeLevel {
  level: number;
  name: string;
  voicings: VoicingId[];
  /** Chords to use; each voicing keeps only those it fits. */
  chords: ChordId[];
}

/** Playing chord shapes on the neck. */
export const CHORD_SHAPE_LEVELS: readonly ChordShapeLevel[] = [
  { level: 1, name: 'Triads, root position', voicings: ['triad-root'], chords: ['maj', 'min'] },
  {
    level: 2,
    name: 'Triads and inversions',
    voicings: ['triad-root', 'triad-first', 'triad-second'],
    chords: ['maj', 'min', 'dim'],
  },
  { level: 3, name: 'Closed 7th chords', voicings: ['closed'], chords: ['maj7', '7', 'm7', 'm7b5'] },
  { level: 4, name: 'Open 7th chords', voicings: ['open'], chords: ['maj7', '7', 'm7'] },
  { level: 5, name: 'Closed and open', voicings: ['closed', 'open'], chords: ['maj7', '7', 'm7', 'm7b5'] },
  { level: 6, name: 'Tenths', voicings: ['tenth'], chords: ['maj', 'min'] },
  { level: 7, name: 'Double stops', voicings: ['third-pair', 'fifth-pair'], chords: ['maj', 'min'] },
  { level: 8, name: 'Guide tones (3rd and 7th)', voicings: ['guide-tones'], chords: ['maj7', '7', 'm7'] },
];

export function levelOf<T extends { level: number }>(levels: readonly T[], level: number): T {
  const found = levels.find((l) => l.level === level);
  if (!found) throw new Error(`Unknown level ${level}`);
  return found;
}
