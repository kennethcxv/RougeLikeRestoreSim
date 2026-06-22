import { useGame } from '../state/store';
import { DistrictThumb } from './DistrictThumb';
import { CITY_NODE_MAP } from '../content/city';
import { pctStr } from './format';

export function RunSummary() {
  const { state, actions } = useGame();
  const run = state.run;
  const summary = state.summary;
  if (!run || !summary) return null;

  const node = run.nodeId ? CITY_NODE_MAP[run.nodeId] : null;
  const won = summary.won;

  return (
    <div className="screen summary-screen">
      <div className={`summary-banner ${won ? 'win' : 'lose'}`}>
        <div className="summary-eyebrow">{node ? node.name : 'Expedition'}</div>
        <h1 className="display">{won ? 'District Reborn' : 'Nightfall'}</h1>
        <p className="dim">
          {won
            ? 'You held back the dark and brought this corner of the city back to life.'
            : 'Night fell before the work was done — but every restored tile counts.'}
        </p>
      </div>

      <div className="beforeafter">
        <figure>
          <DistrictThumb district={run.district} biomeId={run.biomeId} mode="before" size={300} />
          <figcaption>Before</figcaption>
        </figure>
        <div className="ba-arrow">→</div>
        <figure>
          <DistrictThumb district={run.district} biomeId={run.biomeId} mode="after" size={300} />
          <figcaption>After</figcaption>
        </figure>
      </div>

      <div className="summary-stats">
        <Stat label="Lumens earned" value={`✦ ${summary.lumens}`} highlight />
        <Stat label="Districts won" value={`${summary.districtsWon} / ${summary.totalDistricts}`} />
        <Stat label="Final restoration" value={pctStr(summary.pct)} />
        <Stat label="Tiles restored" value={`${run.stats.restored}`} />
        <Stat label="Biggest cascade" value={`×${run.stats.biggestCascade}`} />
        <Stat label="Hazards cleared" value={`${run.stats.hazardsCleared}`} />
      </div>

      <div className="summary-actions">
        <button className="btn primary lg" onClick={() => actions.leaveSummary()}>
          Continue to City Map →
        </button>
      </div>
    </div>
  );
}

function Stat({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className={`stat ${highlight ? 'hl' : ''}`}>
      <div className="stat-value">{value}</div>
      <div className="stat-label">{label}</div>
    </div>
  );
}
