import { useEffect, useState } from 'react';
import { Check, X } from 'lucide-react';
import {
  LETTERS,
  pitchLabel,
  pitchSpokenLabel,
  type Accidental,
  type Letter,
  type PitchName,
} from '../music/notes';

interface NamePadProps {
  onPick: (name: PitchName) => void;
  disabled?: boolean;
  /** Show the ♭ / ♮ / ♯ selector. */
  withAccidentals?: boolean;
  /** Once answered: the right name, and the one picked if it was wrong, marked on their keys. */
  reveal?: { correct: PitchName; picked?: PitchName | null };
}

const ACCIDENTALS: { value: Accidental; symbol: string; label: string }[] = [
  { value: -1, symbol: '♭', label: 'Flat' },
  { value: 0, symbol: '♮', label: 'Natural' },
  { value: 1, symbol: '♯', label: 'Sharp' },
];

/** Note-name answer buttons. Keys A–G answer too; with accidentals, - / = / + pick ♭ ♮ ♯. */
export function NamePad({ onPick, disabled = false, withAccidentals = false, reveal }: NamePadProps) {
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
    <div className="name-pad">
      {withAccidentals && (
        <div className="segmented" role="radiogroup" aria-label="Accidental">
          {ACCIDENTALS.map((a) => (
            <button
              key={a.value}
              type="button"
              role="radio"
              aria-checked={accidental === a.value}
              aria-label={a.label}
              className="segmented__item"
              onClick={() => setAccidental(a.value)}
              disabled={disabled}
            >
              {a.symbol}
            </button>
          ))}
        </div>
      )}
      <div className="name-pad__letters">
        {LETTERS.map((letter) => {
          const name = { letter, accidental: withAccidentals ? accidental : 0 } as PitchName;
          const picked = reveal?.picked;
          const isCorrect = reveal?.correct.letter === letter;
          const isWrongPick =
            !!picked &&
            picked.letter === letter &&
            !(picked.letter === reveal?.correct.letter && picked.accidental === reveal?.correct.accidental);
          const shown = isCorrect && reveal ? reveal.correct : isWrongPick && picked ? picked : name;
          const mark = isCorrect ? 'correct answer' : isWrongPick ? 'your answer' : null;
          return (
            <button
              key={letter}
              type="button"
              className={`answer-button answer-button--note${isCorrect ? ' answer-button--reveal' : ''}${
                isWrongPick ? ' answer-button--picked' : ''
              }`}
              onClick={() => onPick(name)}
              disabled={disabled}
              aria-label={mark ? `${pitchSpokenLabel(shown)}, ${mark}` : pitchSpokenLabel(name)}
            >
              {isCorrect && (
                <Check className="answer-button__mark" aria-hidden="true" size={18} strokeWidth={3} />
              )}
              {isWrongPick && (
                <X className="answer-button__mark" aria-hidden="true" size={18} strokeWidth={3} />
              )}
              {pitchLabel(shown)}
            </button>
          );
        })}
      </div>
    </div>
  );
}
