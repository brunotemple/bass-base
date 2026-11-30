import { useEffect, useMemo, useRef, useState } from 'react';
import { stopAll } from '../audio/bass';
import { microphone } from '../audio/mic';
import { playAlong, stopMetronome, type PlayAlong, type PlayAlongOptions } from '../audio/metronome';
import { MicPanel } from '../components/MicPanel';
import { RhythmStaff } from '../components/RhythmStaff';
import { BEATS_PER_BAR, beatMs, onsetsOf, timedNotes, totalBeats } from '../music/rhythm';
import { useProgress } from '../progress/useProgress';
import { useMicStatus } from '../audio/useMicrophone';
import { soundingOf, type ReadPlayQuestion, type RhythmQuestion } from './questions';
import { gradeRhythm } from './judge';
import { toAttempt } from './rhythmTake';
import { useRhythmTake } from './useRhythmTake';
import type { DrillViewProps } from './types';

type Phase = 'ready' | 'listening' | 'count-in' | 'playing';

/** Time after the last beat for a late last note, and for the mic to name it. */
const TAIL_MS = 300;

/** Rhythm reading and read-and-play: count in, then tap or play the line in time with the click. */
export function RhythmView({
  question,
  answered,
  onAnswer,
}: DrillViewProps<RhythmQuestion | ReadPlayQuestion>) {
  const { progress } = useProgress();
  const { status } = useMicStatus();
  const mic = question.kind === 'read-play' || question.input === 'mic';
  const [phase, setPhase] = useState<Phase>('ready');
  const [count, setCount] = useState<number | null>(null);
  const [highlight, setHighlight] = useState<number | null>(null);
  const [marked, setMarked] = useState<number[]>([]);
  const [error, setError] = useState(false);
  const timers = useRef<number[]>([]);
  const takes = useRhythmTake(mic ? 'mic' : 'tap');

  const pitches = useMemo(
    () => (question.kind === 'rhythm' ? question.events.map(() => question.note) : question.notes),
    [question],
  );
  const onsets = onsetsOf(question.events);

  const clearTimers = () => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  };

  useEffect(
    () => () => {
      clearTimers();
      stopMetronome();
      stopAll();
    },
    [],
  );

  /** Highlight each note as its moment passes. */
  const followAlong = (along: PlayAlong) => {
    const beat = beatMs(question.bpm);
    onsets.forEach((o) => {
      const at = along.startMs + o.beat * beat - performance.now();
      timers.current.push(window.setTimeout(() => setHighlight(o.index), Math.max(0, at)));
    });
  };

  const run = async (demo: boolean) => {
    setError(false);
    setMarked([]);
    clearTimers();
    setPhase(demo ? 'listening' : 'count-in');
    const options: PlayAlongOptions = {
      bpm: question.bpm,
      countIn: BEATS_PER_BAR,
      beats: totalBeats(question.events),
      notes: demo ? timedNotes(question.events, (i) => soundingOf(pitches[i])) : [],
      onClick: (i) => {
        if (i < BEATS_PER_BAR) setCount(i + 1);
        else {
          setCount(null);
          if (!demo) setPhase('playing');
        }
      },
    };
    const reset = () => {
      setHighlight(null);
      setCount(null);
      setPhase('ready');
    };
    try {
      if (demo) {
        const along = await playAlong(options);
        followAlong(along);
        await along.done;
        reset();
        return;
      }
      const take = await takes.record({ ...options, tailMs: TAIL_MS, onStart: followAlong });
      if (!take) return;
      reset();
      const latency = mic ? progress.settings.micLatencyMs : progress.settings.tapLatencyMs;
      const grade = gradeRhythm(
        question,
        toAttempt(take, latency, { pitches: question.kind === 'read-play' }),
      );
      setMarked(grade.marked);
      onAnswer(grade.correct, grade.text);
    } catch {
      setPhase('ready');
      setError(true);
    }
  };

  const micReady = !mic || (status === 'listening' && microphone.onsetsAvailable);
  const busy = phase !== 'ready';
  const prompt =
    question.kind === 'read-play'
      ? 'Read and play this line on your bass, in time with the click.'
      : mic
        ? 'Play this rhythm on the open D string, in time with the click.'
        : 'Tap this rhythm in time with the click.';

  return (
    <div className="drill rhythm">
      <p className="drill__prompt">{prompt}</p>
      <p className="drill__hint">
        {question.bpm} beats per minute. You get one bar of clicks first: count “1, 2, 3, 4” and start on the
        next beat.
      </p>
      <RhythmStaff
        events={question.events}
        pitches={pitches}
        highlight={highlight}
        missed={marked}
        label={question.kind === 'read-play' ? 'A two-bar line to read and play' : 'A two-bar rhythm to read'}
      />
      {mic && !answered && <MicPanel />}
      {mic && status === 'listening' && !microphone.onsetsAvailable && (
        <p className="drill__hint" role="alert">
          This browser can’t time notes from the microphone. Try a recent Chrome, Edge or Firefox, or tap the
          rhythm instead.
        </p>
      )}
      <div className="rhythm__controls">
        <button
          type="button"
          className="button button--secondary"
          onClick={() => void run(true)}
          disabled={busy}
        >
          <span aria-hidden="true">▶</span> {phase === 'listening' ? 'Playing…' : 'Listen'}
        </button>
        {!answered && (
          <button
            type="button"
            className="button button--primary"
            onClick={() => void run(false)}
            disabled={busy || !micReady}
          >
            Start
          </button>
        )}
      </div>
      <p className="rhythm__count" aria-live="assertive">
        {count !== null ? `${count}` : phase === 'playing' ? (mic ? 'Play' : 'Tap') : ' '}
      </p>
      {!mic && (
        <button
          type="button"
          className="tap-pad"
          disabled={phase !== 'count-in' && phase !== 'playing'}
          onPointerDown={(e) => {
            e.preventDefault();
            takes.attack(e.timeStamp);
          }}
        >
          Tap here or press Space
        </button>
      )}
      {error && (
        <p className="play-button__error" role="alert">
          Couldn’t start the sound. Check your volume and try again.
        </p>
      )}
    </div>
  );
}
