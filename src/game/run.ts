import type { Cost, Mods, Resources, RewardOffer, RunState, RunStats } from './types';
import { hashSeed, makeRng } from './rng';
import { generateDistrict, districtSeed } from './district';
import { computeMods } from './mods';
import { loadout } from '../content';
import { ALL_TOOL_IDS, TOOLS } from '../content/tools';
import { ALL_UPGRADE_IDS, UPGRADES } from '../content/upgrades';
import { BALANCE } from '../content/balance';
import { rollRewards } from './rewards';

export interface StartRunOptions {
  seed: number | string;
  biomeId: string;
  loadoutId: string;
  upgradeIds?: string[];
  extraTools?: string[];
  totalDistricts?: number;
  nodeId?: string | null;
}

function emptyStats(): RunStats {
  return {
    restored: 0,
    cascades: 0,
    biggestCascade: 0,
    timeSpent: 0,
    hazardsCleared: 0,
    toolsUsed: {},
    districtsWon: 0,
    pctSum: 0,
  };
}

function districtStartResources(
  mods: Mods,
  level: number,
  carried: { power: number; money: number } | null,
): { resources: Resources; maxTime: number } {
  const base = BALANCE.startResources;
  const stipArr = BALANCE.districtStipendByLevel;
  const stip = stipArr[Math.min(level - 1, stipArr.length - 1)];
  const sr = mods.startResources;
  const powerBase = carried ? carried.power : base.power;
  const moneyBase = carried ? carried.money : base.money;
  const power = Math.max(0, powerBase + (stip.power ?? 0) + (sr.power ?? 0));
  const money = Math.max(0, moneyBase + (stip.money ?? 0) + (sr.money ?? 0));
  const time = Math.max(1, base.time + (stip.time ?? 0) + mods.startTime + (sr.time ?? 0));
  return { resources: { time, power, money }, maxTime: time };
}

export function startRun(opts: StartRunOptions): RunState {
  const seed = typeof opts.seed === 'string' ? hashSeed(opts.seed) : opts.seed >>> 0;
  const upgrades = opts.upgradeIds ? [...opts.upgradeIds] : [];
  const mods = computeMods(upgrades);
  const tools = Array.from(new Set([...loadout(opts.loadoutId).tools, ...(opts.extraTools ?? [])]));
  const { resources, maxTime } = districtStartResources(mods, 1, null);
  const district = generateDistrict({
    seed: districtSeed(seed, 1),
    biomeId: opts.biomeId,
    level: 1,
    hazardChanceDelta: mods.hazardChanceDelta,
    targetPctDelta: mods.targetPctDelta,
  });

  return {
    seed,
    rngState: (seed ^ 0x9e3779b9) >>> 0,
    biomeId: opts.biomeId,
    loadoutId: opts.loadoutId,
    level: 1,
    totalDistricts: opts.totalDistricts ?? BALANCE.districtsPerRun,
    district,
    resources,
    maxTime,
    tools,
    upgrades,
    mods,
    restoreCount: 0,
    momentum: 0,
    machines: [],
    status: 'playing',
    log: [],
    stats: emptyStats(),
    nodeId: opts.nodeId ?? null,
  };
}

export function nextDistrict(run0: RunState): RunState {
  const run = structuredClone(run0);
  run.level += 1;
  run.mods = computeMods(run.upgrades);
  const { resources, maxTime } = districtStartResources(run.mods, run.level, {
    power: run.resources.power,
    money: run.resources.money,
  });
  run.resources = resources;
  run.maxTime = maxTime;
  run.district = generateDistrict({
    seed: districtSeed(run.seed, run.level),
    biomeId: run.biomeId,
    level: run.level,
    hazardChanceDelta: run.mods.hazardChanceDelta,
    targetPctDelta: run.mods.targetPctDelta,
  });
  run.machines = [];
  run.momentum = 0;
  run.status = 'playing';
  return run;
}

// --- Reward pools --------------------------------------------------------

export function eligibleToolRewards(run: RunState, unlocked: ReadonlySet<string>): string[] {
  return ALL_TOOL_IDS.filter((id) => {
    const t = TOOLS[id];
    if (run.tools.includes(id)) return false;
    if (t.unlock && !unlocked.has(t.unlock)) return false;
    return true;
  });
}

export function eligibleUpgradeRewards(run: RunState, unlocked: ReadonlySet<string>): string[] {
  return ALL_UPGRADE_IDS.filter((id) => {
    const u = UPGRADES[id];
    if (run.upgrades.includes(id)) return false;
    if (u.unlock && !unlocked.has(u.unlock)) return false;
    return true;
  });
}

/** Generate reward offers, advancing the run RNG so successive rolls differ. */
export function generateRewards(
  run: RunState,
  unlocked: ReadonlySet<string>,
): { offers: RewardOffer[]; run: RunState } {
  const next = structuredClone(run);
  const rng = makeRng(next.rngState);
  const offers = rollRewards(
    next,
    rng,
    eligibleToolRewards(next, unlocked),
    eligibleUpgradeRewards(next, unlocked),
  );
  next.rngState = rng.state;
  return { offers, run: next };
}

// --- Scoring -------------------------------------------------------------

export function lumensForRun(run: RunState): number {
  const b = BALANCE.lumens;
  const won = run.status === 'won-run';
  let l =
    b.perDistrictWon * run.stats.districtsWon +
    (won ? b.perRunWonBonus : 0) +
    b.perRestorePct * (run.stats.pctSum * 100);
  l *= run.mods.lumensMultiplier;
  return Math.round(l);
}

export function totalCost(c: Cost): number {
  return (c.time ?? 0) + (c.power ?? 0) + (c.money ?? 0);
}
