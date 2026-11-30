import { useState } from 'react';
import { button, errorText } from './ui';

interface PlayButtonProps {
  onPlay: () => Promise<void>;
  label?: string;
  className?: string;
}

/** Button that runs an async playback and reports loading or audio errors. */
export function PlayButton({ onPlay, label = 'Play', className = '' }: PlayButtonProps) {
  const [state, setState] = useState<'idle' | 'busy' | 'error'>('idle');

  const handleClick = async () => {
    setState('busy');
    try {
      await onPlay();
      setState('idle');
    } catch {
      setState('error');
    }
  };

  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <button
        type="button"
        className={`${button.outline} ${className}`}
        onClick={handleClick}
        disabled={state === 'busy'}
      >
        <span aria-hidden="true">▶</span> {state === 'busy' ? 'Playing…' : label}
      </button>
      {state === 'error' && (
        <span className={errorText} role="alert">
          Couldn’t play the sound. Check your volume and try again.
        </span>
      )}
    </span>
  );
}
