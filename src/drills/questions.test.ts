import { describe, expect, it } from 'vitest';
import { seededRng } from '../music/random';
import { midiOf, pitchLabel, samePitchName } from '../music/notes';
import {
  BASSES,
  BASS_IDS,
  DEFAULT_BASS,
  fingeringFor,
  hasString,
  highestMidi,
  lowestMidi,
  midiAt,
  positionsOf,
  type Bass,
} from '../music/fretboard';
import { chordType, diatonicChord, spellChord } from '../music/chords';

const LOWEST_MIDI = lowestMidi(DEFAULT_BASS);
const HIGHEST_MIDI = highestMidi(DEFAULT_BASS);
import { lowRootMidi, scaleType } from '../music/scales';
import {
  MAX_LEAP,
  RHYTHM_BARS,
  createQuestion,
  gradeRhythm,
  isFretAnswerCorrect,
  isNameAnswerCorrect,
  soundingOf,
  type DrillConfig,
  type Question,
  type ReadPlayQuestion,
  type RhythmQuestion,
} from './questions';
import {
  CHORD_DEGREE_LEVELS,
  CHORD_QUALITY_LEVELS,
  CHORD_SHAPE_LEVELS,
  CHORD_SPELL_LEVELS,
  EAR_FRET_LEVELS,
  INTERVAL_LEVELS,
  READING_LEVELS,
  READ_PLAY_LEVELS,
  SCALE_QUALITY_LEVELS,
} from './levels';
import {
  BEATS_PER_BAR,
  RHYTHM_LEVELS,
  beatMs,
  onsetsOf,
  parseRhythm,
  toleranceFor,
  totalBeats,
} from '../music/rhythm';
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
    expect(isFretAnswerCorrect(fret, { open: 28, fret: 0 })).toBe(true);
    expect(isFretAnswerCorrect(fret, { open: 28, fret: 12 })).toBe(false);
    // On a 5-string, the B string at fret 5 is the same note.
    expect(isFretAnswerCorrect(fret, { open: 23, fret: 5 })).toBe(true);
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

describe('rhythm questions', () => {
  it.each(RHYTHM_LEVELS.map((l) => l.level))('rhythm level %i gives two full bars', (level) => {
    for (const q of sample({ kind: 'rhythm', level }, 50)) {
      if (q.kind !== 'rhythm') throw new Error('wrong kind');
      expect(totalBeats(q.events)).toBe(RHYTHM_BARS * BEATS_PER_BAR);
      expect(q.input).toBe('tap');
    }
  });

  it.each(READ_PLAY_LEVELS.map((l) => l.level))(
    'read-play level %i: playable notes, small leaps, ties hold',
    (level) => {
      const def = READ_PLAY_LEVELS[level - 1];
      const allowed = READING_LEVELS[def.readingLevel - 1].notes.map(pitchLabel);
      for (const q of sample({ kind: 'read-play', level }, 50)) {
        if (q.kind !== 'read-play') throw new Error('wrong kind');
        expect(q.notes).toHaveLength(q.events.length);
        const played = onsetsOf(q.events).map((o) => q.notes[o.index]);
        played.forEach((n) => {
          expect(allowed).toContain(pitchLabel(n));
          expect(positionsOf(soundingOf(n)).length).toBeGreaterThan(0);
        });
        for (let i = 1; i < played.length; i++) {
          expect(Math.abs(midiOf(played[i]) - midiOf(played[i - 1]))).toBeLessThanOrEqual(MAX_LEAP);
        }
        q.events.forEach((e, i) => {
          if (e.tie) expect(q.notes[i + 1]).toEqual(q.notes[i]);
        });
      }
    },
  );
});

