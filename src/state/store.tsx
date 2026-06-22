import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ApplyResult, GameEvent, RewardOffer, RunState } from '../game/types';
import { applyTool, passTime, finishDistrict } from '../game/engine';
import { startRun, nextDistrict, generateRewards, lumensForRun } from '../game/run';
import { applyReward } from '../game/rewards';
import { restorationPct } from '../game/selectors';
import { CITY_NODE_MAP } from '../content/city';
import { UNLOCKS } from '../content/unlocks';
import { DEFAULT_LOADOUT_ID } from '../content/loadouts';
import { loadMeta, saveMeta, clearSave } from '../meta/persistence';
import { defaultMeta, recomputeCity, restoreNode, type MetaState } from '../meta/meta';
import { gameBus } from './eventBus';
import { audio } from '../audio/AudioEngine';

export type Screen =
  | 'menu'
  | 'city'
  | 'run'
  | 'reward'
  | 'summary'
  | 'unlocks'
  | 'settings'
  | 'howto';

export interface RunSummary {
  lumens: number;
  won: boolean;
  pct: number;
  districtsWon: number;
  totalDistricts: number;
}

export interface AppState {
  screen: Screen;
  meta: MetaState;
  run: RunState | null;
  offers: RewardOffer[] | null;
  selectedTool: string | null;
  hoveredTile: number | null;
  pendingNodeId: string | null;
  summary: RunSummary | null;
  paused: boolean;
  tutorialStep: number | null;
}

export interface GameActions {
  startGameRun: (nodeId: string | null, loadoutId: string) => void;
  quickPlay: () => void;
  selectTool: (id: string | null) => void;
  hoverTile: (idx: number | null) => void;
  play: (toolId: string, origin: number) => void;
  doPassTime: () => void;
  doFinish: () => void;
  chooseReward: (offer: RewardOffer) => void;
  leaveSummary: () => void;
  buyUnlock: (id: string) => boolean;
  setSettings: (patch: Partial<MetaState['settings']>) => void;
  navigate: (screen: Screen) => void;
  setPaused: (p: boolean) => void;
  abandonRun: () => void;
  advanceTutorial: () => void;
  skipTutorial: () => void;
  resetSave: () => void;
}

interface Ctx {
  state: AppState;
  actions: GameActions;
  runRef: React.MutableRefObject<RunState | null>;
}

const GameCtx = createContext<Ctx | null>(null);

function reactAudio(events: GameEvent[]): void {
  let sfx = 0;
  const cap = 9;
  for (const e of events) {
    if (sfx >= cap) break;
    switch (e.type) {
      case 'tileRestored':
        if (e.chainIndex === 0) {
          audio.chime(0);
          sfx++;
        }
        break;
      case 'cascadeStep':
        audio.cascadeSwell(e.step);
        sfx++;
        break;
      case 'hazardCleared':
        audio.clearHazard();
        sfx++;
        break;
      case 'machinePlaced':
        audio.place();
        sfx++;
        break;
      case 'notEnough':
      case 'invalid':
        audio.error();
        sfx++;
        break;
      case 'districtWon':
      case 'runWon':
        audio.win();
        sfx++;
        break;
      case 'districtLost':
        audio.fail();
        sfx++;
        break;
    }
  }
}

