# Restore a Dead City: District Runs

A juicy single-player **roguelike about bringing a dead city back to life**, one
8×8 district at a time. The world starts ashen, gray and silent — and **blooms
into saturated colour and warm light** as you restore it. Built with TypeScript +
React + Vite. All art is procedural (CSS / SVG / Canvas) and all audio is
synthesized live with the Web Audio API — **no external image or sound assets.**

> Art direction: **Solarpunk Dawn** — ashen concrete → lush teal & green with
> golden sunrise/streetlight light. Clock model: **action-budget / turn-based**
> (every action spends *Hours*; the sky darkens toward nightfall).

---

## Quick start

```bash
npm install
npm run dev        # play at http://localhost:5173
```

Other scripts:

```bash
npm run build      # typecheck + production build to dist/
npm run preview    # preview the production build
npm test           # run the Vitest suite (logic + UI smoke + integration)
npm run sim        # headless balancing sim (auto-plays runs, prints stats)
```

### The balancing sim

`npm run sim` auto-plays many seeded runs with a heuristic AI and prints win
rate, average restoration %, resource efficiency, and per-tool / per-upgrade
appearance among winning runs.

```bash
npm run sim                              # 200 runs, default loadout/biome
npm run sim -- --runs 500 --seed 7
npm run sim -- --biome river-park --loadout greenkeeper
npm run sim -- --locked                 # only starter content (no unlocks)
```

---

## How to play

- Each **district** is an 8×8 grid of ruined tiles. Pick a **tool** from the
  palette, then click tiles to restore them — watch the colour bloom in.
- You spend three resources: **Hours** (⏳, the main clock — the sky darkens as
  they run out), **Power** (⚡, for lights, drones & machines) and **Money** (🪙,
  for premium tools). Power & money carry between districts; Hours reset each day.
- **Hazards** (toxic fog, unstable ground, flooding, thorns, dead zones) block a
  tile until cleared with the matching tool.
- Place **drones** and **generators** on the grid — they restore tiles or produce
  resources every hour that passes (use **Pass Hour** to let them work).
- Restoring next to restored tiles can trigger **cascades** that chain across the
  board, escalating the particles, screen shake and audio swell.
- Reach the **target restoration %** before nightfall, press **Finish District**,
  and choose **1 of 3 rewards**. Lose, and the run ends — but you still bank
  **Lumens**.

### Meta-progression

- Earn **Lumens** to permanently unlock tools, biomes and starting crews in the
  **Unlock Tree**.
- The persistent **City Map** lights back up as you complete runs — the long-term
  hook and the shareable before/after.
- Everything (Lumens, unlocks, city progress, settings) is saved to
  `localStorage` and survives reloads.

### Content

~24 tools/machines/drones · 26 upgrades & district modifiers · 8 tile types ·
5 hazards · 3 biomes. Upgrades are designed to **interact** into deep restoration
builds, including several intentional "broken" engines you can assemble through
reward picks:

- **Infinite Cascade** — Cascade Catalyst + Chain Reaction + Civic Pride
- **Perpetual Power** — Solar Array + Photosynthesis + Solar Overcharge
- **Time Loop** — Hourglass Co-op + Compounding + Momentum + Golden Hour
- **Money Printer** — Crowdfund Kiosk + Boomtown + Civic Investment

---

## Architecture

Pure, deterministic game logic is kept strictly separate from rendering so the
exact same code runs in the browser **and** in the headless sim.

```
src/
  game/        Pure logic — NO React/DOM/Audio imports (sim-safe, fully tested)
    rng.ts        seeded mulberry32 RNG + string hashing
    types.ts      the whole data model
    engine.ts     applyTool / passTime / finishDistrict, machines, resolution
    combo.ts      cascade eligibility
    district.ts   seeded 8×8 generation
    mods.ts       folds upgrades/modifiers into a Mods accumulator
    rewards.ts    reward rolls + apply
    run.ts        run lifecycle, reward pools, Lumens scoring
    selectors.ts  restoration %, day/night, derived values
    sim/          heuristic AI + headless sim (npm run sim)
  content/     ALL data/tuning/theme — re-balance or re-skin from one place
  render/      Canvas: tile art, particles, lighting, day/night, snapshots
  audio/       Web Audio synthesis: SFX + generative ambient music
  meta/        MetaState + versioned localStorage persistence
  state/       React store (context) + event bus (the "juice bridge")
  components/  React UI: menus, HUD, city map, rewards, summary, tutorial…
  test/        Vitest: rng, engine, cascade, rewards, district, UI, integration
```

The engine returns `{ state, events }`; the event bus delivers those `GameEvent`s
to the canvas (particles / bloom / shake) and audio (chimes / swells) so the
visuals and sound stay decoupled from React.

### Accessibility

Settings include independent **master / music / SFX** volume and a **Reduce
Motion** toggle that disables screen shake and particles (keeping the colour
transitions) — honoured in both the canvas and CSS.

---

## Tech

TypeScript · React 18 · Vite 5 · Vitest · Web Audio API · Canvas 2D.
Typography: **Fraunces** (display) + **Outfit** (UI) via Google Fonts, with
system-font fallbacks. No game engine, no asset files.
