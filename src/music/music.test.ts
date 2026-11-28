import { describe, expect, it } from 'vitest';
import {
  midiOf,
  noteLabel,
  parseNote,
  parsePitchName,
  pitchLabel,
  spellMidi,
  spellWithLetter,
  toVexKey,
} from './notes';
import { SCALE_ROOTS, SCALE_TYPES, buildScale, inScale, lowRootMidi, scaleSemitones } from './scales';
import { FRET_COUNT, fingeringFor, midiAt, positionsOf, soundingMidi, writtenMidi } from './fretboard';
import { describeStaffPosition, stepsAboveBottomLine } from './staffPosition';
import { INTERVALS, intervalBySemitones } from './intervals';
import { LETTERS, letterIndex } from './notes';

describe('notes', () => {
  it('converts spelled notes to MIDI', () => {
    expect(midiOf(parseNote('C4'))).toBe(60);
    expect(midiOf(parseNote('E1'))).toBe(28);
    expect(midiOf(parseNote('Bb2'))).toBe(46);
    expect(midiOf(parseNote('F#3'))).toBe(54);
    expect(midiOf(parseNote('Cb4'))).toBe(59);
    expect(midiOf(parseNote('B#3'))).toBe(60);
  });

  it('spells MIDI with sharps or flats', () => {
    expect(noteLabel(spellMidi(61))).toBe('C♯4');
    expect(noteLabel(spellMidi(61, true))).toBe('D♭4');
    expect(noteLabel(spellMidi(28))).toBe('E1');
  });

  it('spells a pitch with a required letter, across octave boundaries', () => {
    expect(spellWithLetter(60, 'B')).toEqual({ letter: 'B', accidental: 1, octave: 3 });
    expect(spellWithLetter(59, 'C')).toEqual({ letter: 'C', accidental: -1, octave: 4 });
    expect(spellWithLetter(46, 'B')).toEqual({ letter: 'B', accidental: -1, octave: 2 });
    expect(spellWithLetter(46, 'A')).toEqual({ letter: 'A', accidental: 1, octave: 2 });
    expect(() => spellWithLetter(60, 'E')).toThrow();
  });

  it('formats VexFlow keys', () => {
    expect(toVexKey(parseNote('Bb2'))).toBe('bb/2');
    expect(toVexKey(parseNote('F#3'))).toBe('f#/3');
    expect(toVexKey(parseNote('E2'))).toBe('e/2');
  });

  it('parses pitch names and rejects junk', () => {
    expect(pitchLabel(parsePitchName('Eb'))).toBe('E♭');
    expect(() => parseNote('H2')).toThrow();
    expect(() => parsePitchName('C4')).toThrow();
  });
});

