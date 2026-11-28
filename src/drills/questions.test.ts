import { describe, expect, it } from 'vitest';
import { seededRng } from '../music/random';
import { midiOf, pitchLabel, samePitchName } from '../music/notes';
import { HIGHEST_MIDI, LOWEST_MIDI, fingeringFor, midiAt, positionsOf } from '../music/fretboard';
import { scaleType } from '../music/scales';
import {
  createQuestion,
  isFretAnswerCorrect,
  isNameAnswerCorrect,
  soundingOf,
  type DrillConfig,
  type Question,
} from './questions';
import { EAR_FRET_LEVELS, INTERVAL_LEVELS, READING_LEVELS, SCALE_QUALITY_LEVELS } from './levels';
import { drillKey } from './drillKey';

function sample(config: DrillConfig, count = 200): Question[] {
  const rng = seededRng(42);
  const out: Question[] = [];
  let prev: Question | undefined;
  for (let i = 0; i < count; i++) {
    prev = createQuestion(config, rng, prev);
    out.push(prev);
  }
  return out;
}

describe('reading questions', () => {
  it.each(READING_LEVELS.map((l) => l.level))('level %i stays within its notes and on the neck', (level) => {
    const def = READING_LEVELS[level - 1];
    const qs = sample({ kind: 'read-name', level });
    for (const q of qs) {
      if (q.kind !== 'read-name') throw new Error('wrong kind');
      expect(def.notes.some((n) => n.letter === q.note.letter && n.octave === q.note.octave)).toBe(true);
      if (!def.accidentals) expect(q.note.accidental).toBe(0);
      expect(positionsOf(soundingOf(q.note)).length).toBeGreaterThan(0);
    }
  });

  it('never repeats the same note twice in a row', () => {
    const qs = sample({ kind: 'read-name', level: 3 });
    for (let i = 1; i < qs.length; i++) {
      const [a, b] = [qs[i - 1], qs[i]];
      if (a.kind === 'read-name' && b.kind === 'read-name') {
        expect(midiOf(a.note) === midiOf(b.note) && a.note.letter === b.note.letter).toBe(false);
      }
    }
  });

  it('includes sharps and flats at the accidentals level, without E♯ B♯ F♭ C♭', () => {
    const qs = sample({ kind: 'read-name', level: 7 });
    const labels = new Set(qs.map((q) => (q.kind === 'read-name' ? pitchLabel(q.note) : '')));
    expect([...labels].some((l) => l.includes('♯'))).toBe(true);
    expect([...labels].some((l) => l.includes('♭'))).toBe(true);
    for (const bad of ['E♯', 'B♯', 'F♭', 'C♭']) expect(labels.has(bad)).toBe(false);
  });

  it('checks name and fret answers', () => {
    const q = createQuestion({ kind: 'read-name', level: 1 }, seededRng(1));
    if (q.kind !== 'read-name') throw new Error('wrong kind');
    expect(isNameAnswerCorrect(q, q.note)).toBe(true);
    expect(isNameAnswerCorrect(q, { letter: q.note.letter === 'C' ? 'D' : 'C', accidental: 0 })).toBe(false);

    // Written E2 is the open E string.
    const fret = {
      kind: 'read-fret' as const,
      input: 'tap' as const,
      note: { letter: 'E' as const, accidental: 0 as const, octave: 2 },
    };
    expect(isFretAnswerCorrect(fret, { string: 0, fret: 0 })).toBe(true);
    expect(isFretAnswerCorrect(fret, { string: 0, fret: 12 })).toBe(false);
  });
});

describe('ear questions', () => {
  it.each(INTERVAL_LEVELS.map((l) => l.level))('interval level %i keeps both notes on the neck', (level) => {
    const def = INTERVAL_LEVELS[level - 1];
    for (const q of sample({ kind: 'interval', level })) {
      if (q.kind !== 'interval') throw new Error('wrong kind');
      const second =
        q.direction === 'up' ? q.rootMidi + q.interval.semitones : q.rootMidi - q.interval.semitones;
      for (const m of [q.rootMidi, second]) {
        expect(m).toBeGreaterThanOrEqual(LOWEST_MIDI);
        expect(m).toBeLessThanOrEqual(HIGHEST_MIDI);
      }
      expect(def.semitones).toContain(q.interval.semitones);
      if (!def.descending) expect(q.direction).toBe('up');
      expect(() => fingeringFor([Math.min(q.rootMidi, second), Math.max(q.rootMidi, second)])).not.toThrow();
    }
  });

  it('plays descending intervals at the top level', () => {
    const qs = sample({ kind: 'interval', level: 5 });
    expect(qs.some((q) => q.kind === 'interval' && q.direction === 'down')).toBe(true);
  });

  it.each(SCALE_QUALITY_LEVELS.map((l) => l.level))('scale quality level %i offers the answer', (level) => {
    for (const q of sample({ kind: 'scale-quality', level })) {
      if (q.kind !== 'scale-quality') throw new Error('wrong kind');
      expect(q.options).toContain(q.scale);
      expect(q.rootMidi + 12).toBeLessThanOrEqual(HIGHEST_MIDI);
    }
  });

  it.each(EAR_FRET_LEVELS.map((l) => l.level))('ear-fret level %i targets reachable notes', (level) => {
    const def = EAR_FRET_LEVELS[level - 1];
    for (const q of sample({ kind: 'ear-fret', level })) {
      if (q.kind !== 'ear-fret') throw new Error('wrong kind');
      expect(def.semitones).toContain(q.targetMidi - midiAt(q.root));
      expect(positionsOf(q.targetMidi).length).toBeGreaterThan(0);
    }
  });
});

describe('scale questions', () => {
  it('degree questions have four unique options including the answer', () => {
    for (const q of sample({ kind: 'scale-degree', scales: ['major', 'natural-minor', 'blues'] })) {
      if (q.kind !== 'scale-degree') throw new Error('wrong kind');
      expect(q.options).toHaveLength(4);
      expect(q.options.filter((o) => samePitchName(o, q.answer))).toHaveLength(1);
      expect(new Set(q.options.map(pitchLabel)).size).toBe(4);
      expect(q.degreeIndex).toBeGreaterThan(0);
      expect(q.degreeIndex).toBeLessThan(scaleType(q.scale).steps.length);
    }
  });

  it('build questions start on the E string and fit the neck', () => {
    for (const q of sample({ kind: 'scale-build', scales: ['major', 'minor-pentatonic', 'mixolydian'] })) {
      if (q.kind !== 'scale-build') throw new Error('wrong kind');
      expect(midiAt(q.rootPosition)).toBe(q.midis[0]);
      expect(q.notes.map(midiOf)).toEqual(q.midis);
      expect(fingeringFor(q.midis).map(midiAt)).toEqual(q.midis);
    }
  });
});

describe('drillKey', () => {
  it('is stable regardless of scale order', () => {
    expect(drillKey({ kind: 'scale-build', scales: ['major', 'blues'] })).toBe(
      drillKey({ kind: 'scale-build', scales: ['blues', 'major'] }),
    );
    expect(drillKey({ kind: 'interval', level: 2 })).toBe('interval:2');
  });
});
