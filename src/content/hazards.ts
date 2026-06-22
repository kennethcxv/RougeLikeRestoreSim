import type { Hazard, HazardDef } from '../game/types';

/**
 * The 5 hazards. Each must be CLEARED by a tool carrying the matching tag before
 * the underlying tile can be restored — this is the "prerequisite" gameplay.
 */
export const HAZARDS: Record<Hazard, HazardDef> = {
  'toxic-fog': {
    id: 'toxic-fog',
    name: 'Toxic Fog',
    blurb: 'A choking haze. Scrub it before anything can be restored here.',
    clearedBy: 'scrub',
    clearCost: { time: 1, power: 1 },
    color: '#9aa86a',
    glyph: '≈',
  },
  unstable: {
    id: 'unstable',
    name: 'Unstable Ground',
    blurb: 'The ground shifts underfoot. Stabilise it first.',
    clearedBy: 'stabilize',
    clearCost: { time: 1, money: 2 },
    color: '#c08a4a',
    glyph: '⚠',
  },
  'dead-zone': {
    id: 'dead-zone',
    name: 'Dead Zone',
    blurb: 'All life and power has drained away. Needs heavy decontamination.',
    clearedBy: 'decontaminate',
    clearCost: { time: 2, power: 2, money: 1 },
    color: '#6b6f86',
    glyph: '☢',
  },
  flooded: {
    id: 'flooded',
    name: 'Flooded',
    blurb: 'Standing water blocks the work. Drain it away.',
    clearedBy: 'drain',
    clearCost: { time: 1, power: 1 },
    color: '#5a86a8',
    glyph: '∿',
  },
  'overgrown-thorns': {
    id: 'overgrown-thorns',
    name: 'Overgrown Thorns',
    blurb: 'Choking bramble. Clear the growth to reach the tile.',
    clearedBy: 'clear-growth',
    clearCost: { time: 1, money: 1 },
    color: '#7a7a4a',
    glyph: '✦',
  },
};

export const ALL_HAZARDS = Object.keys(HAZARDS) as Hazard[];
