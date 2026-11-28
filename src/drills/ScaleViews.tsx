import { useEffect, useRef, useState } from 'react';
import { Fretboard, type FretMarker } from '../components/Fretboard';
import { Staff } from '../components/Staff';
import { playNote } from '../audio/bass';
import { pitchLabel, pitchSpokenLabel, samePitchName, type PitchName } from '../music/notes';
import { midiAt, positionsOf, type FretPosition } from '../music/fretboard';
import { scaleType } from '../music/scales';
import { writtenSpelling, type ScaleBuildQuestion, type ScaleDegreeQuestion } from './questions';
import type { DrillViewProps } from './types';

export function ScaleDegreeView({ question, answered, onAnswer }: DrillViewProps<ScaleDegreeQuestion>) {
  const type = scaleType(question.scale);
  const degree = type.degrees[question.degreeIndex];
  const scaleName = `${pitchLabel(question.root)} ${type.name.toLowerCase()}`;

  const handlePick = (name: PitchName) => {
    if (answered) return;
    if (samePitchName(name, question.answer)) {
      onAnswer(true, `Yes, the ${degree} of ${scaleName} is ${pitchLabel(question.answer)}.`);
    } else {
      onAnswer(
        false,
        `The ${degree} of ${scaleName} is ${pitchLabel(question.answer)}, not ${pitchLabel(name)}.`,
      );
    }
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

export function ScaleBuildView({ question, answered, onAnswer }: DrillViewProps<ScaleBuildQuestion>) {
  const type = scaleType(question.scale);
  const scaleName = `${pitchLabel(question.root)} ${type.name.toLowerCase()}`;
  // The root is given, so the learner starts at step 1.
  const [step, setStep] = useState(1);
  const [played, setPlayed] = useState<FretPosition[]>([question.rootPosition]);
  const [wrong, setWrong] = useState<FretPosition | null>(null);
  const [stepMistakes, setStepMistakes] = useState(0);
  const mistakes = useRef(0);
  const wrongTimer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(wrongTimer.current), []);

  const degreeLabel = (i: number) => (i === question.midis.length - 1 ? '8' : type.degrees[i]);

  const handleSelect = (pos: FretPosition) => {
    if (answered || step >= question.midis.length) return;
    const midi = midiAt(pos);
    playNote(midi).catch(() => undefined);
    if (midi === question.midis[step]) {
      const next = step + 1;
      setPlayed((p) => [...p, pos]);
      setStep(next);
      setWrong(null);
      setStepMistakes(0);
      if (next === question.midis.length) {
        const clean = mistakes.current === 0;
        onAnswer(
          clean,
          clean
            ? `Clean run! ${scaleName}: ${question.notes.map(pitchLabel).join(' ')}.`
            : `Done, with ${mistakes.current} wrong note${mistakes.current === 1 ? '' : 's'}. ${scaleName}: ${question.notes
                .map(pitchLabel)
                .join(' ')}.`,
        );
      }
    } else {
      mistakes.current += 1;
      setStepMistakes((m) => m + 1);
      setWrong(pos);
      window.clearTimeout(wrongTimer.current);
      wrongTimer.current = window.setTimeout(() => setWrong(null), 700);
    }
  };

  const markers: FretMarker[] = played.map((p, i) => ({
    ...p,
    tone: i === 0 ? 'root' : 'correct',
    label: degreeLabel(i),
  }));
  if (wrong) markers.push({ ...wrong, tone: 'wrong' });
  // After two mistakes on the same step, show where the next note can be played.
  if (!answered && stepMistakes >= 2 && step < question.midis.length) {
    positionsOf(question.midis[step]).forEach((p) => markers.push({ ...p, tone: 'hint' }));
  }

  return (
    <div className="drill">
      <p className="drill__prompt">
        Play <strong>{scaleName}</strong> up one octave from the root. Tap each note in order.
      </p>
      <p className="drill__hint">
        Next: degree <strong>{step < question.midis.length ? degreeLabel(step) : '✓'}</strong> · Formula{' '}
        {type.degrees.join(' ')} 8
      </p>
      <Fretboard
        markers={markers}
        onSelect={handleSelect}
        disabled={answered}
        label={`Bass fretboard with the root of ${scaleName} marked. Tap the next scale note.`}
      />
      {answered && (
        <Staff notes={question.notes.map(writtenSpelling)} label={`${scaleName} written on the bass clef`} />
      )}
    </div>
  );
}
