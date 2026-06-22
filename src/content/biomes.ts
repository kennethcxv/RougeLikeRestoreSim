import type { BiomeDef } from '../game/types';

/**
 * 3 visually distinct biomes, all unified under the "Solarpunk Dawn" direction
 * (ashen gray -> lush teal/green + warm gold light) but with distinct tile mixes
 * and palette tints.
 */
export const BIOMES: Record<string, BiomeDef> = {
  'old-town': {
    id: 'old-town',
    name: 'Old Town',
    blurb: 'Dense streets and shuttered houses. Lights and roads everywhere.',
    tileWeights: {
      'broken-building': 5,
      'cracked-road': 4,
      'dark-streetlight': 3,
      debris: 3,
      rubble: 2,
      'dead-soil': 1,
    },
    hazardWeights: { unstable: 4, 'toxic-fog': 3, 'dead-zone': 2, flooded: 1, 'overgrown-thorns': 1 },
    palette: {
      deadGround: '#5b5e63',
      liveGround: '#caa86a',
      accent: '#ffc24b',
      skyDawn: '#f4c98a',
    },
  },
  'river-park': {
    id: 'river-park',
    name: 'River Park',
    blurb: 'A drowned green belt. Soil, trees and fountains waiting to bloom.',
    tileWeights: {
      'dead-soil': 5,
      'dead-tree': 4,
      'dry-fountain': 3,
      debris: 2,
      rubble: 1,
      'cracked-road': 1,
    },
    hazardWeights: { flooded: 5, 'overgrown-thorns': 4, 'toxic-fog': 2, 'dead-zone': 1, unstable: 1 },
    palette: {
      deadGround: '#586059',
      liveGround: '#4fb36a',
      accent: '#7fe08a',
      skyDawn: '#bfe3c0',
    },
    unlock: 'biome-river-park',
  },
  'market-quarter': {
    id: 'market-quarter',
    name: 'Market Quarter',
    blurb: 'Bustling stalls gone quiet. Roads, lights and shops to revive.',
    tileWeights: {
      'broken-building': 4,
      'cracked-road': 4,
      'dark-streetlight': 4,
      'dry-fountain': 2,
      debris: 2,
      'dead-soil': 1,
    },
    hazardWeights: { 'toxic-fog': 4, 'dead-zone': 3, unstable: 3, 'overgrown-thorns': 1, flooded: 1 },
    palette: {
      deadGround: '#615a60',
      liveGround: '#d98c5a',
      accent: '#ff9d5c',
      skyDawn: '#ffd0a3',
    },
    unlock: 'biome-market-quarter',
  },
};

export const ALL_BIOMES = Object.keys(BIOMES);
export const DEFAULT_BIOME = 'old-town';
