import { Link } from 'react-router-dom';
import { useMicReading, useMicStatus } from '../audio/useMicrophone';
import { noteLabel, spellMidi } from '../music/notes';
import { button, label, muted } from './ui';

const STATUS_TEXT: Record<string, string> = {
  requesting: 'Waiting for microphone permission…',
  denied: 'Microphone access was blocked. Allow it in your browser’s site settings, then try again.',
  unsupported: 'This browser can’t use the microphone. Try a recent Chrome, Edge, Firefox or Safari.',
  error: 'The microphone couldn’t start. Check that no other app is using it, then try again.',
};

/** Microphone on/off, level meter and the note currently heard. */
export function MicPanel({ compact = false }: { compact?: boolean }) {
  const { status, start, stop } = useMicStatus();
  const reading = useMicReading();
  const listening = status === 'listening';
  const heard = listening && reading?.midi != null ? noteLabel(spellMidi(reading.midi)) : '–';

  if (!listening) {
    return (
      <div className="flex flex-col items-start gap-3 border-2 border-ink p-4">
        <button
          type="button"
          className={button.primary}
          onClick={() => void start()}
          disabled={status === 'requesting'}
        >
          <span aria-hidden="true" className="text-accent">
            ●
          </span>{' '}
          Turn on microphone
        </button>
        <p className={`${muted} max-w-2xl`}>
          {STATUS_TEXT[status] ??
            'Play your bass near the device. Headphones help, but the app also ignores the mic while it plays.'}{' '}
          {!compact && <Link to="/tuner">Check your mic and tune up</Link>}
        </p>
      </div>
    );
  }

  const level = Math.min(1, (reading?.level ?? 0) * 8);
  return (
    <div className="flex flex-wrap items-center gap-3 border-2 border-ink p-3" aria-live="off">
      <span
        className={`${label} inline-flex items-center gap-1.5 px-1.5 py-0.5 font-bold ${
          reading?.muted ? 'border border-ink/40 text-ink/60' : 'bg-accent text-paper'
        }`}
      >
        <span className="size-1.5 rounded-full bg-current motion-safe:animate-pulse" aria-hidden="true" />
        {reading?.muted ? 'Listening paused while the app plays' : 'Listening'}
      </span>
      <div className="h-2 min-w-20 flex-1 bg-ink/10" aria-hidden="true">
        <div className="h-full bg-ink transition-[width] duration-75" style={{ width: `${level * 100}%` }} />
      </div>
      <span className="min-w-[3ch] text-right font-mono text-lg font-bold" aria-label={`Hearing ${heard}`}>
        {heard}
      </span>
      <button type="button" className={button.outline} onClick={stop}>
        Turn off
      </button>
    </div>
  );
}
