import type { District, RunState, Tile, TileState } from './types';
import { TILES } from '../content/tiles';

/** Derive the visible state from progress so it can never desync. */
export function stateOf(tile: Tile): TileState {
  const steps = TILES[tile.type].steps;
  if (tile.progress <= 0) return 'ruined';
  if (tile.progress >= steps) return 'restored';
  return 'in-progress';
}

/** Sync the cached `state` field from `progress` (mutates in place). */
export function syncState(tile: Tile): void {
  tile.state = stateOf(tile);
}

/** Total restore-steps required to fully restore the district. */
export function totalSteps(district: District): number {
  let s = 0;
  for (const t of district.tiles) s += TILES[t.type].steps;
  return s;
}

/** Steps completed so far. */
export function completedSteps(district: District): number {
  let s = 0;
  for (const t of district.tiles) s += Math.min(t.progress, TILES[t.type].steps);
  return s;
}

/** Restoration fraction (0..1), weighted by each tile's step count. */
export function restorationPct(district: District): number {
  const total = totalSteps(district);
  return total === 0 ? 0 : completedSteps(district) / total;
}

export function restoredTileCount(district: District): number {
  let n = 0;
  for (const t of district.tiles) if (stateOf(t) === 'restored') n++;
  return n;
}

/** 0 = dawn, 1 = nightfall. */
export function dayNightRatio(run: RunState): number {
  if (run.maxTime <= 0) return 1;
  const spent = run.maxTime - run.resources.time;
  return Math.max(0, Math.min(1, spent / run.maxTime));
}

export function isDaytime(run: RunState): boolean {
  return dayNightRatio(run) < 0.58;
}

export function isNight(run: RunState): boolean {
  return dayNightRatio(run) >= run.mods.goldenHourThreshold;
}

/** Are we in the "Golden Hour" window (last quarter of the day)? */
export function inGoldenHour(run: RunState): boolean {
  return dayNightRatio(run) >= run.mods.goldenHourThreshold;
}

export function hasWonDistrict(run: RunState): boolean {
  return restorationPct(run.district) >= run.district.targetPct;
}
