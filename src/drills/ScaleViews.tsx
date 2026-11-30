import { useEffect, useMemo, useRef, useState } from 'react';
import { Fretboard, type FretMarker } from '../components/Fretboard';
import { Staff } from '../components/Staff';
import { playNote } from '../audio/bass';
import { pitchLabel, pitchSpokenLabel, samePitchName, spellMidi, type PitchName } from '../music/notes';
import { useMicNotes } from '../audio/useMicrophone';
import { MicPanel } from '../components/MicPanel';
import { STANDARD_STRINGS, fingeringFor, midiAt, positionsOf, type FretPosition } from '../music/fretboard';
import { useBass } from '../progress/useBass';
import { scaleType } from '../music/scales';
import { writtenSpelling, type ScaleBuildQuestion, type ScaleDegreeQuestion } from './questions';
import type { DrillViewProps } from './types';
import {
  answer,
  answerNote,
  answerReveal,
  drill,
  errorText,
  hint,
  optionGridNotes,
  prompt as promptClass,
} from '../components/ui';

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
    <div className={drill}>
      <p className={promptClass}>
        What is the <strong>{degree}</strong> of <strong>{scaleName}</strong>?
      </p>
      <p className={hint}>Degrees: {type.degrees.join(' · ')}</p>
      <div className={optionGridNotes}>
        {question.options.map((o) => {
          const isAnswer = answered && samePitchName(o, question.answer);
          return (
            <button
              key={pitchLabel(o)}
              type="button"
              className={`${answer} ${answerNote} ${isAnswer ? answerReveal : ''}`}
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
  const mic = question.input === 'mic';
  const bass = useBass();
  // Same shapes as on a 4-string: a 5-string's low B is left out.
  const fingering = useMemo(
    () => fingeringFor(question.midis, bass, { lowestOpen: STANDARD_STRINGS[0].openMidi }),
    [question.midis, bass],
  );
  // Tapping starts after the given root; playing starts on the root itself.
  const [step, setStep] = useState(mic ? 0 : 1);
  const [played, setPlayed] = useState<FretPosition[]>(mic ? [] : [question.rootPosition]);
  const [wrong, setWrong] = useState<FretPosition | null>(null);
  const [heardWrong, setHeardWrong] = useState<string | null>(null);
  const [stepMistakes, setStepMistakes] = useState(0);
  const mistakes = useRef(0);
  const wrongTimer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(wrongTimer.current), []);

  const degreeLabel = (i: number) => (i === question.midis.length - 1 ? '8' : type.degrees[i]);

  const handleNote = (midi: number, pos: FretPosition | null) => {
    if (answered || step >= question.midis.length) return;
    if (midi === question.midis[step]) {
      const next = step + 1;
      setPlayed((p) => [...p, pos ?? fingering[step]]);
      setStep(next);
      setWrong(null);
      setHeardWrong(null);
      setStepMistakes(0);
      if (next === question.midis.length) {
        const clean = mistakes.current === 0;
        const notes = question.notes.map(pitchLabel).join(' ');
        onAnswer(
          clean,
          clean
            ? `Clean run! ${scaleName}: ${notes}.`
            : `Done, with ${mistakes.current} wrong note${mistakes.current === 1 ? '' : 's'}. ${scaleName}: ${notes}.`,
        );
      }
      return;
    }
    // A ringing note picked up again by the mic isn't a mistake.
    if (mic && step > 0 && midi === question.midis[step - 1]) return;
    mistakes.current += 1;
    setStepMistakes((m) => m + 1);
    if (pos) setWrong(pos);
    else setHeardWrong(pitchLabel(spellMidi(midi)));
    window.clearTimeout(wrongTimer.current);
    wrongTimer.current = window.setTimeout(
      () => {
        setWrong(null);
        setHeardWrong(null);
      },
      mic ? 1500 : 700,
    );
  };

  const handleSelect = (pos: FretPosition) => {
    const midi = midiAt(pos);
    playNote(midi).catch(() => undefined);
    handleNote(midi, pos);
  };

  useMicNotes((midi) => handleNote(midi, null), mic && !answered);

  const markers: FretMarker[] = played.map((p, i) => ({
    ...p,
    tone: i === 0 ? 'root' : 'correct',
    label: degreeLabel(i),
  }));
  if (wrong) markers.push({ ...wrong, tone: 'wrong' });
  // When playing, show where the root is until it has been played.
  if (mic && step === 0 && !answered) markers.push({ ...question.rootPosition, tone: 'hint', label: '1' });
  // After two mistakes on the same step, show where the next note can be played.
  if (!answered && stepMistakes >= 2 && step < question.midis.length) {
    positionsOf(question.midis[step], bass).forEach((p) => markers.push({ ...p, tone: 'hint' }));
  }

  return (
    <div className={drill}>
      <p className={promptClass}>
        Play <strong>{scaleName}</strong> up one octave{' '}
        {mic ? 'on your bass, starting on the root.' : 'from the root. Tap each note in order.'}
      </p>
      <p className={hint}>
        Next: degree <strong>{step < question.midis.length ? degreeLabel(step) : '✓'}</strong> · Formula{' '}
        {type.degrees.join(' ')} 8
      </p>
      {mic && !answered && <MicPanel />}
      {heardWrong && (
        <p className={errorText} role="status">
          Heard {heardWrong}. Try again.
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
