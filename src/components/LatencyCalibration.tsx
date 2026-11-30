import { useEffect, useState } from 'react';
import { microphone } from '../audio/mic';
import { stopMetronome } from '../audio/metronome';
import { useMicStatus } from '../audio/useMicrophone';
import { useRhythmTake, type AttackSource } from '../drills/useRhythmTake';
import { BEATS_PER_BAR, estimateLatency } from '../music/rhythm';
import { useProgress } from '../progress/useProgress';

type Mode = AttackSource;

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
  const [source, setSource] = useState<Mode>('tap');
  const takes = useRhythmTake(source);
  const { tapLatencyMs, micLatencyMs } = progress.settings;

  useEffect(() => () => stopMetronome(), []);

  const calibrate = async (which: Mode) => {
    setMessage(null);
    setSource(which);
    setRunning(which);
    try {
      const take = await takes.record({
        bpm: BPM,
        countIn: BEATS_PER_BAR,
        beats: BEATS,
        onClick: (i) => setCount(i < BEATS_PER_BAR ? `${i + 1}` : which === 'tap' ? 'Tap' : 'Play'),
      });
      if (!take) return;
      const latency = estimateLatency(take.clickMs.slice(BEATS_PER_BAR), take.attacks);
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
      setRunning(null);
      setCount(' ');
    }
  };

  return (
    <section className="card calibration" aria-labelledby="calibration-title">
      <h2 id="calibration-title">Timing calibration</h2>
      <p className="muted">
        Speakers, Bluetooth headphones and touch screens all add a little delay. After a bar of count-in, tap
        or play an open string on each of the next {BEATS} clicks, and rhythm drills will allow for the delay.
      </p>
      <p>
        Tapping: <strong>{tapLatencyMs} ms</strong> · Playing: <strong>{micLatencyMs} ms</strong>
      </p>
      <div className="rhythm__controls">
        <button
          type="button"
          className="button button--secondary"
          disabled={running !== null}
          onClick={() => void calibrate('tap')}
        >
          Calibrate tapping
        </button>
        <button
          type="button"
          className="button button--secondary"
          disabled={running !== null || status !== 'listening' || !microphone.onsetsAvailable}
          onClick={() => void calibrate('mic')}
        >
          Calibrate playing
        </button>
      </div>
      {status !== 'listening' && <p className="drill__hint">Turn on the microphone to calibrate playing.</p>}
      <p className="rhythm__count" aria-live="assertive">
        {count}
      </p>
      {running === 'tap' && (
        <button
          type="button"
          className="tap-pad"
          onPointerDown={(e) => {
            e.preventDefault();
            takes.attack(e.timeStamp);
          }}
        >
          Tap here or press Space
        </button>
      )}
      {message && <p role="status">{message}</p>}
    </section>
  );
}
