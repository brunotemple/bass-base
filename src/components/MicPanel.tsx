import { Link } from 'react-router-dom';
import { Headphones, Mic } from 'lucide-react';
import { useMicReading, useMicStatus } from '../audio/useMicrophone';
import { noteLabel, spellMidi } from '../music/notes';
import { micUnavailable } from '../audio/micPort';
import { useProgress } from '../progress/useProgress';

const STATUS_TEXT: Record<string, string> = {
  requesting: 'Waiting for microphone permission…',
  denied: 'Microphone access was blocked. Allow it in your browser’s site settings, then try again.',
  unsupported: 'This browser can’t use the microphone. Try a recent Chrome, Edge, Firefox or Safari.',
  error: 'The microphone couldn’t start. Check that no other app is using it, then try again.',
};

/**
 * Microphone on/off, level meter and the note currently heard. `tapInstead`
 * is shown while the mic can't be used, for drills that then accept taps.
 */
export function MicPanel({ compact = false, tapInstead }: { compact?: boolean; tapInstead?: string }) {
  const { status, start, stop } = useMicStatus();
  const reading = useMicReading();
  const { progress, update } = useProgress();
  const { hearInput } = progress.settings;
  const toggleHearing = () =>
    update((p) => ({ ...p, settings: { ...p.settings, hearInput: !p.settings.hearInput } }));
  const listening = status === 'listening';
  const heard = listening && reading?.midi != null ? noteLabel(spellMidi(reading.midi)) : '–';

  if (!listening) {
    return (
      <div className="mic-panel mic-panel--off">
        <button
          type="button"
          className="button button--primary"
          onClick={() => void start()}
          disabled={status === 'requesting'}
        >
          <Mic aria-hidden="true" size={20} strokeWidth={2.25} /> Turn on microphone
        </button>
        <p className="muted">
          {STATUS_TEXT[status] ??
            'Play your bass near the device. Headphones help, but the app also ignores the mic while it plays.'}{' '}
          {!compact && <Link to="/tuner">Check your mic and tune up</Link>}
        </p>
        {tapInstead && micUnavailable(status) && <p className="drill__hint">{tapInstead}</p>}
      </div>
    );
  }

  const level = Math.min(1, (reading?.level ?? 0) * 8);
  return (
    <div className="mic-panel" aria-live="off">
      <span className="mic-panel__dot" aria-hidden="true" />
      <span className="mic-panel__label">
        {reading?.muted ? 'Listening paused while the app plays' : 'Listening'}
      </span>
      <div className="mic-panel__meter" aria-hidden="true">
        <div className="mic-panel__level" style={{ width: `${level * 100}%` }} />
      </div>
      <span className="mic-panel__heard" aria-label={`Hearing ${heard}`}>
        {heard}
      </span>
      <button
        type="button"
        className="button button--ghost mic-panel__hear"
        aria-pressed={hearInput}
        onClick={toggleHearing}
      >
        <Headphones aria-hidden="true" size={18} strokeWidth={2.25} /> Hear my bass
      </button>
      <button type="button" className="button button--ghost mic-panel__stop" onClick={stop}>
        Turn off
      </button>
      {hearInput && (
        <p className="mic-panel__note muted">
          Playing your bass back with a slight delay. Use headphones if the app listens through a microphone,
          or it can howl.
        </p>
      )}
    </div>
  );
}
