import { describe, expect, it } from 'vitest';
import type { ChordCheck } from '../audio/chord';
import { BASSES, DEFAULT_BASS, midiAt, positionsOf } from '../music/fretboard';
import { intervalBySemitones } from '../music/intervals';
import { beatMs, parseRhythm, toleranceFor } from '../music/rhythm';
import { seededRng } from '../music/random';
import {
  HINT_AFTER_MISTAKES,
  MAX_STRUMS,
  clearMistake,
  gradeRhythm,
  judge,
  playScaleNote,
  playShapeNote,
  scaleRunHint,
  startScaleRun,
  startShapeRun,
  strumShape,
  type ScaleRun,
  type ShapeRun,
} from './judge';
import {
  createQuestion,
  soundingOf,
  type ChordShapeQuestion,
  type DrillConfig,
  type EarFretQuestion,
  type Question,
  type ReadFretQuestion,
  type ReadPlayQuestion,
  type RhythmQuestion,
  type ScaleBuildQuestion,
} from './questions';

function question<K extends Question['kind']>(config: DrillConfig & { kind: K }, seed = 1) {
  return createQuestion(config, seededRng(seed)) as Extract<Question, { kind: K }>;
}

/** Written E2: the open E string. */
const openE = (input: 'tap' | 'mic'): ReadFretQuestion => ({
  kind: 'read-fret',
  input,
  note: { letter: 'E', accidental: 0, octave: 2 },
});

describe('judge: reading', () => {
  it('names the note and where it sits', () => {
    const q = question({ kind: 'read-name', level: 1 });
    expect(judge(q, q.note)).toEqual({ correct: true, text: expect.stringMatching(/^Yes, .* It sits on/) });
    const other = { letter: q.note.letter === 'C' ? 'D' : 'C', accidental: 0 } as const;
    expect(judge(q, other)?.correct).toBe(false);
  });

  it('accepts any place on the neck that sounds the note, and lists them', () => {
    expect(judge(openE('tap'), { tapped: { open: 28, fret: 0 } })?.correct).toBe(true);
    expect(judge(openE('tap'), { tapped: { open: 28, fret: 12 } })?.correct).toBe(false);
    // On a 5-string, the B string at fret 5 is the same note, and the text says so.
    const verdict = judge(openE('tap'), { tapped: { open: 23, fret: 5 } }, BASSES['five-low-b']);
    expect(verdict?.correct).toBe(true);
    expect(verdict?.text).toContain('Every place to play it: B string fret 5, open E');
  });

  it('names octave mistakes when the note is played', () => {
    expect(judge(openE('mic'), { played: 28 })?.correct).toBe(true);
    const high = judge(openE('mic'), { played: 40 });
    expect(high).toEqual({ correct: false, text: expect.stringContaining('an octave too high') });
    const q = { ...openE('mic'), note: { letter: 'E', accidental: 0, octave: 3 } } as const;
    expect(judge(q, { played: 28 })?.text).toContain('an octave too low');
    expect(judge(openE('mic'), { played: 29 })?.text).toMatch(/^You played F\. E is at: open E\./);
  });
});

describe('judge: ear', () => {
  // Root A1 (E string fret 5), target the 5th above: E2.
  const earFret = (targetMidi: number): EarFretQuestion => ({
    kind: 'ear-fret',
    input: 'mic',
    root: { open: 28, fret: 5 },
    targetMidi,
  });

  it('ignores the root played for bearings, unless the root is the answer', () => {
    expect(judge(earFret(40), { played: 33 })).toBeNull();
    expect(judge(earFret(33), { played: 33 })?.correct).toBe(true);
  });

  it('checks tapped and played notes by pitch', () => {
    expect(judge(earFret(40), { tapped: { open: 33, fret: 7 } })?.correct).toBe(true);
    expect(judge(earFret(40), { tapped: { open: 33, fret: 6 } })?.text).toContain(
      'perfect 5th above the root',
    );
    expect(judge(earFret(40), { played: 52 })?.text).toMatch(/^Right note, wrong octave/);
    expect(judge(earFret(40), { played: 41 })?.text).toMatch(/^You played F\./);
  });

  it('judges picked intervals and scales', () => {
    const q = question({ kind: 'interval', level: 1 });
    const frets = q.interval.semitones === 1 ? '1 fret' : `${q.interval.semitones} frets`;
    expect(judge(q, q.interval.semitones)?.text).toContain(`That's ${frets} apart on one string.`);
    const wrong = q.options.find((o) => o.semitones !== q.interval.semitones);
    if (!wrong) throw new Error('one option');
    expect(judge(q, wrong.semitones)?.text).toContain(
      `You picked ${intervalBySemitones(wrong.semitones).name.toLowerCase()}`,
    );

    const s = question({ kind: 'scale-quality', level: 1 });
    expect(judge(s, s.scale)?.correct).toBe(true);
    expect(judge(s, s.options.find((o) => o !== s.scale) ?? s.scale)?.correct).toBe(false);
  });
});

describe('judge: scales and chords by name', () => {
  it('spells scale degrees and chord tones', () => {
    const d = question({ kind: 'scale-degree', scales: ['major'] });
    expect(judge(d, d.answer)?.text).toMatch(/^Yes, the /);
    const s = question({ kind: 'chord-spell', level: 1 });
    expect(judge(s, s.answer)?.correct).toBe(true);
    const wrong = s.options.find((o) => o.letter !== s.answer.letter || o.accidental !== s.answer.accidental);
    if (!wrong) throw new Error('one option');
    expect(judge(s, wrong)?.text).toMatch(/, not /);
  });

  it('names chords by degree and by ear', () => {
    const d = question({ kind: 'chord-degree', level: 1 });
    expect(judge(d, d.answer)?.text).toMatch(/^Yes! In /);
    const other = d.options.find((o) => o.chord !== d.answer.chord);
    if (!other) throw new Error('one option');
    expect(judge(d, other)?.text).toMatch(/You picked /);
    const q = question({ kind: 'chord-quality', level: 1 });
    expect(judge(q, q.chord)?.correct).toBe(true);
  });
});

