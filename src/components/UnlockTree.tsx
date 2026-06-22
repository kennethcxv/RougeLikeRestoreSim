import { useGame } from '../state/store';
import { UNLOCKS } from '../content/unlocks';

const CATEGORY_TAG: Record<string, string> = { tool: 'Tool', biome: 'Biome', loadout: 'Loadout' };

export function UnlockTree() {
  const { state, actions } = useGame();
  const meta = state.meta;
  const nodes = Object.values(UNLOCKS);
  const tiers = Array.from(new Set(nodes.map((n) => n.tier))).sort((a, b) => a - b);

  return (
    <div className="screen unlock-screen">
      <header className="screen-head">
        <div>
          <h1 className="display">Unlock Tree</h1>
          <p className="dim">Spend Lumens to permanently expand your toolkit. You have ✦ {meta.lumens}.</p>
        </div>
        <div className="head-buttons">
          <button className="btn ghost" onClick={() => actions.navigate('city')}>
            ← City
          </button>
        </div>
      </header>

      <div className="unlock-tiers">
        {tiers.map((tier) => (
          <div className="unlock-tier" key={tier}>
            <div className="tier-label">Tier {tier}</div>
            <div className="tier-cards">
              {nodes
                .filter((n) => n.tier === tier)
                .map((n) => {
                  const owned = meta.unlocked.includes(n.id);
                  const reqsMet = n.requires.every((r) => meta.unlocked.includes(r));
                  const canBuy = !owned && reqsMet && meta.lumens >= n.cost;
                  const status = owned ? 'owned' : !reqsMet ? 'locked' : canBuy ? 'buyable' : 'pricey';
                  return (
                    <div className={`unlock-card ${status}`} key={n.id}>
                      <div className="unlock-top">
                        <span className="unlock-glyph">{n.glyph}</span>
                        <span className="unlock-tag">{CATEGORY_TAG[n.category]}</span>
                      </div>
                      <h3>{n.name}</h3>
                      <p className="dim">{n.blurb}</p>
                      {n.requires.length > 0 && !reqsMet && (
                        <div className="unlock-req">
                          Requires: {n.requires.map((r) => UNLOCKS[r]?.name ?? r).join(', ')}
                        </div>
                      )}
                      {owned ? (
                        <div className="unlock-owned">✓ Unlocked</div>
                      ) : (
                        <button
                          className={`btn ${canBuy ? 'primary' : 'disabled'} small`}
                          disabled={!canBuy}
                          onClick={() => actions.buyUnlock(n.id)}
                        >
                          ✦ {n.cost}
                        </button>
                      )}
                    </div>
                  );
                })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
