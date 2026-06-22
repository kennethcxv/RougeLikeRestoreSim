import { useGame } from '../state/store';
import { TOOLS } from '../content/tools';
import { affordable } from '../game/engine';
import { costChips } from './format';

const KIND_LABEL: Record<string, string> = {
  single: 'Restore',
  area: 'Area',
  clear: 'Clear hazard',
  drone: 'Drone · place',
  generator: 'Generator · place',
  utility: 'Utility',
};

export function ToolPalette() {
  const { state, actions } = useGame();
  const run = state.run;
  if (!run) return null;

  return (
    <div className="palette">
      {run.tools.map((id) => {
        const t = TOOLS[id];
        if (!t) return null;
        const can = affordable(run, id);
        const selected = state.selectedTool === id;
        return (
          <button
            key={id}
            className={`tool-card ${selected ? 'selected' : ''} ${can ? '' : 'cant'}`}
            onClick={() => actions.selectTool(selected ? null : id)}
            title={t.blurb}
          >
            <div className="tool-top">
              <span className="tool-glyph">{t.glyph}</span>
              <span className="tool-name">{t.name}</span>
            </div>
            <div className="tool-kind">{KIND_LABEL[t.kind] ?? t.kind}</div>
            <div className="tool-cost">
              {costChips(t.cost).length === 0 ? (
                <span className="chip free">free</span>
              ) : (
                costChips(t.cost).map((c) => (
                  <span className="chip" key={c.key} style={{ ['--c' as string]: c.color }}>
                    {c.icon}
                    {c.val}
                  </span>
                ))
              )}
            </div>
          </button>
        );
      })}
    </div>
  );
}
