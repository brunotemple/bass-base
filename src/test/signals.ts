/** Synthetic audio for testing detection. Pure, for unit tests only. */

export const SAMPLE_RATE = 48_000;

export const midiToHz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

/**
 * A plucked-bass-like tone: harmonics with falling amplitude and an exponential
 * decay. `dropFundamental` mimics small mics that barely pick up the lowest partial.
 */
export function bassTone(
  midi: number,
  seconds: number,
  { dropFundamental = false, noise = 0, gain = 1 } = {},
): Float32Array {
  const f0 = midiToHz(midi);
  const out = new Float32Array(Math.round(seconds * SAMPLE_RATE));
  let seed = 1;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
  for (let i = 0; i < out.length; i++) {
    const t = i / SAMPLE_RATE;
    let v = 0;
    for (let h = dropFundamental ? 2 : 1; h <= 8; h++) v += Math.sin(2 * Math.PI * f0 * h * t) / h;
    out[i] = gain * 0.3 * v * Math.exp(-t * 1.5) + noise * rand();
  }
  return out;
}

export function silence(seconds: number): Float32Array {
  return new Float32Array(Math.round(seconds * SAMPLE_RATE));
}

export function concat(...parts: Float32Array[]): Float32Array {
  const out = new Float32Array(parts.reduce((n, p) => n + p.length, 0));
  let offset = 0;
  for (const p of parts) {
    out.set(p, offset);
    offset += p.length;
  }
  return out;
}

/** Add `part` into `target`, starting `atSeconds` in. */
export function mixInto(target: Float32Array, part: Float32Array, atSeconds: number): void {
  const start = Math.round(atSeconds * SAMPLE_RATE);
  for (let i = 0; i < part.length && start + i < target.length; i++) target[start + i] += part[i];
}
