import type { Cost } from '../game/types';
import { THEME } from '../content/theme';

export const RESOURCE_META = {
  time: { icon: '⏳', color: THEME.palette.time, label: 'Hours' },
  power: { icon: '⚡', color: THEME.palette.power, label: 'Power' },
  money: { icon: '🪙', color: THEME.palette.money, label: 'Money' },
} as const;

export interface Chip {
  key: 'time' | 'power' | 'money';
  val: number;
  icon: string;
  color: string;
}

export function costChips(cost: Cost): Chip[] {
  const chips: Chip[] = [];
  (['time', 'power', 'money'] as const).forEach((k) => {
    const v = cost[k];
    if (v) chips.push({ key: k, val: v, icon: RESOURCE_META[k].icon, color: RESOURCE_META[k].color });
  });
  return chips;
}

export function pctStr(n: number): string {
  return `${Math.round(n * 100)}%`;
}
