import { describe, expect, it } from 'vitest';
import { OnsetDetector } from './onset';

const SR = 48_000;
const BLOCK = 128;

function noiseSource(seed: number): () => number {
  return () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
}

interface PluckOptions {
  /** Decay rate of each note, per second. Low values ring on, like a real sustained bass note. */
  decay?: number;
  /** Peak of the pick or finger noise burst at each attack (0 for none). */
  burst?: number;
  /** Background noise level. */
  noise?: number;
}

/**
 * Plucked notes at the given times (seconds). Each new pluck restarts the
 * string, as on a real bass: the previous note stops and the new one starts
 * with a 4 ms attack and a short burst of broadband pluck noise.
 */
function plucks(times: number[], midis: number[], seconds: number, o: PluckOptions = {}): Float32Array {
  const { decay = 3, burst = 0.05, noise = 0 } = o;
  const out = new Float32Array(Math.round(seconds * SR));
  const rand = noiseSource(3);
  times.forEach((start, k) => {
    const f0 = 440 * 2 ** ((midis[k] - 69) / 12);
    const end = k + 1 < times.length ? times[k + 1] : seconds;
    for (let i = Math.round(start * SR); i < Math.round(end * SR); i++) {
      const t = i / SR - start;
      let v = 0;
      for (let h = 1; h <= 6; h++) v += Math.sin(2 * Math.PI * f0 * h * t) / h;
      out[i] += 0.3 * v * Math.min(1, t / 0.004) * Math.exp(-t * decay);
      if (t < 0.01) out[i] += burst * rand() * Math.exp(-t / 0.002);
    }
  });
  if (noise) {
    const n = noiseSource(5);
    for (let i = 0; i < out.length; i++) out[i] += noise * n();
  }
  return out;
}

/** Adds metronome clicks: a smooth 5 kHz tone burst on every beat, like the app's metronome. */
function withClicks(signal: Float32Array, bpm: number, level: number): Float32Array {
  const out = signal.slice();
  for (let beat = 0; beat < out.length / SR; beat += 60 / bpm) {
    for (let i = 0; i < 0.03 * SR; i++) {
      const j = Math.round(beat * SR) + i;
      if (j >= out.length) break;
      const t = i / SR;
      const attack = t < 0.002 ? 0.5 - 0.5 * Math.cos((Math.PI * t) / 0.002) : 1;
      out[j] += level * Math.sin(2 * Math.PI * 5000 * t) * attack * Math.exp(-t / 0.008);
    }
  }
  return out;
}

function detect(signal: Float32Array): number[] {
  const d = new OnsetDetector();
  const found: number[] = [];
  for (let i = 0; i + BLOCK <= signal.length; i += BLOCK) {
    if (d.process(signal.subarray(i, i + BLOCK), SR, i / SR)) found.push(i / SR);
  }
  return found;
}

function expectNear(found: number[], times: number[]) {
  expect(found).toHaveLength(times.length);
  found.forEach((t, i) => expect(Math.abs(t - times[i])).toBeLessThan(0.015));
}

describe('OnsetDetector', () => {
  it('finds each attack within 15 ms', () => {
    const times = [0.2, 0.7, 1.2, 1.45, 1.7];
    expectNear(detect(plucks(times, [28, 33, 38, 38, 43], 2.2)), times);
  });

  it('finds repeated eighth notes on the same low note', () => {
    // Eighths at 100 bpm are 300 ms apart.
    const times = [0.2, 0.5, 0.8, 1.1, 1.4, 1.7];
    expectNear(
      detect(
        plucks(
          times,
          times.map(() => 28),
          2.2,
          { noise: 0.002 },
        ),
      ),
      times,
    );
  });

  it('finds re-plucks of a note that is still ringing, from the pluck noise', () => {
    // With slow decay the level barely changes between notes; only the pluck shows.
    const times = [0.2, 0.5, 0.8, 1.1];
    expectNear(
      detect(
        plucks(
          times,
          times.map(() => 31),
          1.6,
          { decay: 0.5, burst: 0.03 },
        ),
      ),
      times,
    );
  });

  it('does not fire on a sustained note, quiet noise or metronome clicks', () => {
    expect(detect(plucks([0.2], [33], 2))).toHaveLength(1);
    const noise = new Float32Array(SR);
    const rand = noiseSource(11);
    for (let i = 0; i < noise.length; i++) noise[i] = rand() * 0.005;
    expect(detect(noise)).toHaveLength(0);
    // Loud clicks over silence, and over a ringing note.
    expect(detect(withClicks(new Float32Array(3 * SR), 90, 0.8))).toHaveLength(0);
    expectNear(detect(withClicks(plucks([0.1], [28], 3, { decay: 0.5 }), 90, 0.8)), [0.1]);
  });
});
