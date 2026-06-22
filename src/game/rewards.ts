import type { Cost, Rarity, RewardOffer, RunState } from './types';
import type { Rng } from './rng';
import { TOOLS } from '../content/tools';
import { UPGRADES } from '../content/upgrades';
import { BALANCE } from '../content/balance';
import { computeMods } from './mods';
import { grant } from './cost';

const RARITY_LUCK_BOOST: Record<Rarity, number> = {
  common: 0,
  uncommon: 0.5,
  rare: 0.9,
  legendary: 1.2,
};

function rarityWeight(rarity: Rarity, luck: number): number {
  const base = BALANCE.rewardRarityWeights[rarity];
  return base * (1 + RARITY_LUCK_BOOST[rarity] * luck);
}

const RESOURCE_PRESETS: { cost: Cost; title: string; glyph: string }[] = [
  { cost: { power: 12 }, title: 'Power Cache', glyph: '🔋' },
  { cost: { money: 14 }, title: 'Grant Cheque', glyph: '💵' },
  { cost: { power: 6, money: 8 }, title: 'Supply Drop', glyph: '📦' },
];

/**
 * Roll N reward offers. `toolPool` / `upgradePool` are the ids eligible to
 * appear (already filtered by the caller for meta-unlocks and "not owned").
 */
export function rollRewards(
  run: RunState,
  rng: Rng,
  toolPool: string[],
  upgradePool: string[],
): RewardOffer[] {
  const offers: RewardOffer[] = [];
  const luck = run.mods.rewardLuck;
  const tools = toolPool.slice();
  const upgrades = upgradePool.slice();

  for (let i = 0; i < BALANCE.rewardChoices; i++) {
    const resourceRoll = rng.chance(BALANCE.resourceRewardChance) || (tools.length === 0 && upgrades.length === 0);
    if (resourceRoll) {
      const preset = rng.pick(RESOURCE_PRESETS);
      offers.push({
        kind: 'resource',
        resource: preset.cost,
        title: preset.title,
        blurb: describeCost(preset.cost),
        glyph: preset.glyph,
        rarity: 'common',
      });
      continue;
    }

    const wantTool = tools.length > 0 && (upgrades.length === 0 || rng.chance(0.5));
    if (wantTool) {
      const id = pickByRarity(rng, tools, (tid) => TOOLS[tid].rarity ?? 'common', luck);
      const t = TOOLS[id];
      offers.push({
        kind: 'tool',
        id,
        title: t.name,
        blurb: t.blurb,
        glyph: t.glyph,
        rarity: t.rarity ?? 'common',
      });
      tools.splice(tools.indexOf(id), 1);
    } else {
      const id = pickByRarity(rng, upgrades, (uid) => UPGRADES[uid].rarity, luck);
      const u = UPGRADES[id];
      offers.push({
        kind: u.kind,
        id,
        title: u.name,
        blurb: u.blurb,
        glyph: u.glyph,
        rarity: u.rarity,
      });
      upgrades.splice(upgrades.indexOf(id), 1);
    }
  }
  return offers;
}

function pickByRarity(
  rng: Rng,
  ids: string[],
  rarityOf: (id: string) => Rarity,
  luck: number,
): string {
  const weights = ids.map((id) => rarityWeight(rarityOf(id), luck));
  return rng.weighted(ids, weights);
}

export function describeCost(c: Cost): string {
  const parts: string[] = [];
  if (c.time) parts.push(`+${c.time} hours`);
  if (c.power) parts.push(`+${c.power} power`);
  if (c.money) parts.push(`+${c.money} money`);
  return parts.join(', ') || 'nothing';
}

/** Apply a chosen reward, returning a NEW run state. */
export function applyReward(run: RunState, offer: RewardOffer): RunState {
  const next = structuredClone(run);
  switch (offer.kind) {
    case 'tool':
      if (offer.id && !next.tools.includes(offer.id)) next.tools.push(offer.id);
      break;
    case 'upgrade':
    case 'modifier':
      if (offer.id && !next.upgrades.includes(offer.id)) {
        next.upgrades.push(offer.id);
        next.mods = computeMods(next.upgrades);
      }
      break;
    case 'resource':
      if (offer.resource) next.resources = grant(next.resources, offer.resource, next.maxTime);
      break;
  }
  return next;
}