describe('scale run', () => {
  const tapRun = question({ kind: 'scale-build', scales: ['major'], input: 'tap' });
  const micRun: ScaleBuildQuestion = { ...tapRun, input: 'mic' };
  const playAll = (q: ScaleBuildQuestion, run: ScaleRun, from: number) =>
    q.midis.slice(from).reduce((r, midi) => playScaleNote(q, r, midi, null), run);

  it('starts after the given root when tapping, on the root when playing', () => {
    expect(startScaleRun(tapRun)).toMatchObject({ step: 1, played: [tapRun.rootPosition] });
    expect(startScaleRun(micRun)).toMatchObject({ step: 0, played: [] });
  });

  it('is clean when every note comes in order', () => {
    const done = playAll(micRun, startScaleRun(micRun), 0);
    expect(done.verdict).toEqual({ correct: true, text: expect.stringMatching(/^Clean run!/) });
    // Nothing changes after the run is over.
    expect(playScaleNote(micRun, done, micRun.midis[0], null)).toBe(done);
  });

  it('counts mistakes, shows a hint after repeated ones, and forgets them once shown', () => {
    const wrongPos = { open: 28, fret: 0 };
    const wrongMidi = midiAt(wrongPos) === tapRun.midis[1] ? midiAt(wrongPos) + 1 : midiAt(wrongPos);
    let run = startScaleRun(tapRun);
    for (let i = 0; i < HINT_AFTER_MISTAKES; i++) {
      expect(scaleRunHint(tapRun, run)).toBeNull();
      run = playScaleNote(tapRun, run, wrongMidi, wrongPos);
    }
    expect(run).toMatchObject({ mistakes: HINT_AFTER_MISTAKES, wrong: wrongPos, message: null });
    expect(scaleRunHint(tapRun, run)).toBe(tapRun.midis[1]);
    expect(clearMistake(run)).toMatchObject({ wrong: null, message: null, mistakes: HINT_AFTER_MISTAKES });

    const done = playAll(tapRun, run, 1);
    expect(done.verdict).toEqual({
      correct: false,
      text: expect.stringMatching(/^Done, with 2 wrong notes\./),
    });
  });

  it('does not count the last note ringing on as a mistake when playing', () => {
    let run = playScaleNote(micRun, startScaleRun(micRun), micRun.midis[0], null);
    run = playScaleNote(micRun, run, micRun.midis[0], null);
    expect(run.mistakes).toBe(0);
    // Tapping the same note again is a mistake, though.
    const tapped = playScaleNote(tapRun, startScaleRun(tapRun), tapRun.midis[0], tapRun.rootPosition);
    expect(tapped.mistakes).toBe(1);
  });

  it('says what the mic heard instead', () => {
    const run = playScaleNote(micRun, startScaleRun(micRun), micRun.midis[0] + 1, null);
    expect(run.message).toMatch(/^Heard .+\. Try again\.$/);
    expect(run.wrong).toBeNull();
  });
});

describe('shape run', () => {
  const q = question({ kind: 'chord-shape', level: 3 }, 5) as ChordShapeQuestion;
  const { midis } = q.shape;
  const outside = midis[0] + 1;
  const check = (over: Partial<ChordCheck>): ChordCheck => ({
    heard: false,
    missing: [],
    extra: [],
    loud: true,
    ...over,
  });

  it('takes the notes in any order, once each', () => {
    let run: ShapeRun = startShapeRun();
    for (const midi of [...midis].reverse()) {
      run = playShapeNote(q, run, midi, null);
      // A note found already changes nothing.
      expect(playShapeNote(q, run, midi, null)).toBe(run);
    }
    expect(run.verdict).toEqual({ correct: true, text: expect.stringMatching(/^Clean! /) });
  });

  it('counts notes outside the shape', () => {
    let run = playShapeNote(q, startShapeRun(), outside, null);
    expect(run.message).toContain('which isn’t in this shape');
    run = midis.reduce((r, m) => playShapeNote(q, r, m, null), run);
    expect(run.verdict?.text).toMatch(/^Done, with 1 wrong note\./);
  });

  it('is clean on a first heard strum, and explains strums that miss', () => {
    expect(strumShape(q, startShapeRun(), check({ heard: true })).verdict?.correct).toBe(true);
    const quiet = strumShape(q, startShapeRun(), check({ loud: false }));
    expect(quiet).toMatchObject({ strums: 1, verdict: null });
    expect(quiet.message).toBe('That was too quiet to hear clearly. Strum again and let it ring.');
    const second = strumShape(q, quiet, check({ heard: true }));
    expect(second.verdict).toEqual({ correct: false, text: expect.stringMatching(/^Got it on strum 2\./) });
  });

  it('gives up after the last strum', () => {
    let run = startShapeRun();
    for (let i = 0; i < MAX_STRUMS; i++)
      run = strumShape(q, run, check({ missing: [midis[1]], extra: [outside] }));
    expect(run.verdict?.correct).toBe(false);
    expect(run.verdict?.text).toMatch(
      /^Not heard cleanly in 3 strums\. Didn’t hear .+\. Heard .+, which isn’t in the chord\./,
    );
  });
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

it('lists places on the default bass', () => {
  // Sanity check for the fixtures above: written E2 has one place on a 4-string.
  expect(positionsOf(soundingOf(openE('tap').note), DEFAULT_BASS)).toHaveLength(1);
});
