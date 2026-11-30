import { useEffect, useRef, useState } from 'react';
import { microphone } from '../audio/mic';
import { playAlong, stopMetronome } from '../audio/metronome';
import { useMicStatus } from '../audio/useMicrophone';
import { BEATS_PER_BAR, estimateLatency } from '../music/rhythm';
import { useProgress } from '../progress/useProgress';
import { SectionHeading } from './PageHeader';
import { button, count as countClass, hint, muted, tapPad } from './ui';

type Mode = 'tap' | 'mic';

const BPM = 90;
const BEATS = 8;

/**
 * Measures the delay between hearing the click and the app seeing a tap or a
 * played note (speakers, Bluetooth, touch screen and mic all add some), and
 * saves it so rhythm drills don't grade that delay as playing late.
 */
export function LatencyCalibration() {
  const { progress, update } = useProgress();
  const { status } = useMicStatus();
  const [running, setRunning] = useState<Mode | null>(null);
  const [count, setCount] = useState<string>(' ');
  const [message, setMessage] = useState<string | null>(null);
  const attacks = useRef<number[]>([]);
  const mode = useRef<Mode | null>(null);
  const { tapLatencyMs, micLatencyMs } = progress.settings;

  useEffect(() => microphone.onOnset((t) => mode.current === 'mic' && attacks.current.push(t)), []);
  useEffect(() => () => stopMetronome(), []);

  useEffect(() => {
    if (running !== 'tap') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || e.repeat) return;
      e.preventDefault();
      attacks.current.push(e.timeStamp);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [running]);

  const calibrate = async (which: Mode) => {
    setMessage(null);
    attacks.current = [];
    mode.current = which;
    setRunning(which);
    try {
      const along = await playAlong({
        bpm: BPM,
        countIn: BEATS_PER_BAR,
        beats: BEATS,
        onClick: (i) => setCount(i < BEATS_PER_BAR ? `${i + 1}` : which === 'tap' ? 'Tap' : 'Play'),
      });
      await along.done;
      const latency = estimateLatency(along.clickMs.slice(BEATS_PER_BAR), attacks.current);
      if (latency === null) {
        setMessage(
          'Not enough taps or notes landed near the clicks. Try again, on every click after the count-in.',
        );
      } else {
        update((p) => ({
          ...p,
          settings: { ...p.settings, [which === 'tap' ? 'tapLatencyMs' : 'micLatencyMs']: latency },
        }));
        setMessage(`Saved: ${latency} ms. Rhythm drills now allow for it.`);
      }
    } catch {
      setMessage('Couldn’t start the click. Check your volume and try again.');
    } finally {
      mode.current = null;
      setRunning(null);
      setCount(' ');
    }
  };

  return (
    <section className="flex flex-col gap-4" aria-labelledby="calibration-title">
      <SectionHeading id="calibration-title" title="Timing calibration" />
      <p className={`${muted} max-w-2xl`}>
        Speakers, Bluetooth headphones and touch screens all add a little delay. After a bar of count-in, tap
        or play an open string on each of the next {BEATS} clicks, and rhythm drills will allow for the delay.
      </p>
      <p className="font-mono text-sm">
        Tapping: <strong>{tapLatencyMs} ms</strong> · Playing: <strong>{micLatencyMs} ms</strong>
      </p>
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          className={button.outline}
          disabled={running !== null}
          onClick={() => void calibrate('tap')}
        >
          Calibrate tapping
        </button>
        <button
          type="button"
          className={button.outline}
          disabled={running !== null || status !== 'listening' || !microphone.onsetsAvailable}
          onClick={() => void calibrate('mic')}
        >
          Calibrate playing
        </button>
      </div>
      {status !== 'listening' && <p className={hint}>Turn on the microphone to calibrate playing.</p>}
      <p className={countClass} aria-live="assertive">
        {count}
      </p>
      {running === 'tap' && (
        <button
          type="button"
          className={tapPad}
          onPointerDown={(e) => {
            e.preventDefault();
            attacks.current.push(e.timeStamp);
          }}
        >
          Tap here or press Space
        </button>
      )}
      {message && <p role="status">{message}</p>}
    </section>
  );
}
