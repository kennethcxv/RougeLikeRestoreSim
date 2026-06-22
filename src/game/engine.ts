import type { ApplyResult, Cost, GameEvent, RunState, Tool } from './types';
import { tool, tileDef, hazardDef } from '../content';
import { BALANCE } from '../content/balance';
import { addCost, canAfford, grant, isEmptyCost, pay, scaleCost } from './cost';
import { neighbors4, shapeTiles, withinRadius } from './grid';
import {
  completedSteps,
  inGoldenHour,
  isDaytime,
  isNight,
  restorationPct,
  restoredTileCount,
  stateOf,
  syncState,
  totalSteps,
} from './selectors';
import { cascadeEligibility, isBlocked } from './combo';
import { makeRng, type Rng } from './rng';

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

function cloneRun(run: RunState): RunState {
  return structuredClone(run);
}

function isRestoreTool(t: Tool): boolean {
  return (t.kind === 'single' || t.kind === 'area') && (t.restorePower ?? 0) > 0;
}

function tileMatches(typeTags: readonly string[], affects?: readonly string[]): boolean {
  if (!affects || affects.length === 0) return true;
  return typeTags.some((tag) => affects.includes(tag));
}

function bumpTool(run: RunState, id: string): void {
  run.stats.toolsUsed[id] = (run.stats.toolsUsed[id] ?? 0) + 1;
}

function reject(run0: RunState, reason: string): ApplyResult {
  return { state: run0, events: [{ type: 'invalid', reason }], ok: false };
}

// ---------------------------------------------------------------------------
// Cost / power computation (reads the Mods accumulator)
// ---------------------------------------------------------------------------

export function effectiveCost(run: RunState, t: Tool): Cost {
  let cost = scaleCost(t.cost, run.mods.costMultiplier);
  if (run.mods.solarOvercharge && t.tags.includes('power')) {
    cost = { ...cost, time: 0, power: (cost.power ?? 0) + 1 };
  }
  if (run.mods.goldenHourFree && isRestoreTool(t) && inGoldenHour(run)) {
    cost = { time: 0, power: 0, money: 0 };
  }
  return cost;
}

export function affordable(run: RunState, toolId: string): boolean {
  const t = tool(toolId);
  let cost = effectiveCost(run, t);
  return canAfford(run.resources, cost);
}

function computeRestoreSteps(run: RunState, t: Tool, rng: Rng): number {
  let power = (t.restorePower ?? 1) + run.mods.restoreStepBonus;
  if (isDaytime(run)) power += run.mods.dayPowerBonus;
  if (isNight(run)) power += run.mods.nightPowerBonus;
  power += run.momentum;
  let steps = Math.floor(power);
  const frac = power - steps;
  if (frac > 0 && rng.chance(frac)) steps++;
  return Math.max(1, steps);
}

export function canRestoreWith(run: RunState, t: Tool, i: number): boolean {
  const tile = run.district.tiles[i];
  if (!tile || isBlocked(tile)) return false;
  return tileMatches(tileDef(tile.type).tags, t.affects);
}

// ---------------------------------------------------------------------------
// Restoration + cascade
// ---------------------------------------------------------------------------

function onRestored(
  run: RunState,
  idx: number,
  rng: Rng,
  events: GameEvent[],
  chainIndex: number,
  allowCascade: boolean,
): void {
  const tile = run.district.tiles[idx];
  run.stats.restored++;
  run.restoreCount++;

  if (run.mods.momentumPerRestore > 0) {
    run.momentum = Math.min(run.mods.momentumMax, run.momentum + run.mods.momentumPerRestore);
  }
  if (!isEmptyCost(run.mods.incomePerRestore)) {
    run.resources = grant(run.resources, run.mods.incomePerRestore, run.maxTime);
    events.push({ type: 'resourceGain', cost: run.mods.incomePerRestore, idx });
  }
  if (run.mods.compoundEvery > 0 && run.restoreCount % run.mods.compoundEvery === 0) {
    run.resources = grant(run.resources, run.mods.compoundRefund, run.maxTime);
    events.push({ type: 'resourceGain', cost: run.mods.compoundRefund, idx });
  }

  events.push({ type: 'tileRestored', idx, tileType: tile.type, chainIndex });

  if (allowCascade) resolveCascade(run, idx, rng, events);
}

