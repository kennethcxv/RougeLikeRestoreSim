import { describe, it, expect } from 'vitest';
import { startRun } from '../game/run';
import { applyTool } from '../game/engine';
import { computeMods } from '../game/mods';
import { restorationPct } from '../game/selectors';
import type { RunState } from '../game/types';

function allDebris(run: RunState): void {
  for (const t of run.district.tiles) {
    t.type = 'debris';
    t.hazard = null;
    t.progress = 0;
    t.state = 'ruined';
    t.machine = null;
  }
  run.resources.time = 9999;
  run.resources.power = 9999;
  run.resources.money = 9999;
}

describe('cascade engine', () => {
  it('Civic Pride spreads restoration across the board for free', () => {
    const run = startRun({ seed: 1, biomeId: 'old-town', loadoutId: 'default' });
    allDebris(run);
    run.mods.civicPride = true;
    run.mods.civicPrideThreshold = 1; // any restored neighbour catches
    run.mods.chainReactionChance = 0;
    run.mods.cascadeBonus = 0;

    const center = 27; // (3,3)
    const res = applyTool(run, 'work-crew', center);
    expect(res.ok).toBe(true);
    expect(res.state.stats.biggestCascade).toBeGreaterThanOrEqual(10);
    expect(restorationPct(res.state.district)).toBeGreaterThan(0.5);
    expect(res.events.some((e) => e.type === 'cascadeStart')).toBe(true);
    expect(res.events.some((e) => e.type === 'cascadeEnd')).toBe(true);
  });

  it('cascade budget bounds a natural/chain cascade', () => {
    const run = startRun({ seed: 2, biomeId: 'old-town', loadoutId: 'default' });
    allDebris(run);
    run.mods.civicPride = false;
    run.mods.chainReactionChance = 1; // always spark
    run.mods.cascadeBonus = 5; // budget = base(1) + 5 = 6

    const res = applyTool(run, 'work-crew', 27);
    expect(res.ok).toBe(true);
    expect(res.state.stats.biggestCascade).toBeGreaterThanOrEqual(1);
    expect(res.state.stats.biggestCascade).toBeLessThanOrEqual(6);
  });

  it('wires cascade upgrades through computeMods', () => {
    const mods = computeMods(['cascade-catalyst', 'chain-reaction', 'civic-pride']);
    expect(mods.civicPride).toBe(true);
    expect(mods.cascadeBonus).toBe(1);
    expect(mods.chainReactionChance).toBeCloseTo(0.3, 5);
  });

  it('folds economy + cost modifiers correctly', () => {
    const mods = computeMods(['frugal-planning', 'bulk-discount', 'civic-investment', 'boomtown']);
    expect(mods.costMultiplier).toBeCloseTo(0.85 * 0.8, 5);
    expect(mods.incomePerRestore.money).toBe(2); // civic-investment + boomtown
    expect(mods.targetPctDelta).toBeCloseTo(0.05, 5);
  });
});
