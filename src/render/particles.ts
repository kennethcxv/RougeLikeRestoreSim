import type { RGB } from './color';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  size: number;
  c: RGB;
  grav: number;
  drag: number;
  glow: boolean;
}

export interface BurstOptions {
  count?: number;
  color: RGB;
  speed?: number;
  size?: number;
  life?: number;
  gravity?: number;
  drag?: number;
  spread?: number; // direction spread in radians (default full circle)
  dir?: number; // base direction
  glow?: boolean;
}

/** A small pooled particle system. Caps total particles for steady perf. */
export class ParticleSystem {
  private ps: Particle[] = [];
  private cap: number;

  constructor(cap = 700) {
    this.cap = cap;
  }

  get count(): number {
    return this.ps.length;
  }

  clear(): void {
    this.ps.length = 0;
  }

  burst(x: number, y: number, o: BurstOptions): void {
    const count = o.count ?? 12;
    const speed = o.speed ?? 60;
    const size = o.size ?? 3;
    const life = o.life ?? 0.8;
    const spread = o.spread ?? Math.PI * 2;
    const base = o.dir ?? 0;
    for (let i = 0; i < count; i++) {
      if (this.ps.length >= this.cap) break;
      const ang = base + (Math.random() - 0.5) * spread + (spread >= Math.PI * 2 ? Math.random() * Math.PI * 2 : 0);
      const sp = speed * (0.4 + Math.random() * 0.8);
      const l = life * (0.7 + Math.random() * 0.6);
      this.ps.push({
        x,
        y,
        vx: Math.cos(ang) * sp,
        vy: Math.sin(ang) * sp,
        life: l,
        max: l,
        size: size * (0.6 + Math.random() * 0.8),
        c: o.color,
        grav: o.gravity ?? 0,
        drag: o.drag ?? 1.6,
        glow: o.glow ?? true,
      });
    }
  }

  /** A slow drifting ambient mote (light particle). */
  mote(x: number, y: number, color: RGB): void {
    if (this.ps.length >= this.cap) return;
    const l = 3 + Math.random() * 3;
    this.ps.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 8,
      vy: -6 - Math.random() * 10,
      life: l,
      max: l,
      size: 1.2 + Math.random() * 1.8,
      c: color,
      grav: -2,
      drag: 0.2,
      glow: true,
    });
  }

  update(dt: number): void {
    const ps = this.ps;
    for (let i = ps.length - 1; i >= 0; i--) {
      const p = ps[i];
      p.life -= dt;
      if (p.life <= 0) {
        ps[i] = ps[ps.length - 1];
        ps.pop();
        continue;
      }
      p.vx -= p.vx * p.drag * dt;
      p.vy -= p.vy * p.drag * dt;
      p.vy += p.grav * dt * 60;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }

  draw(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    for (const p of this.ps) {
      const t = p.life / p.max;
      const a = Math.min(1, t * 1.4);
      if (p.glow) ctx.globalCompositeOperation = 'lighter';
      else ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = `rgba(${Math.round(p.c.r)},${Math.round(p.c.g)},${Math.round(p.c.b)},${a})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.4 + t * 0.8), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
