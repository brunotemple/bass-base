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
import {
  SEVENTH_IDS,
  TRIAD_IDS,
  chordShapes,
  chordType,
  diatonicChord,
  spellChord,
  spellsSimply,
  voicing,
  type ChordId,
  type ChordShape,
  type DiatonicChord,
  type VoicingId,
} from '../music/chords';
import {
  type Bass,
  DEFAULT_BASS,
  STANDARD_STRINGS,
  midiAt,
  positionsOf,
  soundingMidi,
  type FretPosition,
} from '../music/fretboard';
import { noteLabel, pitchLabel, spellMidi } from '../music/notes';
import { pick, pickDifferent, randomInt, shuffle, type Rng } from '../music/random';
import {
  beatMs,
  gradeTiming,
  onsetsOf,
  rhythmLevel,
  rhythmLine,
  toleranceFor,
  totalBeats,
  type RhythmEvent,
} from '../music/rhythm';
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
  levelOf,
} from './levels';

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
  | { kind: 'scale-build'; scales: ScaleId[]; input?: AnswerInput }
  | { kind: 'rhythm'; level: number; input?: AnswerInput }
  | { kind: 'read-play'; level: number }
  | { kind: 'chord-degree'; level: number }
  | { kind: 'chord-spell'; level: number }
  | { kind: 'chord-quality'; level: number }
  | { kind: 'chord-shape'; level: number; input?: AnswerInput };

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

/** Bars per rhythm question. */
export const RHYTHM_BARS = 2;

/** Rhythm-only lines sit on the middle line, D: the open D string. */
const RHYTHM_NOTE: SpelledNote = { letter: 'D', accidental: 0, octave: 3 };

export interface RhythmQuestion {
  kind: 'rhythm';
  input: AnswerInput;
  events: RhythmEvent[];
  bpm: number;
  /** Written pitch every note is shown on. */
  note: SpelledNote;
}

export interface ReadPlayQuestion {
  kind: 'read-play';
  events: RhythmEvent[];
  bpm: number;
  /** Written pitch for each event, aligned with `events` (a rest's entry is not shown). */
  notes: SpelledNote[];
}

export interface ChordDegreeQuestion {
  kind: 'chord-degree';
  key: PitchName;
  /** Scale degree, 0 = the key note. */
  degree: number;
  sevenths: boolean;
  answer: DiatonicChord;
  options: DiatonicChord[];
}

export interface ChordSpellQuestion {
  kind: 'chord-spell';
  root: PitchName;
  chord: ChordId;
  /** Index into the chord's tones, never 0 (the root). */
  toneIndex: number;
  answer: PitchName;
  options: PitchName[];
}

export interface ChordQualityQuestion {
  kind: 'chord-quality';
  /** Sounding pitches of the chord, root first. */
  midis: number[];
  chord: ChordId;
  options: ChordId[];
}

export interface ChordShapeQuestion {
  kind: 'chord-shape';
  /** 'mic' means strumming the chord (or playing it note by note) into the microphone. */
  input: AnswerInput;
  root: PitchName;
  chord: ChordId;
  voicing: VoicingId;
  shape: ChordShape;
}

export type Question =
  | ReadNameQuestion
  | ReadFretQuestion
  | IntervalQuestion
  | ScaleQualityQuestion
  | EarFretQuestion
  | ScaleDegreeQuestion
  | ScaleBuildQuestion
  | RhythmQuestion
  | ReadPlayQuestion
  | ChordDegreeQuestion
  | ChordSpellQuestion
  | ChordQualityQuestion
  | ChordShapeQuestion;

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

function readingCandidates(level: number): SpelledNote[] {
  const def = levelOf(READING_LEVELS, level);
  let candidates = def.notes;
  if (def.accidentals) {
    candidates = def.notes.flatMap((n) =>
      ACCIDENTAL_CHOICES.map((accidental) => ({ ...n, accidental })).filter((n2) => !isAwkwardSpelling(n2)),
    );
  }
  // E♭ below the staff would sound below the open E string. Levels use the
  // 4-string range on every bass, so progress means the same on each.
  return candidates.filter((n) => positionsOf(soundingMidi(midiOf(n)), DEFAULT_BASS).length > 0);
}

function pickReadingNote(level: number, rng: Rng, previous?: SpelledNote): SpelledNote {
  return pickDifferent(readingCandidates(level), previous, sameNote, rng);
}

/** Largest leap between consecutive notes of a read-and-play line, in semitones. */
export const MAX_LEAP = 7;

/** Written notes for a line: a new note for each attack, within a fifth of the last; ties hold. */
function lineNotes(events: readonly RhythmEvent[], readingLevel: number, rng: Rng): SpelledNote[] {
  const candidates = readingCandidates(readingLevel);
  const notes: SpelledNote[] = [];
  let last: SpelledNote | undefined;
  events.forEach((e, i) => {
    if (i > 0 && events[i - 1].tie && last) {
      notes.push(last);
      return;
    }
    if (e.rest) {
      notes.push(last ?? RHYTHM_NOTE);
      return;
    }
    const near = last
      ? candidates.filter((c) => Math.abs(midiOf(c) - midiOf(last as SpelledNote)) <= MAX_LEAP)
      : candidates;
    last = pickDifferent(near.length > 1 ? near : candidates, last, sameNote, rng);
    notes.push(last);
  });
  return notes;
}

