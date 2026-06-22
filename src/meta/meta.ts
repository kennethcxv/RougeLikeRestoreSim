import { CITY_NODES, CITY_NODE_MAP } from '../content/city';
import { BIOMES } from '../content/biomes';

export interface Settings {
  master: number;
  music: number;
  sfx: number;
  reduceMotion: boolean;
}

export type NodeStatus = 'locked' | 'available' | 'restored';

export interface NodeProgress {
  status: NodeStatus;
  bestPct: number;
}

export interface MetaState {
  version: number;
  lumens: number;
  unlocked: string[];
  tutorialDone: boolean;
  settings: Settings;
  cityProgress: Record<string, NodeProgress>;
  runsPlayed: number;
  runsWon: number;
  bestLumens: number;
}

export const SAVE_VERSION = 1;

export function defaultSettings(): Settings {
  return { master: 0.8, music: 0.6, sfx: 0.8, reduceMotion: false };
}

export function defaultMeta(): MetaState {
  const cityProgress: Record<string, NodeProgress> = {};
  for (const n of CITY_NODES) {
    cityProgress[n.id] = { status: n.tier === 0 ? 'available' : 'locked', bestPct: 0 };
  }
  return {
    version: SAVE_VERSION,
    lumens: 0,
    unlocked: [],
    tutorialDone: false,
    settings: defaultSettings(),
    cityProgress,
    runsPlayed: 0,
    runsWon: 0,
    bestLumens: 0,
  };
}

/** Is a biome playable (always true for old-town, else needs its unlock)? */
export function biomeUnlocked(meta: MetaState, biomeId: string): boolean {
  const b = BIOMES[biomeId];
  if (!b?.unlock) return true;
  return meta.unlocked.includes(b.unlock);
}

/** Recompute node availability from restored nodes + biome unlocks (mutates). */
export function recomputeCity(meta: MetaState): void {
  for (const n of CITY_NODES) {
    const p = meta.cityProgress[n.id] ?? (meta.cityProgress[n.id] = { status: 'locked', bestPct: 0 });
    if (p.status === 'restored') continue;
    const reqsDone = n.requires.every((r) => meta.cityProgress[r]?.status === 'restored');
    const open = (n.tier === 0 || reqsDone) && biomeUnlocked(meta, n.biomeId);
    p.status = open ? 'available' : 'locked';
  }
}

/** Mark a node restored, store its best %, and open neighbours. */
export function restoreNode(meta: MetaState, nodeId: string, pct: number): void {
  const node = CITY_NODE_MAP[nodeId];
  if (!node) return;
  const p = meta.cityProgress[nodeId] ?? (meta.cityProgress[nodeId] = { status: 'available', bestPct: 0 });
  p.status = 'restored';
  p.bestPct = Math.max(p.bestPct, pct);
  recomputeCity(meta);
}

export function cityRestoredCount(meta: MetaState): number {
  return Object.values(meta.cityProgress).filter((p) => p.status === 'restored').length;
}

export function cityFraction(meta: MetaState): number {
  return cityRestoredCount(meta) / CITY_NODES.length;
}