export function GameProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(() => {
    const meta = loadMeta();
    audio.setVolumes(meta.settings);
    return {
      screen: 'menu',
      meta,
      run: null,
      offers: null,
      selectedTool: null,
      hoveredTile: null,
      pendingNodeId: null,
      summary: null,
      paused: false,
      tutorialStep: null,
    };
  });

  const stateRef = useRef(state);
  stateRef.current = state;
  const runRef = useRef<RunState | null>(state.run);
  useEffect(() => {
    runRef.current = state.run;
  }, [state.run]);

  useEffect(() => gameBus.on(reactAudio), []);

  const patch = (p: Partial<AppState>) => setState((s) => ({ ...s, ...p }));

  const persist = (meta: MetaState) => {
    saveMeta(meta);
  };

  // --- routing engine results -------------------------------------------
  function route(result: ApplyResult): void {
    const run = result.state;
    gameBus.emit(result.events, { run });

    if (run.status === 'won-district') {
      const { offers, run: rolled } = generateRewards(run, new Set(stateRef.current.meta.unlocked));
      patch({ run: rolled, offers, screen: 'reward', selectedTool: null });
      return;
    }
    if (run.status === 'lost' || run.status === 'won-run') {
      finishAndSummarize(run);
      return;
    }
    // still playing — maybe advance tutorial on first restore
    const ts = stateRef.current.tutorialStep;
    if (ts === 1 && result.events.some((e) => e.type === 'tileRestored')) {
      patch({ run, tutorialStep: 2 });
      return;
    }
    patch({ run });
  }

  function finishAndSummarize(run: RunState): void {
    const lumens = lumensForRun(run);
    const won = run.status === 'won-run';
    const meta = { ...stateRef.current.meta };
    meta.lumens += lumens;
    meta.runsPlayed += 1;
    if (won) meta.runsWon += 1;
    meta.bestLumens = Math.max(meta.bestLumens, lumens);
    meta.cityProgress = { ...meta.cityProgress };
    if (won && run.nodeId) restoreNode(meta, run.nodeId, restorationPct(run.district));
    else recomputeCity(meta);
    if (!meta.tutorialDone) meta.tutorialDone = true;
    persist(meta);
    patch({
      run,
      meta,
      screen: 'summary',
      offers: null,
      tutorialStep: null,
      selectedTool: null,
      summary: {
        lumens,
        won,
        pct: restorationPct(run.district),
        districtsWon: run.stats.districtsWon,
        totalDistricts: run.totalDistricts,
      },
    });
  }

  const actions: GameActions = useMemo(() => {
    const startGameRun = (nodeId: string | null, loadoutId: string) => {
      audio.unlock();
      const meta = stateRef.current.meta;
      const node = nodeId ? CITY_NODE_MAP[nodeId] : null;
      const biomeId = node?.biomeId ?? 'old-town';
      const seed = (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0;
      const run = startRun({ seed, biomeId, loadoutId, nodeId });
      const firstTime = !meta.tutorialDone;
      patch({
        run,
        screen: 'run',
        offers: null,
        selectedTool: null,
        pendingNodeId: nodeId,
        summary: null,
        paused: false,
        tutorialStep: firstTime ? 0 : null,
      });
    };

    const quickPlay = () => {
      const meta = stateRef.current.meta;
      const avail = Object.entries(meta.cityProgress).find(([, p]) => p.status === 'available');
      const nodeId = avail?.[0] ?? 'gate';
      startGameRun(nodeId, DEFAULT_LOADOUT_ID);
    };

    const selectTool = (id: string | null) => {
      audio.unlock();
      if (id) audio.click();
      const ts = stateRef.current.tutorialStep;
      patch({ selectedTool: id, tutorialStep: ts === 0 && id ? 1 : ts });
    };

    const hoverTile = (idx: number | null) => patch({ hoveredTile: idx });

    const play = (toolId: string, origin: number) => {
      audio.unlock();
      const run = stateRef.current.run;
      if (!run) return;
      route(applyTool(run, toolId, origin));
    };

    const doPassTime = () => {
      audio.unlock();
      const run = stateRef.current.run;
      if (!run) return;
      route(passTime(run));
    };

    const doFinish = () => {
      audio.unlock();
      const run = stateRef.current.run;
      if (!run) return;
      route(finishDistrict(run));
    };

    const chooseReward = (offer: RewardOffer) => {
      audio.unlock();
      audio.coin();
      const run = stateRef.current.run;
      if (!run) return;
      const advanced = nextDistrict(applyReward(run, offer));
      patch({ run: advanced, offers: null, screen: 'run', selectedTool: null });
    };

    const leaveSummary = () => {
      audio.click();
      patch({ screen: 'city', run: null, summary: null });
    };

    const buyUnlock = (id: string): boolean => {
      const meta = stateRef.current.meta;
      const node = UNLOCKS[id];
      if (!node || meta.unlocked.includes(id)) return false;
      if (meta.lumens < node.cost) return false;
      if (!node.requires.every((r) => meta.unlocked.includes(r))) return false;
      const next = { ...meta, lumens: meta.lumens - node.cost, unlocked: [...meta.unlocked, id] };
      recomputeCity(next);
      persist(next);
      audio.coin();
      patch({ meta: next });
      return true;
    };

    const setSettings = (p: Partial<MetaState['settings']>) => {
      const meta = stateRef.current.meta;
      const next = { ...meta, settings: { ...meta.settings, ...p } };
      audio.setVolumes(next.settings);
      persist(next);
      patch({ meta: next });
    };

    const navigate = (screen: Screen) => {
      audio.unlock();
      audio.click();
      patch({ screen, paused: false });
    };

    const setPaused = (p: boolean) => patch({ paused: p });

    const abandonRun = () => {
      const run = stateRef.current.run;
      if (run) finishAndSummarize({ ...run, status: 'lost' });
      else patch({ screen: 'menu', run: null });
    };

    const advanceTutorial = () => {
      const ts = stateRef.current.tutorialStep;
      patch({ tutorialStep: ts == null ? null : ts + 1 });
    };

    const skipTutorial = () => {
      const meta = { ...stateRef.current.meta, tutorialDone: true };
      persist(meta);
      patch({ tutorialStep: null, meta });
    };

    const resetSave = () => {
      clearSave();
      const meta = defaultMeta();
      audio.setVolumes(meta.settings);
      patch({ meta, screen: 'menu', run: null, offers: null, summary: null });
    };

    return {
      startGameRun,
      quickPlay,
      selectTool,
      hoverTile,
      play,
      doPassTime,
      doFinish,
      chooseReward,
      leaveSummary,
      buyUnlock,
      setSettings,
      navigate,
      setPaused,
      abandonRun,
      advanceTutorial,
      skipTutorial,
      resetSave,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <GameCtx.Provider value={{ state, actions, runRef }}>{children}</GameCtx.Provider>;
}

export function useGame(): Ctx {
  const ctx = useContext(GameCtx);
  if (!ctx) throw new Error('useGame must be used within GameProvider');
  return ctx;
}
