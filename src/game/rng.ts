/**
 * Seeded, deterministic RNG. Pure — safe to use in the headless sim and tests.
 *
 * We use mulberry32: tiny, fast, good enough distribution for a game, and fully
 * reproducible from a 32-bit seed. The RNG is a small object that carries its
 * own cursor so a run can be serialized (store `state`) and resumed bit-for-bit.
 */

export interface Rng {
  /** Next float in [0, 1). */
  next(): number;
  /** Integer in [min, max] inclusive. */
  int(min: number, max: number): number;
  /** Float in [min, max). */
  range(min: number, max: number): number;
  /** True with probability p (0..1). */
  chance(p: number): boolean;
  /** Pick a uniformly random element. */
  pick<T>(arr: readonly T[]): T;
  /** Fisher–Yates shuffle returning a NEW array. */
  shuffle<T>(arr: readonly T[]): T[];
  /** Weighted pick. weights align with items; non-positive weights are skipped. */
  weighted<T>(items: readonly T[], weights: readonly number[]): T;
  /** Current internal cursor (for serialization). */
  readonly state: number;
}

/** Hash an arbitrary string into a 32-bit unsigned seed. */
export function hashSeed(str: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  // extra avalanche
  h ^= h >>> 15;
  h = Math.imul(h, 2246822507);
  h ^= h >>> 13;
  return h >>> 0;
}

/** Create an RNG from a numeric seed (or a previously serialized cursor). */
export function makeRng(seed: number): Rng {
  let a = seed >>> 0;

  const next = (): number => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const rng: Rng = {
    next,
    int: (min, max) => Math.floor(next() * (max - min + 1)) + min,
    range: (min, max) => next() * (max - min) + min,
    chance: (p) => next() < p,
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    shuffle: (arr) => {
      const out = arr.slice();
      for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]];
      }
      return out;
    },
    weighted: (items, weights) => {
      let total = 0;
      for (const w of weights) total += Math.max(0, w);
      let r = next() * total;
      for (let i = 0; i < items.length; i++) {
        r -= Math.max(0, weights[i]);
        if (r < 0) return items[i];
      }
      return items[items.length - 1];
    },
    get state() {
      return a >>> 0;
    },
  };

  return rng;
}

/** Convenience: accept a string or number seed. */
export function rngFrom(seed: string | number): Rng {
  return makeRng(typeof seed === 'string' ? hashSeed(seed) : seed >>> 0);
}
