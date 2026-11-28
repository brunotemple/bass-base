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
  /** When true, intervals may also be played downward. */
  descending: boolean;
}

export const INTERVAL_LEVELS: readonly IntervalLevel[] = [
  { level: 1, name: 'Fourths, fifths and octaves', semitones: [5, 7, 12], descending: false },
  { level: 2, name: 'Add major and minor thirds', semitones: [3, 4, 7, 12], descending: false },
  { level: 3, name: 'Major scale intervals', semitones: [2, 3, 4, 5, 7, 9, 12], descending: false },
  { level: 4, name: 'Every interval', semitones: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], descending: false },
  {
    level: 5,
    name: 'Every interval, up and down',
    semitones: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
    descending: true,
  },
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

export function levelOf<T extends { level: number }>(levels: readonly T[], level: number): T {
  const found = levels.find((l) => l.level === level);
  if (!found) throw new Error(`Unknown level ${level}`);
  return found;
}
