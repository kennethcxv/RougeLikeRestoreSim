import { useGame } from '../state/store';
import { restorationPct, dayNightRatio } from '../game/selectors';
import { BIOMES } from '../content/biomes';
import { RESOURCE_META, pctStr } from './format';

export function Hud() {
  const { state, actions } = useGame();
  const run = state.run;
  if (!run) return null;

  const pct = restorationPct(run.district);
  const target = run.district.targetPct;
  const won = pct >= target;
  const ratio = dayNightRatio(run);
  const biome = BIOMES[run.biomeId];

  return (
    <div className="hud">
      <div className="hud-top">
        <div className="hud-district">
          <div className="hud-biome">{biome?.name ?? 'District'}</div>
          <div className="hud-level">
            District {run.level} <span className="dim">/ {run.totalDistricts}</span>
          </div>
        </div>

        <div className="hud-resources">
          <ResourcePill kind="time" value={Math.max(0, Math.round(run.resources.time))} max={run.maxTime} />
          <ResourcePill kind="power" value={Math.round(run.resources.power)} />
          <ResourcePill kind="money" value={Math.round(run.resources.money)} />
        </div>

        <button className="icon-btn" title="Pause" onClick={() => actions.setPaused(true)}>
          ⏸
        </button>
      </div>

      <div className="hud-progress">
        <div className="daynight" title={ratio < 0.55 ? 'Daytime' : ratio < 0.85 ? 'Dusk' : 'Nightfall'}>
          <span className="daynight-icon">{ratio < 0.55 ? '☀️' : ratio < 0.85 ? '🌇' : '🌙'}</span>
        </div>
        <div className="target-bar">
          <div className="target-fill" style={{ width: pctStr(Math.min(1, pct)), background: won ? 'var(--success)' : 'linear-gradient(90deg,var(--teal),var(--green))' }} />
          <div className="target-marker" style={{ left: pctStr(target) }} title={`Target ${pctStr(target)}`} />
          <div className="target-label">
            {pctStr(pct)} <span className="dim">restored · target {pctStr(target)}</span>
          </div>
        </div>
        {run.momentum > 0 && <div className="momentum" title="Momentum">🔥 ×{(1 + run.momentum).toFixed(1)}</div>}
      </div>

      <div className="hud-actions">
        <button className="btn ghost" onClick={() => actions.doPassTime()} title="Let an hour pass; machines act">
          ⏭ Pass Hour
        </button>
        <button className={`btn ${won ? 'primary glow' : 'disabled'}`} disabled={!won} onClick={() => actions.doFinish()}>
          ✓ Finish District
        </button>
      </div>
    </div>
  );
}

function ResourcePill({ kind, value, max }: { kind: 'time' | 'power' | 'money'; value: number; max?: number }) {
  const meta = RESOURCE_META[kind];
  return (
    <div className="res-pill" style={{ ['--res' as string]: meta.color }}>
      <span className="res-icon">{meta.icon}</span>
      <span className="res-val">{value}</span>
      {max != null && <span className="res-max">/{max}</span>}
    </div>
  );
}
