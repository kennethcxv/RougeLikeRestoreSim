import type { TileType } from '../game/types';
import { brighten, hexToRgb, lerpRgb, rgbStr, type RGB } from './color';

export interface TilePalette {
  dead: RGB;
  live: RGB;
  accent: RGB;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

/** Deterministic per-tile jitter so tiles vary without looking random. */
function rand(idx: number, salt: number): number {
  let h = (idx * 374761393 + salt * 668265263) >>> 0;
  h = (h ^ (h >>> 13)) >>> 0;
  h = Math.imul(h, 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export interface DrawCtx {
  ctx: CanvasRenderingContext2D;
  x: number;
  y: number;
  s: number;
  bloom: number; // 0..1 restoration animation
  pal: TilePalette;
  time: number;
  idx: number;
  dusk: number; // 0..1
}

export function drawTileGround(d: DrawCtx): void {
  const { ctx, x, y, s, bloom, pal } = d;
  const ground = lerpRgb(pal.dead, pal.live, bloom);
  const top = brighten(ground, 0.08);
  const grad = ctx.createLinearGradient(x, y, x, y + s);
  grad.addColorStop(0, rgbStr(top));
  grad.addColorStop(1, rgbStr(ground));
  ctx.fillStyle = grad;
  roundRect(ctx, x + 1, y + 1, s - 2, s - 2, s * 0.14);
  ctx.fill();

  // subtle inner border
  ctx.strokeStyle = `rgba(255,255,255,${0.05 + bloom * 0.08})`;
  ctx.lineWidth = 1;
  ctx.stroke();
}

export function drawTileDetail(d: DrawCtx, type: TileType, restored: boolean): void {
  switch (type) {
    case 'rubble':
    case 'debris':
      return drawDebris(d, restored);
    case 'cracked-road':
      return drawRoad(d, restored);
    case 'dark-streetlight':
      return drawStreetlight(d, restored);
    case 'broken-building':
      return drawBuilding(d, restored);
    case 'dead-soil':
      return drawSoil(d, restored);
    case 'dry-fountain':
      return drawFountain(d, restored);
    case 'dead-tree':
      return drawTree(d, restored);
  }
}

function drawDebris(d: DrawCtx, restored: boolean) {
  const { ctx, x, y, s, bloom, idx, pal } = d;
  const cx = x + s / 2;
  const cy = y + s / 2;
  // rubble rocks fade OUT as it restores
  const rubbleA = (1 - bloom) * 0.9;
  ctx.fillStyle = `rgba(70,74,84,${rubbleA})`;
  for (let i = 0; i < 5; i++) {
    const rx = x + s * (0.2 + rand(idx, i) * 0.6);
    const ry = y + s * (0.3 + rand(idx, i + 9) * 0.55);
    const r = s * (0.05 + rand(idx, i + 3) * 0.06);
    ctx.beginPath();
    ctx.arc(rx, ry, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // restored: a little tuft of grass
  if (bloom > 0.4) {
    const a = (bloom - 0.4) / 0.6;
    ctx.strokeStyle = rgbStr(pal.accent, a);
    ctx.lineWidth = Math.max(1, s * 0.03);
    for (let i = 0; i < 3; i++) {
      const gx = cx + (i - 1) * s * 0.12;
      ctx.beginPath();
      ctx.moveTo(gx, cy + s * 0.18);
      ctx.quadraticCurveTo(gx + s * 0.04, cy, gx + s * 0.02, cy - s * 0.16 * a);
      ctx.stroke();
    }
  }
  void restored;
}

function drawRoad(d: DrawCtx, _restored: boolean) {
  const { ctx, x, y, s, bloom } = d;
  // smooth dark asphalt that appears as bloom rises
  const base = lerpRgb({ r: 90, g: 92, b: 98 }, { r: 54, g: 58, b: 66 }, bloom);
  ctx.fillStyle = rgbStr(base, 0.5 + bloom * 0.45);
  roundRect(ctx, x + s * 0.12, y + s * 0.12, s * 0.76, s * 0.76, s * 0.1);
  ctx.fill();
  if (bloom < 0.5) {
    // cracks
    const a = (0.5 - bloom) * 2;
    ctx.strokeStyle = `rgba(20,22,26,${a * 0.8})`;
    ctx.lineWidth = Math.max(1, s * 0.03);
    ctx.beginPath();
    ctx.moveTo(x + s * 0.2, y + s * 0.3);
    ctx.lineTo(x + s * 0.5, y + s * 0.55);
    ctx.lineTo(x + s * 0.4, y + s * 0.8);
    ctx.stroke();
  } else {
    // centre line
    const a = (bloom - 0.5) * 2;
    ctx.strokeStyle = `rgba(255,205,90,${a * 0.8})`;
    ctx.lineWidth = Math.max(1, s * 0.04);
    ctx.setLineDash([s * 0.12, s * 0.1]);
    ctx.beginPath();
    ctx.moveTo(x + s * 0.5, y + s * 0.16);
    ctx.lineTo(x + s * 0.5, y + s * 0.84);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawStreetlight(d: DrawCtx, _restored: boolean) {
  const { ctx, x, y, s, bloom, dusk } = d;
  const cx = x + s * 0.5;
  const baseY = y + s * 0.82;
  // post
  ctx.strokeStyle = rgbStr(lerpRgb({ r: 70, g: 72, b: 78 }, { r: 150, g: 130, b: 95 }, bloom));
  ctx.lineWidth = Math.max(1.5, s * 0.05);
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.lineTo(cx, y + s * 0.34);
  ctx.lineTo(cx + s * 0.16, y + s * 0.3);
  ctx.stroke();
  // lamp head
  const lampX = cx + s * 0.18;
  const lampY = y + s * 0.3;
  const lit = bloom > 0.6;
  const glow = lit ? 0.5 + dusk * 0.5 : 0;
  if (glow > 0) {
    const g = ctx.createRadialGradient(lampX, lampY, 0, lampX, lampY, s * 0.5);
    g.addColorStop(0, `rgba(255,210,120,${0.7 * glow})`);
    g.addColorStop(1, 'rgba(255,210,120,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(lampX, lampY, s * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = lit ? `rgba(255,225,150,1)` : `rgba(60,62,70,1)`;
  ctx.beginPath();
  ctx.arc(lampX, lampY, s * 0.07, 0, Math.PI * 2);
  ctx.fill();
}

function drawBuilding(d: DrawCtx, _restored: boolean) {
  const { ctx, x, y, s, bloom, idx, dusk } = d;
  const bw = s * 0.6;
  const bh = s * 0.6;
  const bx = x + (s - bw) / 2;
  const by = y + s * 0.82 - bh;
  const wall = lerpRgb({ r: 78, g: 80, b: 86 }, { r: 196, g: 150, b: 96 }, bloom);
  ctx.fillStyle = rgbStr(wall);
  ctx.fillRect(bx, by, bw, bh);
  // roof — broken (jagged) when ruined, flat when restored
  ctx.fillStyle = rgbStr(lerpRgb({ r: 60, g: 62, b: 68 }, { r: 150, g: 96, b: 70 }, bloom));
  if (bloom < 0.5) {
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + bw * 0.3, by - s * 0.08);
    ctx.lineTo(bx + bw * 0.55, by);
    ctx.lineTo(bx + bw * 0.8, by - s * 0.05);
    ctx.lineTo(bx + bw, by);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillRect(bx - s * 0.02, by - s * 0.06, bw + s * 0.04, s * 0.06);
  }
  // windows light up
  const cols = 2;
  const rows = 2;
  const lit = bloom > 0.55;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const wx = bx + bw * (0.22 + c * 0.42);
      const wy = by + bh * (0.2 + r * 0.4);
      const ww = bw * 0.22;
      const on = lit && rand(idx, r * 2 + c) > 0.25;
      const warm = 0.4 + dusk * 0.6;
      ctx.fillStyle = on ? `rgba(255,210,${120 + Math.round(40 * (1 - warm))},${0.6 + 0.4 * warm})` : 'rgba(30,32,40,0.6)';
      ctx.fillRect(wx, wy, ww, ww);
    }
  }
}

function drawSoil(d: DrawCtx, _restored: boolean) {
  const { ctx, x, y, s, bloom, idx, pal } = d;
  if (bloom > 0.2) {
    const a = (bloom - 0.2) / 0.8;
    // grass blades
    ctx.strokeStyle = rgbStr(pal.accent, a);
    ctx.lineWidth = Math.max(1, s * 0.025);
    for (let i = 0; i < 7; i++) {
      const gx = x + s * (0.2 + rand(idx, i) * 0.6);
      const gy = y + s * 0.8;
      const hgt = s * (0.18 + rand(idx, i + 5) * 0.22) * a;
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.quadraticCurveTo(gx + s * 0.03, gy - hgt * 0.6, gx + s * 0.01, gy - hgt);
      ctx.stroke();
    }
    // little flowers
    if (bloom > 0.7) {
      for (let i = 0; i < 2; i++) {
        const fx = x + s * (0.3 + rand(idx, i + 2) * 0.4);
        const fy = y + s * (0.45 + rand(idx, i + 7) * 0.2);
        ctx.fillStyle = i % 2 ? `rgba(255,200,90,${a})` : `rgba(255,140,160,${a})`;
        ctx.beginPath();
        ctx.arc(fx, fy, s * 0.04, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else {
    // cracked dry soil
    ctx.strokeStyle = 'rgba(40,38,34,0.5)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + s * 0.3, y + s * 0.4);
    ctx.lineTo(x + s * 0.6, y + s * 0.5);
    ctx.lineTo(x + s * 0.5, y + s * 0.75);
    ctx.stroke();
  }
}

function drawFountain(d: DrawCtx, _restored: boolean) {
  const { ctx, x, y, s, bloom, time } = d;
  const cx = x + s * 0.5;
  const cy = y + s * 0.56;
  // basin
  ctx.fillStyle = rgbStr(lerpRgb({ r: 80, g: 82, b: 88 }, { r: 170, g: 160, b: 140 }, bloom));
  ctx.beginPath();
  ctx.ellipse(cx, cy + s * 0.12, s * 0.3, s * 0.12, 0, 0, Math.PI * 2);
  ctx.fill();
  if (bloom > 0.5) {
    const a = (bloom - 0.5) * 2;
    // water
    ctx.fillStyle = `rgba(90,180,210,${0.6 * a})`;
    ctx.beginPath();
    ctx.ellipse(cx, cy + s * 0.12, s * 0.24, s * 0.09, 0, 0, Math.PI * 2);
    ctx.fill();
    // spout shimmer
    const sway = Math.sin(time * 3) * s * 0.02;
    ctx.strokeStyle = `rgba(180,230,255,${0.7 * a})`;
    ctx.lineWidth = Math.max(1, s * 0.03);
    ctx.beginPath();
    ctx.moveTo(cx, cy + s * 0.1);
    ctx.quadraticCurveTo(cx + sway, cy - s * 0.18, cx, cy - s * 0.26);
    ctx.stroke();
  }
}

function drawTree(d: DrawCtx, _restored: boolean) {
  const { ctx, x, y, s, bloom, pal, idx } = d;
  const cx = x + s * 0.5;
  const baseY = y + s * 0.8;
  // trunk
  ctx.strokeStyle = rgbStr(lerpRgb({ r: 70, g: 64, b: 58 }, { r: 110, g: 80, b: 55 }, bloom));
  ctx.lineWidth = Math.max(1.5, s * 0.05);
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.lineTo(cx, y + s * 0.45);
  // branches
  ctx.moveTo(cx, y + s * 0.55);
  ctx.lineTo(cx - s * 0.12, y + s * 0.42);
  ctx.moveTo(cx, y + s * 0.5);
  ctx.lineTo(cx + s * 0.12, y + s * 0.38);
  ctx.stroke();
  // canopy grows in
  if (bloom > 0.25) {
    const a = (bloom - 0.25) / 0.75;
    ctx.fillStyle = rgbStr(lerpRgb(pal.live, pal.accent, 0.4), a);
    const cr = s * 0.22 * a;
    for (let i = 0; i < 3; i++) {
      const ox = (rand(idx, i) - 0.5) * s * 0.2;
      const oy = (rand(idx, i + 4) - 0.5) * s * 0.12;
      ctx.beginPath();
      ctx.arc(cx + ox, y + s * 0.38 + oy, cr, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function paletteFromBiome(deadHex: string, liveHex: string, accentHex: string): TilePalette {
  return { dead: hexToRgb(deadHex), live: hexToRgb(liveHex), accent: hexToRgb(accentHex) };
}
