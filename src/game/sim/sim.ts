/**
 * Headless balancing sim. Auto-plays N runs with the heuristic AI and prints
 * win rate, avg restoration %, resource efficiency, and per-tool/upgrade
 * appearance among winning runs.
 *
 *   npm run sim -- --runs 300 --seed 1 --biome old-town --loadout default
 *
 * Imports only pure game/ + content/ (no DOM/Audio), so it runs under tsx/node.
 */
import { makeRng } from '../rng';
import { startRun, nextDistrict, generateRewards } from '../run';
import { applyReward } from '../rewards';
import { simulateRun, valueReward, type RunResult } from './ai';
import { ALL_UNLOCK_IDS } from '../../content/unlocks';
import { ALL_BIOMES, DEFAULT_BIOME } from '../../content/biomes';
import { TOOLS } from '../../content/tools';
import { UPGRADES } from '../../content/upgrades';
import { ALL_LOADOUT_IDS, DEFAULT_LOADOUT_ID } from '../../content/loadouts';

function parseArgs(argv: string[]) {
  const args: Record<string, string> = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const key = a.slice(2);
      const val = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[(i += 1)] : 'true';
      args[key] = val;
    }
  }
  return args;
}

function pct(n: number): string {
  return `${(n * 100).toFixed(1)}%`;
}

function bar(frac: number, width = 24): string {
  const filled = Math.round(Math.max(0, Math.min(1, frac)) * width);
  return '█'.repeat(filled) + '░'.repeat(width - filled);
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const runs = Math.max(1, parseInt(args.runs ?? '200', 10));
  const baseSeed = parseInt(args.seed ?? '1', 10);
  const biome = args.biome && ALL_BIOMES.includes(args.biome) ? args.biome : DEFAULT_BIOME;
  const loadout = args.loadout && ALL_LOADOUT_IDS.includes(args.loadout) ? args.loadout : DEFAULT_LOADOUT_ID;
  const everything = args.locked === 'true' ? new Set<string>() : new Set(ALL_UNLOCK_IDS);

  const results: RunResult[] = [];
  const winTools = new Map<string, number>();
  const winUpgrades = new Map<string, number>();
  let totalLumens = 0;

  const t0 = Date.now();
  for (let r = 0; r < runs; r++) {
    const seed = baseSeed + r * 101;
    const rng = makeRng((seed ^ 0x51ed270b) >>> 0);
    let initial = startRun({ seed, biomeId: biome, loadoutId: loadout });

    const result = simulateRun(initial, rng, {
      onWonDistrict: (run) => {
        // pick a reward, then advance to the next district
        const { offers, run: rolled } = generateRewards(run, everything);
        let bestIdx = 0;
        let bestVal = -Infinity;
        offers.forEach((o, idx) => {
          const v = valueReward(rolled, o, rng);
          if (v > bestVal) {
            bestVal = v;
            bestIdx = idx;
          }
        });
        const afterReward = applyReward(rolled, offers[bestIdx]);
        return nextDistrict(afterReward);
      },
    });

    results.push(result);
    totalLumens += result.lumens;

    if (result.won) {
      for (const id of result.tools) winTools.set(id, (winTools.get(id) ?? 0) + 1);
      for (const id of result.upgrades) winUpgrades.set(id, (winUpgrades.get(id) ?? 0) + 1);
    }
  }
  const elapsed = Date.now() - t0;

  const wins = results.filter((r) => r.won).length;
  const winRate = wins / runs;
  const avgPct = mean(results.map((r) => r.avgPct));
  const avgRestored = mean(results.map((r) => r.restored));
  const avgCascades = mean(results.map((r) => r.cascades));
  const avgBiggest = mean(results.map((r) => r.biggestCascade));
  const avgDistricts = mean(results.map((r) => r.districtsWon));
  const totalRestored = results.reduce((a, r) => a + r.restored, 0);
  const totalTime = results.reduce((a, r) => a + r.timeSpent, 0);
  const efficiency = totalRestored / Math.max(1, totalTime);

  const line = '─'.repeat(52);
  console.log('');
  console.log(`  RESTORE A DEAD CITY — sim`);
  console.log(line);
  console.log(`  runs:        ${runs}   biome: ${biome}   loadout: ${loadout}`);
  console.log(`  unlocks:     ${everything.size ? 'all' : 'none'}   (${elapsed}ms)`);
  console.log(line);
  console.log(`  win rate:        ${pct(winRate)}  ${bar(winRate)}`);
  console.log(`  avg restoration: ${pct(avgPct)}  ${bar(avgPct)}`);
  console.log(`  avg districts won: ${avgDistricts.toFixed(2)} / 4`);
  console.log(`  avg tiles restored/run: ${avgRestored.toFixed(1)}`);
  console.log(`  efficiency (restores/hour): ${efficiency.toFixed(2)}`);
  console.log(`  avg cascades/run: ${avgCascades.toFixed(1)}   biggest: ${avgBiggest.toFixed(1)}`);
  console.log(`  avg Lumens/run:  ${(totalLumens / runs).toFixed(0)}`);
  console.log(line);

  if (wins > 0) {
    console.log(`  TOOL appearance in winning runs (${wins} wins):`);
    printAppearance(winTools, wins, (id) => TOOLS[id]?.name ?? id);
    console.log(line);
    console.log(`  UPGRADE/MODIFIER appearance in winning runs:`);
    printAppearance(winUpgrades, wins, (id) => UPGRADES[id]?.name ?? id);
    console.log(line);
  } else {
    console.log('  No winning runs — try rebalancing (BALANCE in src/content/balance.ts).');
    console.log(line);
  }
  console.log('');
}

function printAppearance(map: Map<string, number>, total: number, nameOf: (id: string) => string) {
  const rows = [...map.entries()].sort((a, b) => b[1] - a[1]);
  for (const [id, count] of rows) {
    const frac = count / total;
    console.log(`    ${nameOf(id).padEnd(20)} ${pct(frac).padStart(6)} ${bar(frac, 18)}`);
  }
}

function mean(xs: number[]): number {
  return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0;
}

main();