function resolveCascade(run: RunState, originIdx: number, rng: Rng, events: GameEvent[]): number {
  const d = run.district;
  const adj = BALANCE.cascadeAdjacencyThreshold;
  let budget = BALANCE.cascadeBaseLength + run.mods.cascadeBonus;
  let chainLen = 0;
  let step = 0;
  let startEmitted = false;
  const visited = new Set<number>([originIdx]);
  const queue: number[] = [originIdx];

  while (queue.length) {
    const cur = queue.shift() as number;
    for (const nb of neighbors4(cur, d.width, d.height)) {
      if (visited.has(nb)) continue;
      const tile = d.tiles[nb];
      if (isBlocked(tile)) continue;

      const el = cascadeEligibility(run, nb, adj);
      const spark = run.mods.chainReactionChance > 0 && rng.chance(run.mods.chainReactionChance);

      let take = false;
      if (el.civicFree) take = true;
      else if (el.naturalCatch && budget > 0) {
        take = true;
        budget--;
      } else if (spark && budget > 0) {
        take = true;
        budget--;
      }
      if (!take) continue;

      visited.add(nb);
      if (!startEmitted) {
        events.push({ type: 'cascadeStart', originIdx });
        startEmitted = true;
      }

      tile.progress = tileDef(tile.type).steps;
      syncState(tile);
      step++;
      chainLen++;
      events.push({ type: 'cascadeStep', idx: nb, step });

      if (run.mods.timeRefundOnCombo > 0) {
        run.resources = grant(run.resources, { time: run.mods.timeRefundOnCombo }, run.maxTime);
        events.push({ type: 'resourceGain', cost: { time: run.mods.timeRefundOnCombo }, idx: nb });
      }

      onRestored(run, nb, rng, events, step, false);
      queue.push(nb);
    }
  }

  if (chainLen > 0) {
    events.push({ type: 'cascadeEnd', length: chainLen });
    run.stats.cascades++;
    run.stats.biggestCascade = Math.max(run.stats.biggestCascade, chainLen);
  }
  return chainLen;
}

function applyRestoreSteps(
  run: RunState,
  i: number,
  steps: number,
  rng: Rng,
  events: GameEvent[],
  allowCascade: boolean,
): void {
  const tile = run.district.tiles[i];
  if (!tile || tile.hazard || stateOf(tile) === 'restored') return;
  const def = tileDef(tile.type);
  tile.progress = Math.min(def.steps, tile.progress + steps);
  syncState(tile);
  if (stateOf(tile) === 'restored') {
    onRestored(run, i, rng, events, 0, allowCascade);
  } else {
    events.push({ type: 'tileProgress', idx: i });
  }
}

// ---------------------------------------------------------------------------
// Machines (drones / generators) — tick once per action
// ---------------------------------------------------------------------------

function tickMachines(run: RunState, rng: Rng, events: GameEvent[]): void {
  const d = run.district;
  for (const m of run.machines) {
    const t = tool(m.toolId);
    const eff = t.perTick;
    if (!eff) continue;
    events.push({ type: 'machineTick', idx: m.tileIdx });

    if (eff.type === 'produce') {
      const gain: Cost = { power: eff.power ?? 0, money: eff.money ?? 0, time: eff.time ?? 0 };
      if (eff.daylightBonusPower && isDaytime(run)) gain.power = (gain.power ?? 0) + eff.daylightBonusPower;
      if (eff.moneyPerRestoredTile) {
        gain.money = (gain.money ?? 0) + Math.floor(eff.moneyPerRestoredTile * restoredTileCount(d));
      }
      if (!isEmptyCost(gain)) {
        run.resources = grant(run.resources, gain, run.maxTime);
        events.push({ type: 'resourceGain', cost: gain, idx: m.tileIdx });
      }
    } else {
      let done = 0;
      const cands = withinRadius(m.tileIdx, eff.range, d.width, d.height);
      for (const i of cands) {
        if (done >= eff.count) break;
        const tile = d.tiles[i];
        if (isBlocked(tile)) continue;
        if (!tileMatches(tileDef(tile.type).tags, eff.affects)) continue;
        applyRestoreSteps(run, i, eff.power, rng, events, true);
        done++;
      }
    }
  }

  // Photosynthesis: restored greenery generates power each tick.
  if (run.mods.photosynthesisPower > 0) {
    let greens = 0;
    for (const tile of d.tiles) {
      if (stateOf(tile) === 'restored' && tileDef(tile.type).tags.includes('greenery')) greens++;
    }
    const power = greens * run.mods.photosynthesisPower;
    if (power > 0) {
      run.resources = grant(run.resources, { power }, run.maxTime);
      events.push({ type: 'resourceGain', cost: { power } });
    }
  }
}

