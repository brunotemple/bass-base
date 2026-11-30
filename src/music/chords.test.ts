import { describe, expect, it } from 'vitest';
import {
  CHORD_TYPES,
  HIGHEST_SHAPE_START_FRET,
  LOWEST_CHORD_MIDI,
  MAX_SHAPE_SPAN,
  VOICINGS,
  chordShapes,
  chordSymbol,
  chordType,
  diatonicChord,
  samePitches,
  spellChord,
  spellsSimply,
} from './chords';
import { BASSES, BASS_IDS, FRET_COUNT, midiAt } from './fretboard';
import { midiOf, noteLabel, parsePitchName, pitchClassOf, pitchLabel } from './notes';
import { SCALE_ROOTS, lowRootMidi } from './scales';

const spell = (root: string, id: Parameters<typeof spellChord>[2]) => {
  const r = parsePitchName(root);
  return spellChord(r, lowRootMidi(r), id).map((n) => pitchLabel(n));
};

describe('chord spelling', () => {
  it('spells chords by letter', () => {
    expect(spell('C', 'maj7')).toEqual(['C', 'E', 'G', 'B']);
    expect(spell('Bb', '7')).toEqual(['B♭', 'D', 'F', 'A♭']);
    expect(spell('F#', 'm7b5')).toEqual(['F♯', 'A', 'C', 'E']);
    expect(spell('Eb', 'maj7')).toEqual(['E♭', 'G', 'B♭', 'D']);
    expect(spell('B', 'dim')).toEqual(['B', 'D', 'F']);
    expect(spell('Ab', 'min')).toEqual(['A♭', 'C♭', 'E♭']);
  });

  it('writes chord symbols', () => {
    expect(chordSymbol(parsePitchName('Bb'), 'maj7')).toBe('B♭maj7');
    expect(chordSymbol(parsePitchName('F#'), 'm7b5')).toBe('F♯m7♭5');
    expect(chordSymbol(parsePitchName('G'), 'maj')).toBe('G');
  });

  it('keeps steps, letters and degrees aligned', () => {
    for (const c of CHORD_TYPES) {
      expect(c.letterOffsets).toHaveLength(c.steps.length);
      expect(c.degrees).toHaveLength(c.steps.length);
    }
  });

  it('flags chords that need double accidentals', () => {
    expect(spellsSimply(parsePitchName('C'), 'maj7')).toBe(true);
    expect(spellsSimply(parsePitchName('Db'), 'dim')).toBe(false); // D♭ F♭ A♭♭
  });
});

describe('chords of the major scale', () => {
  it('builds the triads of C major', () => {
    const symbols = [0, 1, 2, 3, 4, 5, 6].map((d) => {
      const c = diatonicChord(parsePitchName('C'), d, false);
      return chordSymbol(c.root, c.chord);
    });
    expect(symbols).toEqual(['C', 'Dm', 'Em', 'F', 'G', 'Am', 'B°']);
  });

  it('builds the 7th chords of E♭ major', () => {
    const symbols = [0, 1, 2, 3, 4, 5, 6].map((d) => {
      const c = diatonicChord(parsePitchName('Eb'), d, true);
      return chordSymbol(c.root, c.chord);
    });
    expect(symbols).toEqual(['E♭maj7', 'Fm7', 'Gm7', 'A♭maj7', 'B♭7', 'Cm7', 'Dm7♭5']);
  });
});

describe('chord shapes', () => {
  const C = parsePitchName('C');
  const places = (shapes: ReturnType<typeof chordShapes>) =>
    shapes.map((s) => s.positions.map((p) => `${p.open}:${p.fret}`).join(' '));

  it('places the closed and open Cmaj7 shapes on the 4-string', () => {
    expect(places(chordShapes(C, 'maj7', 'closed', BASSES.four))).toContain('33:3 38:2 43:4');
    expect(places(chordShapes(C, 'maj7', 'open', BASSES.four))).toEqual(['28:8 38:9 43:9']);
    expect(places(chordShapes(C, 'maj', 'tenth', BASSES.four))).toContain('28:8 43:9');
  });

  it('adds high C string shapes only on the bass that has it', () => {
    const highC = places(chordShapes(C, 'maj7', 'open', BASSES['five-high-c']));
    expect(highC).toContain('33:3 43:4 48:4');
    expect(places(chordShapes(C, 'maj7', 'open', BASSES['five-low-b']))).toEqual(['28:8 38:9 43:9']);
  });

  it('never puts a shape on the low B string', () => {
    for (const v of VOICINGS)
      for (const chord of v.chords)
        for (const root of SCALE_ROOTS)
          for (const shape of chordShapes(root, chord, v.id, BASSES['five-low-b']))
            expect(shape.positions.every((p) => p.open >= 28)).toBe(true);
  });

  it('gives every chord, root and voicing a valid shape on every bass', () => {
    for (const id of BASS_IDS)
      for (const v of VOICINGS)
        for (const chord of v.chords)
          for (const root of SCALE_ROOTS) {
            const shapes = chordShapes(root, chord, v.id, BASSES[id]);
            expect(shapes.length, `${chordSymbol(root, chord)} ${v.id} on ${id}`).toBeGreaterThan(0);
            const type = chordType(chord);
            for (const s of shapes) {
              const frets = s.positions.map((p) => p.fret);
              expect(s.positions.map(midiAt)).toEqual(s.midis);
              expect(s.notes.map(midiOf)).toEqual(s.midis);
              expect(Math.max(...frets) - Math.min(...frets)).toBeLessThanOrEqual(MAX_SHAPE_SPAN);
              expect(Math.min(...frets)).toBeGreaterThanOrEqual(0);
              expect(Math.max(...frets)).toBeLessThanOrEqual(FRET_COUNT);
              expect(frets[0]).toBeLessThanOrEqual(HIGHEST_SHAPE_START_FRET);
              if (s.midis.length > 2) expect(s.midis[0]).toBeGreaterThanOrEqual(LOWEST_CHORD_MIDI);
              // Ascending, one note per string, and every note belongs to the chord.
              expect([...s.midis].sort((a, b) => a - b)).toEqual(s.midis);
              expect(new Set(s.positions.map((p) => p.open)).size).toBe(s.positions.length);
              for (const m of s.midis)
                expect(type.steps.map((st) => (pitchClassOf(root) + st) % 12)).toContain(m % 12);
            }
          }
  });

  it('spells shape notes with the chord’s letters', () => {
    const shape = chordShapes(parsePitchName('Bb'), '7', 'closed', BASSES.four)[0];
    expect(shape.notes.map(noteLabel)).toEqual(['B♭1', 'D2', 'A♭2']);
    expect(shape.degrees).toEqual(['1', '3', '♭7']);
  });

  it('compares pitch sets in any order', () => {
    expect(samePitches([36, 40, 47], [47, 36, 40])).toBe(true);
    expect(samePitches([36, 40, 47], [36, 40, 46])).toBe(false);
    expect(samePitches([36, 40], [36, 40, 47])).toBe(false);
  });
});
