import type { Targeting } from './types';

export const idx = (x: number, y: number, w: number): number => y * w + x;
export const coord = (i: number, w: number): { x: number; y: number } => ({ x: i % w, y: Math.floor(i / w) });
export const inBounds = (x: number, y: number, w: number, h: number): boolean =>
  x >= 0 && y >= 0 && x < w && y < h;

/** Orthogonal (4-way) neighbours. */
export function neighbors4(i: number, w: number, h: number): number[] {
  const { x, y } = coord(i, w);
  const out: number[] = [];
  if (inBounds(x - 1, y, w, h)) out.push(idx(x - 1, y, w));
  if (inBounds(x + 1, y, w, h)) out.push(idx(x + 1, y, w));
  if (inBounds(x, y - 1, w, h)) out.push(idx(x, y - 1, w));
  if (inBounds(x, y + 1, w, h)) out.push(idx(x, y + 1, w));
  return out;
}

/** Diagonal + orthogonal (8-way) neighbours. */
export function neighbors8(i: number, w: number, h: number): number[] {
  const { x, y } = coord(i, w);
  const out: number[] = [];
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (dx === 0 && dy === 0) continue;
      if (inBounds(x + dx, y + dy, w, h)) out.push(idx(x + dx, y + dy, w));
    }
  }
  return out;
}

/** Chebyshev-radius square around `i`, including `i`. */
export function withinRadius(i: number, radius: number, w: number, h: number): number[] {
  const { x, y } = coord(i, w);
  const out: number[] = [];
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      if (inBounds(x + dx, y + dy, w, h)) out.push(idx(x + dx, y + dy, w));
    }
  }
  return out;
}

/** Tiles affected by a tool with the given targeting, fired at `origin`. */
export function shapeTiles(targeting: Targeting, origin: number, w: number, h: number): number[] {
  const { x, y } = coord(origin, w);
  switch (targeting) {
    case 'tile':
      return [origin];
    case 'plus':
      return [origin, ...neighbors4(origin, w, h)];
    case 'radius1':
      return withinRadius(origin, 1, w, h);
    case 'radius2':
      return withinRadius(origin, 2, w, h);
    case 'row': {
      const out: number[] = [];
      for (let xx = 0; xx < w; xx++) out.push(idx(xx, y, w));
      return out;
    }
    case 'col': {
      const out: number[] = [];
      for (let yy = 0; yy < h; yy++) out.push(idx(x, yy, w));
      return out;
    }
    case 'global':
      return [];
  }
}
