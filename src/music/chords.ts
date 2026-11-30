/**
 * Chords: chord types spelled by letter, the chords of the major scale, and
 * chord shapes (voicings) placed on a bass neck.
 *
 * Pitches are SOUNDING MIDI numbers, as in `fretboard.ts`.
 */

import { FRET_COUNT, type Bass, type BassString, type FretPosition } from './fretboard';
import {
  LETTERS,
  letterIndex,
  pitchClassOf,
  pitchLabel,
  spellWithLetter,
  type PitchName,
  type SpelledNote,
} from './notes';
import { buildScale, lowRootMidi } from './scales';

export type ChordId = 'maj' | 'min' | 'dim' | 'maj7' | '7' | 'm7' | 'm7b5';

export interface ChordType {
  id: ChordId;
  name: string;
  /** Written after the root in a chord symbol: "m7" in "Am7". */
  suffix: string;
  /** Semitones above the root for each chord tone. */
  steps: readonly number[];
  /** Letter offset from the root for each tone, which decides the spelling (C E G, never C F♭ G). */
  letterOffsets: readonly number[];
  /** Tone labels relative to the major scale, e.g. "♭3". */
  degrees: readonly string[];
}

export const CHORD_TYPES: readonly ChordType[] = [
  {
    id: 'maj',
    name: 'Major',
    suffix: '',
    steps: [0, 4, 7],
    letterOffsets: [0, 2, 4],
    degrees: ['1', '3', '5'],
  },
  {
    id: 'min',
    name: 'Minor',
    suffix: 'm',
    steps: [0, 3, 7],
    letterOffsets: [0, 2, 4],
    degrees: ['1', '♭3', '5'],
  },
  {
    id: 'dim',
    name: 'Diminished',
    suffix: '°',
    steps: [0, 3, 6],
    letterOffsets: [0, 2, 4],
    degrees: ['1', '♭3', '♭5'],
  },
  {
    id: 'maj7',
    name: 'Major 7th',
    suffix: 'maj7',
    steps: [0, 4, 7, 11],
    letterOffsets: [0, 2, 4, 6],
    degrees: ['1', '3', '5', '7'],
  },
  {
    id: '7',
    name: 'Dominant 7th',
    suffix: '7',
    steps: [0, 4, 7, 10],
    letterOffsets: [0, 2, 4, 6],
    degrees: ['1', '3', '5', '♭7'],
  },
  {
    id: 'm7',
    name: 'Minor 7th',
    suffix: 'm7',
    steps: [0, 3, 7, 10],
    letterOffsets: [0, 2, 4, 6],
    degrees: ['1', '♭3', '5', '♭7'],
  },
  {
    id: 'm7b5',
    name: 'Minor 7th ♭5',
    suffix: 'm7♭5',
    steps: [0, 3, 6, 10],
    letterOffsets: [0, 2, 4, 6],
    degrees: ['1', '♭3', '♭5', '♭7'],
  },
];

export const TRIAD_IDS: readonly ChordId[] = ['maj', 'min', 'dim'];
export const SEVENTH_IDS: readonly ChordId[] = ['maj7', '7', 'm7', 'm7b5'];

export function chordType(id: ChordId): ChordType {
  const found = CHORD_TYPES.find((c) => c.id === id);
  if (!found) throw new Error(`Unknown chord ${id}`);
  return found;
}

/** A chord symbol such as "B♭maj7" or "F♯m7♭5". */
export function chordSymbol(root: PitchName, id: ChordId): string {
  return pitchLabel(root) + chordType(id).suffix;
}

/** The chord's tones, root first, spelled by letter. `rootMidi` must have the pitch class of `root`. */
export function spellChord(root: PitchName, rootMidi: number, id: ChordId): SpelledNote[] {
  if (pitchClassOf(root) !== ((rootMidi % 12) + 12) % 12) throw new Error('rootMidi does not match root');
  const type = chordType(id);
  const rootLetter = letterIndex(root.letter);
  return type.steps.map((step, i) =>
    spellWithLetter(rootMidi + step, LETTERS[(rootLetter + type.letterOffsets[i]) % 7]),
  );
}

/** True when every tone spells with at most one sharp or flat. */
export function spellsSimply(root: PitchName, id: ChordId): boolean {
  return spellChord(root, lowRootMidi(root), id).every((n) => Math.abs(n.accidental) <= 1);
}

