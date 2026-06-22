import type { Upgrade } from '../game/types';

/**
 * 26 upgrades + district modifiers. Each declares a small `EffectDelta` that is
 * folded into the run's `Mods` accumulator (see computeMods). They are designed
 * to INTERACT — the comments call out the four intentional "broken builds":
 *   [CASCADE] one restore sweeps the board
 *   [POWER]   power tools become effectively free
 *   [TIME]    restores refund more time than they cost
 *   [MONEY]   buy anything
 */
export const UPGRADES: Record<string, Upgrade> = {
  // --- Cascade engine [CASCADE] -------------------------------------------
  'cascade-catalyst': {
    id: 'cascade-catalyst',
    name: 'Cascade Catalyst',
    glyph: '🌀',
    blurb: 'Every cascade chains one extra tile.',
    kind: 'upgrade',
    rarity: 'rare',
    effect: { cascadeBonus: 1 },
  },
  'chain-reaction': {
    id: 'chain-reaction',
    name: 'Chain Reaction',
    glyph: '⛓️',
    blurb: 'Each restore has a 30% chance to spark a random ruined neighbour.',
    kind: 'upgrade',
    rarity: 'rare',
    effect: { chainReactionChance: 0.3 },
  },
  'civic-pride': {
    id: 'civic-pride',
    name: 'Civic Pride',
    glyph: '🏛️',
    blurb: 'During a cascade, tiles with 3+ restored neighbours restore for free.',
    kind: 'upgrade',
    rarity: 'rare',
    effect: { civicPride: true },
  },

  // --- Perpetual power [POWER] --------------------------------------------
  photosynthesis: {
    id: 'photosynthesis',
    name: 'Photosynthesis',
    glyph: '🌿',
    blurb: 'Each restored greenery tile generates +1 power every hour.',
    kind: 'upgrade',
    rarity: 'uncommon',
    effect: { photosynthesisPower: 1 },
  },
  'solar-overcharge': {
    id: 'solar-overcharge',
    name: 'Solar Overcharge',
    glyph: '⚡',
    blurb: 'Power-tag tools cost no TIME (but a little extra power).',
    kind: 'upgrade',
    rarity: 'rare',
    effect: { solarOvercharge: true },
  },

  // --- Time loop [TIME] ---------------------------------------------------
  'golden-hour': {
    id: 'golden-hour',
    name: 'Golden Hour',
    glyph: '🌅',
    blurb: 'In the last quarter of the day, restores are free.',
    kind: 'upgrade',
    rarity: 'rare',
    effect: { goldenHourFree: true },
  },
  compounding: {
    id: 'compounding',
    name: 'Compounding',
    glyph: '🔁',
    blurb: 'Every 3rd restore refunds 1 time and 1 power.',
    kind: 'upgrade',
    rarity: 'uncommon',
    effect: { compoundEvery: 3, compoundRefund: { time: 1, power: 1 } },
  },
  momentum: {
    id: 'momentum',
    name: 'Momentum',
    glyph: '📈',
    blurb: 'Consecutive restores ramp your restore power (up to +100%).',
    kind: 'upgrade',
    rarity: 'uncommon',
    effect: { momentumPerRestore: 0.12, momentumMax: 1 },
  },
  'hourglass-coop': {
    id: 'hourglass-coop',
    name: 'Hourglass Co-op',
    glyph: '⌛',
    blurb: 'Every cascade step refunds 1 hour.',
    kind: 'upgrade',
    rarity: 'rare',
    effect: { timeRefundOnCombo: 1 },
  },

  // --- Money printer [MONEY] ----------------------------------------------
  'civic-investment': {
    id: 'civic-investment',
    name: 'Civic Investment',
    glyph: '🏦',
    blurb: 'Earn +1 money every time a tile is restored.',
    kind: 'upgrade',
    rarity: 'uncommon',
    effect: { incomePerRestore: { money: 1 } },
  },

  // --- General economy / efficiency ---------------------------------------
  'frugal-planning': {
    id: 'frugal-planning',
    name: 'Frugal Planning',
    glyph: '✂️',
    blurb: 'All tools cost 15% less.',
    kind: 'upgrade',
    rarity: 'common',
    effect: { costMultiplier: 0.85 },
  },
  'bulk-discount': {
    id: 'bulk-discount',
    name: 'Bulk Discount',
    glyph: '🏷️',
    blurb: 'All tools cost 20% less.',
    kind: 'upgrade',
    rarity: 'uncommon',
    effect: { costMultiplier: 0.8 },
  },
  overdrive: {
    id: 'overdrive',
    name: 'Overdrive',
    glyph: '🚀',
    blurb: 'Every restore action does +1 step. Buildings fall in one hit.',
    kind: 'upgrade',
    rarity: 'legendary',
    effect: { restoreStepBonus: 1 },
  },
  'sunrise-bloom': {
    id: 'sunrise-bloom',
    name: 'Sunrise Bloom',
    glyph: '🌞',
    blurb: 'Restores are stronger while it is still daytime.',
    kind: 'upgrade',
    rarity: 'common',
    effect: { dayPowerBonus: 0.5 },
  },
  'night-owl': {
    id: 'night-owl',
    name: 'Night Owl',
    glyph: '🌙',
    blurb: 'Restores are stronger after dusk.',
    kind: 'upgrade',
    rarity: 'common',
    effect: { nightPowerBonus: 0.6 },
  },
  'emergency-fund': {
    id: 'emergency-fund',
    name: 'Emergency Fund',
    glyph: '💵',
    blurb: 'Start each district with +8 money.',
    kind: 'upgrade',
    rarity: 'common',
    effect: { startResources: { money: 8 } },
  },
  'efficient-grid': {
    id: 'efficient-grid',
    name: 'Efficient Grid',
    glyph: '🔌',
    blurb: 'Start each district with +8 power.',
    kind: 'upgrade',
    rarity: 'common',
    effect: { startResources: { power: 8 } },
  },
  'extended-daylight': {
    id: 'extended-daylight',
    name: 'Extended Daylight',
    glyph: '☀️',
    blurb: 'Start each district with +6 hours before nightfall.',
    kind: 'upgrade',
    rarity: 'uncommon',
    effect: { startTime: 6 },
  },
  'lucky-find': {
    id: 'lucky-find',
    name: 'Lucky Find',
    glyph: '🍀',
    blurb: 'Rewards roll with better luck.',
    kind: 'upgrade',
    rarity: 'uncommon',
    effect: { rewardLuck: 1 },
  },
  'lumen-harvest': {
    id: 'lumen-harvest',
    name: 'Lumen Harvest',
    glyph: '🔮',
    blurb: 'Earn 25% more Lumens from this run.',
    kind: 'upgrade',
    rarity: 'uncommon',
    effect: { lumensMultiplier: 0.25 },
  },

  // --- District modifiers (risk / reward, apply for the rest of the run) ---
  boomtown: {
    id: 'boomtown',
    name: 'Boomtown',
    glyph: '🏙️',
    blurb: 'Modifier: +1 money per restore, but +5% target restoration.',
    kind: 'modifier',
    rarity: 'uncommon',
    effect: { incomePerRestore: { money: 1 }, targetPctDelta: 0.05 },
  },
  'toxic-bloom': {
    id: 'toxic-bloom',
    name: 'Toxic Bloom',
    glyph: '☠️',
    blurb: 'Modifier: more hazards everywhere, but luckier rewards.',
    kind: 'modifier',
    rarity: 'rare',
    effect: { hazardChanceDelta: 0.12, rewardLuck: 1 },
  },
  brownout: {
    id: 'brownout',
    name: 'Brownout',
    glyph: '🪫',
    blurb: 'Modifier: start with 6 less power, but earn 30% more Lumens.',
    kind: 'modifier',
    rarity: 'uncommon',
    effect: { startResources: { power: -6 }, lumensMultiplier: 0.3 },
  },
  'long-day': {
    id: 'long-day',
    name: 'Long Day',
    glyph: '🕰️',
    blurb: 'Modifier: +8 starting hours, but +5% target restoration.',
    kind: 'modifier',
    rarity: 'common',
    effect: { startTime: 8, targetPctDelta: 0.05 },
  },
  'fragile-ground': {
    id: 'fragile-ground',
    name: 'Fragile Ground',
    glyph: '🧨',
    blurb: 'Modifier: more hazards, but all tools cost 15% less.',
    kind: 'modifier',
    rarity: 'uncommon',
    effect: { hazardChanceDelta: 0.1, costMultiplier: 0.85 },
  },
};

export const ALL_UPGRADE_IDS = Object.keys(UPGRADES);
