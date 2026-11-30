import type { ChordCheck } from '../audio/chord';
import { judgePlayed } from '../audio/pitch';
import { chordSymbol, chordType, voicing, type ChordId, type DiatonicChord } from '../music/chords';
import {
  DEFAULT_BASS,
  midiAt,
  positionsOf,
  soundingMidi,
  stringName,
  type Bass,
  type FretPosition,
} from '../music/fretboard';
import { intervalBySemitones } from '../music/intervals';
import { midiOf, noteLabel, pitchLabel, samePitchName, spellMidi, type PitchName } from '../music/notes';
import { beatMs, gradeTiming, onsetsOf, toleranceFor, totalBeats } from '../music/rhythm';
import { scaleType, type ScaleId } from '../music/scales';
import { describeStaffPosition } from '../music/staffPosition';
import {
  soundingOf,
  type ChordShapeQuestion,
  type Question,
  type ReadPlayQuestion,
  type RhythmQuestion,
  type ScaleBuildQuestion,
} from './questions';

/**
 * Judging answers: whether an answer is right, and what to tell the learner.
 *
 * Every rule a drill applies to an answer lives here, so it is unit tested
 * (judge.test.ts). Views collect the answer, pass it in and render the result.
 * Three shapes:
 * - `judge` for drills answered once (a picked option, a tapped or played note);
 * - run reducers for drills answered note by note (scale build, chord shape);
 * - `gradeRhythm` for a rhythm line, from the attacks of one attempt.
 */