// ---------------------------------------------------------------------------
// District resolution
// ---------------------------------------------------------------------------

function endDistrict(run: RunState, events: GameEvent[]): void {
  const d = run.district;
  const pct = restorationPct(d);
  run.stats.timeSpent += run.maxTime - Math.max(0, run.resources.time);
  run.stats.pctSum += pct;
  if (pct >= d.targetPct) {
    run.stats.districtsWon++;
    if (run.level >= run.totalDistricts) {
      run.status = 'won-run';
      events.push({ type: 'runWon' });
    } else {
      run.status = 'won-district';
      events.push({ type: 'districtWon', pct });
    }
  } else {
    run.status = 'lost';
    events.push({ type: 'districtLost', pct });
  }
}

function finalize(run: RunState, events: GameEvent[]): void {
  if (run.status !== 'playing') return;
  const fullyDone = completedSteps(run.district) >= totalSteps(run.district);
  if (run.resources.time <= 0 || fullyDone) endDistrict(run, events);
}

// ---------------------------------------------------------------------------
// Public actions
// ---------------------------------------------------------------------------

export function applyTool(run0: RunState, toolId: string, origin: number): ApplyResult {
  if (run0.status !== 'playing') return reject(run0, 'not playing');
  if (!run0.tools.includes(toolId)) return reject(run0, 'tool not owned');

  const t = tool(toolId);
  const run = cloneRun(run0);
  const rng = makeRng(run.rngState);
  const events: GameEvent[] = [];
  const d = run.district;
  const baseCost = effectiveCost(run, t);

  // --- Hazard clear -------------------------------------------------------
  if (t.kind === 'clear') {
    const tile = d.tiles[origin];
    if (!tile || !tile.hazard) return reject(run0, 'no hazard here');
    const hz = hazardDef(tile.hazard);
    if (!t.clears?.includes(hz.clearedBy)) return reject(run0, 'wrong tool for this hazard');
    const total = addCost(baseCost, hz.clearCost);
    if (!canAfford(run.resources, total)) return { state: run0, events: [{ type: 'notEnough', cost: total }], ok: false };
    run.resources = pay(run.resources, total);
    run.momentum = 0;
    tile.hazard = null;
    run.stats.hazardsCleared++;
    events.push({ type: 'hazardCleared', idx: origin, hazard: hz.id });
    bumpTool(run, toolId);
    tickMachines(run, rng, events);
    run.rngState = rng.state;
    finalize(run, events);
    return { state: run, events, ok: true };
  }

  // --- Utility converter --------------------------------------------------
  if (t.kind === 'utility') {
    if (!canAfford(run.resources, baseCost)) return { state: run0, events: [{ type: 'notEnough', cost: baseCost }], ok: false };
    run.resources = pay(run.resources, baseCost);
    run.momentum = 0;
    if (t.grant) {
      run.resources = grant(run.resources, t.grant, run.maxTime);
      events.push({ type: 'resourceGain', cost: t.grant });
    }
    bumpTool(run, toolId);
    tickMachines(run, rng, events);
    run.rngState = rng.state;
    finalize(run, events);
    return { state: run, events, ok: true };
  }

  // --- Placeable machine --------------------------------------------------
  if (t.placeable) {
    const tile = d.tiles[origin];
    if (!tile) return reject(run0, 'invalid tile');
    if (tile.machine) return reject(run0, 'a machine is already here');
    if (!canAfford(run.resources, baseCost)) return { state: run0, events: [{ type: 'notEnough', cost: baseCost }], ok: false };
    run.resources = pay(run.resources, baseCost);
    run.momentum = 0;
    tile.machine = toolId;
    run.machines.push({ toolId, tileIdx: origin });
    events.push({ type: 'machinePlaced', idx: origin, toolId });
    bumpTool(run, toolId);
    tickMachines(run, rng, events);
    run.rngState = rng.state;
    finalize(run, events);
    return { state: run, events, ok: true };
  }

  // --- Restore (single / area) -------------------------------------------
  const targets = shapeTiles(t.targeting, origin, d.width, d.height);
  const valid = targets.filter((i) => canRestoreWith(run, t, i));
  if (valid.length === 0) return reject(run0, 'nothing here this tool can restore');
  if (!canAfford(run.resources, baseCost)) return { state: run0, events: [{ type: 'notEnough', cost: baseCost }], ok: false };

  run.resources = pay(run.resources, baseCost);
  const steps = computeRestoreSteps(run, t, rng);
  for (const i of valid) applyRestoreSteps(run, i, steps, rng, events, true);
  bumpTool(run, toolId);
  tickMachines(run, rng, events);
  run.rngState = rng.state;
  finalize(run, events);
  return { state: run, events, ok: true };
}

