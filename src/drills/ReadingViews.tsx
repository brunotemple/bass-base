import { useState } from 'react';
import { Staff } from '../components/Staff';
import { Fretboard, type FretMarker } from '../components/Fretboard';
import { NamePad } from '../components/NamePad';
import { playNote } from '../audio/bass';
import { noteLabel, pitchLabel, type PitchName } from '../music/notes';
import { STRINGS, positionsOf, type FretPosition } from '../music/fretboard';
import { describeStaffPosition } from '../music/staffPosition';
import {
  isFretAnswerCorrect,
  isNameAnswerCorrect,
  soundingOf,
  type ReadFretQuestion,
  type ReadNameQuestion,
} from './questions';
import type { DrillViewProps } from './types';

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
    <div className="drill">
      <p className="drill__prompt">Name this note.</p>
      <Staff notes={[note]} label="A bass clef staff with one note to name" />
      <NamePad onPick={handlePick} disabled={answered} withAccidentals={question.accidentals} />
      <p className="drill__hint">Tip: you can type the letter on your keyboard.</p>
    </div>
  );
}

export function ReadFretView({ question, answered, onAnswer }: DrillViewProps<ReadFretQuestion>) {
  const [picked, setPicked] = useState<FretPosition | null>(null);
  const sounding = soundingOf(question.note);
  const correctPositions = positionsOf(sounding);

  const handleSelect = (pos: FretPosition) => {
    if (answered) return;
    setPicked(pos);
    quietly(playNote(sounding));
    const all = correctPositions.map((p) =>
      p.fret === 0 ? `open ${STRINGS[p.string].name}` : `${STRINGS[p.string].name} string fret ${p.fret}`,
    );
    if (isFretAnswerCorrect(question, pos)) {
      const others = all.length > 1 ? ` Every place to play it: ${all.join(', ')}.` : '';
      onAnswer(true, `Right, that's ${pitchLabel(question.note)}.${others}`);
    } else {
      onAnswer(false, `That's not ${pitchLabel(question.note)}. Look for it at: ${all.join(', ')}.`);
    }
  };

  const markers: FretMarker[] = [];
  if (answered) {
    correctPositions.forEach((p) =>
      markers.push({ ...p, tone: 'correct', label: pitchLabel(question.note) }),
    );
    if (picked && !isFretAnswerCorrect(question, picked)) markers.push({ ...picked, tone: 'wrong' });
  }

  return (
    <div className="drill">
      <p className="drill__prompt">Find this note on the neck.</p>
      <Staff notes={[question.note]} label="A bass clef staff with one note to find on the fretboard" />
      <Fretboard
        markers={markers}
        onSelect={handleSelect}
        disabled={answered}
        label="Bass fretboard. Tap the fret where this note is played."
      />
      {answered && (
        <p className="drill__hint">Written {noteLabel(question.note)}, it sounds an octave lower on bass.</p>
      )}
    </div>
  );
}
