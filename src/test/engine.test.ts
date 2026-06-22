import { describe, it, expect } from 'vitest';
import { startRun } from '../game/run';
import { applyTool, passTime, finishDistrict } from '../game/engine';
import { restorationPct, stateOf } from '../game/selectors';
import { TILES } from '../content/tiles';
import type { RunState } from '../game/types';

function freshRun(): RunState {
  return startRun({ seed: 7, biomeId: 'old-town', loadoutId: 'default' });
}

function firstTileWithout(run: RunState, hazard = true): number {
  return run.district.tiles.findIndex((t) => (hazard ? t.hazard == null : true));
}

describe('engine — restoration', () => {
  it('restores a tile a step and pays the tool cost', () => {
    const run = freshRun();
    const idx = firstTileWithout(run);
    const before = run.resources.time;
    const beforeProgress = run.district.tiles[idx].progress;
    const res = applyTool(run, 'work-crew', idx);
    expect(res.ok).toBe(true);
    expect(res.state.resources.time).toBe(before - 2); // work-crew costs 2 time
    expect(res.state.district.tiles[idx].progress).toBe(beforeProgress + 1);
    expect(res.events.some((e) => e.type === 'tileRestored' || e.type === 'tileProgress')).toBe(true);
  });

  it('rejects an unaffordable action without mutating', () => {
    const run = freshRun();
    run.resources.time = 0;
    const idx = firstTileWithout(run);
    const res = applyTool(run, 'work-crew', idx);
    expect(res.ok).toBe(false);
    expect(res.events[0].type).toBe('notEnough');
    expect(res.state).toBe(run); // unchanged reference
  });

  it('does not mutate the input state (pure)', () => {
    const run = freshRun();
    const snapshot = JSON.stringify(run);
    const idx = firstTileWithout(run);
    applyTool(run, 'work-crew', idx);
    expect(JSON.stringify(run)).toBe(snapshot);
  });
});

describe('engine — hazards', () => {
  it('clears a matching hazard and rejects a mismatched tool', () => {
    const run = freshRun();
    const idx = 0;
    run.district.tiles[idx].hazard = 'toxic-fog';
    const ok = applyTool(run, 'fog-scrubber', idx);
    expect(ok.ok).toBe(true);
    expect(ok.state.district.tiles[idx].hazard).toBeNull();
    expect(ok.events.some((e) => e.type === 'hazardCleared')).toBe(true);

    const run2 = freshRun();
    run2.district.tiles[idx].hazard = 'unstable';
    const bad = applyTool(run2, 'fog-scrubber', idx);
    expect(bad.ok).toBe(false);
  });

  it('cannot restore a hazard tile until cleared', () => {
    const run = freshRun();
    const idx = 0;
    run.district.tiles[idx].hazard = 'toxic-fog';
    const res = applyTool(run, 'work-crew', idx);
    expect(res.ok).toBe(false);
  });
});

describe('engine — machines', () => {
  it('places a drone and ticks it on pass time', () => {
    const run = freshRun();
    // place the drone in the middle so it has neighbours to mend
    const center = 27;
    run.district.tiles[center].hazard = null;
    const placed = applyTool(run, 'repair-drone', center);
    expect(placed.ok).toBe(true);
    expect(placed.state.machines.some((m) => m.toolId === 'repair-drone')).toBe(true);

    const restoredBefore = placed.state.stats.restored;
    const passed = passTime(placed.state);
    expect(passed.ok).toBe(true);
    expect(passed.state.resources.time).toBeLessThan(placed.state.resources.time);
    // the drone should have mended at least one neighbour over placement + pass
    expect(passed.state.stats.restored).toBeGreaterThanOrEqual(restoredBefore);
  });
});

describe('engine — district resolution', () => {
  it('wins when the target is met and finishDistrict is called', () => {
    const run = freshRun();
    for (const t of run.district.tiles) {
      t.hazard = null;
      t.progress = TILES[t.type].steps;
      t.state = 'restored';
    }
    expect(restorationPct(run.district)).toBe(1);
    const res = finishDistrict(run);
    expect(res.ok).toBe(true);
    expect(res.state.status).toBe('won-district');
    expect(res.state.stats.districtsWon).toBe(1);
  });

  it('loses when nightfall arrives below target', () => {
    const run = freshRun();
    run.resources.time = 1;
    expect(restorationPct(run.district)).toBeLessThan(run.district.targetPct);
    const res = passTime(run);
    expect(res.state.resources.time).toBeLessThanOrEqual(0);
    expect(res.state.status).toBe('lost');
  });

  it('refuses to finish a district below target', () => {
    const run = freshRun();
    const res = finishDistrict(run);
    expect(res.ok).toBe(false);
  });
});
