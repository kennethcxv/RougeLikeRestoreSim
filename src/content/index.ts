/**
 * Typed content registry. A single import surface for all game data plus small
 * lookup helpers used by both the engine and the UI.
 */
import type { Tool, Upgrade, TileDef, HazardDef, BiomeDef, Loadout, Rarity } from '../game/types';
import { TILES } from './tiles';
import { HAZARDS } from './hazards';
import { BIOMES } from './biomes';
import { TOOLS } from './tools';
import { UPGRADES } from './upgrades';
import { LOADOUTS } from './loadouts';
import { UNLOCKS, type UnlockNode } from './unlocks';

export * from './tiles';
export * from './hazards';
export * from './biomes';
export * from './tools';
export * from './upgrades';
export * from './loadouts';
export * from './unlocks';
export { BALANCE } from './balance';
export { THEME, SKY_STOPS } from './theme';

export function tool(id: string): Tool {
  const t = TOOLS[id];
  if (!t) throw new Error(`Unknown tool: ${id}`);
  return t;
}
export function upgrade(id: string): Upgrade {
  const u = UPGRADES[id];
  if (!u) throw new Error(`Unknown upgrade: ${id}`);
  return u;
}
export function tileDef(id: TileDef['id']): TileDef {
  return TILES[id];
}
export function hazardDef(id: HazardDef['id']): HazardDef {
  return HAZARDS[id];
}
export function biome(id: string): BiomeDef {
  const b = BIOMES[id];
  if (!b) throw new Error(`Unknown biome: ${id}`);
  return b;
}
export function loadout(id: string): Loadout {
  const l = LOADOUTS[id];
  if (!l) throw new Error(`Unknown loadout: ${id}`);
  return l;
}
export function unlockNode(id: string): UnlockNode {
  const n = UNLOCKS[id];
  if (!n) throw new Error(`Unknown unlock: ${id}`);
  return n;
}

/** Rarity ordering for weighting / display. */
export const RARITY_ORDER: Rarity[] = ['common', 'uncommon', 'rare', 'legendary'];
export const RARITY_COLOR: Record<Rarity, string> = {
  common: '#cdd9d6',
  uncommon: '#5fcf63',
  rare: '#7fc8ff',
  legendary: '#ffc24b',
};
