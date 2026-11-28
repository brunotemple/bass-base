import {
  LETTERS,
  letterIndex,
  midiOf,
  samePitchName,
  type Accidental,
  type PitchName,
  type SpelledNote,
} from '../music/notes';
import { intervalBySemitones, type Interval } from '../music/intervals';
import {
  SCALE_ROOTS,
  buildScale,
  lowRootMidi,
  scaleSemitones,
  scaleType,
  type ScaleId,
} from '../music/scales';
import { STRINGS, midiAt, positionsOf, soundingMidi, type FretPosition } from '../music/fretboard';
import { pick, pickDifferent, randomInt, shuffle, type Rng } from '../music/random';
import { EAR_FRET_LEVELS, INTERVAL_LEVELS, READING_LEVELS, SCALE_QUALITY_LEVELS, levelOf } from './levels';

/** How the learner answers fretboard drills: tap the screen, or play the real bass into the mic. */
export type AnswerInput = 'tap' | 'mic';

/** What a drill practises. Stored in lessons and in practice progress. */
export type DrillConfig =
  | { kind: 'read-name'; level: number }
  | { kind: 'read-fret'; level: number; input?: AnswerInput }
  | { kind: 'interval'; level: number }
  | { kind: 'scale-quality'; level: number }
  | { kind: 'ear-fret'; level: number; input?: AnswerInput }
  | { kind: 'scale-degree'; scales: ScaleId[] }
  | { kind: 'scale-build'; scales: ScaleId[]; input?: AnswerInput };

export type DrillKind = DrillConfig['kind'];

export interface ReadNameQuestion {
  kind: 'read-name';
  /** Written pitch shown on the staff. */
  note: SpelledNote;
  accidentals: boolean;
}

export interface ReadFretQuestion {
  kind: 'read-fret';
  input: AnswerInput;
  /** Written pitch shown on the staff. */
  note: SpelledNote;
}

export interface IntervalQuestion {
  kind: 'interval';
  /** Sounding pitch of the first note. */
  rootMidi: number;
  interval: Interval;
  direction: 'up' | 'down';
  options: Interval[];
}

export interface ScaleQualityQuestion {
  kind: 'scale-quality';
  rootMidi: number;
  scale: ScaleId;
  options: ScaleId[];
}

export interface EarFretQuestion {
  kind: 'ear-fret';
  input: AnswerInput;
  root: FretPosition;
  /** Sounding pitch to find. */
  targetMidi: number;
}

export interface ScaleDegreeQuestion {
  kind: 'scale-degree';
  root: PitchName;
  scale: ScaleId;
  /** Index into the scale's degrees, never 0 (the root). */
  degreeIndex: number;
  answer: PitchName;
  options: PitchName[];
}

export interface ScaleBuildQuestion {
  kind: 'scale-build';
  input: AnswerInput;
  root: PitchName;
  scale: ScaleId;
  /** Sounding pitches to play in order, root first, octave last. */
  midis: number[];
  /** Spelled sounding notes, aligned with `midis`. */
  notes: SpelledNote[];
  rootPosition: FretPosition;
}

export type Question =
  | ReadNameQuestion
  | ReadFretQuestion
  | IntervalQuestion
  | ScaleQualityQuestion
  | EarFretQuestion
  | ScaleDegreeQuestion
  | ScaleBuildQuestion;

/** Lowest and highest sounding root used by the ear drills. */
const EAR_ROOT_LOW = 28; // E1, open E string
const EAR_ROOT_HIGH = 43; // G2, open G string

const ACCIDENTAL_CHOICES: Accidental[] = [-1, 0, 1];

/** Notes that are legal but confusing for a first look at accidentals. */
function isAwkwardSpelling(note: PitchName): boolean {
  return (
    (note.accidental === 1 && (note.letter === 'E' || note.letter === 'B')) ||
    (note.accidental === -1 && (note.letter === 'F' || note.letter === 'C'))
  );
}

function sameNote(a: SpelledNote, b: SpelledNote): boolean {
  return a.letter === b.letter && a.accidental === b.accidental && a.octave === b.octave;
}

function pickReadingNote(level: number, rng: Rng, previous?: SpelledNote): SpelledNote {
  const def = levelOf(READING_LEVELS, level);
  let candidates = def.notes;
  if (def.accidentals) {
    candidates = def.notes.flatMap((n) =>
      ACCIDENTAL_CHOICES.map((accidental) => ({ ...n, accidental })).filter((n2) => !isAwkwardSpelling(n2)),
    );
  }
  // E♭ below the staff would sound below the open E string.
  candidates = candidates.filter((n) => positionsOf(soundingMidi(midiOf(n))).length > 0);
  return pickDifferent(candidates, previous, sameNote, rng);
}

/** Root position on the E or A string, frets 0–5, for ear drills. */
function pickRootPosition(rng: Rng): FretPosition {
  return { string: randomInt(0, 1, rng), fret: randomInt(0, 5, rng) };
}

