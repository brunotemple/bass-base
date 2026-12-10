import { useCallback, useEffect, useRef, useState } from 'react';
import { Fretboard, type FretMarker } from '../components/Fretboard';
import { MicPanel } from '../components/MicPanel';
import { PlayButton } from '../components/PlayButton';
import { Staff } from '../components/Staff';
import { playChord, playNote, stopAll } from '../audio/bass';
import type { ChordCheck } from '../audio/chord';
import { useListening, useMicChord, useMicNotes } from '../audio/useMicrophone';
import { chordSymbol, chordType, voicing, type ChordId, type DiatonicChord } from '../music/chords';
import { midiAt, stringName, type FretPosition } from '../music/fretboard';
import { pitchLabel, pitchSpokenLabel, samePitchName, type PitchName } from '../music/notes';
import {
  writtenSpelling,
  type ChordDegreeQuestion,
  type ChordQualityQuestion,
  type ChordShapeQuestion,
  type ChordSpellQuestion,
} from './questions';
import { clearMistake, judge, playShapeNote, startShapeRun, strumShape, type ShapeRun } from './judge';
import type { DrillViewProps } from './types';

/** "6th", "2nd". */
function ordinal(n: number): string {
  return `${n}${n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'}`;
}

export function ChordDegreeView({ question, answered, onAnswer }: DrillViewProps<ChordDegreeQuestion>) {
  const { key, degree, answer } = question;
  const keyName = `${pitchLabel(key)} major`;
  const right = chordSymbol(answer.root, answer.chord);

  const handlePick = (picked: DiatonicChord) => {
    if (answered) return;
    const verdict = judge(question, picked);
    if (verdict) onAnswer(verdict.correct, verdict.text);
  };

  return (
    <div className="drill">
      <p className="drill__prompt">
        In <strong>{keyName}</strong>, which chord is built on the <strong>{ordinal(degree + 1)}</strong>{' '}
        degree?
      </p>
      <p className="drill__hint">
        Triad pattern: major, minor, minor, major, major, minor, diminished
        {question.sevenths && ' · 7ths: maj7, m7, m7, maj7, 7, m7, m7♭5'}
      </p>
      <div className="option-grid">
        {question.options.map((o) => {
          const symbol = chordSymbol(o.root, o.chord);
          return (
            <button
              key={symbol}
              type="button"
              className={`answer-button${answered && symbol === right ? ' answer-button--reveal' : ''}`}
              onClick={() => handlePick(o)}
              disabled={answered}
            >
              <span className="answer-button__main">{symbol}</span>
              <span className="answer-button__sub">{chordType(o.chord).name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function ChordSpellView({ question, answered, onAnswer }: DrillViewProps<ChordSpellQuestion>) {
  const type = chordType(question.chord);
  const tone = type.degrees[question.toneIndex];
  const symbol = chordSymbol(question.root, question.chord);

  const handlePick = (name: PitchName) => {
    if (answered) return;
    const verdict = judge(question, name);
    if (verdict) onAnswer(verdict.correct, verdict.text);
  };

  return (
    <div className="drill">
      <p className="drill__prompt">
        What is the <strong>{tone}</strong> of <strong>{symbol}</strong>?
      </p>
      <p className="drill__hint">
        {type.name}: {type.degrees.join(' · ')}
      </p>
      <div className="option-grid option-grid--notes">
        {question.options.map((o) => (
          <button
            key={pitchLabel(o)}
            type="button"
            className={`answer-button answer-button--note${answered && samePitchName(o, question.answer) ? ' answer-button--reveal' : ''}`}
            onClick={() => handlePick(o)}
            disabled={answered}
            aria-label={pitchSpokenLabel(o)}
          >
            {pitchLabel(o)}
          </button>
        ))}
      </div>
    </div>
  );
}

export function ChordQualityView({ question, answered, onAnswer }: DrillViewProps<ChordQualityQuestion>) {
  const { midis, chord } = question;
  const play = useCallback(() => playChord(midis, { arpeggio: true }), [midis]);
  useEffect(() => {
    play().catch(() => undefined);
    return () => stopAll();
  }, [play]);

  const handlePick = (id: ChordId) => {
    if (answered) return;
    const verdict = judge(question, id);
    if (verdict) onAnswer(verdict.correct, verdict.text);
  };

  return (
    <div className="drill">
      <p className="drill__prompt">Which chord do you hear?</p>
      <p className="drill__hint">One note at a time, then all together.</p>
      <PlayButton onPlay={play} label="Play again" />
      <div className="option-grid">
        {question.options.map((id) => (
          <button
            key={id}
            type="button"
            className={`answer-button${answered && id === chord ? ' answer-button--reveal' : ''}`}
            onClick={() => handlePick(id)}
            disabled={answered}
          >
            <span className="answer-button__main">{chordType(id).name}</span>
            <span className="answer-button__sub">{chordType(id).degrees.join(' ')}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

type MicMode = 'chord' | 'notes';

function positionText(pos: FretPosition): string {
  return pos.fret === 0
    ? `the open ${stringName(pos.open)} string`
    : `the ${stringName(pos.open)} string, fret ${pos.fret}`;
}

export function ChordShapeView({
  question,
  answered,
  onAnswer,
  verdict,
}: DrillViewProps<ChordShapeQuestion>) {
  const { shape, root, chord } = question;
  const symbol = chordSymbol(root, chord);
  const v = voicing(question.voicing);
  const mic = useListening(question.input === 'mic');
  const [micMode, setMicMode] = useState<MicMode>('chord');
  const [run, setRun] = useState(startShapeRun);
  const wrongTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(wrongTimer.current), []);

  const apply = (next: ShapeRun) => {
    if (answered || next === run) return;
    setRun(next);
    if (next.verdict) {
      playChord(shape.midis).catch(() => undefined);
      onAnswer(next.verdict.correct, next.verdict.text);
    } else if (next.mistakes > run.mistakes) {
      window.clearTimeout(wrongTimer.current);
      wrongTimer.current = window.setTimeout(() => setRun(clearMistake), 1500);
    }
  };

  const handleNote = (midi: number, at: FretPosition | null) => apply(playShapeNote(question, run, midi, at));

  const handleSelect = (pos: FretPosition) => {
    const midi = midiAt(pos);
    playNote(midi).catch(() => undefined);
    handleNote(midi, pos);
  };

  const handleChord = (check: ChordCheck) => apply(strumShape(question, run, check));

  useMicNotes((midi) => handleNote(midi, null), mic && micMode === 'notes' && !answered);
  useMicChord(mic && micMode === 'chord' && !answered ? shape.midis : null, handleChord);

  const lowest = shape.positions[0];
  // Before answering: the starting note as a hint, plus every note found so far.
  const markers: FretMarker[] = shape.positions.flatMap((p, i): FretMarker[] => {
    const done = run.found.includes(shape.midis[i]);
    if (answered)
      return [{ ...p, tone: shape.degrees[i] === '1' ? 'root' : 'correct', label: shape.degrees[i] }];
    if (done) return [{ ...p, tone: 'correct', label: shape.degrees[i] }];
    return i === 0 ? [{ ...p, tone: 'hint', label: shape.degrees[0] }] : [];
  });
  if (run.wrong) markers.push({ ...run.wrong, tone: 'wrong' });

  return (
    <div className="drill">
      <p className="drill__prompt">
        Play <strong>{symbol}</strong> as a <strong>{v.name.toLowerCase()}</strong>, starting on{' '}
        {positionText(lowest)}.
      </p>
      <p className="drill__hint">
        {v.description}. Notes low to high: {shape.degrees.join(' · ')}
        {!mic && ` · Found ${run.found.length} of ${shape.midis.length}`}
      </p>
      {mic && !answered && (
        <>
          <div className="segmented" role="radiogroup" aria-label="The mic listens for">
            {(
              [
                ['chord', 'The whole chord'],
                ['notes', 'One note at a time'],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={micMode === value}
                className="segmented__item"
                onClick={() => setMicMode(value)}
              >
                {label}
              </button>
            ))}
          </div>
          <p className="drill__hint">
            {micMode === 'chord'
              ? 'Strum the shape and let it ring for about a second.'
              : 'Play each note of the shape, one at a time.'}
          </p>
          <MicPanel />
        </>
      )}
      {question.input === 'mic' && !mic && !answered && (
        <MicPanel tapInstead="Until the microphone works, tap each note of the shape on the neck instead." />
      )}
      {question.input === 'mic' && answered && verdict}
      {run.message && (
        <p className="drill__hint drill__hint--wrong" role="status">
          {run.message}
        </p>
      )}
      <Fretboard
        markers={markers}
        onSelect={mic ? undefined : handleSelect}
        disabled={answered}
        label={`Bass fretboard with the lowest note of ${symbol} marked. Tap each note of the shape.`}
      />
      {answered && (
        <Staff
          notes={shape.notes.map(writtenSpelling)}
          label={`${symbol} written on the bass clef, low to high`}
        />
      )}
    </div>
  );
}
