/**
 * Core type system for "Restore a Dead City: District Runs".
 *
 * This module is PURE data/types — it imports nothing from React/DOM/Audio, so
 * the same model runs in the browser and in the headless sim (`npm run sim`).
 */

// ----------------------------------------------------------------------------
// Tiles
// ----------------------------------------------------------------------------

export type TileType =
  | 'rubble'
  | 'debris'
  | 'cracked-road'
  | 'dark-streetlight'
  | 'broken-building'
  | 'dead-soil'
  | 'dry-fountain'
  | 'dead-tree';

export type TileState = 'ruined' | 'in-progress' | 'restored';

/** Synergy/category tags carried by tiles and matched by tools/upgrades. */
export type TileTag =
  | 'structure'
  | 'road'
  | 'light'
  | 'greenery'
  | 'water'
  | 'debris';

export interface TileDef {
  id: TileType;
  name: string;
  /** Tags used for tool targeting + synergy. */
  tags: TileTag[];
  /** How many restore-steps from ruined -> restored. */
  steps: number;
  /** Base cost to apply ONE restore step to this tile. */
  cost: Cost;
  /** When restored, does this tile emit light (used by the lighting layer)? */
  emitsLight?: boolean;
  /** Short glyph for compact UI (procedural, not an asset). */
  glyph: string;
}

// ----------------------------------------------------------------------------
// Hazards
// ----------------------------------------------------------------------------

export type Hazard =
  | 'toxic-fog'
  | 'unstable'
  | 'dead-zone'
  | 'flooded'
  | 'overgrown-thorns';

export type HazardTag = 'scrub' | 'stabilize' | 'decontaminate' | 'drain' | 'clear-growth';

export interface HazardDef {
  id: Hazard;
  name: string;
  blurb: string;
  /** Tool tag required to clear this hazard before the tile can be restored. */
  clearedBy: HazardTag;
  /** Cost to clear the hazard (paid by the clearing tool, on top of its base). */
  clearCost: Cost;
  /** Tint hint for rendering. */
  color: string;
  glyph: string;
}

// ----------------------------------------------------------------------------
// Resources & cost
// ----------------------------------------------------------------------------

export interface Cost {
  time?: number;
  power?: number;
  money?: number;
}

export interface Resources {
  time: number;
  power: number;
  money: number;
}

export type ResourceKey = keyof Resources;

// ----------------------------------------------------------------------------
// Tools / machines / drones
// ----------------------------------------------------------------------------

export type ToolKind =
  | 'single' // restore one tile
  | 'area' // restore tiles in a shape
  | 'clear' // remove a hazard
  | 'drone' // placeable: restores tiles in range each tick
  | 'generator' // placeable: produces resources each tick
  | 'utility'; // global / special effect

export type Targeting = 'tile' | 'plus' | 'radius1' | 'radius2' | 'row' | 'col' | 'global';

export type ToolTag =
  | 'cleanup'
  | 'structure'
  | 'road'
  | 'light'
  | 'greenery'
  | 'water'
  | 'power'
  | 'economy'
  | 'time'
  | 'cascade'
  | 'hazard';

/** What a placed machine does on each TIME tick. */
export type TickEffect =
  | {
      type: 'restore';
      range: number;
      power: number;
      count: number;
      affects?: TileTag[];
      clears?: HazardTag[];
    }
  | {
      type: 'produce';
      power?: number;
      money?: number;
      time?: number;
      /** Extra power produced while it is still daytime (Solar Array). */
      daylightBonusPower?: number;
      /** Extra money per restored tile on the board (Crowdfund Kiosk). */
      moneyPerRestoredTile?: number;
    };

export interface Tool {
  id: string;
  name: string;
  glyph: string;
  blurb: string;
  kind: ToolKind;
  cost: Cost;
  targeting: Targeting;
  tags: ToolTag[];
  /** Restore steps applied to each affected tile (single/area tools). */
  restorePower?: number;
  /** Restrict which tile tags this tool restores (empty/undefined = any). */
  affects?: TileTag[];
  /** Hazard tags this tool can clear. */
  clears?: HazardTag[];
  /** Placeable machine? */
  placeable?: boolean;
  /** Per-tick behaviour for placed machines. */
  perTick?: TickEffect;
  /** Resources granted immediately on use (utility converters). */
  grant?: Cost;
  /** Unlock id required; undefined = available from the start. */
  unlock?: string;
  /** Rarity influences reward roll weighting. */
  rarity?: Rarity;
}

// ----------------------------------------------------------------------------
// Upgrades & district modifiers
// ----------------------------------------------------------------------------

export type Rarity = 'common' | 'uncommon' | 'rare' | 'legendary';

/**
 * Declarative effect deltas folded into the run's `Mods` accumulator.
 * Numeric fields ADD, boolean fields OR, Cost fields ADD component-wise,
 * except `costMultiplier` which MULTIPLIES. See `computeMods`.
 */
export interface EffectDelta {
  costMultiplier?: number;
  cascadeBonus?: number;
  chainReactionChance?: number;
  civicPride?: boolean;
  restoreStepBonus?: number;
  photosynthesisPower?: number;
  solarOvercharge?: boolean;
  goldenHourFree?: boolean;
  compoundEvery?: number;
  compoundRefund?: Cost;
  momentumPerRestore?: number;
  momentumMax?: number;
  dayPowerBonus?: number;
  nightPowerBonus?: number;
  incomePerRestore?: Cost;
  timeRefundOnCombo?: number;
  startResources?: Cost;
  startTime?: number;
  targetPctDelta?: number;
  hazardChanceDelta?: number;
  rewardLuck?: number;
  lumensMultiplier?: number;
}

