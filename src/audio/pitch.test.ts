import { describe, expect, it } from 'vitest';
import { PitchDetector } from 'pitchy';
import { NoteTracker, frequencyToMidi, judgePlayed, nearestNote, pitchDuring, rms } from './pitch';

const SAMPLE_RATE = 48_000;
const WINDOW = 4096;
const HOP = Math.round(SAMPLE_RATE * 0.03); // the mic checks every 30 ms

const midiToHz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

/**
 * A plucked-bass-like tone: harmonics with falling amplitude and an exponential
 * decay. `dropFundamental` mimics small mics that barely pick up the lowest partial.
 */
function bassTone(midi: number, seconds: number, { dropFundamental = false, noise = 0 } = {}): Float32Array {
  const f0 = midiToHz(midi);
  const out = new Float32Array(Math.round(seconds * SAMPLE_RATE));
  let seed = 1;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
  for (let i = 0; i < out.length; i++) {
    const t = i / SAMPLE_RATE;
    let v = 0;
    for (let h = dropFundamental ? 2 : 1; h <= 8; h++) v += Math.sin(2 * Math.PI * f0 * h * t) / h;
    out[i] = 0.3 * v * Math.exp(-t * 1.5) + noise * rand();
  }
  return out;
}

function silence(seconds: number): Float32Array {
  return new Float32Array(Math.round(seconds * SAMPLE_RATE));
}

function concat(...parts: Float32Array[]): Float32Array {
  const out = new Float32Array(parts.reduce((n, p) => n + p.length, 0));
  let offset = 0;
  for (const p of parts) {
    out.set(p, offset);
    offset += p.length;
  }
  return out;
}

/** Run the same detector settings as the app over a signal and collect note onsets. */
function detectOnsets(signal: Float32Array): number[] {
  const detector = PitchDetector.forFloat32Array(WINDOW);
  const tracker = new NoteTracker({ minClarity: 0.9, minLevel: 0.01 });
  const onsets: number[] = [];
  for (let start = 0; start + WINDOW <= signal.length; start += HOP) {
    const frame = signal.subarray(start, start + WINDOW);
    const level = rms(frame);
    const [frequency, clarity] = level >= 0.01 ? detector.findPitch(frame, SAMPLE_RATE) : [0, 0];
    const onset = tracker.push({ frequency, clarity, level, time: (start / SAMPLE_RATE) * 1000 });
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
  // Low B (5-string), open E, A, D, G, the 12th fret of the G string, and the
  // open and 12th-fret high C string.
  const notes = [23, 24, 28, 33, 38, 43, 48, 55, 60];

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
