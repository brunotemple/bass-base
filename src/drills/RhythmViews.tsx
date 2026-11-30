import { useEffect, useMemo, useRef, useState } from 'react';
import { stopAll } from '../audio/bass';
import { microphone } from '../audio/mic';
import { playAlong, stopMetronome } from '../audio/metronome';
import { pitchDuring, type TimedPitch } from '../audio/pitch';
import { MicPanel } from '../components/MicPanel';
import { RhythmStaff } from '../components/RhythmStaff';
import { BEATS_PER_BAR, beatMs, onsetsOf, timedNotes, totalBeats } from '../music/rhythm';
import { useProgress } from '../progress/useProgress';
import { useMicStatus } from '../audio/useMicrophone';
import { gradeRhythm, soundingOf, type ReadPlayQuestion, type RhythmQuestion } from './questions';
import type { DrillViewProps } from './types';
import {
  button,
  count as countClass,
  drill,
  errorText,
  hint,
  prompt as promptClass,
  tapPad,
} from '../components/ui';

type Phase = 'ready' | 'listening' | 'count-in' | 'playing';

/** Readings start to show a new note once it fills most of the 85 ms analysis window. */
const PITCH_FROM_MS = 60;
const PITCH_UNTIL_MS = 260;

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
  const attacks = useRef<number[]>([]);
  const rawAttacks = useRef<number[]>([]);
  const readings = useRef<TimedPitch[]>([]);
  const timers = useRef<number[]>([]);
  const recording = useRef(false);
  const latency = mic ? progress.settings.micLatencyMs : progress.settings.tapLatencyMs;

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

  const record = (rawTime: number) => {
    if (!recording.current) return;
    rawAttacks.current.push(rawTime);
    attacks.current.push(rawTime - latency);
  };

  // Mic attacks and pitch readings, only while an attempt is running.
  useEffect(() => {
    if (!mic) return;
    const offOnset = microphone.onOnset(record);
    const offReading = microphone.onReading((r) => {
      if (recording.current) readings.current.push({ time: r.time, midi: r.midi });
    });
    return () => {
      offOnset();
      offReading();
    };
  });

  // Space bar taps along with the pad.
  useEffect(() => {
    if (mic || phase === 'ready' || phase === 'listening') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || e.repeat) return;
      e.preventDefault();
      record(e.timeStamp);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  /** Highlight each note as its moment passes. */
  const followAlong = (startMs: number) => {
    const beat = beatMs(question.bpm);
    onsets.forEach((o) => {
      const at = startMs + o.beat * beat - performance.now();
      timers.current.push(window.setTimeout(() => setHighlight(o.index), Math.max(0, at)));
    });
  };

  const run = async (demo: boolean) => {
    setError(false);
    setMarked([]);
    clearTimers();
    attacks.current = [];
    rawAttacks.current = [];
    readings.current = [];
    setPhase(demo ? 'listening' : 'count-in');
    try {
      const beats = totalBeats(question.events);
      const along = await playAlong({
        bpm: question.bpm,
        countIn: BEATS_PER_BAR,
        beats,
        notes: demo ? timedNotes(question.events, (i) => soundingOf(pitches[i])) : [],
        onClick: (i) => {
          if (i < BEATS_PER_BAR) setCount(i + 1);
          else {
            setCount(null);
            if (!demo) setPhase('playing');
          }
        },
      });
      recording.current = !demo;
      followAlong(along.startMs);
      await along.done;
      // Leave time for a late last note, and for the mic to name it.
      await new Promise<void>((resolve) => timers.current.push(window.setTimeout(resolve, 300)));
      recording.current = false;
      setHighlight(null);
      setCount(null);
      setPhase('ready');
      if (demo) return;
      const heard =
        question.kind === 'read-play'
          ? rawAttacks.current.map((t, i) => {
              const next = rawAttacks.current[i + 1] ?? Infinity;
              return pitchDuring(readings.current, t + PITCH_FROM_MS, Math.min(t + PITCH_UNTIL_MS, next));
            })
          : undefined;
      const grade = gradeRhythm(question, {
        startMs: along.startMs,
        attacks: attacks.current,
        pitches: heard,
      });
      setMarked(grade.marked);
      onAnswer(grade.correct, grade.text);
    } catch {
      recording.current = false;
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
    <div className={drill}>
      <p className={promptClass}>{prompt}</p>
      <p className={hint}>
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
        <p className={hint} role="alert">
          This browser can’t time notes from the microphone. Try a recent Chrome, Edge or Firefox, or tap the
          rhythm instead.
        </p>
      )}
      <div className="flex flex-wrap justify-center gap-3">
        <button type="button" className={button.outline} onClick={() => void run(true)} disabled={busy}>
          <span aria-hidden="true">▶</span> {phase === 'listening' ? 'Playing…' : 'Listen'}
        </button>
        {!answered && (
          <button
            type="button"
            className={button.primary}
            onClick={() => void run(false)}
            disabled={busy || !micReady}
          >
            Start
          </button>
        )}
      </div>
      <p className={countClass} aria-live="assertive" data-testid="rhythm-count">
        {count !== null ? `${count}` : phase === 'playing' ? (mic ? 'Play' : 'Tap') : ' '}
      </p>
      {!mic && (
        <button
          type="button"
          className={tapPad}
          disabled={phase !== 'count-in' && phase !== 'playing'}
          onPointerDown={(e) => {
            e.preventDefault();
            record(e.timeStamp);
          }}
        >
          Tap here or press Space
        </button>
      )}
      {error && (
        <p className={errorText} role="alert">
          Couldn’t start the sound. Check your volume and try again.
        </p>
      )}
    </div>
  );
}
