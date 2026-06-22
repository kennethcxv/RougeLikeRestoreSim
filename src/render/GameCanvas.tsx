import { useEffect, useRef } from 'react';
import { useGame } from '../state/store';
import { previewTargets, isValidPlay } from '../game/engine';
import { stateOf, dayNightRatio } from '../game/selectors';
import { TILES } from '../content/tiles';
import { HAZARDS } from '../content/hazards';
import { BIOMES } from '../content/biomes';
import { TOOLS } from '../content/tools';
import { SKY_STOPS } from '../content/theme';
import { gameBus } from '../state/eventBus';
import { ParticleSystem } from './particles';
import { paletteFromBiome, drawTileGround, drawTileDetail, type TilePalette } from './tileArt';
import { approach, clamp01 } from './tween';
import { hexToRgb, sampleSky, type RGB } from './color';

interface Layout {
  css: number;
  pad: number;
  cell: number;
}

export function GameCanvas() {
  const { state, runRef, actions } = useGame();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  const particles = useRef(new ParticleSystem(800));
  const bloom = useRef<Float32Array>(new Float32Array(64));
  const glow = useRef<Float32Array>(new Float32Array(64));
  const shake = useRef(0);
  const flash = useRef(0);
  const layout = useRef<Layout>({ css: 600, pad: 24, cell: 69 });
  const moteTimer = useRef(0);
  const lastDistrict = useRef<string>('');

  // latest UI state for the loop without restarting it
  const ui = useRef({ selectedTool: state.selectedTool, hovered: state.hoveredTile, reduceMotion: state.meta.settings.reduceMotion });
  ui.current = {
    selectedTool: state.selectedTool,
    hovered: state.hoveredTile,
    reduceMotion: state.meta.settings.reduceMotion,
  };

  function tileCenter(idx: number, w: number): { x: number; y: number } {
    const { pad, cell } = layout.current;
    const tx = idx % w;
    const ty = Math.floor(idx / w);
    return { x: pad + tx * cell + cell / 2, y: pad + ty * cell + cell / 2 };
  }

  // --- juice: react to engine events -------------------------------------
  useEffect(() => {
    return gameBus.on((events, ctx) => {
      const rm = ui.current.reduceMotion;
      const w = ctx.run.district.width;
      for (const e of events) {
        if (e.type === 'tileRestored') {
          const { x, y } = tileCenter(e.idx, w);
          glow.current[e.idx] = 1;
          const tdef = TILES[e.tileType];
          const pal = currentPalette(ctx.run.biomeId);
          const col = e.chainIndex > 0 ? { r: 255, g: 200, b: 90 } : pal.accent;
          if (!rm) {
            particles.current.burst(x, y, {
              color: col,
              count: 10 + Math.min(e.chainIndex, 8) * 3,
              speed: 70 + e.chainIndex * 8,
              size: 3,
              life: 0.8,
              gravity: 0.4,
            });
            if (tdef.emitsLight) particles.current.burst(x, y, { color: { r: 255, g: 220, b: 140 }, count: 6, speed: 40, size: 2, life: 1 });
          }
        } else if (e.type === 'cascadeStep') {
          const { x, y } = tileCenter(e.idx, w);
          glow.current[e.idx] = 1;
          if (!rm) {
            particles.current.burst(x, y, { color: { r: 255, g: 210, b: 110 }, count: 14, speed: 110, size: 3.4, life: 0.9, gravity: 0.5 });
            shake.current = Math.min(10, shake.current + 0.7 + e.step * 0.25);
          }
        } else if (e.type === 'hazardCleared') {
          const { x, y } = tileCenter(e.idx, w);
          if (!rm) particles.current.burst(x, y, { color: { r: 180, g: 190, b: 170 }, count: 12, speed: 50, size: 3, life: 0.9 });
        } else if (e.type === 'machinePlaced') {
          const { x, y } = tileCenter(e.idx, w);
          if (!rm) particles.current.burst(x, y, { color: { r: 130, g: 200, b: 255 }, count: 10, speed: 60, size: 2.5, life: 0.7 });
        } else if (e.type === 'districtWon' || e.type === 'runWon') {
          flash.current = 1;
          if (!rm) {
            shake.current = Math.min(14, shake.current + 6);
            const { css } = layout.current;
            for (let i = 0; i < 60; i++) {
              particles.current.burst(Math.random() * css, Math.random() * css * 0.6, {
                color: { r: 255, g: 200 + Math.random() * 40, b: 100 + Math.random() * 80 },
                count: 1,
                speed: 120,
                size: 3,
                life: 1.6,
                gravity: 0.6,
              });
            }
          }
        } else if (e.type === 'districtLost') {
          flash.current = 0.6;
        }
      }
    });
  }, []);

  // --- resize ------------------------------------------------------------
  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const resize = () => {
      const rect = wrap.getBoundingClientRect();
      const css = Math.max(220, Math.min(rect.width, rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(css * dpr);
      canvas.height = Math.round(css * dpr);
      canvas.style.width = `${css}px`;
      canvas.style.height = `${css}px`;
      const pad = css * 0.045;
      const cell = (css - pad * 2) / 8;
      layout.current = { css, pad, cell };
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, []);

  // --- main loop ---------------------------------------------------------
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let raf = 0;
    let last = performance.now();

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const run = runRef.current;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const { css, pad, cell } = layout.current;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, css, css);

      const ratio = run ? dayNightRatio(run) : 0.2;
      const dusk = clamp01((ratio - 0.55) / 0.45);
      const sky = sampleSky(SKY_STOPS, ratio);
      const sg = ctx.createLinearGradient(0, 0, 0, css);
      sg.addColorStop(0, sky.top);
      sg.addColorStop(1, sky.bottom);
      ctx.fillStyle = sg;
      ctx.fillRect(0, 0, css, css);

      // shake
      let ox = 0;
      let oy = 0;
      if (shake.current > 0.05 && !ui.current.reduceMotion) {
        ox = (Math.random() - 0.5) * shake.current;
        oy = (Math.random() - 0.5) * shake.current;
      }
      shake.current = approach(shake.current, 0, dt, 6);
      ctx.save();
      ctx.translate(ox, oy);

      const time = now / 1000;
      if (run) {
        const d = run.district;
        const n = d.tiles.length;
        if (bloom.current.length !== n) {
          bloom.current = new Float32Array(n);
          glow.current = new Float32Array(n);
        }
        // On a new district, clear carried-over bloom/particles so a fresh,
        // fully-ruined grid blooms in from gray instead of fading out.
        if (lastDistrict.current !== d.id) {
          lastDistrict.current = d.id;
          bloom.current.fill(0);
          glow.current.fill(0);
          particles.current.clear();
          shake.current = 0;
        }
        const pal = currentPalette(run.biomeId);

        // bloom easing
        for (let i = 0; i < n; i++) {
          const t = d.tiles[i];
          const steps = TILES[t.type].steps;
          const target = stateOf(t) === 'restored' ? 1 : t.progress > 0 ? (t.progress / steps) * 0.8 : 0;
          bloom.current[i] = ui.current.reduceMotion ? target : approach(bloom.current[i], target, dt, 6);
          glow.current[i] = approach(glow.current[i], 0, dt, 3);
        }

        // ground + detail
        for (let i = 0; i < n; i++) {
          const t = d.tiles[i];
          const tx = i % d.width;
          const ty = Math.floor(i / d.width);
          const x = pad + tx * cell;
          const y = pad + ty * cell;
          const b = bloom.current[i];
          const dctx = { ctx, x, y, s: cell, bloom: b, pal, time, idx: i, dusk };
          drawTileGround(dctx);
          drawTileDetail(dctx, t.type, stateOf(t) === 'restored');

          if (t.hazard) drawHazard(ctx, x, y, cell, t.hazard, time);
        }

        // night darkening so lights pop
        if (dusk > 0.01) {
          ctx.fillStyle = `rgba(8,12,28,${dusk * 0.55})`;
          ctx.fillRect(-ox, -oy, css, css);
        }

        // lighting (additive) for restored light-emitters + glow pulses
        ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < n; i++) {
          const t = d.tiles[i];
          const b = bloom.current[i];
          const emits = TILES[t.type].emitsLight && stateOf(t) === 'restored';
          const cx = pad + (i % d.width) * cell + cell / 2;
          const cy = pad + Math.floor(i / d.width) * cell + cell / 2;
          if (emits) {
            const intensity = (0.25 + dusk * 0.75) * b;
            const r = cell * (0.7 + dusk * 0.6);
            const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
            g.addColorStop(0, `rgba(255,205,120,${0.5 * intensity})`);
            g.addColorStop(1, 'rgba(255,205,120,0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(cx, cy, r, 0, Math.PI * 2);
            ctx.fill();
          }
          if (glow.current[i] > 0.02) {
            const r = cell * 0.9;
            const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
            g.addColorStop(0, `rgba(120,255,200,${0.5 * glow.current[i]})`);
            g.addColorStop(1, 'rgba(120,255,200,0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(cx, cy, r, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.globalCompositeOperation = 'source-over';

        // machines
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = `${Math.round(cell * 0.4)}px serif`;
        for (const m of run.machines) {
          const cx = pad + (m.tileIdx % d.width) * cell + cell / 2;
          const cy = pad + Math.floor(m.tileIdx / d.width) * cell + cell * 0.28;
          ctx.fillStyle = 'rgba(10,18,28,0.55)';
          ctx.beginPath();
          ctx.arc(cx, cy, cell * 0.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillText(TOOLS[m.toolId]?.glyph ?? '⚙', cx, cy);
        }

        // hover + selection preview
        const sel = ui.current.selectedTool;
        const hov = ui.current.hovered;
        if (sel && hov != null && hov >= 0) {
          const valid = isValidPlay(run, sel, hov);
          const targets = valid ? previewTargets(run, sel, hov) : [hov];
          ctx.lineWidth = Math.max(2, cell * 0.05);
          ctx.strokeStyle = valid ? 'rgba(90,230,190,0.95)' : 'rgba(255,110,110,0.9)';
          for (const i of targets) {
            const x = pad + (i % d.width) * cell;
            const y = pad + Math.floor(i / d.width) * cell;
            ctx.strokeRect(x + 2, y + 2, cell - 4, cell - 4);
          }
          // soft fill on the hovered tile
          const hx = pad + (hov % d.width) * cell;
          const hy = pad + Math.floor(hov / d.width) * cell;
          ctx.fillStyle = valid ? 'rgba(90,230,190,0.12)' : 'rgba(255,110,110,0.12)';
          ctx.fillRect(hx + 2, hy + 2, cell - 4, cell - 4);
        }

        // ambient motes
        if (!ui.current.reduceMotion) {
          moteTimer.current -= dt;
          const restoredFrac = countRestored(run) / n;
          if (moteTimer.current <= 0) {
            moteTimer.current = 0.12;
            if (Math.random() < 0.4 + restoredFrac * 0.6) {
              particles.current.mote(Math.random() * css, css * (0.4 + Math.random() * 0.6), {
                r: 255,
                g: 230,
                b: 160,
              });
            }
          }
        }
      }

      // particles
      particles.current.update(dt);
      particles.current.draw(ctx);
      ctx.restore();

      // win/lose flash
      if (flash.current > 0.01) {
        ctx.fillStyle = `rgba(255,240,200,${flash.current * 0.35})`;
        ctx.fillRect(0, 0, css, css);
        flash.current = approach(flash.current, 0, dt, 2.2);
      }

      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  // --- pointer -----------------------------------------------------------
  function idxFromEvent(e: React.PointerEvent | React.MouseEvent): number {
    const canvas = canvasRef.current;
    const run = runRef.current;
    if (!canvas || !run) return -1;
    const rect = canvas.getBoundingClientRect();
    const { pad, cell } = layout.current;
    const x = e.clientX - rect.left - pad;
    const y = e.clientY - rect.top - pad;
    const tx = Math.floor(x / cell);
    const ty = Math.floor(y / cell);
    if (tx < 0 || ty < 0 || tx >= run.district.width || ty >= run.district.height) return -1;
    return ty * run.district.width + tx;
  }

  return (
    <div ref={wrapRef} className="canvas-wrap">
      <canvas
        ref={canvasRef}
        className="game-canvas"
        onPointerMove={(e) => {
          const i = idxFromEvent(e);
          actions.hoverTile(i >= 0 ? i : null);
        }}
        onPointerLeave={() => actions.hoverTile(null)}
        onPointerDown={(e) => {
          const i = idxFromEvent(e);
          if (i >= 0 && state.selectedTool) actions.play(state.selectedTool, i);
        }}
      />
    </div>
  );
}

const paletteCache = new Map<string, TilePalette>();
function currentPalette(biomeId: string): TilePalette {
  let p = paletteCache.get(biomeId);
  if (!p) {
    const b = BIOMES[biomeId] ?? BIOMES['old-town'];
    p = paletteFromBiome(b.palette.deadGround, b.palette.liveGround, b.palette.accent);
    paletteCache.set(biomeId, p);
  }
  return p;
}

function drawHazard(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, hazard: string, time: number) {
  const def = HAZARDS[hazard as keyof typeof HAZARDS];
  if (!def) return;
  const pulse = 0.5 + Math.sin(time * 2 + x) * 0.12;
  ctx.fillStyle = hexToRgbA(def.color, 0.28 * pulse + 0.12);
  ctx.fillRect(x + 2, y + 2, s - 4, s - 4);
  ctx.globalAlpha = 0.85;
  ctx.fillStyle = 'rgba(20,24,30,0.9)';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `${Math.round(s * 0.3)}px serif`;
  ctx.fillText(def.glyph, x + s * 0.78, y + s * 0.24);
  ctx.globalAlpha = 1;
}

function hexToRgbA(hex: string, a: number): string {
  const c: RGB = hexToRgb(hex);
  return `rgba(${c.r},${c.g},${c.b},${a})`;
}

function countRestored(run: { district: { tiles: { type: string; progress: number }[] } }): number {
  let n = 0;
  for (const t of run.district.tiles) {
    if (t.progress >= TILES[t.type as keyof typeof TILES].steps) n++;
  }
  return n;
}
