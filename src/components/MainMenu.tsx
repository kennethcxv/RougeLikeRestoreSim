import { useGame } from '../state/store';
import { cityFraction } from '../meta/meta';
import { pctStr } from './format';

export function MainMenu() {
  const { state, actions } = useGame();
  const meta = state.meta;
  const restored = cityFraction(meta);
  const started = meta.runsPlayed > 0 || meta.lumens > 0 || restored > 0;

  return (
    <div className="screen menu-screen">
      <div className="menu-bg" aria-hidden>
        <div className="bg-sun" />
        <div className="bg-skyline" />
        {Array.from({ length: 18 }).map((_, i) => (
          <span key={i} className="bg-mote" style={{ ['--i' as string]: i }} />
        ))}
      </div>

      <div className="menu-content">
        <div className="menu-title">
          <div className="title-kicker">a roguelike restoration</div>
          <h1 className="display game-title">
            Restore a <span className="accent">Dead City</span>
          </h1>
          <div className="title-sub">District Runs</div>
          <p className="tagline">Bring the gray back to life, one tile at a time.</p>
        </div>

        <div className="menu-buttons">
          <button className="btn primary lg" onClick={() => actions.navigate('city')}>
            ▶ {started ? 'Continue' : 'Play'}
          </button>
          <button className="btn lg" onClick={() => actions.quickPlay()}>
            ⚡ Quick Expedition
          </button>
          <div className="menu-row">
            <button className="btn ghost" onClick={() => actions.navigate('unlocks')}>
              ✦ Unlocks
            </button>
            <button className="btn ghost" onClick={() => actions.navigate('howto')}>
              📖 How to Play
            </button>
            <button className="btn ghost" onClick={() => actions.navigate('settings')}>
              ⚙ Settings
            </button>
          </div>
        </div>

        {started && (
          <div className="menu-stats">
            <span>City restored {pctStr(restored)}</span>
            <span>·</span>
            <span>✦ {meta.lumens} Lumens</span>
            <span>·</span>
            <span>{meta.runsWon} runs won</span>
          </div>
        )}
      </div>

      <div className="menu-footer dim">Synthesized audio &amp; procedural art · made with the Web Audio API and Canvas</div>
    </div>
  );
}