function pitchNameCandidates(answer: PitchName): PitchName[] {
  const i = letterIndex(answer.letter);
  const letters = [LETTERS[(i + 6) % 7], answer.letter, LETTERS[(i + 1) % 7]];
  return letters.flatMap((letter) => ACCIDENTAL_CHOICES.map((accidental) => ({ letter, accidental })));
}

/** Three wrong but plausible names, including enharmonic spellings. */
function distractorsFor(answer: PitchName, rng: Rng): PitchName[] {
  const candidates = pitchNameCandidates(answer).filter(
    (c) => !samePitchName(c, answer) && !isAwkwardSpelling(c),
  );
  return shuffle(candidates, rng).slice(0, 3);
}

export function createQuestion(config: DrillConfig, rng: Rng, previous?: Question): Question {
  switch (config.kind) {
    case 'read-name': {
      const def = levelOf(READING_LEVELS, config.level);
      const prev = previous?.kind === 'read-name' ? previous.note : undefined;
      return {
        kind: 'read-name',
        note: pickReadingNote(config.level, rng, prev),
        accidentals: def.accidentals,
      };
    }
    case 'read-fret': {
      const prev = previous?.kind === 'read-fret' ? previous.note : undefined;
      return {
        kind: 'read-fret',
        input: config.input ?? 'tap',
        note: pickReadingNote(config.level, rng, prev),
      };
    }
    case 'interval': {
      const def = levelOf(INTERVAL_LEVELS, config.level);
      const prevSemis = previous?.kind === 'interval' ? previous.interval.semitones : undefined;
      const semitones = pickDifferent(def.semitones, prevSemis, (a, b) => a === b, rng);
      const direction = def.descending && rng() < 0.5 ? 'down' : 'up';
      // Keep both notes between E1 and G3 (open E to the 12th fret of G).
      const rootMidi =
        direction === 'up'
          ? randomInt(EAR_ROOT_LOW, EAR_ROOT_HIGH, rng)
          : randomInt(EAR_ROOT_LOW + semitones, EAR_ROOT_HIGH + 12, rng);
      return {
        kind: 'interval',
        rootMidi,
        interval: intervalBySemitones(semitones),
        direction,
        options: def.semitones.map(intervalBySemitones),
      };
    }
    case 'scale-quality': {
      const def = levelOf(SCALE_QUALITY_LEVELS, config.level);
      const prevScale = previous?.kind === 'scale-quality' ? previous.scale : undefined;
      return {
        kind: 'scale-quality',
        rootMidi: randomInt(EAR_ROOT_LOW, 38, rng),
        scale: pickDifferent(def.scales, prevScale, (a, b) => a === b, rng),
        options: [...def.scales],
      };
    }
    case 'ear-fret': {
      const def = levelOf(EAR_FRET_LEVELS, config.level);
      const root = pickRootPosition(rng);
      const prevTarget =
        previous?.kind === 'ear-fret' ? previous.targetMidi - midiAt(previous.root) : undefined;
      const semis = pickDifferent(def.semitones, prevTarget, (a, b) => a === b, rng);
      return { kind: 'ear-fret', input: config.input ?? 'tap', root, targetMidi: midiAt(root) + semis };
    }
    case 'scale-degree': {
      const scale = pick(config.scales, rng);
      const root = pick(SCALE_ROOTS, rng);
      const type = scaleType(scale);
      const degreeIndex = randomInt(1, type.steps.length - 1, rng);
      const spelled = buildScale(root, lowRootMidi(root), scale)[degreeIndex];
      const answer: PitchName = { letter: spelled.letter, accidental: spelled.accidental };
      return {
        kind: 'scale-degree',
        root,
        scale,
        degreeIndex,
        answer,
        options: shuffle([answer, ...distractorsFor(answer, rng)], rng),
      };
    }
    case 'scale-build': {
      const scale = pick(config.scales, rng);
      const root = pick(SCALE_ROOTS, rng);
      const rootMidi = lowRootMidi(root);
      const midis = scaleSemitones(scale).map((s) => rootMidi + s);
      return {
        kind: 'scale-build',
        input: config.input ?? 'tap',
        root,
        scale,
        midis,
        notes: buildScale(root, rootMidi, scale),
        rootPosition: { string: 0, fret: rootMidi - STRINGS[0].openMidi },
      };
    }
  }
}

/** Sounding pitch of a written reading question. */
export function soundingOf(note: SpelledNote): number {
  return soundingMidi(midiOf(note));
}

/** True if tapping `pos` answers a fretboard question. */
export function isFretAnswerCorrect(
  question: ReadFretQuestion | EarFretQuestion,
  pos: FretPosition,
): boolean {
  const target = question.kind === 'read-fret' ? soundingOf(question.note) : question.targetMidi;
  return midiAt(pos) === target;
}

export function isNameAnswerCorrect(question: ReadNameQuestion, answer: PitchName): boolean {
  return samePitchName(question.note, answer);
}

/** Written spelling helper for showing a sounding pitch on the staff. */
export function writtenSpelling(soundingNote: SpelledNote): SpelledNote {
  return { ...soundingNote, octave: soundingNote.octave + 1 };
}
