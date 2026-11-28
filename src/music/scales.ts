import {
  LETTERS,
  letterIndex,
  pitchClassOf,
  spellWithLetter,
  type PitchName,
  type SpelledNote,
} from './notes';

export type ScaleId =
  'major' | 'natural-minor' | 'major-pentatonic' | 'minor-pentatonic' | 'blues' | 'dorian' | 'mixolydian';

export interface ScaleType {
  id: ScaleId;
  name: string;
  /** Semitones above the root for each degree, ascending, without the octave. */
  steps: readonly number[];
  /**
   * Letter offset from the root for each degree. It decides the spelling:
   * in F major, degree 4 is offset 3 from F, so it is written B♭, not A♯.
   */
  letterOffsets: readonly number[];
  /** Degree labels relative to the major scale, e.g. "♭3". */
  degrees: readonly string[];
  /** One-line description shown in the explorer. */
  description: string;
}

export const SCALE_TYPES: readonly ScaleType[] = [
  {
    id: 'major',
    name: 'Major',
    steps: [0, 2, 4, 5, 7, 9, 11],
    letterOffsets: [0, 1, 2, 3, 4, 5, 6],
    degrees: ['1', '2', '3', '4', '5', '6', '7'],
    description: 'Bright and stable. The reference every other scale is compared to.',
  },
  {
    id: 'natural-minor',
    name: 'Natural minor',
    steps: [0, 2, 3, 5, 7, 8, 10],
    letterOffsets: [0, 1, 2, 3, 4, 5, 6],
    degrees: ['1', '2', '♭3', '4', '5', '♭6', '♭7'],
    description: 'Darker sound with a flat 3rd, 6th and 7th. Also called Aeolian.',
  },
  {
    id: 'major-pentatonic',
    name: 'Major pentatonic',
    steps: [0, 2, 4, 7, 9],
    letterOffsets: [0, 1, 2, 4, 5],
    degrees: ['1', '2', '3', '5', '6'],
    description: 'The major scale without the 4th and 7th. Hard to play a wrong note.',
  },
  {
    id: 'minor-pentatonic',
    name: 'Minor pentatonic',
    steps: [0, 3, 5, 7, 10],
    letterOffsets: [0, 2, 3, 4, 6],
    degrees: ['1', '♭3', '4', '5', '♭7'],
    description: 'Five notes behind countless rock, funk and blues bass lines.',
  },
  {
    id: 'blues',
    name: 'Blues',
    steps: [0, 3, 5, 6, 7, 10],
    letterOffsets: [0, 2, 3, 4, 4, 6],
    degrees: ['1', '♭3', '4', '♭5', '5', '♭7'],
    description: 'Minor pentatonic plus the ♭5 “blue note” as a passing tone.',
  },
  {
    id: 'dorian',
    name: 'Dorian',
    steps: [0, 2, 3, 5, 7, 9, 10],
    letterOffsets: [0, 1, 2, 3, 4, 5, 6],
    degrees: ['1', '2', '♭3', '4', '5', '6', '♭7'],
    description: 'Minor with a natural 6th. A staple of funk and modal jazz grooves.',
  },
  {
    id: 'mixolydian',
    name: 'Mixolydian',
    steps: [0, 2, 4, 5, 7, 9, 10],
    letterOffsets: [0, 1, 2, 3, 4, 5, 6],
    degrees: ['1', '2', '3', '4', '5', '6', '♭7'],
    description: 'Major with a flat 7th. The sound of dominant chords and a lot of rock.',
  },
];

export function scaleType(id: ScaleId): ScaleType {
  const found = SCALE_TYPES.find((s) => s.id === id);
  if (!found) throw new Error(`Unknown scale ${id}`);
  return found;
}

/**
 * Roots offered in the UI. Each one spells every scale above with at most
 * double accidentals; most need only single ones.
 */
export const SCALE_ROOTS: readonly PitchName[] = [
  { letter: 'C', accidental: 0 },
  { letter: 'D', accidental: -1 },
  { letter: 'D', accidental: 0 },
  { letter: 'E', accidental: -1 },
  { letter: 'E', accidental: 0 },
  { letter: 'F', accidental: 0 },
  { letter: 'F', accidental: 1 },
  { letter: 'G', accidental: 0 },
  { letter: 'A', accidental: -1 },
  { letter: 'A', accidental: 0 },
  { letter: 'B', accidental: -1 },
  { letter: 'B', accidental: 0 },
];

/**
 * Build one ascending octave of a scale, including the octave note on top.
 * `rootMidi` must have the pitch class of `root`.
 */
export function buildScale(root: PitchName, rootMidi: number, id: ScaleId): SpelledNote[] {
  if (pitchClassOf(root) !== ((rootMidi % 12) + 12) % 12) {
    throw new Error('rootMidi does not match root');
  }
  const type = scaleType(id);
  const rootLetter = letterIndex(root.letter);
  const notes = type.steps.map((step, i) => {
    const letter = LETTERS[(rootLetter + type.letterOffsets[i]) % 7];
    return spellWithLetter(rootMidi + step, letter);
  });
  notes.push(spellWithLetter(rootMidi + 12, root.letter));
  return notes;
}

/** Semitone offsets of one ascending octave, including the top octave (12). */
export function scaleSemitones(id: ScaleId): number[] {
  return [...scaleType(id).steps, 12];
}

/** True if `midi` belongs to the scale with root pitch class `rootPc`. */
export function inScale(midi: number, rootPc: number, id: ScaleId): boolean {
  const offset = (((midi - rootPc) % 12) + 12) % 12;
  return scaleType(id).steps.includes(offset);
}

/**
 * Sounding MIDI for a root low on the E string: E1 (open E) up to D♯2 (fret 11).
 * Gives every root a one-octave fingering that fits within 12 frets.
 */
export function lowRootMidi(root: PitchName): number {
  return 28 + ((pitchClassOf(root) - 4 + 12) % 12);
}