describe('intervals', () => {
  it('covers unison to octave', () => {
    expect(INTERVALS.map((i) => i.semitones)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    expect(intervalBySemitones(7).short).toBe('P5');
    expect(() => intervalBySemitones(13)).toThrow();
  });
});

describe('scales', () => {
  const names = (root: string, id: (typeof SCALE_TYPES)[number]['id']) => {
    const r = parsePitchName(root);
    return buildScale(r, lowRootMidi(r), id).map(pitchLabel).join(' ');
  };

  it('spells common scales correctly', () => {
    expect(names('C', 'major')).toBe('C D E F G A B C');
    expect(names('F', 'major')).toBe('F G A B♭ C D E F');
    expect(names('E', 'major')).toBe('E F♯ G♯ A B C♯ D♯ E');
    expect(names('A', 'natural-minor')).toBe('A B C D E F G A');
    expect(names('C', 'natural-minor')).toBe('C D E♭ F G A♭ B♭ C');
    expect(names('A', 'minor-pentatonic')).toBe('A C D E G A');
    expect(names('G', 'major-pentatonic')).toBe('G A B D E G');
    expect(names('E', 'blues')).toBe('E G A B♭ B D E');
    expect(names('D', 'dorian')).toBe('D E F G A B C D');
    expect(names('G', 'mixolydian')).toBe('G A B C D E F G');
  });

  it('builds every root and scale with ascending letters and the right pitches', () => {
    for (const root of SCALE_ROOTS) {
      for (const type of SCALE_TYPES) {
        const rootMidi = lowRootMidi(root);
        const notes = buildScale(root, rootMidi, type.id);
        expect(notes.map(midiOf)).toEqual(scaleSemitones(type.id).map((s) => rootMidi + s));
        // Letters follow the scale's letter offsets.
        notes.slice(0, -1).forEach((n, i) => {
          expect(n.letter).toBe(LETTERS[(letterIndex(root.letter) + type.letterOffsets[i]) % 7]);
        });
        expect(type.steps.length).toBe(type.letterOffsets.length);
        expect(type.steps.length).toBe(type.degrees.length);
      }
    }
  });

  it('places low roots on the E string', () => {
    for (const root of SCALE_ROOTS) {
      const midi = lowRootMidi(root);
      expect(midi).toBeGreaterThanOrEqual(28);
      expect(midi).toBeLessThanOrEqual(39);
    }
  });

  it('checks membership', () => {
    expect(inScale(36 + 3, 0, 'natural-minor')).toBe(true);
    expect(inScale(36 + 4, 0, 'natural-minor')).toBe(false);
  });
});

describe('fretboard', () => {
  it('maps positions to sounding pitches', () => {
    expect(midiAt({ string: 0, fret: 0 })).toBe(28);
    expect(midiAt({ string: 3, fret: 12 })).toBe(55);
    expect(writtenMidi(28)).toBe(40);
    expect(soundingMidi(40)).toBe(28);
  });

  it('finds every position of a pitch', () => {
    expect(positionsOf(38)).toEqual([
      { string: 0, fret: 10 },
      { string: 1, fret: 5 },
      { string: 2, fret: 0 },
    ]);
    expect(positionsOf(27)).toEqual([]);
  });

  it('fingers every scale with ascending strings and the right pitches', () => {
    for (const root of SCALE_ROOTS) {
      for (const type of SCALE_TYPES) {
        const midis = scaleSemitones(type.id).map((s) => lowRootMidi(root) + s);
        const fingering = fingeringFor(midis);
        expect(fingering.map(midiAt)).toEqual(midis);
        fingering.forEach((p, i) => {
          expect(p.fret).toBeGreaterThanOrEqual(0);
          expect(p.fret).toBeLessThanOrEqual(FRET_COUNT);
          if (i > 0) expect(p.string).toBeGreaterThanOrEqual(fingering[i - 1].string);
        });
        const frets = fingering.map((p) => p.fret);
        expect(Math.max(...frets) - Math.min(...frets)).toBeLessThanOrEqual(5);
      }
    }
  });

  it('fingers any two-note interval on the neck', () => {
    for (let a = 28; a <= 54; a++) {
      for (let b = a + 1; b <= Math.min(a + 12, 55); b++) {
        expect(fingeringFor([a, b]).map(midiAt)).toEqual([a, b]);
      }
    }
  });
});

describe('staff position', () => {
  it('counts steps from the bottom line', () => {
    expect(stepsAboveBottomLine(parseNote('G2'))).toBe(0);
    expect(stepsAboveBottomLine(parseNote('A3'))).toBe(8);
    expect(stepsAboveBottomLine(parseNote('E2'))).toBe(-2);
  });

  it('describes positions in words', () => {
    expect(describeStaffPosition(parseNote('G2'))).toBe('the 1st line from the bottom');
    expect(describeStaffPosition(parseNote('D3'))).toBe('the middle (3rd) line');
    expect(describeStaffPosition(parseNote('A2'))).toBe('the 1st space from the bottom');
    expect(describeStaffPosition(parseNote('F2'))).toBe('the space just below the staff');
    expect(describeStaffPosition(parseNote('E2'))).toBe('one ledger line below the staff');
    expect(describeStaffPosition(parseNote('B3'))).toBe('the space just above the staff');
    expect(describeStaffPosition(parseNote('C4'))).toBe('one ledger line above the staff');
    expect(describeStaffPosition(parseNote('D4'))).toBe('above one ledger line');
  });
});
