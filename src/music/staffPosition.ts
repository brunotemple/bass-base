import { letterIndex, type SpelledNote } from './notes';

/** Diatonic steps of a written note above the bottom line of the bass staff (G2). */
export function stepsAboveBottomLine(note: SpelledNote): number {
  const g2 = letterIndex('G') + 7 * 2;
  return letterIndex(note.letter) + 7 * note.octave - g2;
}

const ORDINALS = ['1st', '2nd', '3rd', '4th', '5th'];

/**
 * Where a written note sits on the bass staff, in words, e.g. "the middle (3rd) line"
 * or "one ledger line below the staff".
 */
export function describeStaffPosition(note: SpelledNote): string {
  const steps = stepsAboveBottomLine(note);
  if (steps >= 0 && steps <= 8) {
    const isLine = steps % 2 === 0;
    const n = Math.floor(steps / 2); // 0-based line or space index
    if (isLine) return n === 2 ? 'the middle (3rd) line' : `the ${ORDINALS[n]} line from the bottom`;
    return `the ${ORDINALS[n]} space from the bottom`;
  }
  if (steps < 0) {
    if (steps === -1) return 'the space just below the staff';
    const ledgers = Math.floor(-steps / 2);
    const on = -steps % 2 === 0;
    return on
      ? `${ledgers === 1 ? 'one ledger line' : `${ledgers} ledger lines`} below the staff`
      : `below ${ledgers === 1 ? 'one ledger line' : `${ledgers} ledger lines`}`;
  }
  if (steps === 9) return 'the space just above the staff';
  const above = steps - 8;
  const ledgers = Math.floor(above / 2);
  const on = above % 2 === 0;
  return on
    ? `${ledgers === 1 ? 'one ledger line' : `${ledgers} ledger lines`} above the staff`
    : `above ${ledgers === 1 ? 'one ledger line' : `${ledgers} ledger lines`}`;
}
