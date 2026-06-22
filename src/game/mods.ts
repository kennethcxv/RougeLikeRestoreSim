import type { Mods, EffectDelta, Cost } from './types';
import { UPGRADES } from '../content/upgrades';
import { BALANCE } from '../content/balance';
import { addCost } from './cost';

export function defaultMods(): Mods {
  return {
    costMultiplier: 1,
    cascadeBonus: 0,
    chainReactionChance: 0,
    civicPride: false,
    civicPrideThreshold: BALANCE.civicPrideThreshold,
    restoreStepBonus: 0,
    photosynthesisPower: 0,
    solarOvercharge: false,
    goldenHourFree: false,
    goldenHourThreshold: BALANCE.goldenHourThreshold,
    compoundEvery: 0,
    compoundRefund: {},
    momentumPerRestore: 0,
    momentumMax: 0,
    dayPowerBonus: 0,
    nightPowerBonus: 0,
    incomePerRestore: {},
    timeRefundOnCombo: 0,
    startResources: {},
    startTime: 0,
    targetPctDelta: 0,
    hazardChanceDelta: 0,
    rewardLuck: 0,
    lumensMultiplier: 1,
  };
}

function foldDelta(mods: Mods, d: EffectDelta): void {
  if (d.costMultiplier != null) mods.costMultiplier *= d.costMultiplier;
  if (d.cascadeBonus != null) mods.cascadeBonus += d.cascadeBonus;
  if (d.chainReactionChance != null) mods.chainReactionChance += d.chainReactionChance;
  if (d.civicPride) mods.civicPride = true;
  if (d.restoreStepBonus != null) mods.restoreStepBonus += d.restoreStepBonus;
  if (d.photosynthesisPower != null) mods.photosynthesisPower += d.photosynthesisPower;
  if (d.solarOvercharge) mods.solarOvercharge = true;
  if (d.goldenHourFree) mods.goldenHourFree = true;
  if (d.compoundEvery != null && d.compoundEvery > 0) {
    mods.compoundEvery =
      mods.compoundEvery === 0 ? d.compoundEvery : Math.min(mods.compoundEvery, d.compoundEvery);
  }
  if (d.compoundRefund) mods.compoundRefund = addCost(mods.compoundRefund, d.compoundRefund);
  if (d.momentumPerRestore != null) mods.momentumPerRestore += d.momentumPerRestore;
  if (d.momentumMax != null) mods.momentumMax += d.momentumMax;
  if (d.dayPowerBonus != null) mods.dayPowerBonus += d.dayPowerBonus;
  if (d.nightPowerBonus != null) mods.nightPowerBonus += d.nightPowerBonus;
  if (d.incomePerRestore) mods.incomePerRestore = addCost(mods.incomePerRestore, d.incomePerRestore);
  if (d.timeRefundOnCombo != null) mods.timeRefundOnCombo += d.timeRefundOnCombo;
  if (d.startResources) mods.startResources = addCost(mods.startResources, d.startResources);
  if (d.startTime != null) mods.startTime += d.startTime;
  if (d.targetPctDelta != null) mods.targetPctDelta += d.targetPctDelta;
  if (d.hazardChanceDelta != null) mods.hazardChanceDelta += d.hazardChanceDelta;
  if (d.rewardLuck != null) mods.rewardLuck += d.rewardLuck;
  if (d.lumensMultiplier != null) mods.lumensMultiplier += d.lumensMultiplier;
}

/** Fold a list of owned upgrade/modifier ids into a single Mods accumulator. */
export function computeMods(upgradeIds: string[]): Mods {
  const mods = defaultMods();
  for (const id of upgradeIds) {
    const u = UPGRADES[id];
    if (u) foldDelta(mods, u.effect);
  }
  return mods;
}

/** Starting-resource bundle contributed by upgrades/modifiers. */
export function startResourceBundle(mods: Mods): Cost {
  return addCost(mods.startResources, { time: mods.startTime });
}
