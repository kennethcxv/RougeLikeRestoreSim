import { useGame } from '../state/store';
import { SettingsControls } from './SettingsControls';

export function SettingsScreen() {
  const { state, actions } = useGame();
  const meta = state.meta;
  return (
    <div className="screen settings-screen">
      <header className="screen-head">
        <div>
          <h1 className="display">Settings</h1>
          <p className="dim">Runs played {meta.runsPlayed} · won {meta.runsWon} · best ✦ {meta.bestLumens}</p>
        </div>
        <div className="head-buttons">
          <button className="btn ghost" onClick={() => actions.navigate('menu')}>
            ⌂ Menu
          </button>
        </div>
      </header>

      <div className="panel settings-panel">
        <SettingsControls />
        <hr className="rule" />
        <div className="danger-zone">
          <div>
            <b>Reset all progress</b>
            <small className="dim block">Clears Lumens, unlocks, and the city map. Cannot be undone.</small>
          </div>
          <button
            className="btn danger"
            onClick={() => {
              if (confirm('Erase ALL saved progress? This cannot be undone.')) actions.resetSave();
            }}
          >
            Reset save
          </button>
        </div>
      </div>
    </div>
  );
}
