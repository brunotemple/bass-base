import { useState } from 'react';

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
    <span className="play-button-wrap">
      <button
        type="button"
        className={`button button--secondary ${className}`}
        onClick={handleClick}
        disabled={state === 'busy'}
      >
        <span aria-hidden="true">▶</span> {state === 'busy' ? 'Playing…' : label}
      </button>
      {state === 'error' && (
        <span className="play-button__error" role="alert">
          Couldn’t play the sound. Check your volume and try again.
        </span>
      )}
    </span>
  );
}
