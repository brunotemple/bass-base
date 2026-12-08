import { describe, expect, it } from 'vitest';
import { PitchDetector } from 'pitchy';
import {
  NoteTracker,
  PLUCK_WINDOW_MS,
  analyseFrame,
  followsPluck,
  frequencyToMidi,
  judgePlayed,
  nearestNote,
  pitchDuring,
} from './pitch';

import { SAMPLE_RATE, bassTone, concat, midiToHz, silence } from '../test/signals';

const WINDOW = 4096;
const HOP = Math.round(SAMPLE_RATE * 0.03); // the mic checks every 30 ms

const detector = PitchDetector.forFloat32Array(WINDOW);
const findPitch = (samples: Float32Array, rate: number) => detector.findPitch(samples, rate);

/** Run the app's frame analysis and note tracker over a signal, as the mic does, and collect note onsets. */
function detectOnsets(signal: Float32Array): number[] {
  const tracker = new NoteTracker();
  const onsets: number[] = [];
  for (let start = 0; start + WINDOW <= signal.length; start += HOP) {
    const frame = analyseFrame(signal.subarray(start, start + WINDOW), SAMPLE_RATE, findPitch);
    const onset = tracker.push({ ...frame, time: (start / SAMPLE_RATE) * 1000 });
    if (onset !== null) onsets.push(onset);
  }
  return onsets;
}

describe('pitch helpers', () => {
  it('converts frequencies to notes', () => {
    expect(frequencyToMidi(440)).toBe(69);
    expect(nearestNote(41.2)).toEqual({ midi: 28, cents: 0 });
    expect(nearestNote(42)).toMatchObject({ midi: 28 });
    expect(nearestNote(42).cents).toBeGreaterThan(20);
  });

  it('judges played notes', () => {
    expect(judgePlayed(40, 40)).toBe('correct');
    expect(judgePlayed(40, 52)).toBe('octave');
    expect(judgePlayed(40, 28)).toBe('octave');
    expect(judgePlayed(40, 41)).toBe('wrong');
  });
});

describe('analyseFrame', () => {
  it('names a clear bass note with its level and peak', () => {
    const frame = analyseFrame(bassTone(33, 0.2).subarray(0, WINDOW), SAMPLE_RATE, findPitch);
    expect(frame.midi).toBe(33);
    expect(Math.abs(frame.cents)).toBeLessThan(10);
    expect(frame.level).toBeGreaterThan(0.01);
    expect(frame.peak).toBeGreaterThanOrEqual(frame.level);
  });

  it('skips detection when quiet, and names no note when unclear', () => {
    let calls = 0;
    const counting = (s: Float32Array, r: number) => {
      calls++;
      return findPitch(s, r);
    };
    expect(analyseFrame(silence(0.1).subarray(0, WINDOW), SAMPLE_RATE, counting)).toMatchObject({
      midi: null,
    });
    expect(calls).toBe(0);
    const unclear = analyseFrame(bassTone(33, 0.2).subarray(0, WINDOW), SAMPLE_RATE, () => [55, 0.5]);
    expect(unclear).toMatchObject({ midi: null, frequency: 55, clarity: 0.5 });
  });
});

describe('NoteTracker', () => {
  const frame = (midi: number | null, time: number) => ({
    frequency: midi === null ? 0 : midiToHz(midi),
    clarity: midi === null ? 0 : 0.95,
    level: midi === null ? 0 : 0.1,
    time,
  });

  it('reports a note once it holds steady, and only once while it rings', () => {
    const t = new NoteTracker({ stableMs: 80 });
    expect(t.push(frame(40, 0))).toBeNull();
    expect(t.push(frame(40, 60))).toBeNull();
    expect(t.push(frame(40, 90))).toBe(40);
    expect(t.push(frame(40, 120))).toBeNull();
    expect(t.push(frame(40, 500))).toBeNull();
  });

  it('ignores a short glitch at the attack', () => {
    const t = new NoteTracker({ stableMs: 80 });
    t.push(frame(52, 0));
    t.push(frame(40, 30));
    expect(t.push(frame(40, 90))).toBeNull();
    expect(t.push(frame(40, 120))).toBe(40);
  });

  it('counts the same note again after silence, and a new note straight away', () => {
    const t = new NoteTracker({ stableMs: 60, releaseMs: 150 });
    t.push(frame(40, 0));
    expect(t.push(frame(40, 60))).toBe(40);
    t.push(frame(null, 100));
    t.push(frame(null, 300));
    t.push(frame(40, 320));
    expect(t.push(frame(40, 390))).toBe(40);
    t.push(frame(43, 400));
    expect(t.push(frame(43, 470))).toBe(43);
  });

  it('ignores pitches outside the bass range', () => {
    const t = new NoteTracker({ stableMs: 0 });
    expect(t.push(frame(90, 0))).toBeNull();
  });
});

describe('detection on synthetic bass notes', () => {
  // Low B (5-string), open E, A, D, G, the 12th fret of the G string, the
  // open and 12th-fret high C string, and the 22nd fret of the G and C strings.
  const notes = [23, 24, 28, 33, 38, 43, 48, 55, 60, 65, 70];

  it.each(notes)('hears MIDI %i', (midi) => {
    expect(detectOnsets(concat(silence(0.2), bassTone(midi, 1)))).toEqual([midi]);
  });

  it.each(notes)('hears MIDI %i even without its fundamental', (midi) => {
    expect(detectOnsets(concat(silence(0.2), bassTone(midi, 1, { dropFundamental: true })))).toEqual([midi]);
  });

  it('hears a sequence of notes, with a little room noise', () => {
    const signal = concat(silence(0.2), ...[28, 32, 35, 40].map((m) => bassTone(m, 0.6, { noise: 0.005 })));
    expect(detectOnsets(signal)).toEqual([28, 32, 35, 40]);
  });

  it('stays quiet on noise alone', () => {
    const noise = new Float32Array(SAMPLE_RATE);
    let seed = 7;
    for (let i = 0; i < noise.length; i++)
      noise[i] = (((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1) * 0.05;
    expect(detectOnsets(noise)).toEqual([]);
  });
});

describe('followsPluck', () => {
  it('counts a note reported soon after an attack', () => {
    expect(followsPluck(1200, 1000)).toBe(true);
    expect(followsPluck(1000 + PLUCK_WINDOW_MS, 1000)).toBe(true);
  });

  it('ignores a pitch with no attack before it: ringing strings, resonance or hum', () => {
    expect(followsPluck(1200, null)).toBe(false);
    expect(followsPluck(1001 + PLUCK_WINDOW_MS, 1000)).toBe(false);
    // An attack after the note started can't have started it.
    expect(followsPluck(1000, 1100)).toBe(false);
  });
});

describe('pitchDuring', () => {
  it('returns the most common bass note in the window, ignoring silence and high tones', () => {
    const readings = [
      { time: 0, midi: 28 },
      { time: 100, midi: 33 },
      { time: 130, midi: 33 },
      { time: 160, midi: 111 },
      { time: 170, midi: 111 },
      { time: 180, midi: 111 },
      { time: 190, midi: null },
      { time: 200, midi: 45 },
    ];
    expect(pitchDuring(readings, 90, 210)).toBe(33);
    expect(pitchDuring(readings, 300, 400)).toBeNull();
  });
});
