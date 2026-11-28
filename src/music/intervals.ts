export interface Interval {
  /** Distance in semitones, 0–12. */
  semitones: number;
  /** Short label, e.g. "m3". */
  short: string;
  /** Full name, e.g. "Minor 3rd". */
  name: string;
}

export const INTERVALS: readonly Interval[] = [
  { semitones: 0, short: 'P1', name: 'Unison' },
  { semitones: 1, short: 'm2', name: 'Minor 2nd' },
  { semitones: 2, short: 'M2', name: 'Major 2nd' },
  { semitones: 3, short: 'm3', name: 'Minor 3rd' },
  { semitones: 4, short: 'M3', name: 'Major 3rd' },
  { semitones: 5, short: 'P4', name: 'Perfect 4th' },
  { semitones: 6, short: 'TT', name: 'Tritone' },
  { semitones: 7, short: 'P5', name: 'Perfect 5th' },
  { semitones: 8, short: 'm6', name: 'Minor 6th' },
  { semitones: 9, short: 'M6', name: 'Major 6th' },
  { semitones: 10, short: 'm7', name: 'Minor 7th' },
  { semitones: 11, short: 'M7', name: 'Major 7th' },
  { semitones: 12, short: 'P8', name: 'Octave' },
];

export function intervalBySemitones(semitones: number): Interval {
  const found = INTERVALS.find((i) => i.semitones === semitones);
  if (!found) throw new Error(`No interval with ${semitones} semitones`);
  return found;
}