export function passTime(run0: RunState): ApplyResult {
  if (run0.status !== 'playing') return reject(run0, 'not playing');
  const run = cloneRun(run0);
  const rng = makeRng(run.rngState);
  const events: GameEvent[] = [];
  run.resources = pay(run.resources, { time: BALANCE.passTimeHours });
  run.momentum = 0;
  events.push({ type: 'timePassed', hours: BALANCE.passTimeHours });
  tickMachines(run, rng, events);
  run.rngState = rng.state;
  finalize(run, events);
  return { state: run, events, ok: true };
}

/** Explicitly end the district (only valid once the target % is met). */
export function finishDistrict(run0: RunState): ApplyResult {
  if (run0.status !== 'playing') return reject(run0, 'not playing');
  if (restorationPct(run0.district) < run0.district.targetPct) return reject(run0, 'target not met');
  const run = cloneRun(run0);
  const events: GameEvent[] = [];
  endDistrict(run, events);
  return { state: run, events, ok: true };
}

/** UI helper: tiles a tool would affect when fired at `origin`. */
export function previewTargets(run: RunState, toolId: string, origin: number): number[] {
  const t = tool(toolId);
  if (t.kind === 'utility') return [];
  const shape = shapeTiles(t.targeting, origin, run.district.width, run.district.height);
  if (t.kind === 'clear') {
    const tile = run.district.tiles[origin];
    if (tile?.hazard && t.clears?.includes(hazardDef(tile.hazard).clearedBy)) return [origin];
    return [];
  }
  if (t.placeable) {
    const tile = run.district.tiles[origin];
    return tile && !tile.machine ? [origin] : [];
  }
  return shape.filter((i) => canRestoreWith(run, t, i));
}

/** UI helper: is firing this tool at `origin` a legal, useful move? */
export function isValidPlay(run: RunState, toolId: string, origin: number): boolean {
  if (run.status !== 'playing' || !run.tools.includes(toolId)) return false;
  if (!affordable(run, toolId)) return false;
  const t = tool(toolId);
  if (t.kind === 'utility') return true;
  if (t.kind === 'clear') {
    const tile = run.district.tiles[origin];
    return !!(tile?.hazard && t.clears?.includes(hazardDef(tile.hazard).clearedBy));
  }
  if (t.placeable) {
    const tile = run.district.tiles[origin];
    return !!tile && !tile.machine;
  }
  return previewTargets(run, toolId, origin).length > 0;
}
