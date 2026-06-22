import type { District, RunState, Tile } from './types';
import { neighbors4 } from './grid';
import { stateOf } from './selectors';

/** A tile can't be restored further if it's already restored or has a hazard. */
export function isBlocked(tile: Tile): boolean {
  return tile.hazard != null || stateOf(tile) === 'restored';
}

export function countRestoredNeighbors(district: District, i: number): number {
  let n = 0;
  for (const nb of neighbors4(i, district.width, district.height)) {
    if (stateOf(district.tiles[nb]) === 'restored') n++;
  }
  return n;
}

export interface CascadeEligibility {
  /** Civic Pride: enough restored neighbours to restore for free (no budget cost). */
  civicFree: boolean;
  /** Natural adjacency catch (consumes cascade budget). */
  naturalCatch: boolean;
  restoredNeighbors: number;
}

export function cascadeEligibility(
  run: RunState,
  i: number,
  adjacencyThreshold: number,
): CascadeEligibility {
  const restoredNeighbors = countRestoredNeighbors(run.district, i);
  const civicFree = run.mods.civicPride && restoredNeighbors >= run.mods.civicPrideThreshold;
  const naturalCatch = restoredNeighbors >= adjacencyThreshold;
  return { civicFree, naturalCatch, restoredNeighbors };
}
