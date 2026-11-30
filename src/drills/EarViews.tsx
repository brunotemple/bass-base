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
import { scaleSemitones, scaleType } from '../music/scales';
import { intervalBySemitones } from '../music/intervals';
import {
  isFretAnswerCorrect,
  type EarFretQuestion,
  type IntervalQuestion,
  type ScaleQualityQuestion,
} from './questions';
import type { DrillViewProps } from './types';
import { judgePlayed } from '../audio/pitch';
import { useMicNotes } from '../audio/useMicrophone';
import { MicPanel } from '../components/MicPanel';
import { pitchLabel, spellMidi } from '../music/notes';
import { answer, answerSub, drill, optionGrid, prompt as promptClass } from '../components/ui';

/** Play once when the question appears; the learner can replay with the button. */
function useAutoPlay(play: () => Promise<void>) {
  useEffect(() => {
    play().catch(() => undefined);
    return () => stopAll();
  }, [play]);
}

/** "a minor 3rd", "an octave". */
function withArticle(name: string): string {
  const lower = name.toLowerCase();
  return `${/^[aeiou]/.test(lower) ? 'an' : 'a'} ${lower}`;
}

export function IntervalView({ question, answered, onAnswer }: DrillViewProps<IntervalQuestion>) {
  const bass = useBass();
  const { rootMidi, interval, direction } = question;
  const second = direction === 'up' ? rootMidi + interval.semitones : rootMidi - interval.semitones;
  const play = useCallback(() => playSequence([rootMidi, second], { gap: 0.9 }), [rootMidi, second]);
  useAutoPlay(play);

  const handlePick = (semitones: number) => {
    if (answered) return;
    const picked = intervalBySemitones(semitones);
    const frets = `${interval.semitones} fret${interval.semitones === 1 ? '' : 's'}`;
    if (semitones === interval.semitones) {
      onAnswer(true, `Yes, ${withArticle(interval.name)} ${direction}. That's ${frets} apart on one string.`);
    } else {
      onAnswer(
        false,
        `You picked ${picked.name.toLowerCase()}. It was ${withArticle(interval.name)} ${direction} (${frets}).`,
      );
    }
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
    <div className={drill}>
      <p className={promptClass}>Which interval do you hear?</p>
      <PlayButton onPlay={play} label="Play again" />
      <div className={optionGrid}>
        {question.options.map((o) => (
          <button
            key={o.semitones}
            type="button"
            className={answer}
            onClick={() => handlePick(o.semitones)}
            disabled={answered}
          >
            <span>{o.short}</span>
            <span className={answerSub}>{o.name}</span>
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

  const type = scaleType(scale);
  const handlePick = (id: typeof scale) => {
    if (answered) return;
    if (id === scale) onAnswer(true, `Yes, ${type.name.toLowerCase()}: ${type.degrees.join(' ')}.`);
    else
      onAnswer(
        false,
        `You picked ${scaleType(id).name.toLowerCase()}. It was ${type.name.toLowerCase()}: ${type.degrees.join(' ')}.`,
      );
  };

  return (
    <div className={drill}>
      <p className={promptClass}>Which scale is this?</p>
      <PlayButton onPlay={play} label="Play again" />
      <div className={optionGrid}>
        {question.options.map((id) => (
          <button
            key={id}
            type="button"
            className={answer}
            onClick={() => handlePick(id)}
            disabled={answered}
          >
            <span>{scaleType(id).name}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export function EarFretView({ question, answered, onAnswer }: DrillViewProps<EarFretQuestion>) {
  const bass = useBass();
  const { root, targetMidi } = question;
  const rootMidi = midiAt(root);
  const [picked, setPicked] = useState<FretPosition | null>(null);
  const play = useCallback(() => playSequence([rootMidi, targetMidi], { gap: 0.9 }), [rootMidi, targetMidi]);
  useAutoPlay(play);

  const mic = question.input === 'mic';
  const interval = intervalBySemitones(targetMidi - rootMidi).name.toLowerCase();

  const handleSelect = (pos: FretPosition) => {
    if (answered) return;
    setPicked(pos);
    if (isFretAnswerCorrect(question, pos)) onAnswer(true, `Nice, that's the ${interval} above the root.`);
    else onAnswer(false, `Not quite. The note was the ${interval} above the root (shown in green).`);
  };

  useMicNotes((played) => {
    if (answered) return;
    // Playing the root to get your bearings doesn't count as an answer.
    if (played === rootMidi && targetMidi !== rootMidi) return;
    const verdict = judgePlayed(targetMidi, played);
    if (verdict === 'correct') onAnswer(true, `Nice, you played the ${interval} above the root.`);
    else if (verdict === 'octave')
      onAnswer(false, `Right note, wrong octave. It was the ${interval} above the root (shown in green).`);
    else
      onAnswer(
        false,
        `You played ${pitchLabel(spellMidi(played))}. It was the ${interval} above the root (shown in green).`,
      );
  }, mic && !answered);

  const markers: FretMarker[] = [{ ...root, tone: 'root', label: 'R' }];
  if (answered) {
    positionsOf(targetMidi, bass)
      .filter((p) => !samePosition(p, root))
      .forEach((p) => markers.push({ ...p, tone: 'correct' }));
    if (picked && !isFretAnswerCorrect(question, picked)) markers.push({ ...picked, tone: 'wrong' });
  }

  return (
    <div className={drill}>
      <p className={promptClass}>
        You hear the root (R), then another note.{' '}
        {mic ? 'Play the second note on your bass.' : 'Find the second note.'}
      </p>
      <PlayButton onPlay={play} label="Play again" />
      {mic && !answered && <MicPanel />}
      <Fretboard
        markers={markers}
        onSelect={mic ? undefined : handleSelect}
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
