import { useGame } from '../state/store';
import { RARITY_COLOR } from '../content';
import { costChips } from './format';
import { TOOLS } from '../content/tools';

const KIND_TAG: Record<string, string> = {
  tool: 'New Tool',
  upgrade: 'Upgrade',
  modifier: 'Modifier',
  resource: 'Supplies',
};

export function RewardScreen() {
  const { state, actions } = useGame();
  const offers = state.offers;
  const run = state.run;
  if (!offers || !run) return null;

  return (
    <div className="screen reward-screen">
      <div className="reward-head">
        <div className="reward-eyebrow">District {run.level} restored ✦</div>
        <h1 className="display">Choose your reward</h1>
        <p className="dim">Build toward a powerful restoration engine — some combinations break the game wide open.</p>
      </div>
      <div className="reward-cards">
        {offers.map((o, i) => {
          const color = RARITY_COLOR[o.rarity];
          const tool = o.kind === 'tool' && o.id ? TOOLS[o.id] : null;
          return (
            <button
              key={i}
              className="reward-card"
              style={{ ['--rarity' as string]: color }}
              onClick={() => actions.chooseReward(o)}
            >
              <div className="reward-rarity" style={{ color }}>
                {o.rarity}
              </div>
              <div className="reward-glyph">{o.glyph || '🎁'}</div>
              <div className="reward-tag">{KIND_TAG[o.kind] ?? o.kind}</div>
              <h3 className="reward-title">{o.title}</h3>
              <p className="reward-blurb">{o.blurb}</p>
              {tool && (
                <div className="reward-cost">
                  {costChips(tool.cost).map((c) => (
                    <span className="chip" key={c.key} style={{ ['--c' as string]: c.color }}>
                      {c.icon}
                      {c.val}
                    </span>
                  ))}
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
