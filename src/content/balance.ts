/**
 * Central tuning knobs. Everything numeric that affects difficulty lives here so
 * the game can be re-balanced from one place (and the sim can sweep it).
 */
export const BALANCE = {
  grid: { width: 8, height: 8 },

  /** Districts per run (escalating). */
  districtsPerRun: 4,

  /** Starting resources before loadout/upgrade modifiers. */
  startResources: { time: 44, power: 20, money: 16 },

  /** Time (hours) spent by the explicit "Pass Time" action. */
  passTimeHours: 1,

  /** Target restoration % by district level (index 0 = district 1). */
  targetByLevel: [0.45, 0.52, 0.58, 0.66, 0.74, 0.82],

  /** Per-district resource top-up granted at the start of each district. */
  districtStipendByLevel: [
    { time: 0, power: 0, money: 0 },
    { time: 10, power: 6, money: 6 },
    { time: 14, power: 8, money: 8 },
    { time: 18, power: 10, money: 10 },
    { time: 22, power: 12, money: 12 },
    { time: 26, power: 14, money: 14 },
  ],

  /** Base hazard chance per tile, scaled up by level. */
  hazardBaseChance: 0.12,
  hazardChancePerLevel: 0.05,

  /** Cascade defaults. */
  cascadeBaseLength: 1, // base extra tiles a natural cascade reaches
  cascadeAdjacencyThreshold: 2, // restored neighbours needed for a cascade hop
  civicPrideThreshold: 3,
  goldenHourThreshold: 0.75, // last 25% of time

  /** Momentum: each consecutive restore adds this fraction to restore power. */
  momentumDefaultMax: 0,

  /** Reward roll. */
  rewardChoices: 3,
  rewardRarityWeights: { common: 60, uncommon: 28, rare: 10, legendary: 2 },
  resourceRewardChance: 0.18,

  /** Meta currency (Lumens) earned from a finished run. */
  lumens: {
    perDistrictWon: 10,
    perRunWonBonus: 40,
    perRestorePct: 0.4, // lumens per restoration percentage point achieved
  },

  /** How much one momentum stack is worth toward restore power. */
  momentumStep: 0.0,
} as const;

export type BalanceConfig = typeof BALANCE;