// ── The chords of the major scale ──────────────────────────────────────────

const DIATONIC_TRIADS: readonly ChordId[] = ['maj', 'min', 'min', 'maj', 'maj', 'min', 'dim'];
const DIATONIC_SEVENTHS: readonly ChordId[] = ['maj7', 'm7', 'm7', 'maj7', '7', 'm7', 'm7b5'];

/** Roman numerals for the chords of the major scale. */
export const ROMAN_TRIADS: readonly string[] = ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°'];
export const ROMAN_SEVENTHS: readonly string[] = ['Imaj7', 'ii7', 'iii7', 'IVmaj7', 'V7', 'vi7', 'viiø7'];

export interface DiatonicChord {
  root: PitchName;
  chord: ChordId;
}

/** The chord built on scale degree `degree` (0 = the key note) of a major key. */
export function diatonicChord(key: PitchName, degree: number, sevenths: boolean): DiatonicChord {
  if (degree < 0 || degree > 6) throw new Error(`No degree ${degree}`);
  const note = buildScale(key, lowRootMidi(key), 'major')[degree];
  return {
    root: { letter: note.letter, accidental: note.accidental },
    chord: (sevenths ? DIATONIC_SEVENTHS : DIATONIC_TRIADS)[degree],
  };
}

// ── Voicings: chord shapes on the neck ─────────────────────────────────────

export type VoicingId =
  | 'triad-root'
  | 'triad-first'
  | 'triad-second'
  | 'closed'
  | 'open'
  | 'tenth'
  | 'third-pair'
  | 'fifth-pair'
  | 'guide-tones';

/** One note of a shape: which chord tone, how many octaves up, and which string (counted from the shape's lowest). */
interface ShapeTone {
  tone: number;
  octave: number;
  string: number;
}

export interface Voicing {
  id: VoicingId;
  name: string;
  /** What the shape is, in a few words. */
  description: string;
  chords: readonly ChordId[];
  /** The shape's notes, lowest first. */
  tones: (chord: ChordId) => readonly ShapeTone[];
}

const t = (tone: number, string: number, octave = 0): ShapeTone => ({ tone, octave, string });

export const VOICINGS: readonly Voicing[] = [
  {
    id: 'triad-root',
    name: 'Triad, root position',
    description: 'Root, 3rd and 5th on three neighbouring strings',
    chords: TRIAD_IDS,
    tones: () => [t(0, 0), t(1, 1), t(2, 2)],
  },
  {
    id: 'triad-first',
    name: 'Triad, 1st inversion',
    description: '3rd at the bottom, then the 5th and the root',
    chords: TRIAD_IDS,
    tones: () => [t(1, 0), t(2, 1), t(0, 2, 1)],
  },
  {
    id: 'triad-second',
    name: 'Triad, 2nd inversion',
    description: '5th at the bottom, then the root and the 3rd',
    chords: TRIAD_IDS,
    tones: () => [t(2, 0), t(0, 1, 1), t(1, 2, 1)],
  },
  {
    id: 'closed',
    name: 'Closed voicing',
    description: 'Root, 3rd and 7th on three neighbouring strings',
    chords: SEVENTH_IDS,
    // A m7♭5 keeps its ♭5, the note that sets it apart from a m7.
    tones: (chord) => (chord === 'm7b5' ? [t(0, 0), t(2, 1), t(3, 2)] : [t(0, 0), t(1, 1), t(3, 2)]),
  },
  {
    id: 'open',
    name: 'Open voicing',
    description: 'Root, then the 7th and the 3rd above it, skipping a string',
    chords: ['maj7', '7', 'm7'],
    tones: () => [t(0, 0), t(3, 2), t(1, 3, 1)],
  },
  {
    id: 'tenth',
    name: 'Tenth',
    description: 'Root and the 3rd an octave up, three strings higher',
    chords: ['maj', 'min'],
    tones: () => [t(0, 0), t(1, 3, 1)],
  },
  {
    id: 'third-pair',
    name: 'Double stop, 3rd',
    description: 'Root and 3rd on neighbouring strings',
    chords: ['maj', 'min'],
    tones: () => [t(0, 0), t(1, 1)],
  },
  {
    id: 'fifth-pair',
    name: 'Double stop, 5th',
    description: 'Root and 5th on neighbouring strings',
    chords: ['maj', 'min'],
    tones: () => [t(0, 0), t(2, 1)],
  },
  {
    id: 'guide-tones',
    name: 'Guide tones',
    description: 'Just the 3rd and the 7th, on neighbouring strings',
    chords: ['maj7', '7', 'm7'],
    tones: () => [t(1, 0), t(3, 1)],
  },
];