export interface Upgrade {
  id: string;
  name: string;
  glyph: string;
  blurb: string;
  kind: 'upgrade' | 'modifier';
  rarity: Rarity;
  effect: EffectDelta;
  unlock?: string;
}

/** The folded accumulator the engine reads at runtime. */
export interface Mods {
  costMultiplier: number;
  cascadeBonus: number;
  chainReactionChance: number;
  civicPride: boolean;
  civicPrideThreshold: number;
  restoreStepBonus: number;
  photosynthesisPower: number;
  solarOvercharge: boolean;
  goldenHourFree: boolean;
  goldenHourThreshold: number;
  compoundEvery: number;
  compoundRefund: Cost;
  momentumPerRestore: number;
  momentumMax: number;
  dayPowerBonus: number;
  nightPowerBonus: number;
  incomePerRestore: Cost;
  timeRefundOnCombo: number;
  startResources: Cost;
  startTime: number;
  targetPctDelta: number;
  hazardChanceDelta: number;
  rewardLuck: number;
  lumensMultiplier: number;
}

// ----------------------------------------------------------------------------
// Biomes & districts
// ----------------------------------------------------------------------------

export interface BiomeDef {
  id: string;
  name: string;
  blurb: string;
  /** Tile-type weights used during district generation. */
  tileWeights: Partial<Record<TileType, number>>;
  /** Hazard weights for this biome. */
  hazardWeights: Partial<Record<Hazard, number>>;
  /** Palette tints for rendering (hex). */
  palette: BiomePalette;
  unlock?: string;
}

export interface BiomePalette {
  /** Desaturated "dead" ground tone. */
  deadGround: string;
  /** Restored ground tone. */
  liveGround: string;
  /** Accent (foliage / signage / light). */
  accent: string;
  /** Sky tint at dawn. */
  skyDawn: string;
}

export interface Loadout {
  id: string;
  name: string;
  glyph: string;
  blurb: string;
  tools: string[];
  unlock?: string;
}

export interface Tile {
  type: TileType;
  state: TileState;
  hazard: Hazard | null;
  /** Steps completed toward restoration (0..def.steps). */
  progress: number;
  /** Tool id of a machine placed on this tile, if any. */
  machine: string | null;
}

export interface District {
  id: string;
  biomeId: string;
  level: number;
  seed: number;
  width: number;
  height: number;
  tiles: Tile[];
  targetPct: number;
  modifiers: string[];
}

// ----------------------------------------------------------------------------
// Rewards
// ----------------------------------------------------------------------------

export interface RewardOffer {
  kind: 'tool' | 'upgrade' | 'modifier' | 'resource';
  id?: string;
  resource?: Cost;
  title: string;
  blurb: string;
  glyph: string;
  rarity: Rarity;
}

// ----------------------------------------------------------------------------
// Run state
// ----------------------------------------------------------------------------

export type RunStatus = 'playing' | 'won-district' | 'lost' | 'won-run';

export interface RunStats {
  restored: number;
  cascades: number;
  biggestCascade: number;
  timeSpent: number;
  hazardsCleared: number;
  toolsUsed: Record<string, number>;
  districtsWon: number;
  /** Sum of restoration fractions achieved across attempted districts. */
  pctSum: number;
}

export interface PlacedMachine {
  toolId: string;
  tileIdx: number;
}

export interface RunState {
  seed: number;
  rngState: number;
  biomeId: string;
  loadoutId: string;
  level: number;
  totalDistricts: number;
  district: District;
  resources: Resources;
  maxTime: number;
  tools: string[];
  upgrades: string[];
  mods: Mods;
  restoreCount: number;
  momentum: number;
  machines: PlacedMachine[];
  status: RunStatus;
  log: string[];
  stats: RunStats;
  /** City-map node this run is attempting (for meta write-back). */
  nodeId: string | null;
}

// ----------------------------------------------------------------------------
// Events (the "juice bridge" — engine emits, render/audio consume)
// ----------------------------------------------------------------------------

export type GameEvent =
  | { type: 'tileRestored'; idx: number; tileType: TileType; chainIndex: number }
  | { type: 'tileProgress'; idx: number }
  | { type: 'hazardCleared'; idx: number; hazard: Hazard }
  | { type: 'cascadeStart'; originIdx: number }
  | { type: 'cascadeStep'; idx: number; step: number }
  | { type: 'cascadeEnd'; length: number }
  | { type: 'resourceGain'; cost: Cost; idx?: number }
  | { type: 'machinePlaced'; idx: number; toolId: string }
  | { type: 'machineTick'; idx: number }
  | { type: 'notEnough'; cost: Cost }
  | { type: 'invalid'; reason: string }
  | { type: 'timePassed'; hours: number }
  | { type: 'districtWon'; pct: number }
  | { type: 'districtLost'; pct: number }
  | { type: 'runWon' };

export interface ApplyResult {
  state: RunState;
  events: GameEvent[];
  ok: boolean;
}