describe('gradeRhythm', () => {
  const rhythm: RhythmQuestion = {
    kind: 'rhythm',
    input: 'tap',
    events: parseRhythm('q q h | 8 8 qr h'),
    bpm: 60,
    note: { letter: 'D', accidental: 0, octave: 3 },
  };
  const start = 10_000;
  const beat = beatMs(60);
  const exact = [0, 1, 2, 4, 4.5, 6].map((b) => start + b * beat);

  it('passes a line played on time, ignoring taps along with the count-in', () => {
    const taps = [start - 4 * beat, start - 3 * beat, ...exact.map((t, i) => t + (i % 2 ? 15 : -10))];
    const grade = gradeRhythm(rhythm, { startMs: start, attacks: taps });
    expect(grade.correct).toBe(true);
    expect(grade.marked).toEqual([]);
    expect(grade.text).toContain('All 6 notes on time');
  });

  it('marks missed notes and counts extra taps', () => {
    const taps = [
      exact[0],
      exact[1] + toleranceFor(60) + 50,
      exact[2],
      exact[3],
      exact[4],
      exact[5],
      start + 3 * beat,
    ];
    const grade = gradeRhythm(rhythm, { startMs: start, attacks: taps });
    expect(grade.correct).toBe(false);
    expect(grade.marked).toEqual([1]);
    expect(grade.text).toContain('5 of 6 notes on time');
    expect(grade.text).toContain('2 extra taps');
  });

  it('says when the learner leans early or late', () => {
    const grade = gradeRhythm(rhythm, { startMs: start, attacks: exact.map((t) => t + 60) });
    expect(grade.correct).toBe(true);
    expect(grade.text).toContain('60 ms late');
  });

  it('checks pitches for read-and-play', () => {
    const q: ReadPlayQuestion = {
      kind: 'read-play',
      events: parseRhythm('h h | w'),
      bpm: 60,
      notes: ['D3', 'E3', 'F3'].map((n) => ({ letter: n[0] as 'D', accidental: 0 as const, octave: 3 })),
    };
    const times = [0, 2, 4].map((b) => start + b * beat);
    const right = q.notes.map(soundingOf);
    expect(gradeRhythm(q, { startMs: start, attacks: times, pitches: right }).correct).toBe(true);
    const wrong = gradeRhythm(q, { startMs: start, attacks: times, pitches: [right[0], right[1] + 2, null] });
    expect(wrong.correct).toBe(false);
    expect(wrong.marked).toEqual([1, 2]);
    expect(wrong.text).toContain('2 wrong notes');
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

describe('chord questions', () => {
  const sampleOn = (config: DrillConfig, bass: Bass, count = 200): Question[] => {
    const rng = seededRng(11);
    const out: Question[] = [];
    let prev: Question | undefined;
    for (let i = 0; i < count; i++) {
      prev = createQuestion(config, rng, prev, bass);
      out.push(prev);
    }
    return out;
  };

  it.each(CHORD_DEGREE_LEVELS.map((l) => l.level))('degree level %i asks for the right chord', (level) => {
    for (const q of sample({ kind: 'chord-degree', level })) {
      if (q.kind !== 'chord-degree') throw new Error('wrong kind');
      expect(q.degree).toBeGreaterThan(0);
      expect(q.answer).toEqual(diatonicChord(q.key, q.degree, q.sevenths));
      expect(q.sevenths).toBe(CHORD_DEGREE_LEVELS[level - 1].sevenths);
      expect(
        q.options.filter((o) => o.chord === q.answer.chord && samePitchName(o.root, q.answer.root)),
      ).toHaveLength(1);
    }
  });

  it.each(CHORD_SPELL_LEVELS.map((l) => l.level))('spell level %i asks for a real chord tone', (level) => {
    for (const q of sample({ kind: 'chord-spell', level })) {
      if (q.kind !== 'chord-spell') throw new Error('wrong kind');
      expect(CHORD_SPELL_LEVELS[level - 1].chords).toContain(q.chord);
      expect(q.toneIndex).toBeGreaterThan(0);
      const tones = spellChord(q.root, lowRootMidi(q.root), q.chord);
      expect(samePitchName(tones[q.toneIndex], q.answer)).toBe(true);
      expect(tones.every((n) => Math.abs(n.accidental) <= 1)).toBe(true);
      expect(q.options.filter((o) => samePitchName(o, q.answer))).toHaveLength(1);
      expect(new Set(q.options.map(pitchLabel)).size).toBe(q.options.length);
    }
  });

  it.each(CHORD_QUALITY_LEVELS.map((l) => l.level))('ear level %i plays the chord it names', (level) => {
    for (const q of sample({ kind: 'chord-quality', level })) {
      if (q.kind !== 'chord-quality') throw new Error('wrong kind');
      expect(q.options).toEqual(CHORD_QUALITY_LEVELS[level - 1].chords);
      expect(q.midis.map((m) => m - q.midis[0])).toEqual(chordType(q.chord).steps);
      expect(q.midis[0]).toBeGreaterThanOrEqual(36);
    }
  });

  it.each(CHORD_SHAPE_LEVELS.flatMap((l) => BASS_IDS.map((b) => [l.level, b] as const)))(
    'shape level %i on the %s bass asks for playable shapes',
    (level, bassId) => {
      const bass = BASSES[bassId];
      const def = CHORD_SHAPE_LEVELS[level - 1];
      for (const q of sampleOn({ kind: 'chord-shape', level }, bass)) {
        if (q.kind !== 'chord-shape') throw new Error('wrong kind');
        expect(def.voicings).toContain(q.voicing);
        expect(def.chords).toContain(q.chord);
        expect(q.shape.positions.map(midiAt)).toEqual(q.shape.midis);
        for (const p of q.shape.positions) {
          expect(hasString(bass, p.open)).toBe(true);
          expect(p.open).toBeGreaterThanOrEqual(28);
        }
      }
    },
  );

  it('uses the high C string only on the bass that has it', () => {
    const usesC = (bass: Bass) =>
      sampleOn({ kind: 'chord-shape', level: 3 }, bass).some(
        (q) => q.kind === 'chord-shape' && q.shape.positions.some((p) => p.open === 48),
      );
    expect(usesC(BASSES['five-high-c'])).toBe(true);
    expect(usesC(BASSES.four)).toBe(false);
  });

  it('keeps separate stats for playing chord shapes into the mic', () => {
    expect(drillKey({ kind: 'chord-shape', level: 3 })).toBe('chord-shape:3');
    expect(drillKey({ kind: 'chord-shape', level: 3, input: 'mic' })).toBe('chord-shape:3:mic');
  });
});