export interface Verdict {
  correct: boolean;
  text: string;
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

// ---------------------------------------------------------------------------
// Drills answered once

/** A note given on the neck: tapped on the screen, or played into the mic (SOUNDING MIDI). */
export type NeckAnswer = { tapped: FretPosition } | { played: number };

/** The answer each single-answer drill kind takes. */
export interface AnswerByKind {
  'read-name': PitchName;
  'read-fret': NeckAnswer;
  interval: number;
  'scale-quality': ScaleId;
  'ear-fret': NeckAnswer;
  'scale-degree': PitchName;
  'chord-degree': DiatonicChord;
  'chord-spell': PitchName;
  'chord-quality': ChordId;
}

export type SingleAnswerQuestion = Extract<Question, { kind: keyof AnswerByKind }>;
export type AnswerFor<Q extends SingleAnswerQuestion> = AnswerByKind[Q['kind']];

/** "a minor 3rd", "an octave". */
function withArticle(name: string): string {
  const lower = name.toLowerCase();
  return `${/^[aeiou]/.test(lower) ? 'an' : 'a'} ${lower}`;
}

/** "open E, A string fret 7": every place on `bass` to play a SOUNDING pitch. */
function placesFor(midi: number, bass: Bass): { count: number; text: string } {
  const places = positionsOf(midi, bass);
  return {
    count: places.length,
    text: places
      .map((p) =>
        p.fret === 0 ? `open ${stringName(p.open)}` : `${stringName(p.open)} string fret ${p.fret}`,
      )
      .join(', '),
  };
}

function judgeReadFret(target: number, name: string, answer: NeckAnswer, bass: Bass): Verdict {
  const where = placesFor(target, bass);
  if ('tapped' in answer) {
    if (midiAt(answer.tapped) === target) {
      const others = where.count > 1 ? ` Every place to play it: ${where.text}.` : '';
      return { correct: true, text: `Right, that's ${name}.${others}` };
    }
    return { correct: false, text: `That's not ${name}. Look for it at: ${where.text}.` };
  }
  const { played } = answer;
  switch (judgePlayed(target, played)) {
    case 'correct':
      return { correct: true, text: `Right, you played ${name}. Every place to play it: ${where.text}.` };
    case 'octave':
      return {
        correct: false,
        text: `Right letter, but an octave ${played > target ? 'too high' : 'too low'}. Play ${name} at: ${where.text}.`,
      };
    case 'wrong':
      return {
        correct: false,
        text: `You played ${pitchLabel(spellMidi(played))}. ${name} is at: ${where.text}.`,
      };
  }
}

function judgeEarFret(rootMidi: number, target: number, answer: NeckAnswer): Verdict | null {
  const interval = intervalBySemitones(target - rootMidi).name.toLowerCase();
  const reveal = `the ${interval} above the root (shown in green)`;
  if ('tapped' in answer) {
    return midiAt(answer.tapped) === target
      ? { correct: true, text: `Nice, that's the ${interval} above the root.` }
      : { correct: false, text: `Not quite. The note was ${reveal}.` };
  }
  const { played } = answer;
  // Playing the root to get your bearings doesn't count as an answer.
  if (played === rootMidi && target !== rootMidi) return null;
  switch (judgePlayed(target, played)) {
    case 'correct':
      return { correct: true, text: `Nice, you played the ${interval} above the root.` };
    case 'octave':
      return { correct: false, text: `Right note, wrong octave. It was ${reveal}.` };
    case 'wrong':
      return { correct: false, text: `You played ${pitchLabel(spellMidi(played))}. It was ${reveal}.` };
  }
}

/**
 * Judge a single answer. `bass` is the learner's bass, used to list every
 * place a note can be played. Returns null when the answer doesn't count
 * yet (playing the root in an ear-fret drill); the drill keeps listening.
 */
export function judge<Q extends SingleAnswerQuestion>(
  question: Q,
  answer: AnswerFor<Q>,
  bass: Bass = DEFAULT_BASS,
): Verdict | null {
  // Each case reads `answer` as the type AnswerByKind gives its kind.
  const q: SingleAnswerQuestion = question;
  switch (q.kind) {
    case 'read-name': {
      const picked = answer as PitchName;
      const where = describeStaffPosition(q.note);
      return samePitchName(q.note, picked)
        ? { correct: true, text: `Yes, ${pitchLabel(q.note)}. It sits on ${where}.` }
        : {
            correct: false,
            text: `You picked ${pitchLabel(picked)}. This is ${pitchLabel(q.note)}, on ${where}.`,
          };
    }
    case 'read-fret':
      return judgeReadFret(soundingOf(q.note), pitchLabel(q.note), answer as NeckAnswer, bass);
    case 'ear-fret':
      return judgeEarFret(midiAt(q.root), q.targetMidi, answer as NeckAnswer);
    case 'interval': {
      const semitones = answer as number;
      const { interval, direction } = q;
      const frets = plural(interval.semitones, 'fret');
      return semitones === interval.semitones
        ? {
            correct: true,
            text: `Yes, ${withArticle(interval.name)} ${direction}. That's ${frets} apart on one string.`,
          }
        : {
            correct: false,
            text: `You picked ${intervalBySemitones(semitones).name.toLowerCase()}. It was ${withArticle(interval.name)} ${direction} (${frets}).`,
          };
    }
    case 'scale-quality': {
      const picked = answer as ScaleId;
      const type = scaleType(q.scale);
      const what = `${type.name.toLowerCase()}: ${type.degrees.join(' ')}.`;
      return picked === q.scale
        ? { correct: true, text: `Yes, ${what}` }
        : { correct: false, text: `You picked ${scaleType(picked).name.toLowerCase()}. It was ${what}` };
    }
    case 'scale-degree': {
      const picked = answer as PitchName;
      const type = scaleType(q.scale);
      const degree = type.degrees[q.degreeIndex];
      const scaleName = `${pitchLabel(q.root)} ${type.name.toLowerCase()}`;
      const right = pitchLabel(q.answer);
      return samePitchName(picked, q.answer)
        ? { correct: true, text: `Yes, the ${degree} of ${scaleName} is ${right}.` }
        : { correct: false, text: `The ${degree} of ${scaleName} is ${right}, not ${pitchLabel(picked)}.` };
    }
    case 'chord-degree': {
      const picked = answer as DiatonicChord;
      const right = chordSymbol(q.answer.root, q.answer.chord);
      const pickedSymbol = chordSymbol(picked.root, picked.chord);
      const why = `In ${pitchLabel(q.key)} major, the chord on degree ${q.degree + 1} is ${right} (${chordType(q.answer.chord).name.toLowerCase()}).`;
      return pickedSymbol === right
        ? { correct: true, text: `Yes! ${why}` }
        : { correct: false, text: `${why} You picked ${pickedSymbol}.` };
    }
    case 'chord-spell': {
      const picked = answer as PitchName;
      const tone = chordType(q.chord).degrees[q.toneIndex];
      const symbol = chordSymbol(q.root, q.chord);
      const right = pitchLabel(q.answer);
      return samePitchName(picked, q.answer)
        ? { correct: true, text: `Yes, the ${tone} of ${symbol} is ${right}.` }
        : { correct: false, text: `The ${tone} of ${symbol} is ${right}, not ${pitchLabel(picked)}.` };
    }
    case 'chord-quality': {
      const picked = answer as ChordId;
      const type = chordType(q.chord);
      const what = `${type.name}: ${type.degrees.join(' ')}.`;
      return picked === q.chord
        ? { correct: true, text: `Yes. ${what}` }
        : {
            correct: false,
            text: `You picked ${chordType(picked).name.toLowerCase()}. It was ${what.toLowerCase()}`,
          };
    }
  }
}

// ---------------------------------------------------------------------------
// Scale build: the scale's notes in order, tapped or played

/** Mistakes on one note before the drill shows where that note is. */
export const HINT_AFTER_MISTAKES = 2;

export interface ScaleRun {
  /** Index into `question.midis` of the next note to play. */
  step: number;
  /** Each note found so far: where it was tapped, or null when heard from the mic. */
  played: (FretPosition | null)[];
  mistakes: number;
  /** Mistakes on the current note. */
  stepMistakes: number;
  /** Where the last wrong note was tapped, until `clearMistake`. */
  wrong: FretPosition | null;
  /** What the mic heard instead, until `clearMistake`. */
  message: string | null;
  verdict: Verdict | null;
}

/** Tapping starts after the given root; playing starts on the root itself. */
export function startScaleRun(question: ScaleBuildQuestion): ScaleRun {
  const tap = question.input === 'tap';
  return {
    step: tap ? 1 : 0,
    played: tap ? [question.rootPosition] : [],
    mistakes: 0,
    stepMistakes: 0,
    wrong: null,
    message: null,
    verdict: null,
  };
}

/**
 * One note of a scale run: `at` is where it was tapped, or null when the mic
 * heard it. A note still ringing from the step before, heard again, is not a
 * mistake.
 */
export function playScaleNote(
  question: ScaleBuildQuestion,
  run: ScaleRun,
  midi: number,
  at: FretPosition | null,
): ScaleRun {
  const { midis } = question;
  if (run.verdict || run.step >= midis.length) return run;
  if (midi === midis[run.step]) {
    const step = run.step + 1;
    const done = step === midis.length;
    return {
      ...run,
      step,
      played: [...run.played, at],
      stepMistakes: 0,
      wrong: null,
      message: null,
      verdict: done ? scaleRunVerdict(question, run.mistakes) : null,
    };
  }
  if (at === null && run.step > 0 && midi === midis[run.step - 1]) return run;
  return {
    ...run,
    mistakes: run.mistakes + 1,
    stepMistakes: run.stepMistakes + 1,
    wrong: at,
    message: at ? null : `Heard ${pitchLabel(spellMidi(midi))}. Try again.`,
  };
}

function scaleRunVerdict(question: ScaleBuildQuestion, mistakes: number): Verdict {
  const scaleName = `${pitchLabel(question.root)} ${scaleType(question.scale).name.toLowerCase()}`;
  const notes = question.notes.map(pitchLabel).join(' ');
  return mistakes === 0
    ? { correct: true, text: `Clean run! ${scaleName}: ${notes}.` }
    : { correct: false, text: `Done, with ${plural(mistakes, 'wrong note')}. ${scaleName}: ${notes}.` };
}

/** The SOUNDING pitch to show as a hint, after repeated mistakes on one note; else null. */
export function scaleRunHint(question: ScaleBuildQuestion, run: ScaleRun): number | null {
  if (run.verdict || run.stepMistakes < HINT_AFTER_MISTAKES || run.step >= question.midis.length) return null;
  return question.midis[run.step];
}

/** Forget the last mistake once it has been shown for a moment. */
export function clearMistake<R extends { wrong: FretPosition | null; message: string | null }>(run: R): R {
  return { ...run, wrong: null, message: null };
}

// ---------------------------------------------------------------------------
// Chord shape: every note of the shape in any order, or the whole chord strummed

/** Strums allowed before a strummed chord counts as wrong. */
export const MAX_STRUMS = 3;

export interface ShapeRun {
  /** SOUNDING pitches of the shape found so far. */
  found: number[];
  mistakes: number;
  strums: number;
  wrong: FretPosition | null;
  message: string | null;
  verdict: Verdict | null;
}

export function startShapeRun(): ShapeRun {
  return { found: [], mistakes: 0, strums: 0, wrong: null, message: null, verdict: null };
}

function shapeVerdict(question: ChordShapeQuestion, clean: boolean, otherwise: string): Verdict {
  const { shape, root, chord } = question;
  const names = shape.notes.map(pitchLabel).join(' ');
  const about = `${chordSymbol(root, chord)}, ${voicing(question.voicing).name.toLowerCase()}: ${names} (${shape.degrees.join(' ')}).`;
  return { correct: clean, text: `${clean ? 'Clean!' : otherwise} ${about}` };
}

/** One note, tapped at `at` or heard (null): right if it is in the shape and not found yet. */
export function playShapeNote(
  question: ChordShapeQuestion,
  run: ShapeRun,
  midi: number,
  at: FretPosition | null,
): ShapeRun {
  if (run.verdict) return run;
  const { midis } = question.shape;
  if (midis.includes(midi)) {
    if (run.found.includes(midi)) return run;
    const found = [...run.found, midi];
    const done = found.length === midis.length;
    return {
      ...run,
      found,
      wrong: null,
      message: null,
      verdict: done
        ? shapeVerdict(question, run.mistakes === 0, `Done, with ${plural(run.mistakes, 'wrong note')}.`)
        : null,
    };
  }
  return {
    ...run,
    mistakes: run.mistakes + 1,
    wrong: at,
    message: at ? null : `Heard ${noteLabel(spellMidi(midi))}, which isn’t in this shape.`,
  };
}

/** One strum of the whole chord, as checked by the mic. */
export function strumShape(question: ChordShapeQuestion, run: ShapeRun, check: ChordCheck): ShapeRun {
  if (run.verdict) return run;
  if (check.heard)
    return {
      ...run,
      verdict: shapeVerdict(question, run.strums === 0, `Got it on strum ${run.strums + 1}.`),
    };
  const { shape } = question;
  const strums = run.strums + 1;
  const missing = check.missing.map((m) => pitchLabel(shape.notes[shape.midis.indexOf(m)]));
  const extra = check.extra.map((m) => noteLabel(spellMidi(m)));
  const problem = !check.loud
    ? 'That was too quiet to hear clearly.'
    : [
        missing.length ? `Didn’t hear ${missing.join(', ')}.` : '',
        extra.length ? `Heard ${extra.join(', ')}, which isn’t in the chord.` : '',
      ]
        .filter(Boolean)
        .join(' ');
  if (strums >= MAX_STRUMS) {
    return {
      ...run,
      strums,
      verdict: shapeVerdict(question, false, `Not heard cleanly in ${MAX_STRUMS} strums. ${problem}`),
    };
  }
  return { ...run, strums, message: `${problem} Strum again and let it ring.` };
}

// ---------------------------------------------------------------------------
// Rhythm lines

/** What the learner did during a rhythm line, on the performance.now() clock. */
export interface RhythmAttempt {
  /** Time of the first beat after the count-in. */
  startMs: number;
  /** Attack times (taps or played notes), already corrected for latency. */
  attacks: number[];
  /** For read-and-play: the SOUNDING note heard at each attack, or null when unclear. */
  pitches?: (number | null)[];
}

export interface RhythmGrade extends Verdict {
  /** Indexes of events that were missed, off the beat, or played on the wrong note. */
  marked: number[];
}

/** Grade a rhythm or read-and-play attempt: timing first, then pitch for each note on time. */
export function gradeRhythm(
  question: RhythmQuestion | ReadPlayQuestion,
  attempt: RhythmAttempt,
): RhythmGrade {
  const beat = beatMs(question.bpm);
  const tolerance = toleranceFor(question.bpm);
  const onsets = onsetsOf(question.events);
  const expected = onsets.map((o) => attempt.startMs + o.beat * beat);
  const endMs = attempt.startMs + totalBeats(question.events) * beat;
  // Ignore anything played along with the count-in, or after the line has ended.
  const inLine = attempt.attacks
    .map((time, i) => ({ time, pitch: attempt.pitches?.[i] ?? null }))
    .filter((a) => a.time >= attempt.startMs - tolerance && a.time <= endMs + tolerance);
  const timing = gradeTiming(
    expected,
    inLine.map((a) => a.time),
    tolerance,
  );

  const marked: number[] = [];
  let wrongNotes = 0;
  let firstWrong = '';
  timing.matches.forEach((m, k) => {
    const index = onsets[k].index;
    if (m === null) {
      marked.push(index);
      return;
    }
    if (question.kind !== 'read-play') return;
    const want = soundingMidi(midiOf(question.notes[index]));
    const heard = inLine[m].pitch;
    if (heard !== want) {
      marked.push(index);
      wrongNotes++;
      if (!firstWrong) {
        const name = pitchLabel(question.notes[index]);
        firstWrong =
          heard === null
            ? ` The first one should be ${name}; the mic couldn’t make out the note.`
            : ` The first was ${noteLabel(spellMidi(heard))} instead of ${name} (${noteLabel(spellMidi(want))}).`;
      }
    }
  });

  const total = onsets.length;
  const missed = timing.offsets.filter((o) => o === null).length;
  const onTime = total - missed;
  const hits = timing.offsets.filter((o): o is number => o !== null);
  const mean = hits.length ? hits.reduce((a, b) => a + b, 0) / hits.length : 0;
  const lean =
    hits.length === 0
      ? ''
      : Math.abs(mean) < 20
        ? ' Nicely centred on the beat.'
        : ` On average you were ${Math.round(Math.abs(mean))} ms ${mean < 0 ? 'early' : 'late'}.`;
  const attackWord = question.kind === 'rhythm' && question.input === 'tap' ? 'tap' : 'note';

  const correct = timing.correct && wrongNotes === 0;
  let text: string;
  if (correct) {
    text = `All ${plural(total, 'note')} on time${question.kind === 'read-play' ? ' and on the right pitch' : ''}.${lean}`;
  } else {
    text = `${onTime} of ${plural(total, 'note')} on time.`;
    if (missed) text += ` ${missed} missed or off the beat, marked in red.`;
    if (timing.extras) text += ` ${plural(timing.extras, `extra ${attackWord}`)} between the notes.`;
    if (wrongNotes) text += ` ${plural(wrongNotes, 'wrong note')}, also in red.${firstWrong}`;
    text += lean;
  }
  return { correct, marked, text };
}
