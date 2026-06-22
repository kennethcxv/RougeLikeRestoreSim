import { useState } from 'react';
import { useGame } from '../state/store';
import { CITY_NODES, CITY_EDGES, CITY_NODE_MAP } from '../content/city';
import { BIOMES } from '../content/biomes';
import { LOADOUTS, ALL_LOADOUT_IDS } from '../content/loadouts';
import { cityFraction, biomeUnlocked } from '../meta/meta';
import { pctStr } from './format';

export function CityMap() {
  const { state, actions } = useGame();
  const meta = state.meta;
  const [selected, setSelected] = useState<string | null>(null);
  const [loadoutId, setLoadoutId] = useState('default');

  const node = selected ? CITY_NODE_MAP[selected] : null;
  const nodeProg = selected ? meta.cityProgress[selected] : null;
  const unlockedLoadouts = ALL_LOADOUT_IDS.filter((id) => {
    const l = LOADOUTS[id];
    return !l.unlock || meta.unlocked.includes(l.unlock);
  });

  return (
    <div className="screen city-screen">
      <header className="screen-head">
        <div>
          <h1 className="display">The City</h1>
          <p className="dim">{pctStr(cityFraction(meta))} restored · ✦ {meta.lumens} Lumens</p>
        </div>
        <div className="head-buttons">
          <button className="btn ghost" onClick={() => actions.navigate('unlocks')}>
            ✦ Unlocks
          </button>
          <button className="btn ghost" onClick={() => actions.navigate('settings')}>
            ⚙ Settings
          </button>
          <button className="btn ghost" onClick={() => actions.navigate('menu')}>
            ⌂ Menu
          </button>
        </div>
      </header>

      <div className="city-body">
        <div className="city-map-wrap">
          <svg viewBox="0 0 100 64" className="city-svg" preserveAspectRatio="xMidYMid meet">
            {CITY_EDGES.map(([a, b], i) => {
              const na = CITY_NODE_MAP[a];
              const nb = CITY_NODE_MAP[b];
              const done = meta.cityProgress[a]?.status === 'restored' && meta.cityProgress[b]?.status === 'restored';
              return (
                <line
                  key={i}
                  x1={na.x * 100}
                  y1={na.y * 64}
                  x2={nb.x * 100}
                  y2={nb.y * 64}
                  className={`city-edge ${done ? 'done' : ''}`}
                />
              );
            })}
            {CITY_NODES.map((n) => {
              const p = meta.cityProgress[n.id];
              const status = p?.status ?? 'locked';
              const isSel = selected === n.id;
              const selectable = status !== 'locked';
              return (
                <g
                  key={n.id}
                  className={`city-node ${status} ${isSel ? 'sel' : ''} ${selectable ? 'pick' : ''}`}
                  transform={`translate(${n.x * 100}, ${n.y * 64})`}
                  onClick={() => selectable && (setSelected(n.id), undefined)}
                >
                  <circle className="node-halo" r={4.6} />
                  <circle className="node-dot" r={2.8} />
                  <text className="node-icon" y={1} textAnchor="middle">
                    {status === 'restored' ? '🏙' : status === 'available' ? '◆' : '🔒'}
                  </text>
                  <text className="node-label" y={6.6} textAnchor="middle">
                    {n.name}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        <aside className="city-panel">
          {!node && <div className="panel-empty dim">Select a district node on the map to begin an expedition.</div>}
          {node && (
            <>
              <div className="panel-eyebrow">{BIOMES[node.biomeId]?.name}</div>
              <h2>{node.name}</h2>
              <p className="dim">{BIOMES[node.biomeId]?.blurb}</p>
              <div className="panel-meta">
                <span>Tier {node.tier}</span>
                <span>·</span>
                <span className={`status-${nodeProg?.status}`}>{nodeProg?.status}</span>
                {nodeProg && nodeProg.bestPct > 0 && <span>· best {pctStr(nodeProg.bestPct)}</span>}
              </div>

              {!biomeUnlocked(meta, node.biomeId) ? (
                <div className="panel-locked">
                  Unlock the <b>{BIOMES[node.biomeId]?.name}</b> biome in the Unlock Tree to play here.
                </div>
              ) : (
                <>
                  <div className="loadout-pick">
                    <div className="loadout-label">Choose a starting crew</div>
                    {unlockedLoadouts.map((id) => {
                      const l = LOADOUTS[id];
                      return (
                        <button
                          key={id}
                          className={`loadout-card ${loadoutId === id ? 'sel' : ''}`}
                          onClick={() => setLoadoutId(id)}
                        >
                          <span className="loadout-glyph">{l.glyph}</span>
                          <span className="loadout-info">
                            <b>{l.name}</b>
                            <small className="dim">{l.blurb}</small>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <button className="btn primary lg full" onClick={() => actions.startGameRun(node.id, loadoutId)}>
                    ▶ Begin Expedition
                  </button>
                </>
              )}
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
