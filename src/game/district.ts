import type { District, Tile, TileType, Hazard } from './types';
import { makeRng } from './rng';
import { BIOMES } from '../content/biomes';
import { BALANCE } from '../content/balance';

export interface GenerateOptions {
  seed: number;
  biomeId: string;
  level: number; // 1-based
  hazardChanceDelta?: number;
  targetPctDelta?: number;
}

function weightedEntries<T extends string>(weights: Partial<Record<T, number>>): {
  items: T[];
  w: number[];
} {
  const items: T[] = [];
  const w: number[] = [];
  for (const k in weights) {
    const v = weights[k as T];
    if (v && v > 0) {
      items.push(k as T);
      w.push(v);
    }
  }
  return { items, w };
}

/** Generate a fully ruined 8×8 district, deterministic from `seed`. */
export function generateDistrict(opts: GenerateOptions): District {
  const { seed, biomeId, level } = opts;
  const biome = BIOMES[biomeId] ?? BIOMES['old-town'];
  const rng = makeRng(seed);
  const { width, height } = BALANCE.grid;
  const count = width * height;

  const tileChoices = weightedEntries<TileType>(biome.tileWeights);
  const hazardChoices = weightedEntries<Hazard>(biome.hazardWeights);

  const hazardChance = Math.max(
    0,
    Math.min(
      0.5,
      BALANCE.hazardBaseChance + (level - 1) * BALANCE.hazardChancePerLevel + (opts.hazardChanceDelta ?? 0),
    ),
  );

  const tiles: Tile[] = [];
  for (let i = 0; i < count; i++) {
    const type = rng.weighted(tileChoices.items, tileChoices.w);
    let hazard: Hazard | null = null;
    if (hazardChoices.items.length > 0 && rng.chance(hazardChance)) {
      hazard = rng.weighted(hazardChoices.items, hazardChoices.w);
    }
    tiles.push({ type, state: 'ruined', hazard, progress: 0, machine: null });
  }

  const baseTarget =
    BALANCE.targetByLevel[Math.min(level - 1, BALANCE.targetByLevel.length - 1)] ?? 0.7;
  const targetPct = Math.max(0.4, Math.min(0.92, baseTarget + (opts.targetPctDelta ?? 0)));

  return {
    id: `${biomeId}-${level}-${seed}`,
    biomeId,
    level,
    seed,
    width,
    height,
    tiles,
    targetPct,
    modifiers: [],
  };
}

/** A stable seed for the Nth district of a run. */
export function districtSeed(runSeed: number, level: number): number {
  return (runSeed ^ Math.imul(level, 2654435761)) >>> 0;
}
