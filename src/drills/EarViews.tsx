import { useCallback, useEffect, useState } from 'react';
import { Fretboard, type FretMarker } from '../components/Fretboard';
import { PlayButton } from '../components/PlayButton';
import { playSequence, stopAll } from '../audio/bass';
import {
  STANDARD_STRINGS,
  fingeringFor,
  midiAt,
  positionsOf,
  samePosition,
  type FretPosition,
} from '../music/fretboard';
import { useBass } from '../progress/useBass';
import { scaleSemitones, scaleType, type ScaleId } from '../music/scales';
import type { EarFretQuestion, IntervalQuestion, ScaleQualityQuestion } from './questions';
import { judge, type NeckAnswer } from './judge';
import type { DrillViewProps } from './types';
import { useListening, useMicNotes } from '../audio/useMicrophone';
import { MicPanel } from '../components/MicPanel';

/** Play once when the question appears; the learner can replay with the button. */
function useAutoPlay(play: () => Promise<void>) {
  useEffect(() => {
    play().catch(() => undefined);
    return () => stopAll();
  }, [play]);
}

export function IntervalView({ question, answered, onAnswer }: DrillViewProps<IntervalQuestion>) {
  const bass = useBass();
  const { rootMidi, interval, direction } = question;
  const second = direction === 'up' ? rootMidi + interval.semitones : rootMidi - interval.semitones;
  const play = useCallback(() => playSequence([rootMidi, second], { gap: 0.9 }), [rootMidi, second]);
  useAutoPlay(play);

  const handlePick = (semitones: number) => {
    if (answered) return;
    const verdict = judge(question, semitones);
    if (verdict) onAnswer(verdict.correct, verdict.text);
  };

  // After answering, show both notes on the neck so the sound links to a shape.
  const markers: FretMarker[] = [];
  if (answered) {
    const [a, b] = direction === 'up' ? [rootMidi, second] : [second, rootMidi];
    // Same shape as on a 4-string: a 5-string's low B is left out.
    const shape = fingeringFor([a, b], bass, { lowestOpen: STANDARD_STRINGS[0].openMidi });
    markers.push({
      ...shape[0],
      tone: direction === 'up' ? 'root' : 'note',
      label: direction === 'up' ? '1' : '2',
    });
    markers.push({
      ...shape[1],
      tone: direction === 'up' ? 'note' : 'root',
      label: direction === 'up' ? '2' : '1',
    });
  }

  return (
    <div className="drill">
      <p className="drill__prompt">Which interval do you hear?</p>
      <PlayButton onPlay={play} label="Play again" />
      <div className="option-grid">
        {question.options.map((o) => (
          <button
            key={o.semitones}
            type="button"
            className="answer-button"
            onClick={() => handlePick(o.semitones)}
            disabled={answered}
          >
            <span className="answer-button__main">{o.short}</span>
            <span className="answer-button__sub">{o.name}</span>
          </button>
        ))}
      </div>
      {answered && <Fretboard markers={markers} label="The two notes of the interval on the fretboard" />}
    </div>
  );
}

export function ScaleQualityView({ question, answered, onAnswer }: DrillViewProps<ScaleQualityQuestion>) {
  const { rootMidi, scale } = question;
  const play = useCallback(() => {
    const up = scaleSemitones(scale).map((s) => rootMidi + s);
    return playSequence(up, { gap: 0.42, duration: 0.6 });
  }, [rootMidi, scale]);
  useAutoPlay(play);

  const handlePick = (id: ScaleId) => {
    if (answered) return;
    const verdict = judge(question, id);
    if (verdict) onAnswer(verdict.correct, verdict.text);
  };

  return (
    <div className="drill">
      <p className="drill__prompt">Which scale is this?</p>
      <PlayButton onPlay={play} label="Play again" />
      <div className="option-grid">
        {question.options.map((id) => (
          <button
            key={id}
            type="button"
            className="answer-button"
            onClick={() => handlePick(id)}
            disabled={answered}
          >
            <span className="answer-button__main">{scaleType(id).name}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export function EarFretView({ question, answered, onAnswer, verdict }: DrillViewProps<EarFretQuestion>) {
  const bass = useBass();
  const { root, targetMidi } = question;
  const rootMidi = midiAt(root);
  /** A tapped position that was wrong, to mark once answered. */
  const [wrongTap, setWrongTap] = useState<FretPosition | null>(null);
  const play = useCallback(() => playSequence([rootMidi, targetMidi], { gap: 0.9 }), [rootMidi, targetMidi]);
  useAutoPlay(play);

  const mic = useListening(question.input === 'mic');

  const answer = (given: NeckAnswer) => {
    if (answered) return;
    const verdict = judge(question, given, bass);
    if (!verdict) return;
    if ('tapped' in given && !verdict.correct) setWrongTap(given.tapped);
    onAnswer(verdict.correct, verdict.text);
  };

  useMicNotes((played) => answer({ played }), mic && !answered);

  const markers: FretMarker[] = [{ ...root, tone: 'root', label: 'R' }];
  if (answered) {
    positionsOf(targetMidi, bass)
      .filter((p) => !samePosition(p, root))
      .forEach((p) => markers.push({ ...p, tone: 'correct' }));
    if (wrongTap) markers.push({ ...wrongTap, tone: 'wrong' });
  }

  return (
    <div className="drill">
      <p className="drill__prompt">
        You hear the root (R), then another note.{' '}
        {mic ? 'Play the second note on your bass.' : 'Find the second note.'}
      </p>
      <PlayButton onPlay={play} label="Play again" />
      {question.input === 'mic' &&
        (answered ? (
          verdict
        ) : (
          <MicPanel tapInstead="Until the microphone works, tap the second note on the neck instead." />
        ))}
      <Fretboard
        markers={markers}
        onSelect={mic ? undefined : (pos) => answer({ tapped: pos })}
        disabled={answered}
        label={
          mic
            ? 'Bass fretboard with the root marked R'
            : 'Bass fretboard with the root marked R. Tap the second note.'
        }
      />
    </div>
  );
}
