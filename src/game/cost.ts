import type { Cost, Resources, ResourceKey } from './types';

export const RESOURCE_KEYS: ResourceKey[] = ['time', 'power', 'money'];

export function addCost(a: Cost, b: Cost): Cost {
  return {
    time: (a.time ?? 0) + (b.time ?? 0),
    power: (a.power ?? 0) + (b.power ?? 0),
    money: (a.money ?? 0) + (b.money ?? 0),
  };
}

/** Multiply every component by `factor`, rounding to whole units (min 0). */
export function scaleCost(c: Cost, factor: number): Cost {
  const f = (v: number | undefined) => Math.max(0, Math.round((v ?? 0) * factor));
  return { time: f(c.time), power: f(c.power), money: f(c.money) };
}

/** Sum of all components — used for rough AI valuation. */
export function costTotal(c: Cost): number {
  return (c.time ?? 0) + (c.power ?? 0) + (c.money ?? 0);
}

export function canAfford(res: Resources, cost: Cost): boolean {
  return (
    res.time >= (cost.time ?? 0) &&
    res.power >= (cost.power ?? 0) &&
    res.money >= (cost.money ?? 0)
  );
}

/** Returns NEW resources after paying `cost` (does not clamp below 0). */
export function pay(res: Resources, cost: Cost): Resources {
  return {
    time: res.time - (cost.time ?? 0),
    power: res.power - (cost.power ?? 0),
    money: res.money - (cost.money ?? 0),
  };
}

/** Returns NEW resources after gaining `gain` (clamps time at maxTime if given). */
export function grant(res: Resources, gain: Cost, maxTime?: number): Resources {
  const time = res.time + (gain.time ?? 0);
  return {
    time: maxTime != null ? Math.min(time, maxTime) : time,
    power: res.power + (gain.power ?? 0),
    money: res.money + (gain.money ?? 0),
  };
}

export function isEmptyCost(c: Cost): boolean {
  return !(c.time || c.power || c.money);
}
