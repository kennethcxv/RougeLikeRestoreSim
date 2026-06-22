/**
 * The persistent CITY MAP. Static layout lives here; per-node progress lives in
 * MetaState. Nodes form a gated graph that fills back in with light + colour as
 * you complete runs — the long-term hook and the shareable before/after.
 *
 * Positions are normalised (0..1) for responsive layout.
 */
export interface CityNodeDef {
  id: string;
  name: string;
  x: number;
  y: number;
  biomeId: string;
  tier: number;
  requires: string[];
}

export const CITY_NODES: CityNodeDef[] = [
  { id: 'gate', name: 'Old Town Gate', x: 0.12, y: 0.5, biomeId: 'old-town', tier: 0, requires: [] },
  { id: 'mill', name: 'Mill Row', x: 0.27, y: 0.32, biomeId: 'old-town', tier: 1, requires: ['gate'] },
  { id: 'clock', name: 'Clocktower Square', x: 0.27, y: 0.7, biomeId: 'old-town', tier: 1, requires: ['gate'] },
  { id: 'heights', name: 'Old Town Heights', x: 0.42, y: 0.5, biomeId: 'old-town', tier: 2, requires: ['mill', 'clock'] },
  { id: 'riverside', name: 'Riverside Walk', x: 0.45, y: 0.16, biomeId: 'river-park', tier: 2, requires: ['mill'] },
  { id: 'willow', name: 'Willow Bend', x: 0.6, y: 0.1, biomeId: 'river-park', tier: 3, requires: ['riverside'] },
  { id: 'locks', name: 'The Locks', x: 0.74, y: 0.2, biomeId: 'river-park', tier: 3, requires: ['willow'] },
  { id: 'cross', name: 'Market Cross', x: 0.48, y: 0.84, biomeId: 'market-quarter', tier: 2, requires: ['clock'] },
  { id: 'spice', name: 'Spice Lane', x: 0.63, y: 0.9, biomeId: 'market-quarter', tier: 3, requires: ['cross'] },
  { id: 'harbor', name: 'Harbor Steps', x: 0.77, y: 0.82, biomeId: 'market-quarter', tier: 4, requires: ['spice'] },
  { id: 'concourse', name: 'Grand Concourse', x: 0.86, y: 0.52, biomeId: 'market-quarter', tier: 4, requires: ['harbor', 'locks'] },
  { id: 'beacon', name: 'The Beacon', x: 0.95, y: 0.5, biomeId: 'old-town', tier: 5, requires: ['concourse', 'heights'] },
];

export const CITY_NODE_MAP: Record<string, CityNodeDef> = Object.fromEntries(
  CITY_NODES.map((n) => [n.id, n]),
);

/** Edges for drawing the map graph. */
export const CITY_EDGES: [string, string][] = CITY_NODES.flatMap((n) =>
  n.requires.map((r) => [r, n.id] as [string, string]),
);
