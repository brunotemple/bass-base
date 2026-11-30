import { useState } from 'react';
import { Staff } from '../components/Staff';
import { Fretboard, type FretMarker } from '../components/Fretboard';
import { NamePad } from '../components/NamePad';
import { playNote } from '../audio/bass';
import { noteLabel, pitchLabel, spellMidi, type PitchName } from '../music/notes';
import { judgePlayed } from '../audio/pitch';
import { useMicNotes } from '../audio/useMicrophone';
import { MicPanel } from '../components/MicPanel';
import { positionsOf, stringName, type FretPosition } from '../music/fretboard';
import { useBass } from '../progress/useBass';
import { describeStaffPosition } from '../music/staffPosition';
import {
  isFretAnswerCorrect,
  isNameAnswerCorrect,
  soundingOf,
  type ReadFretQuestion,
  type ReadNameQuestion,
} from './questions';
import type { DrillViewProps } from './types';
import { drill, hint, prompt as promptClass } from '../components/ui';

function quietly(promise: Promise<unknown>): void {
  promise.catch(() => undefined);
}

export function ReadNameView({ question, answered, onAnswer }: DrillViewProps<ReadNameQuestion>) {
  const { note } = question;

  const handlePick = (name: PitchName) => {
    if (answered) return;
    const where = describeStaffPosition(note);
    quietly(playNote(soundingOf(note)));
    if (isNameAnswerCorrect(question, name)) {
      onAnswer(true, `Yes, ${pitchLabel(note)}. It sits on ${where}.`);
    } else {
      onAnswer(false, `You picked ${pitchLabel(name)}. This is ${pitchLabel(note)}, on ${where}.`);
    }
  };

  return (
    <div className={drill}>
      <p className={promptClass}>Name this note.</p>
      <Staff notes={[note]} label="A bass clef staff with one note to name" />
      <NamePad onPick={handlePick} disabled={answered} withAccidentals={question.accidentals} />
      <p className={hint}>Tip: you can type the letter on your keyboard.</p>
    </div>
  );
}

export function ReadFretView({ question, answered, onAnswer }: DrillViewProps<ReadFretQuestion>) {
  const [picked, setPicked] = useState<FretPosition | null>(null);
  const sounding = soundingOf(question.note);
  const bass = useBass();
  const correctPositions = positionsOf(sounding, bass);
  const mic = question.input === 'mic';
  const name = pitchLabel(question.note);
  const where = correctPositions
    .map((p) => (p.fret === 0 ? `open ${stringName(p.open)}` : `${stringName(p.open)} string fret ${p.fret}`))
    .join(', ');

  const handleSelect = (pos: FretPosition) => {
    if (answered) return;
    setPicked(pos);
    quietly(playNote(sounding));
    if (isFretAnswerCorrect(question, pos)) {
      const others = correctPositions.length > 1 ? ` Every place to play it: ${where}.` : '';
      onAnswer(true, `Right, that's ${name}.${others}`);
    } else {
      onAnswer(false, `That's not ${name}. Look for it at: ${where}.`);
    }
  };

  useMicNotes((played) => {
    if (answered) return;
    const verdict = judgePlayed(sounding, played);
    if (verdict === 'correct') onAnswer(true, `Right, you played ${name}. Every place to play it: ${where}.`);
    else if (verdict === 'octave')
      onAnswer(
        false,
        `Right letter, but an octave ${played > sounding ? 'too high' : 'too low'}. Play ${name} at: ${where}.`,
      );
    else onAnswer(false, `You played ${pitchLabel(spellMidi(played))}. ${name} is at: ${where}.`);
  }, mic && !answered);

  const markers: FretMarker[] = [];
  if (answered) {
    correctPositions.forEach((p) => markers.push({ ...p, tone: 'correct', label: name }));
    if (picked && !isFretAnswerCorrect(question, picked)) markers.push({ ...picked, tone: 'wrong' });
  }

  return (
    <div className={drill}>
      <p className={promptClass}>{mic ? 'Play this note on your bass.' : 'Find this note on the neck.'}</p>
      <Staff notes={[question.note]} label="A bass clef staff with one note to find on the fretboard" />
      {mic && !answered && <MicPanel />}
      {(!mic || answered) && (
        <Fretboard
          markers={markers}
          onSelect={mic ? undefined : handleSelect}
          disabled={answered}
          label={
            mic ? 'Where this note is played' : 'Bass fretboard. Tap the fret where this note is played.'
          }
        />
      )}
      {answered && (
        <p className={hint}>Written {noteLabel(question.note)}, it sounds an octave lower on bass.</p>
      )}
    </div>
  );
}