export function voicing(id: VoicingId): Voicing {
  const found = VOICINGS.find((v) => v.id === id);
  if (!found) throw new Error(`Unknown voicing ${id}`);
  return found;
}

/** Widest fret stretch allowed inside a shape (lowest to highest fret). */
export const MAX_SHAPE_SPAN = 4;
/** Shapes with three or more notes start no lower than G1 (E string, fret 3): lower, chords turn to mud. */
export const LOWEST_CHORD_MIDI = 31;
/** Two-note shapes may start on F1 (E string, fret 1), where tenths still sound clear. */
export const LOWEST_PAIR_MIDI = 29;
/** Highest fret a shape's lowest note starts on, so shapes stay in the comfortable part of the neck. */
export const HIGHEST_SHAPE_START_FRET = 15;
/** Chord roots never go on the low B string: a 5-string plays the same shapes as a 4-string. */
export const LOWEST_SHAPE_STRING = 28;

export interface ChordShape {
  /** Positions, lowest note first. */
  positions: FretPosition[];
  /** Sounding pitches, aligned with `positions`. */
  midis: number[];
  /** Spelled sounding notes, aligned with `positions`. */
  notes: SpelledNote[];
  /** Chord tone labels ("1", "♭3"…), aligned with `positions`. */
  degrees: string[];
}

/**
 * Every playable place for a chord shape on `bass`: on each string set that
 * starts on E or higher (never the low B), in each octave that fits frets
 * 0–22, within a four-fret stretch and above the muddy low register.
 */
export function chordShapes(root: PitchName, chord: ChordId, voicingId: VoicingId, bass: Bass): ChordShape[] {
  const v = voicing(voicingId);
  if (!v.chords.includes(chord)) throw new Error(`${voicingId} doesn't fit a ${chord} chord`);
  const type = chordType(chord);
  const tones = v.tones(chord);
  const spelled = spellChord(root, lowRootMidi(root), chord);
  const reach = Math.max(...tones.map((x) => x.string));
  const lowest = tones.length > 2 ? LOWEST_CHORD_MIDI : LOWEST_PAIR_MIDI;
  const strings: readonly BassString[] = bass.strings;
  const shapes: ChordShape[] = [];

  strings.forEach((low, i) => {
    if (low.openMidi < LOWEST_SHAPE_STRING || i + reach >= strings.length) return;
    const first = tones[0];
    const firstPc = pitchClassOf(root) + type.steps[first.tone];
    for (let fret = 0; fret <= HIGHEST_SHAPE_START_FRET; fret++) {
      const midi = low.openMidi + fret;
      if ((((midi - firstPc) % 12) + 12) % 12 !== 0) continue;
      // The root's pitch in this octave, so every tone keeps its place in the shape.
      const rootMidi = midi - type.steps[first.tone] - 12 * first.octave;
      const midis = tones.map((x) => rootMidi + type.steps[x.tone] + 12 * x.octave);
      const positions = tones.map((x, k) => {
        const s = strings[i + x.string];
        return { open: s.openMidi, fret: midis[k] - s.openMidi };
      });
      const frets = positions.map((p) => p.fret);
      if (Math.min(...frets) < 0 || Math.max(...frets) > FRET_COUNT) continue;
      if (Math.max(...frets) - Math.min(...frets) > MAX_SHAPE_SPAN) continue;
      if (midis[0] < lowest) continue;
      shapes.push({
        positions,
        midis,
        notes: tones.map((x, k) => spellWithLetter(midis[k], spelled[x.tone].letter)),
        degrees: tones.map((x) => type.degrees[x.tone]),
      });
    }
  });
  return shapes;
}

/** True if two sets of pitches hold the same notes, whatever the order. */
export function samePitches(a: readonly number[], b: readonly number[]): boolean {
  if (a.length !== b.length) return false;
  const x = [...a].sort((p, q) => p - q);
  const y = [...b].sort((p, q) => p - q);
  return x.every((m, i) => m === y[i]);
}
