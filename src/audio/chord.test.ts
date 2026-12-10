import { describe, expect, it } from 'vitest';
import { CHORD_WINDOW, checkChord, chordCheckDelays, closerCheck, fft } from './chord';
import { SAMPLE_RATE, bassTone, mixInto, silence } from '../test/signals';
import c7Wav from './fixtures/c7-closed.wav?inline';
import cmaj7Wav from './fixtures/cmaj7-closed.wav?inline';

/**
 * A strummed chord: each note a little later and at its own level, as a real
 * strum is never even, with some room noise. Returns the window the mic would
 * check, starting 0.15 s after the first note.
 */
function strum(
  midis: readonly number[],
  { noise = 0.003, gains = [1, 0.7, 0.85, 0.6] }: { noise?: number; gains?: readonly number[] } = {},
): Float32Array {
  const signal = silence(1.2);
  midis.forEach((m, i) => mixInto(signal, bassTone(m, 1.2, { gain: gains[i % gains.length] }), i * 0.03));
  let seed = 7;
  for (let i = 0; i < signal.length; i++) {
    seed = (seed * 16807) % 2147483647;
    signal[i] += noise * ((seed / 2147483647) * 2 - 1);
  }
  const start = Math.round(0.15 * SAMPLE_RATE);
  return signal.subarray(start, start + CHORD_WINDOW);
}

// Shapes the drills ask for, on E A D G and the high C string.
const CHORDS: Record<string, number[]> = {
  'Cmaj7 closed (A string, fret 3)': [36, 40, 47],
  'Cmaj7 open (E string, fret 8)': [36, 47, 52],
  'Dm7 closed (A string, fret 5)': [38, 41, 48],
  'G7 open (E string, fret 3)': [31, 41, 47],
  'A major triad (E string, fret 5)': [33, 37, 40],
  'Am triad, high (D string, fret 7)': [45, 48, 52],
  'F major tenth (E string, fret 1)': [29, 45],
  'B♭maj7 closed (A string, fret 13)': [46, 50, 57],
  'Em7♭5 closed on the C string (D string, fret 14)': [52, 58, 62],
  'G7 guide tones (A string, fret 2)': [35, 41],
};

describe('FFT', () => {
  it('finds a pure tone in the right bin', () => {
    const n = 1024;
    const re = new Float64Array(n);
    const im = new Float64Array(n);
    for (let i = 0; i < n; i++) re[i] = Math.sin((2 * Math.PI * 10 * i) / n);
    fft(re, im);
    const mags = Array.from(re, (r, i) => Math.hypot(r, im[i])).slice(0, n / 2);
    expect(mags.indexOf(Math.max(...mags))).toBe(10);
  });
});

describe('checking a strummed chord', () => {
  it.each(Object.entries(CHORDS))('hears %s', (_name, midis) => {
    const check = checkChord(strum(midis), SAMPLE_RATE, midis);
    expect(check).toMatchObject({ heard: true, missing: [], extra: [], loud: true });
  });

  it.each(Object.entries(CHORDS))('rejects %s with one note a fret off', (_name, midis) => {
    for (let i = 0; i < midis.length; i++)
      for (const shift of [-1, 1]) {
        const played = midis.map((m, k) => (k === i ? m + shift : m));
        expect(checkChord(strum(played), SAMPLE_RATE, midis).heard).toBe(false);
      }
  });

  it.each(Object.entries(CHORDS))('rejects %s with a note left out', (_name, midis) => {
    for (let i = 0; i < midis.length; i++) {
      const played = midis.filter((_, k) => k !== i);
      const check = checkChord(strum(played), SAMPLE_RATE, midis);
      expect(check.heard).toBe(false);
      expect(check.missing).toContain(midis[i]);
    }
  });

  // On a real bass the higher strings often ring much quieter than the root.
  const QUIET_TOP = [1, 0.25, 0.25, 0.25];

  it.each(Object.entries(CHORDS))('hears %s with the upper notes quiet', (_name, midis) => {
    expect(checkChord(strum(midis, { gains: QUIET_TOP }), SAMPLE_RATE, midis).heard).toBe(true);
  });

  it.each(Object.entries(CHORDS))(
    'rejects %s with an upper note quiet and another left out',
    (_name, midis) => {
      for (let i = 1; i < midis.length; i++) {
        const played = midis.filter((_, k) => k !== i);
        const check = checkChord(strum(played, { gains: QUIET_TOP }), SAMPLE_RATE, midis);
        expect(check.heard).toBe(false);
      }
    },
  );

  it('names a wrong note it hears', () => {
    // Cmaj7 asked for, C7 played: B♭ instead of B.
    const check = checkChord(strum([36, 40, 46]), SAMPLE_RATE, [36, 40, 47]);
    expect(check.missing).toEqual([47]);
    expect(check.extra).toContain(46);
  });

  it('hears the chord without fundamentals, as small mics do', () => {
    const signal = silence(1.2);
    [36, 40, 47].forEach((m, i) => mixInto(signal, bassTone(m, 1.2, { dropFundamental: true }), i * 0.03));
    const window = signal.subarray(7200, 7200 + CHORD_WINDOW);
    expect(checkChord(window, SAMPLE_RATE, [36, 40, 47]).heard).toBe(true);
  });

  it('says when it is too quiet to judge', () => {
    expect(checkChord(silence(0.7), SAMPLE_RATE, [36, 40, 47])).toMatchObject({ heard: false, loud: false });
  });
});

