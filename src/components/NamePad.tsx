import { useEffect, useState } from 'react';
import {
  LETTERS,
  pitchLabel,
  pitchSpokenLabel,
  type Accidental,
  type Letter,
  type PitchName,
} from '../music/notes';
import { answer, answerNote, segmented, segmentedItem } from './ui';

interface NamePadProps {
  onPick: (name: PitchName) => void;
  disabled?: boolean;
  /** Show the ♭ / ♮ / ♯ selector. */
  withAccidentals?: boolean;
}

const ACCIDENTALS: { value: Accidental; symbol: string; label: string }[] = [
  { value: -1, symbol: '♭', label: 'Flat' },
  { value: 0, symbol: '♮', label: 'Natural' },
  { value: 1, symbol: '♯', label: 'Sharp' },
];

/** Note-name answer buttons. Keys A–G answer too; with accidentals, - / = / + pick ♭ ♮ ♯. */
export function NamePad({ onPick, disabled = false, withAccidentals = false }: NamePadProps) {
  const [accidental, setAccidental] = useState<Accidental>(0);

  useEffect(() => {
    if (disabled) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      const key = e.key.toUpperCase();
      if ((LETTERS as readonly string[]).includes(key)) {
        onPick({ letter: key as Letter, accidental: withAccidentals ? accidental : 0 });
      } else if (withAccidentals && (e.key === '-' || e.key === '=' || e.key === '+')) {
        setAccidental(e.key === '-' ? -1 : e.key === '+' ? 1 : 0);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [disabled, onPick, withAccidentals, accidental]);

  return (
    <div className="flex flex-col gap-3">
      {withAccidentals && (
        <div className={segmented} role="radiogroup" aria-label="Accidental">
          {ACCIDENTALS.map((a) => (
            <button
              key={a.value}
              type="button"
              role="radio"
              aria-checked={accidental === a.value}
              aria-label={a.label}
              className={`${segmentedItem} font-display text-lg normal-case`}
              onClick={() => setAccidental(a.value)}
              disabled={disabled}
            >
              {a.symbol}
            </button>
          ))}
        </div>
      )}
      <div className="grid grid-cols-7 gap-1 sm:gap-2">
        {LETTERS.map((letter) => {
          const name = { letter, accidental: withAccidentals ? accidental : 0 } as PitchName;
          return (
            <button
              key={letter}
              type="button"
              className={`${answer} ${answerNote}`}
              onClick={() => onPick(name)}
              disabled={disabled}
              aria-label={pitchSpokenLabel(name)}
            >
              {pitchLabel(name)}
            </button>
          );
        })}
      </div>
    </div>
  );
}