/** Root position on the E or A string, frets 0–5, for ear drills. */
function pickRootPosition(rng: Rng): FretPosition {
  return { open: STANDARD_STRINGS[randomInt(0, 1, rng)].openMidi, fret: randomInt(0, 5, rng) };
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

/** Roots whose chords spell with single sharps and flats only. */
function simpleRoots(chord: ChordId): PitchName[] {
  return SCALE_ROOTS.filter((r) => spellsSimply(r, chord));
}

/** The chord qualities a degree question chooses from. */
function degreeQualities(sevenths: boolean): readonly ChordId[] {
  return sevenths ? SEVENTH_IDS : TRIAD_IDS;
}

/**
 * Create the next question. `bass` matters only for chord shapes, which are
 * placed on the chosen bass's strings (a high C string adds shapes); every
 * other question is the same on every bass.
 */
export function createQuestion(
  config: DrillConfig,
  rng: Rng,
  previous?: Question,
  bass: Bass = DEFAULT_BASS,
): Question {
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
        rootPosition: { open: STANDARD_STRINGS[0].openMidi, fret: rootMidi - STANDARD_STRINGS[0].openMidi },
      };
    }
    case 'rhythm': {
      const def = rhythmLevel(config.level);
      return {
        kind: 'rhythm',
        input: config.input ?? 'tap',
        events: rhythmLine(config.level, RHYTHM_BARS, rng),
        bpm: def.bpm,
        note: RHYTHM_NOTE,
      };
    }
    case 'read-play': {
      const def = levelOf(READ_PLAY_LEVELS, config.level);
      const events = rhythmLine(def.rhythmLevel, RHYTHM_BARS, rng);
      return { kind: 'read-play', events, bpm: def.bpm, notes: lineNotes(events, def.readingLevel, rng) };
    }
    case 'chord-degree': {
      const { sevenths } = levelOf(CHORD_DEGREE_LEVELS, config.level);
      const key = pick(SCALE_ROOTS, rng);
      const prevDegree = previous?.kind === 'chord-degree' ? previous.degree : undefined;
      // The key note itself is too easy to ask.
      const degree = pickDifferent([1, 2, 3, 4, 5, 6], prevDegree, (a, b) => a === b, rng);
      const answer = diatonicChord(key, degree, sevenths);
      const options = degreeQualities(sevenths).map((chord) => ({ root: answer.root, chord }));
      return { kind: 'chord-degree', key, degree, sevenths, answer, options };
    }
    case 'chord-spell': {
      const { chords } = levelOf(CHORD_SPELL_LEVELS, config.level);
      const chord = pick(chords, rng);
      const root = pick(simpleRoots(chord), rng);
      const toneIndex = randomInt(1, chordType(chord).steps.length - 1, rng);
      const spelled = spellChord(root, lowRootMidi(root), chord)[toneIndex];
      const answer: PitchName = { letter: spelled.letter, accidental: spelled.accidental };
      return {
        kind: 'chord-spell',
        root,
        chord,
        toneIndex,
        answer,
        options: shuffle([answer, ...distractorsFor(answer, rng)], rng),
      };
    }
    case 'chord-quality': {
      const { chords } = levelOf(CHORD_QUALITY_LEVELS, config.level);
      const prevChord = previous?.kind === 'chord-quality' ? previous.chord : undefined;
      const chord = pickDifferent(chords, prevChord, (a, b) => a === b, rng);
      // Roots from C2 (A string, fret 3) to B2, high enough for the chord to sound clear.
      const root = randomInt(36, 47, rng);
      return {
        kind: 'chord-quality',
        midis: chordType(chord).steps.map((st) => root + st),
        chord,
        options: [...chords],
      };
    }
    case 'chord-shape': {
      const def = levelOf(CHORD_SHAPE_LEVELS, config.level);
      const combos = def.voicings.flatMap((v) =>
        def.chords.filter((c) => voicing(v).chords.includes(c)).map((chord) => ({ voicing: v, chord })),
      );
      const prev = previous?.kind === 'chord-shape' ? previous : undefined;
      const { voicing: v, chord } = pick(combos, rng);
      const roots = simpleRoots(chord).filter(
        (r) => !prev || prev.chord !== chord || !samePitchName(prev.root, r),
      );
      const root = pick(roots, rng);
      const shape = pick(chordShapes(root, chord, v, bass), rng);
      return { kind: 'chord-shape', input: config.input ?? 'tap', root, chord, voicing: v, shape };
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

/** What the learner did during a rhythm line, on the performance.now() clock. */
export interface RhythmAttempt {
  /** Time of the first beat after the count-in. */
  startMs: number;
  /** Attack times (taps or played notes), already corrected for latency. */
  attacks: number[];
  /** For read-and-play: the SOUNDING note heard at each attack, or null when unclear. */
  pitches?: (number | null)[];
}

export interface RhythmGrade {
  correct: boolean;
  /** Indexes of events that were missed, off the beat, or played on the wrong note. */
  marked: number[];
  text: string;
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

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
