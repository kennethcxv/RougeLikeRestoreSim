/**
 * The unlock tree. Spend Lumens (the cross-run meta currency) to permanently
 * unlock tools, biomes and starting loadouts. `requires` gates later tiers
 * behind earlier ones so the tree reads as a progression.
 */
export interface UnlockNode {
  id: string;
  name: string;
  glyph: string;
  blurb: string;
  cost: number; // Lumens
  category: 'tool' | 'biome' | 'loadout';
  /** Target content id this unlock grants (toolId / biomeId / loadoutId). */
  grants: string;
  /** Prerequisite unlock ids. */
  requires: string[];
  /** Tier for layout in the unlock screen. */
  tier: number;
}

export const UNLOCKS: Record<string, UnlockNode> = {
  // Tier 1 — cheap, foundational
  'tool-road-roller': {
    id: 'tool-road-roller',
    name: 'Road Roller',
    glyph: '🚧',
    blurb: 'Unlock the Road Roller (repaves a whole row).',
    cost: 30,
    category: 'tool',
    grants: 'road-roller',
    requires: [],
    tier: 1,
  },
  'tool-overtime': {
    id: 'tool-overtime',
    name: 'Overtime Call',
    glyph: '⏳',
    blurb: 'Unlock Overtime Call (buy back hours).',
    cost: 35,
    category: 'tool',
    grants: 'overtime-call',
    requires: [],
    tier: 1,
  },
  'biome-river-park': {
    id: 'biome-river-park',
    name: 'River Park',
    glyph: '🌳',
    blurb: 'Unlock the River Park biome on the city map.',
    cost: 40,
    category: 'biome',
    grants: 'river-park',
    requires: [],
    tier: 1,
  },

  // Tier 2 — needs a tier-1 buy
  'tool-reclaimer': {
    id: 'tool-reclaimer',
    name: 'Reclaimer Bot',
    glyph: '♻️',
    blurb: 'Unlock the Reclaimer Bot drone.',
    cost: 55,
    category: 'tool',
    grants: 'reclaimer-bot',
    requires: ['tool-road-roller'],
    tier: 2,
  },
  'tool-solar-array': {
    id: 'tool-solar-array',
    name: 'Solar Array',
    glyph: '🔆',
    blurb: 'Unlock the Solar Array generator.',
    cost: 60,
    category: 'tool',
    grants: 'solar-array',
    requires: ['tool-overtime'],
    tier: 2,
  },
  'loadout-greenkeeper': {
    id: 'loadout-greenkeeper',
    name: 'Greenkeepers Loadout',
    glyph: '🌳',
    blurb: 'Start runs with the Greenkeepers crew.',
    cost: 50,
    category: 'loadout',
    grants: 'greenkeeper',
    requires: ['biome-river-park'],
    tier: 2,
  },
  'tool-sweeper': {
    id: 'tool-sweeper',
    name: 'Sweeper Sweep',
    glyph: '🧽',
    blurb: 'Unlock the wide radius-2 debris sweep.',
    cost: 50,
    category: 'tool',
    grants: 'sweeper-drone',
    requires: ['tool-road-roller'],
    tier: 2,
  },

  // Tier 3 — power tools and the second extra biome
  'tool-crowdfund': {
    id: 'tool-crowdfund',
    name: 'Crowdfund Kiosk',
    glyph: '💰',
    blurb: 'Unlock the Crowdfund Kiosk (scaling money).',
    cost: 80,
    category: 'tool',
    grants: 'crowdfund-kiosk',
    requires: ['tool-solar-array'],
    tier: 3,
  },
  'biome-market-quarter': {
    id: 'biome-market-quarter',
    name: 'Market Quarter',
    glyph: '🏙️',
    blurb: 'Unlock the Market Quarter biome.',
    cost: 90,
    category: 'biome',
    grants: 'market-quarter',
    requires: ['biome-river-park'],
    tier: 3,
  },
  'loadout-engineer': {
    id: 'loadout-engineer',
    name: 'Engineers Loadout',
    glyph: '⚙️',
    blurb: 'Start runs with the Engineers crew.',
    cost: 70,
    category: 'loadout',
    grants: 'engineer',
    requires: ['tool-sweeper'],
    tier: 3,
  },

  // Tier 4 — the big finishers
  'tool-grand-restorer': {
    id: 'tool-grand-restorer',
    name: 'Grand Restorer',
    glyph: '✨',
    blurb: 'Unlock the Grand Restorer (restore any tile fully).',
    cost: 120,
    category: 'tool',
    grants: 'grand-restorer',
    requires: ['tool-crowdfund'],
    tier: 4,
  },
  'tool-omni-scrubber': {
    id: 'tool-omni-scrubber',
    name: 'Omni-Scrubber',
    glyph: '🛡️',
    blurb: 'Unlock the Omni-Scrubber (clears any hazard).',
    cost: 110,
    category: 'tool',
    grants: 'omni-scrubber',
    requires: ['biome-market-quarter'],
    tier: 4,
  },
  'loadout-financier': {
    id: 'loadout-financier',
    name: 'Financiers Loadout',
    glyph: '💼',
    blurb: 'Start runs with the Financiers crew.',
    cost: 100,
    category: 'loadout',
    grants: 'financier',
    requires: ['loadout-engineer'],
    tier: 4,
  },
};

export const ALL_UNLOCK_IDS = Object.keys(UNLOCKS);
