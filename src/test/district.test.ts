import { describe, it, expect } from 'vitest';
import { generateDistrict, districtSeed } from '../game/district';
import { BALANCE } from '../content/balance';

describe('district generation', () => {
  it('is deterministic for the same seed', () => {
    const a = generateDistrict({ seed: 42, biomeId: 'old-town', level: 1 });
    const b = generateDistrict({ seed: 42, biomeId: 'old-town', level: 1 });
    expect(a.tiles).toEqual(b.tiles);
    expect(a.targetPct).toBe(b.targetPct);
  });

  it('produces a full 8x8 grid of ruined tiles', () => {
    const d = generateDistrict({ seed: 1, biomeId: 'old-town', level: 1 });
    expect(d.tiles).toHaveLength(BALANCE.grid.width * BALANCE.grid.height);
    expect(d.tiles.every((t) => t.state === 'ruined' && t.progress === 0)).toBe(true);
  });

  it('keeps the target restoration in a sane range', () => {
    for (let lvl = 1; lvl <= 6; lvl++) {
      const d = generateDistrict({ seed: lvl, biomeId: 'old-town', level: lvl });
      expect(d.targetPct).toBeGreaterThanOrEqual(0.4);
      expect(d.targetPct).toBeLessThanOrEqual(0.92);
    }
  });

  it('derives distinct seeds per district level', () => {
    expect(districtSeed(100, 1)).not.toBe(districtSeed(100, 2));
  });

  it('respects biome differences (river-park is greener)', () => {
    const oldTown = generateDistrict({ seed: 5, biomeId: 'old-town', level: 1 });
    const river = generateDistrict({ seed: 5, biomeId: 'river-park', level: 1 });
    const greenIn = (d: typeof oldTown) =>
      d.tiles.filter((t) => t.type === 'dead-soil' || t.type === 'dead-tree').length;
    expect(greenIn(river)).toBeGreaterThan(greenIn(oldTown));
  });
});
