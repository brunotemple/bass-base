/**
 * Bass necks: four-string (E A D G), five-string with a low B (B E A D G) and
 * five-string with a high C (E A D G C).
 *
 * A fret position names its string by the string's open pitch, so a position
 * means the same note on every bass that has that string ("E string, fret 3"
 * is { open: 28, fret: 3 } whether or not there is a low B below it).
 *
 * All pitches here are SOUNDING pitches. Bass is written one octave higher
 * than it sounds, so the open E string sounds E1 (MIDI 28) but is written
 * as E2 on the bass clef. Use `writtenMidi` / `soundingMidi` to convert.
 */

import { pitchLabel, spellMidi } from './notes';

export interface BassString {
  /** Letter name of the open string, e.g. "E". */
  name: string;
  /** Sounding pitch of the open string. */
  openMidi: number;
}

export type BassId = 'four' | 'five-low-b' | 'five-high-c';

export interface Bass {
  id: BassId;
  /** e.g. "5-string (B E A D G)". */
  name: string;
  /** Lowest string first. */
  strings: readonly BassString[];
}

const B: BassString = { name: 'B', openMidi: 23 };
const E: BassString = { name: 'E', openMidi: 28 };
const A: BassString = { name: 'A', openMidi: 33 };
const D: BassString = { name: 'D', openMidi: 38 };
const G: BassString = { name: 'G', openMidi: 43 };
const C: BassString = { name: 'C', openMidi: 48 };

export const BASSES: Readonly<Record<BassId, Bass>> = {
  four: { id: 'four', name: '4-string (E A D G)', strings: [E, A, D, G] },
  'five-low-b': { id: 'five-low-b', name: '5-string (B E A D G)', strings: [B, E, A, D, G] },
  'five-high-c': { id: 'five-high-c', name: '5-string, high C (E A D G C)', strings: [E, A, D, G, C] },
};

export const BASS_IDS = Object.keys(BASSES) as BassId[];
export const DEFAULT_BASS: Bass = BASSES.four;

export function isBassId(value: unknown): value is BassId {
  return typeof value === 'string' && value in BASSES;
}

/** The E, A, D and G strings, which every bass here has; lessons use only these. */
export const STANDARD_STRINGS: readonly BassString[] = [E, A, D, G];

/** Name of the string with this open pitch, e.g. 28 → "E". */
export function stringName(openMidi: number): string {
  return [B, E, A, D, G, C].find((s) => s.openMidi === openMidi)?.name ?? pitchLabel(spellMidi(openMidi));
}

export function hasString(bass: Bass, openMidi: number): boolean {
  return bass.strings.some((s) => s.openMidi === openMidi);
}

/** Frets on the neck: the 22 of most basses, including all three here. */
export const FRET_COUNT = 22;

export interface FretPosition {
  /** Open pitch of the string (see `BassString.openMidi`). */
  open: number;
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
  return pos.open + pos.fret;
}

/** Every place a sounding pitch can be played on `bass` within frets 0..maxFret, lowest string first. */
export function positionsOf(midi: number, bass: Bass = DEFAULT_BASS, maxFret = FRET_COUNT): FretPosition[] {
  return bass.strings.flatMap((s) => {
    const fret = midi - s.openMidi;
    return fret >= 0 && fret <= maxFret ? [{ open: s.openMidi, fret }] : [];
  });
}

export function samePosition(a: FretPosition, b: FretPosition): boolean {
  return a.open === b.open && a.fret === b.fret;
}

/** Lowest and highest sounding pitch on a bass's fretboard. */
export function lowestMidi(bass: Bass): number {
  return bass.strings[0].openMidi;
}

export function highestMidi(bass: Bass): number {
  return bass.strings[bass.strings.length - 1].openMidi + FRET_COUNT;
}

/**
 * Pick a compact fingering for an ascending run of pitches on `bass`. The
 * first pitch goes on the lowest string where it falls within frets 0–7 (or
 * the highest string that can reach it), ignoring strings below `lowestOpen`
 * when given: pass 28 to keep a 5-string's low B out of shapes, so they match
 * the 4-string ones. Each later note stays within a five-fret window when
 * possible, moving to a higher string instead of shifting the hand.
 */
export function fingeringFor(
  midis: readonly number[],
  bass: Bass = DEFAULT_BASS,
  { lowestOpen }: { lowestOpen?: number } = {},
): FretPosition[] {
  if (midis.length === 0) return [];
  const strings = bass.strings;
  const first = midis[0];
  const fits = (s: BassString) =>
    first - s.openMidi >= 0 && first - s.openMidi <= FRET_COUNT && s.openMidi >= (lowestOpen ?? -Infinity);
  const reachable = strings.map((_, i) => i).filter((i) => fits(strings[i]));
  if (reachable.length === 0) throw new Error(`MIDI ${first} is off the fretboard`);
  const comfortable = reachable.find((i) => first - strings[i].openMidi <= 7);
  const startString = comfortable ?? reachable[reachable.length - 1];
  const startFret = first - strings[startString].openMidi;
  const low = Math.max(0, startFret - 1);
  // One finger per fret first; allow a one-fret stretch only when needed.
  const windows = [startFret + 3, startFret + 4];
  const high = windows[windows.length - 1];

  const result: FretPosition[] = [];
  let current = startString;
  for (const midi of midis) {
    let chosen: { index: number; fret: number } | null = null;
    for (const top of windows) {
      for (let s = current; s < strings.length && !chosen; s++) {
        const fret = midi - strings[s].openMidi;
        if (fret >= low && fret <= top) chosen = { index: s, fret };
      }
      if (chosen) break;
    }
    if (!chosen) {
      // Outside the window: shift on the string (current or higher) whose
      // fret is closest to the window.
      let best = Infinity;
      for (let s = current; s < strings.length; s++) {
        const fret = midi - strings[s].openMidi;
        if (fret < 0 || fret > FRET_COUNT) continue;
        const distance = fret < low ? low - fret : fret - high;
        if (distance < best) {
          best = distance;
          chosen = { index: s, fret };
        }
      }
      if (!chosen) throw new Error(`MIDI ${midi} is off the fretboard`);
    }
    result.push({ open: strings[chosen.index].openMidi, fret: chosen.fret });
    current = chosen.index;
  }
  return result;
}

/** Note name at a position, using sharps, e.g. "F♯". */
export function noteNameAt(pos: FretPosition, preferFlats = false): string {
  return pitchLabel(spellMidi(midiAt(pos), preferFlats));
}
