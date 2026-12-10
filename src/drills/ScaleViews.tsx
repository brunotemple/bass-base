import { useEffect, useMemo, useRef, useState } from 'react';
import { Fretboard, type FretMarker } from '../components/Fretboard';
import { Staff } from '../components/Staff';
import { playNote } from '../audio/bass';
import { pitchLabel, pitchSpokenLabel, samePitchName, type PitchName } from '../music/notes';
import { useListening, useMicNotes } from '../audio/useMicrophone';
import { MicPanel } from '../components/MicPanel';
import { STANDARD_STRINGS, fingeringFor, midiAt, positionsOf, type FretPosition } from '../music/fretboard';
import { useBass } from '../progress/useBass';
import { scaleType } from '../music/scales';
import { writtenSpelling, type ScaleBuildQuestion, type ScaleDegreeQuestion } from './questions';
import { clearMistake, judge, playScaleNote, scaleRunHint, startScaleRun } from './judge';
import type { DrillViewProps } from './types';

export function ScaleDegreeView({ question, answered, onAnswer }: DrillViewProps<ScaleDegreeQuestion>) {
  const type = scaleType(question.scale);
  const degree = type.degrees[question.degreeIndex];
  const scaleName = `${pitchLabel(question.root)} ${type.name.toLowerCase()}`;

  const handlePick = (name: PitchName) => {
    if (answered) return;
    const verdict = judge(question, name);
    if (verdict) onAnswer(verdict.correct, verdict.text);
  };

  return (
    <div className="drill">
      <p className="drill__prompt">
        What is the <strong>{degree}</strong> of <strong>{scaleName}</strong>?
      </p>
      <p className="drill__hint">Degrees: {type.degrees.join(' · ')}</p>
      <div className="option-grid option-grid--notes">
        {question.options.map((o) => {
          const isAnswer = answered && samePitchName(o, question.answer);
          return (
            <button
              key={pitchLabel(o)}
              type="button"
              className={`answer-button answer-button--note${isAnswer ? ' answer-button--reveal' : ''}`}
              onClick={() => handlePick(o)}
              disabled={answered}
              aria-label={pitchSpokenLabel(o)}
            >
              {pitchLabel(o)}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function ScaleBuildView({
  question,
  answered,
  onAnswer,
  verdict,
}: DrillViewProps<ScaleBuildQuestion>) {
  const type = scaleType(question.scale);
  const scaleName = `${pitchLabel(question.root)} ${type.name.toLowerCase()}`;
  const mic = useListening(question.input === 'mic');
  const bass = useBass();
  // Same shapes as on a 4-string: a 5-string's low B is left out.
  const fingering = useMemo(
    () => fingeringFor(question.midis, bass, { lowestOpen: STANDARD_STRINGS[0].openMidi }),
    [question.midis, bass],
  );
  const [run, setRun] = useState(() => startScaleRun(question));
  const wrongTimer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(wrongTimer.current), []);

  const degreeLabel = (i: number) => (i === question.midis.length - 1 ? '8' : type.degrees[i]);

  const handleNote = (midi: number, at: FretPosition | null) => {
    if (answered) return;
    const next = playScaleNote(question, run, midi, at);
    if (next === run) return;
    setRun(next);
    if (next.verdict) {
      onAnswer(next.verdict.correct, next.verdict.text);
    } else if (next.mistakes > run.mistakes) {
      // Show the mistake for a moment; a heard note gets longer to read.
      window.clearTimeout(wrongTimer.current);
      wrongTimer.current = window.setTimeout(() => setRun(clearMistake), mic ? 1500 : 700);
    }
  };

  const handleSelect = (pos: FretPosition) => {
    const midi = midiAt(pos);
    playNote(midi).catch(() => undefined);
    handleNote(midi, pos);
  };

  useMicNotes((midi) => handleNote(midi, null), mic && !answered);

  const markers: FretMarker[] = run.played.map((p, i) => ({
    ...(p ?? fingering[i]),
    tone: i === 0 ? 'root' : 'correct',
    label: degreeLabel(i),
  }));
  if (run.wrong) markers.push({ ...run.wrong, tone: 'wrong' });
  // When playing, show where the root is until it has been played.
  if (mic && run.step === 0 && !answered)
    markers.push({ ...question.rootPosition, tone: 'hint', label: '1' });
  // After repeated mistakes on one note, show where it can be played.
  const hint = answered ? null : scaleRunHint(question, run);
  if (hint !== null) positionsOf(hint, bass).forEach((p) => markers.push({ ...p, tone: 'hint' }));

  return (
    <div className="drill">
      <p className="drill__prompt">
        Play <strong>{scaleName}</strong> up one octave{' '}
        {mic ? 'on your bass, starting on the root.' : 'from the root. Tap each note in order.'}
      </p>
      <p className="drill__hint">
        Next: degree <strong>{run.step < question.midis.length ? degreeLabel(run.step) : '✓'}</strong> ·
        Formula {type.degrees.join(' ')} 8
      </p>
      {question.input === 'mic' &&
        (answered ? (
          verdict
        ) : (
          <MicPanel tapInstead="Until the microphone works, tap each note on the neck instead." />
        ))}
      {run.message && (
        <p className="drill__hint drill__hint--wrong" role="status">
          {run.message}
        </p>
      )}
      <Fretboard
        markers={markers}
        onSelect={mic ? undefined : handleSelect}
        disabled={answered}
        label={`Bass fretboard with the root of ${scaleName} marked. Tap the next scale note.`}
      />
      {answered && (
        <Staff notes={question.notes.map(writtenSpelling)} label={`${scaleName} written on the bass clef`} />
      )}
    </div>
  );
}
