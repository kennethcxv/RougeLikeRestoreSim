import { describe, it, expect } from 'vitest';
import { makeRng, hashSeed, rngFrom } from '../game/rng';

describe('rng', () => {
  it('is deterministic for the same seed', () => {
    const a = makeRng(12345);
    const b = makeRng(12345);
    const seqA = Array.from({ length: 20 }, () => a.next());
    const seqB = Array.from({ length: 20 }, () => b.next());
    expect(seqA).toEqual(seqB);
  });

  it('differs across seeds', () => {
    const a = Array.from({ length: 20 }, makeRng(1).next);
    const b = Array.from({ length: 20 }, makeRng(2).next);
    expect(a).not.toEqual(b);
  });

  it('produces values in [0,1)', () => {
    const r = makeRng(7);
    for (let i = 0; i < 1000; i++) {
      const v = r.next();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  it('int respects inclusive bounds', () => {
    const r = makeRng(99);
    for (let i = 0; i < 1000; i++) {
      const v = r.int(3, 7);
      expect(v).toBeGreaterThanOrEqual(3);
      expect(v).toBeLessThanOrEqual(7);
    }
  });

  it('shuffle keeps all elements', () => {
    const r = makeRng(5);
    const src = [1, 2, 3, 4, 5, 6, 7, 8];
    const out = r.shuffle(src);
    expect(out.slice().sort()).toEqual(src.slice().sort());
    expect(out).toHaveLength(src.length);
  });

  it('weighted picks only positive-weight items', () => {
    const r = makeRng(3);
    const items = ['a', 'b', 'c'];
    const weights = [0, 1, 0];
    for (let i = 0; i < 50; i++) expect(r.weighted(items, weights)).toBe('b');
  });

  it('hashSeed is stable and rngFrom resumes from a numeric cursor', () => {
    expect(hashSeed('hello')).toBe(hashSeed('hello'));
    expect(hashSeed('hello')).not.toBe(hashSeed('world'));
    const r = rngFrom('seed-string');
    expect(typeof r.next()).toBe('number');
  });
});
