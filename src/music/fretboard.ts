/**
 * Four-string bass in standard tuning (E A D G).
 *
 * All pitches here are SOUNDING pitches. Bass is written one octave higher
 * than it sounds, so the open E string sounds E1 (MIDI 28) but is written
 * as E2 on the bass clef. Use `writtenMidi` / `soundingMidi` to convert.
 */

import { pitchLabel, spellMidi } from './notes';

export interface BassString {
  /** 0 = lowest (E) … 3 = highest (G). */
  index: number;
  name: string;
  openMidi: number;
}

export const STRINGS: readonly BassString[] = [
  { index: 0, name: 'E', openMidi: 28 },
  { index: 1, name: 'A', openMidi: 33 },
  { index: 2, name: 'D', openMidi: 38 },
  { index: 3, name: 'G', openMidi: 43 },
];

/** Frets shown on the fretboard. */
export const FRET_COUNT = 12;

export interface FretPosition {
  string: number;
  fret: number;
}

/** Octave offset between written bass clef notation and the sounding pitch. */
export const BASS_TRANSPOSITION = 12;

export function writtenMidi(sounding: number): number {
  return sounding + BASS_TRANSPOSITION;
}

export function soundingMidi(written: number): number {
  return written - BASS_TRANSPOSITION;
}

export function midiAt(pos: FretPosition): number {
  return STRINGS[pos.string].openMidi + pos.fret;
}

/** Every place a sounding pitch can be played within frets 0..maxFret. */
export function positionsOf(midi: number, maxFret = FRET_COUNT): FretPosition[] {
  return STRINGS.flatMap((s) => {
    const fret = midi - s.openMidi;
    return fret >= 0 && fret <= maxFret ? [{ string: s.index, fret }] : [];
  });
}

export function samePosition(a: FretPosition, b: FretPosition): boolean {
  return a.string === b.string && a.fret === b.fret;
}

/** Lowest and highest sounding pitch on the fretboard. */
export const LOWEST_MIDI = STRINGS[0].openMidi;
export const HIGHEST_MIDI = STRINGS[STRINGS.length - 1].openMidi + FRET_COUNT;

/**
 * Pick a compact fingering for an ascending run of pitches. The first pitch
 * goes on the lowest string where it falls within frets 0–7 (or the highest
 * string that can reach it). Each later note stays within a five-fret window
 * when possible, moving to a higher string instead of shifting the hand.
 */
export function fingeringFor(midis: readonly number[]): FretPosition[] {
  if (midis.length === 0) return [];
  const first = midis[0];
  const reachable = STRINGS.filter((s) => first - s.openMidi >= 0 && first - s.openMidi <= FRET_COUNT);
  if (reachable.length === 0) throw new Error(`MIDI ${first} is off the fretboard`);
  const comfortable = reachable.find((s) => first - s.openMidi <= 7);
  const startString = (comfortable ?? reachable[reachable.length - 1]).index;
  const startFret = first - STRINGS[startString].openMidi;
  const low = Math.max(0, startFret - 1);
  // One finger per fret first; allow a one-fret stretch only when needed.
  const windows = [startFret + 3, startFret + 4];
  const high = windows[windows.length - 1];

  const result: FretPosition[] = [];
  let current = startString;
  for (const midi of midis) {
    let chosen: FretPosition | null = null;
    for (const top of windows) {
      for (let s = current; s < STRINGS.length && !chosen; s++) {
        const fret = midi - STRINGS[s].openMidi;
        if (fret >= low && fret <= top) chosen = { string: s, fret };
      }
      if (chosen) break;
    }
    if (!chosen) {
      // Outside the window: shift on the string (current or higher) whose
      // fret is closest to the window.
      let best = Infinity;
      for (let s = current; s < STRINGS.length; s++) {
        const fret = midi - STRINGS[s].openMidi;
        if (fret < 0 || fret > FRET_COUNT) continue;
        const distance = fret < low ? low - fret : fret - high;
        if (distance < best) {
          best = distance;
          chosen = { string: s, fret };
        }
      }
      if (!chosen) throw new Error(`MIDI ${midi} is off the fretboard`);
    }
    result.push(chosen);
    current = chosen.string;
  }
  return result;
}

/** Note name at a position, using sharps, e.g. "F♯". */
export function noteNameAt(pos: FretPosition, preferFlats = false): string {
  return pitchLabel(spellMidi(midiAt(pos), preferFlats));
}
