import type { TileDef, TileType } from '../game/types';

/**
 * The 8 tile types. `cost` is the price of ONE restore step; `steps` is how many
 * steps it takes to go ruined -> restored. Heavier structures take 2 steps.
 */
export const TILES: Record<TileType, TileDef> = {
  rubble: {
    id: 'rubble',
    name: 'Rubble Pile',
    tags: ['debris'],
    steps: 1,
    cost: { time: 1, power: 1 },
    glyph: '▚',
  },
  debris: {
    id: 'debris',
    name: 'Scattered Debris',
    tags: ['debris'],
    steps: 1,
    cost: { time: 1 },
    glyph: '⋰',
  },
  'cracked-road': {
    id: 'cracked-road',
    name: 'Cracked Road',
    tags: ['road'],
    steps: 1,
    cost: { time: 1, money: 1 },
    glyph: '╳',
  },
  'dark-streetlight': {
    id: 'dark-streetlight',
    name: 'Dark Streetlight',
    tags: ['light'],
    steps: 1,
    cost: { time: 1, power: 2 },
    emitsLight: true,
    glyph: '†',
  },
  'broken-building': {
    id: 'broken-building',
    name: 'Broken Building',
    tags: ['structure'],
    steps: 2,
    cost: { time: 2, money: 2 },
    emitsLight: true,
    glyph: '⌂',
  },
  'dead-soil': {
    id: 'dead-soil',
    name: 'Dead Soil',
    tags: ['greenery'],
    steps: 1,
    cost: { time: 1, money: 1 },
    glyph: '⁙',
  },
  'dry-fountain': {
    id: 'dry-fountain',
    name: 'Dry Fountain',
    tags: ['water', 'structure'],
    steps: 2,
    cost: { time: 2, power: 1, money: 2 },
    emitsLight: true,
    glyph: '✶',
  },
  'dead-tree': {
    id: 'dead-tree',
    name: 'Dead Tree',
    tags: ['greenery'],
    steps: 1,
    cost: { time: 1, money: 1 },
    glyph: 'Ψ',
  },
};

export const ALL_TILE_TYPES = Object.keys(TILES) as TileType[];
