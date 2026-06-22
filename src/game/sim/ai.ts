import type { RewardOffer, RunState, Rarity } from '../types';
import { tool } from '../../content';
import { hazardDef } from '../../content';
import {
  affordable,
  applyTool,
  canRestoreWith,
  effectiveCost,
  finishDistrict,
  passTime,
  previewTargets,
} from '../engine';
import { countRestoredNeighbors } from '../combo';
import { hasWonDistrict, stateOf, restorationPct } from '../selectors';
import { costTotal } from '../cost';
import { lumensForRun } from '../run';
import type { Rng } from '../rng';

interface Move {
  toolId: string;
  origin: number;
  score: number;
}

const RARITY_VALUE: Record<Rarity, number> = { common: 1, uncommon: 2, rare: 3.5, legendary: 5 };

/** Choose the single best move for the current state, or null to pass/finish. */
function bestMove(run: RunState): Move | null {
  const d = run.district;
  let best: Move | null = null;
  const consider = (toolId: string, origin: number, score: number) => {
    if (!best || score > best.score) best = { toolId, origin, score };
  };

  const restoreTools = run.tools.filter((id) => {
    const t = tool(id);
    return (t.kind === 'single' || t.kind === 'area') && (t.restorePower ?? 0) > 0;
  });
  const clearTools = run.tools.filter((id) => tool(id).kind === 'clear');
  const placeTools = run.tools.filter((id) => tool(id).placeable);

  for (let i = 0; i < d.tiles.length; i++) {
    const tile = d.tiles[i];
    if (tile.hazard) {
      const tag = hazardDef(tile.hazard).clearedBy;
      for (const id of clearTools) {
        const t = tool(id);
        if (!t.clears?.includes(tag) || !affordable(run, id)) continue;
        const c = costTotal(effectiveCost(run, t)) + costTotal(hazardDef(tile.hazard).clearCost) + 0.01;
        // clearing is worth more when neighbours are already alive
        const value = 1.4 + 0.4 * countRestoredNeighbors(d, i);
        consider(id, i, value / c);
      }
      continue;
    }
    if (stateOf(tile) === 'restored') continue;

    for (const id of restoreTools) {
      const t = tool(id);
      if (!canRestoreWith(run, t, i) || !affordable(run, id)) continue;
      const affected = t.kind === 'area' ? previewTargets(run, id, i).length : 1;
      const value = affected + 0.5 * countRestoredNeighbors(d, i);
      const c = costTotal(effectiveCost(run, t)) + 0.01;
      consider(id, i, value / c);
    }
  }

  // Place machines early (high time remaining, few machines down).
  if (run.machines.length < 3 && run.resources.time > run.maxTime * 0.4) {
    for (const id of placeTools) {
      if (!affordable(run, id)) continue;
      // find an empty tile with many ruined, non-hazard neighbours
      let bestTile = -1;
      let bestN = -1;
      for (let i = 0; i < d.tiles.length; i++) {
        if (d.tiles[i].machine) continue;
        let n = 0;
        const { width, height } = d;
        const x = i % width;
        const y = Math.floor(i / width);
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++) {
            const nx = x + dx;
            const ny = y + dy;
            if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
            const nt = d.tiles[ny * width + nx];
            if (!nt.hazard && stateOf(nt) !== 'restored') n++;
          }
        if (n > bestN) {
          bestN = n;
          bestTile = i;
        }
      }
      if (bestTile >= 0) {
        const c = costTotal(effectiveCost(run, tool(id))) + 0.01;
        consider(id, bestTile, (2.5 + 0.2 * bestN) / c);
      }
    }
  }

  return best;
}

export interface RunResult {
  status: RunState['status'];
  won: boolean;
  districtsWon: number;
  finalPct: number;
  avgPct: number;
  restored: number;
  cascades: number;
  biggestCascade: number;
  timeSpent: number;
  actions: number;
  lumens: number;
  tools: string[];
  upgrades: string[];
}

function valueReward(run: RunState, offer: RewardOffer, rng: Rng): number {
  let v = RARITY_VALUE[offer.rarity] + rng.next() * 0.6;
  if (offer.kind === 'tool' && offer.id) {
    const t = tool(offer.id);
    if (t.kind === 'area') v += 1;
    if (t.placeable) v += 0.7;
    // synergy: solar/crowdfund if we lean power/economy
    if (t.tags.includes('power') && run.upgrades.includes('solar-overcharge')) v += 2;
  } else if ((offer.kind === 'upgrade' || offer.kind === 'modifier') && offer.id) {
    // bias toward build-enabling pieces so broken builds can assemble
    const id = offer.id;
    const synergy: Record<string, string[]> = {
      'cascade-catalyst': ['chain-reaction', 'civic-pride'],
      'chain-reaction': ['cascade-catalyst', 'civic-pride'],
      'civic-pride': ['cascade-catalyst', 'chain-reaction'],
      photosynthesis: ['solar-overcharge'],
      'solar-overcharge': ['photosynthesis'],
      compounding: ['golden-hour', 'momentum', 'hourglass-coop'],
      'golden-hour': ['compounding', 'hourglass-coop'],
      'hourglass-coop': ['compounding', 'golden-hour'],
    };
    const friends = synergy[id] ?? [];
    if (friends.some((f) => run.upgrades.includes(f))) v += 2.5;
  } else if (offer.kind === 'resource') {
    v = 1.5 + rng.next() * 0.5;
  }
  return v;
}

/**
 * Play one full run to completion with the heuristic policy.
 * `decideReward` is injected so the caller controls reward selection + RNG.
 */
export function simulateRun(
  start: RunState,
  rng: Rng,
  hooks: {
    onWonDistrict: (run: RunState) => RunState; // returns run advanced to next district
  },
): RunResult {
  let run = start;
  let actions = 0;
  const guardMax = 4000;

  while (run.status === 'playing' || run.status === 'won-district') {
    if (run.status === 'won-district') {
      run = hooks.onWonDistrict(run);
      continue;
    }
    if (actions++ > guardMax) break;

    const move = bestMove(run);
    const targetMet = hasWonDistrict(run);

    if (!move || move.score <= 0.0001) {
      if (targetMet) {
        run = finishDistrict(run).state;
      } else if (run.machines.length > 0 && run.resources.time > 0) {
        run = passTime(run).state;
      } else {
        // stuck: end the district (likely a loss)
        run = run.resources.time > 0 ? passTime(run).state : finishDistrict(run).state;
        if (run.status === 'playing' && run.resources.time <= 0) break;
      }
      continue;
    }

    // If we've met the target and the best move is inefficient, bank it.
    if (targetMet && move.score < 0.35) {
      run = finishDistrict(run).state;
      continue;
    }

    // Occasionally pass to let machines work if that's clearly better.
    if (run.machines.length > 0 && move.score < 0.3 && run.resources.time > 1 && !targetMet) {
      run = passTime(run).state;
      continue;
    }

    run = applyTool(run, move.toolId, move.origin).state;
  }

  const attempted = run.stats.districtsWon + (run.status === 'lost' ? 1 : 0);
  return {
    status: run.status,
    won: run.status === 'won-run',
    districtsWon: run.stats.districtsWon,
    finalPct: restorationPct(run.district),
    avgPct: run.stats.pctSum / Math.max(1, attempted),
    restored: run.stats.restored,
    cascades: run.stats.cascades,
    biggestCascade: run.stats.biggestCascade,
    timeSpent: run.stats.timeSpent,
    actions,
    lumens: lumensForRun(run),
    tools: run.tools,
    upgrades: run.upgrades,
  };
}

export { valueReward };
