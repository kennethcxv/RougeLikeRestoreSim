import type { District } from '../game/types';
import { TILES } from '../content/tiles';
import { BIOMES } from '../content/biomes';
import { stateOf } from '../game/selectors';
import { drawTileDetail, drawTileGround, paletteFromBiome } from './tileArt';

/**
 * Draw a whole district into a square canvas context — used for the run-summary
 * before/after panels (and the city-map thumbnails).
 */
export function drawDistrict(
  ctx: CanvasRenderingContext2D,
  district: District,
  biomeId: string,
  size: number,
  mode: 'before' | 'after',
): void {
  const b = BIOMES[biomeId] ?? BIOMES['old-town'];
  const pal = paletteFromBiome(b.palette.deadGround, b.palette.liveGround, b.palette.accent);
  const pad = size * 0.04;
  const cell = (size - pad * 2) / district.width;

  // sky
  const g = ctx.createLinearGradient(0, 0, 0, size);
  if (mode === 'before') {
    g.addColorStop(0, '#3a3f45');
    g.addColorStop(1, '#54585f');
  } else {
    g.addColorStop(0, '#2a5a73');
    g.addColorStop(1, b.palette.skyDawn);
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < district.tiles.length; i++) {
    const t = district.tiles[i];
    const x = pad + (i % district.width) * cell;
    const y = pad + Math.floor(i / district.width) * cell;
    const steps = TILES[t.type].steps;
    const bloom = mode === 'before' ? 0 : stateOf(t) === 'restored' ? 1 : t.progress > 0 ? (t.progress / steps) * 0.8 : 0;
    const dctx = { ctx, x, y, s: cell, bloom, pal, time: 0, idx: i, dusk: mode === 'after' ? 0.35 : 0 };
    drawTileGround(dctx);
    drawTileDetail(dctx, t.type, bloom >= 1);
  }

  if (mode === 'after') {
    // lighting pass
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < district.tiles.length; i++) {
      const t = district.tiles[i];
      if (!TILES[t.type].emitsLight || stateOf(t) !== 'restored') continue;
      const cx = pad + (i % district.width) * cell + cell / 2;
      const cy = pad + Math.floor(i / district.width) * cell + cell / 2;
      const r = cell * 0.9;
      const rg = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      rg.addColorStop(0, 'rgba(255,205,120,0.45)');
      rg.addColorStop(1, 'rgba(255,205,120,0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
  }
}
