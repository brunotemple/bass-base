/**
 * Core pitch model.
 *
 * Pitches are MIDI numbers (C4 = 60, the bass open E string sounds E1 = 28).
 * A `SpelledNote` adds the letter name needed for notation, so that B♭ and A♯
 * stay distinct even though they share a MIDI number.
 */

export const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'] as const;
export type Letter = (typeof LETTERS)[number];

/** Pitch class (0 = C … 11 = B) of each natural letter. */
const LETTER_PITCH_CLASS: Record<Letter, number> = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11,
};

/** -2 = double flat, -1 = flat, 0 = natural, 1 = sharp, 2 = double sharp. */
export type Accidental = -2 | -1 | 0 | 1 | 2;

export interface SpelledNote {
  letter: Letter;
  accidental: Accidental;
  octave: number;
}

/** A note without octave, e.g. the root of a key. */
export interface PitchName {
  letter: Letter;
  accidental: Accidental;
}

const SHARP_SPELLINGS: PitchName[] = [
  { letter: 'C', accidental: 0 },
  { letter: 'C', accidental: 1 },
  { letter: 'D', accidental: 0 },
  { letter: 'D', accidental: 1 },
  { letter: 'E', accidental: 0 },
  { letter: 'F', accidental: 0 },
  { letter: 'F', accidental: 1 },
  { letter: 'G', accidental: 0 },
  { letter: 'G', accidental: 1 },
  { letter: 'A', accidental: 0 },
  { letter: 'A', accidental: 1 },
  { letter: 'B', accidental: 0 },
];

const FLAT_SPELLINGS: PitchName[] = [
  { letter: 'C', accidental: 0 },
  { letter: 'D', accidental: -1 },
  { letter: 'D', accidental: 0 },
  { letter: 'E', accidental: -1 },
  { letter: 'E', accidental: 0 },
  { letter: 'F', accidental: 0 },
  { letter: 'G', accidental: -1 },
  { letter: 'G', accidental: 0 },
  { letter: 'A', accidental: -1 },
  { letter: 'A', accidental: 0 },
  { letter: 'B', accidental: -1 },
  { letter: 'B', accidental: 0 },
];

export function mod12(n: number): number {
  return ((n % 12) + 12) % 12;
}

export function pitchClassOf(name: PitchName): number {
  return mod12(LETTER_PITCH_CLASS[name.letter] + name.accidental);
}

/**
 * MIDI number of a spelled note. Octave numbering follows the letter, so
 * B♯3 is MIDI 60 (same as C4) and C♭4 is MIDI 59 (same as B3).
 */
export function midiOf(note: SpelledNote): number {
  return (note.octave + 1) * 12 + LETTER_PITCH_CLASS[note.letter] + note.accidental;
}

/** Default spelling for a MIDI number. */
export function spellMidi(midi: number, preferFlats = false): SpelledNote {
  const name = (preferFlats ? FLAT_SPELLINGS : SHARP_SPELLINGS)[mod12(midi)];
  const octave = Math.floor(midi / 12) - 1;
  return { ...name, octave };
}

/** Index of a letter in C D E F G A B. */
export function letterIndex(letter: Letter): number {
  return LETTERS.indexOf(letter);
}

/**
 * Spell the pitch `midi` using a specific letter, choosing the octave and
 * accidental that make it match. Throws if it would need more than a double
 * accidental.
 */
export function spellWithLetter(midi: number, letter: Letter): SpelledNote {
  const natural = LETTER_PITCH_CLASS[letter];
  // Signed distance from the natural letter to the target pitch class, in -6..5.
  let diff = mod12(midi - natural);
  if (diff > 6) diff -= 12;
  if (diff < -2 || diff > 2) {
    throw new Error(`Cannot spell MIDI ${midi} with letter ${letter}`);
  }
  const accidental = diff as Accidental;
  const octave = Math.round((midi - accidental - natural) / 12) - 1;
  return { letter, accidental, octave };
}

const ACCIDENTAL_SYMBOL: Record<Accidental, string> = {
  [-2]: '𝄫',
  [-1]: '♭',
  0: '',
  1: '♯',
  2: '𝄪',
};

/** Display name without octave, e.g. "B♭". */
export function pitchLabel(name: PitchName): string {
  return name.letter + ACCIDENTAL_SYMBOL[name.accidental];
}

/** Display name with octave, e.g. "B♭2". */
export function noteLabel(note: SpelledNote): string {
  return pitchLabel(note) + note.octave;
}

/** Plain-ASCII spoken name for screen readers, e.g. "B flat". */
export function pitchSpokenLabel(name: PitchName): string {
  const words: Record<Accidental, string> = {
    [-2]: ' double flat',
    [-1]: ' flat',
    0: '',
    1: ' sharp',
    2: ' double sharp',
  };
  return name.letter + words[name.accidental];
}

const VEX_ACCIDENTAL: Record<Accidental, string> = {
  [-2]: 'bb',
  [-1]: 'b',
  0: '',
  1: '#',
  2: '##',
};

/** VexFlow key string, e.g. "bb/2". */
export function toVexKey(note: SpelledNote): string {
  return `${note.letter.toLowerCase()}${VEX_ACCIDENTAL[note.accidental]}/${note.octave}`;
}

/** VexFlow accidental code, or null for a natural. */
export function toVexAccidental(accidental: Accidental): string | null {
  return accidental === 0 ? null : VEX_ACCIDENTAL[accidental];
}

export function samePitchName(a: PitchName, b: PitchName): boolean {
  return a.letter === b.letter && a.accidental === b.accidental;
}

/** Parse names like "C", "Bb", "F#", "Eb2". Used by curriculum data and tests. */
export function parseNote(text: string): SpelledNote {
  const match = /^([A-G])(bb|b|##|#)?(-?\d+)$/.exec(text);
  if (!match) throw new Error(`Invalid note "${text}"`);
  return { ...parsePitchName(match[1] + (match[2] ?? '')), octave: Number(match[3]) };
}

export function parsePitchName(text: string): PitchName {
  const match = /^([A-G])(bb|b|##|#)?$/.exec(text);
  if (!match) throw new Error(`Invalid pitch name "${text}"`);
  const accidentals: Record<string, Accidental> = { bb: -2, b: -1, '': 0, '#': 1, '##': 2 };
  return { letter: match[1] as Letter, accidental: accidentals[match[2] ?? ''] };
}
