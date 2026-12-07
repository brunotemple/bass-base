import { useState } from 'react';
import { Staff } from '../components/Staff';
import { Fretboard, type FretMarker } from '../components/Fretboard';
import { NamePad } from '../components/NamePad';
import { playNote } from '../audio/bass';
import { noteLabel, pitchLabel, type PitchName } from '../music/notes';
import { useMicNotes, useMicStatus } from '../audio/useMicrophone';
import { micUnavailable } from '../audio/micPort';
import { MicPanel } from '../components/MicPanel';
import { positionsOf, type FretPosition } from '../music/fretboard';
import { useBass } from '../progress/useBass';
import { soundingOf, type ReadFretQuestion, type ReadNameQuestion } from './questions';
import { judge, type NeckAnswer } from './judge';
import type { DrillViewProps } from './types';

function quietly(promise: Promise<unknown>): void {
  promise.catch(() => undefined);
}

export function ReadNameView({ question, answered, onAnswer }: DrillViewProps<ReadNameQuestion>) {
  const { note } = question;
  const [picked, setPicked] = useState<PitchName | null>(null);

  const handlePick = (name: PitchName) => {
    if (answered) return;
    setPicked(name);
    quietly(playNote(soundingOf(note)));
    const verdict = judge(question, name);
    if (verdict) onAnswer(verdict.correct, verdict.text);
  };

  return (
    <div className="drill">
      <p className="drill__prompt">Name this note.</p>
      <Staff notes={[note]} label="A bass clef staff with one note to name" />
      <NamePad
        onPick={handlePick}
        disabled={answered}
        withAccidentals={question.accidentals}
        reveal={
          answered ? { correct: { letter: note.letter, accidental: note.accidental }, picked } : undefined
        }
      />
      {!answered && <p className="drill__hint">Tip: you can type the letter on your keyboard.</p>}
    </div>
  );
}

export function ReadFretView({ question, answered, onAnswer }: DrillViewProps<ReadFretQuestion>) {
  /** A tapped position that was wrong, to mark once answered. */
  const [wrongTap, setWrongTap] = useState<FretPosition | null>(null);
  const sounding = soundingOf(question.note);
  const bass = useBass();
  const { status } = useMicStatus();
  // When the mic can't be used, tapping the neck stands in so the drill never gets stuck.
  const mic = question.input === 'mic' && !micUnavailable(status);
  const name = pitchLabel(question.note);

  const answer = (given: NeckAnswer) => {
    if (answered) return;
    const verdict = judge(question, given, bass);
    if (!verdict) return;
    if ('tapped' in given && !verdict.correct) setWrongTap(given.tapped);
    onAnswer(verdict.correct, verdict.text);
  };

  const handleSelect = (pos: FretPosition) => {
    quietly(playNote(sounding));
    answer({ tapped: pos });
  };

  useMicNotes((played) => answer({ played }), mic && !answered);

  const markers: FretMarker[] = [];
  if (answered) {
    positionsOf(sounding, bass).forEach((p) => markers.push({ ...p, tone: 'correct', label: name }));
    if (wrongTap) markers.push({ ...wrongTap, tone: 'wrong' });
  }

  return (
    <div className="drill">
      <p className="drill__prompt">{mic ? 'Play this note on your bass.' : 'Find this note on the neck.'}</p>
      <Staff notes={[question.note]} label="A bass clef staff with one note to find on the fretboard" />
      {question.input === 'mic' && !answered && <MicPanel />}
      {question.input === 'mic' && !mic && !answered && (
        <p className="drill__hint">Until the microphone works, tap the note on the neck instead.</p>
      )}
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
        <p className="drill__hint">Written {noteLabel(question.note)}, it sounds an octave lower on bass.</p>
      )}
    </div>
  );
}
