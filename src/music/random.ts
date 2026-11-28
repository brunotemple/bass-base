/** A source of random numbers in [0, 1). Injected so drills are testable. */
export type Rng = () => number;

export const defaultRng: Rng = Math.random;

export function pick<T>(items: readonly T[], rng: Rng = defaultRng): T {
  if (items.length === 0) throw new Error('Cannot pick from an empty list');
  return items[Math.floor(rng() * items.length)];
}

export function randomInt(min: number, max: number, rng: Rng = defaultRng): number {
  return min + Math.floor(rng() * (max - min + 1));
}

export function shuffle<T>(items: readonly T[], rng: Rng = defaultRng): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** Pick an item that differs from `previous` when there is a choice. */
export function pickDifferent<T>(
  items: readonly T[],
  previous: T | undefined,
  same: (a: T, b: T) => boolean,
  rng: Rng = defaultRng,
): T {
  const options = previous === undefined ? items : items.filter((i) => !same(i, previous));
  return pick(options.length > 0 ? options : items, rng);
}

/** Deterministic generator for tests (mulberry32). */
export function seededRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
