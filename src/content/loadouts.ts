import type { Loadout } from '../game/types';

/** Starting loadouts. The default is always available; others are unlocked. */
export const LOADOUTS: Record<string, Loadout> = {
  default: {
    id: 'default',
    name: 'City Works',
    glyph: '🛠️',
    blurb: 'A balanced starter crew: generalists, cleanup, a fog scrubber and a repair drone.',
    tools: ['work-crew', 'salvage-team', 'sapling-kit', 'fog-scrubber', 'repair-drone'],
  },
  greenkeeper: {
    id: 'greenkeeper',
    name: 'Greenkeepers',
    glyph: '🌳',
    blurb: 'Lean into greenery: seeders, a drone and a brush cutter.',
    tools: ['sapling-kit', 'hydro-seeder', 'greening-drone', 'brush-cutter'],
    unlock: 'loadout-greenkeeper',
  },
  engineer: {
    id: 'engineer',
    name: 'Engineers',
    glyph: '⚙️',
    blurb: 'Heavy rebuilds and power: masons, a generator and a stabiliser.',
    tools: ['work-crew', 'master-mason', 'power-generator', 'stabilizer-rig'],
    unlock: 'loadout-engineer',
  },
  financier: {
    id: 'financier',
    name: 'Financiers',
    glyph: '💼',
    blurb: 'Print money and convert it: a kiosk, a relay and salvage.',
    tools: ['work-crew', 'crowdfund-kiosk', 'power-relay', 'salvage-team'],
    unlock: 'loadout-financier',
  },
};

export const ALL_LOADOUT_IDS = Object.keys(LOADOUTS);
export const DEFAULT_LOADOUT_ID = 'default';