describe('timing the checks', () => {
  it('waits until the window has no attack in it', () => {
    const [first, ...rest] = chordCheckDelays(48_000);
    expect(first).toBeCloseTo(32768 / 48 + 170, 0);
    expect(rest).toHaveLength(2);
    expect(rest.every((d) => d > first)).toBe(true);
  });

  it('keeps the check with fewer problems', () => {
    const quiet = { heard: false, missing: [36], extra: [], loud: false };
    const twoOff = { heard: false, missing: [36, 40], extra: [], loud: true };
    const oneOff = { heard: false, missing: [40], extra: [], loud: true };
    expect(closerCheck(quiet, twoOff)).toBe(twoOff);
    expect(closerCheck(twoOff, oneOff)).toBe(oneOff);
    expect(closerCheck(oneOff, twoOff)).toBe(oneOff);
  });
});

/** Mono 16-bit PCM samples from a WAV file, imported as a base64 data URL. */
function readWav(dataUrl: string): { samples: Float32Array; sampleRate: number } {
  const buf = Uint8Array.from(atob(dataUrl.split(',')[1]), (c) => c.charCodeAt(0));
  const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  let offset = 12;
  let sampleRate = 0;
  while (offset < view.byteLength) {
    const id = String.fromCharCode(...buf.subarray(offset, offset + 4));
    const size = view.getUint32(offset + 4, true);
    if (id === 'fmt ') sampleRate = view.getUint32(offset + 12, true);
    if (id === 'data') {
      const samples = new Float32Array(size / 2);
      for (let i = 0; i < samples.length; i++) samples[i] = view.getInt16(offset + 8 + i * 2, true) / 32768;
      return { samples, sampleRate };
    }
    offset += 8 + size + (size % 2);
  }
  throw new Error('No audio data');
}

describe('checking chords mixed from the app’s real bass samples', () => {
  // Cmaj7, closed voicing from the A string 3rd fret (C2 E2 B2), strummed over 55 ms.
  const CMAJ7 = [36, 40, 47];
  const windowOf = (wav: string) => {
    const { samples, sampleRate } = readWav(wav);
    const start = Math.round(0.2 * sampleRate);
    return { window: samples.subarray(start, start + CHORD_WINDOW), sampleRate };
  };

  it('hears Cmaj7 when Cmaj7 is played', () => {
    const { window, sampleRate } = windowOf(cmaj7Wav);
    expect(checkChord(window, sampleRate, CMAJ7)).toMatchObject({ heard: true, missing: [], extra: [] });
  });

  it('catches C7 played instead of Cmaj7, and names the wrong note', () => {
    const { window, sampleRate } = windowOf(c7Wav);
    const check = checkChord(window, sampleRate, CMAJ7);
    expect(check.heard).toBe(false);
    expect(check.missing).toEqual([47]);
    expect(check.extra).toContain(46);
  });
});
