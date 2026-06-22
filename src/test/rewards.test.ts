import { describe, it, expect } from 'vitest';
import { startRun, generateRewards } from '../game/run';
import { applyReward } from '../game/rewards';
import { ALL_UNLOCK_IDS } from '../content/unlocks';
import { BALANCE } from '../content/balance';

const unlocked = new Set(ALL_UNLOCK_IDS);

describe('rewards', () => {
  it('rolls the configured number of offers deterministically', () => {
    const run = startRun({ seed: 3, biomeId: 'old-town', loadoutId: 'default' });
    const a = generateRewards(run, unlocked);
    const b = generateRewards(run, unlocked);
    expect(a.offers).toHaveLength(BALANCE.rewardChoices);
    expect(a.offers).toEqual(b.offers); // same input state -> same offers
  });

  it('adds a tool reward to the run', () => {
    const run = startRun({ seed: 4, biomeId: 'old-town', loadoutId: 'default' });
    const offer = { kind: 'tool' as const, id: 'master-mason', title: 'M', blurb: '', glyph: '', rarity: 'uncommon' as const };
    const next = applyReward(run, offer);
    expect(next.tools).toContain('master-mason');
    expect(run.tools).not.toContain('master-mason'); // original untouched
  });

  it('adds an upgrade and recomputes mods', () => {
    const run = startRun({ seed: 5, biomeId: 'old-town', loadoutId: 'default' });
    const offer = { kind: 'upgrade' as const, id: 'frugal-planning', title: 'F', blurb: '', glyph: '', rarity: 'common' as const };
    const next = applyReward(run, offer);
    expect(next.upgrades).toContain('frugal-planning');
    expect(next.mods.costMultiplier).toBeCloseTo(0.85, 5);
  });

  it('grants a resource cache immediately', () => {
    const run = startRun({ seed: 6, biomeId: 'old-town', loadoutId: 'default' });
    const before = run.resources.money;
    const offer = { kind: 'resource' as const, resource: { money: 10 }, title: 'Cache', blurb: '', glyph: '', rarity: 'common' as const };
    const next = applyReward(run, offer);
    expect(next.resources.money).toBe(before + 10);
  });

  it('never offers a tool the run already owns', () => {
    const run = startRun({ seed: 8, biomeId: 'old-town', loadoutId: 'default' });
    const { offers } = generateRewards(run, unlocked);
    for (const o of offers) {
      if (o.kind === 'tool' && o.id) expect(run.tools).not.toContain(o.id);
    }
  });
});
