import { useGame } from '../state/store';
import { SettingsControls } from './SettingsControls';

export function PauseMenu() {
  const { actions } = useGame();
  return (
    <div className="overlay">
      <div className="panel pause-panel">
        <h2 className="display">Paused</h2>
        <SettingsControls />
        <div className="pause-buttons">
          <button className="btn primary" onClick={() => actions.setPaused(false)}>
            ▶ Resume
          </button>
          <button
            className="btn danger"
            onClick={() => {
              if (confirm('Abandon this run? Progress in this district will be lost.')) actions.abandonRun();
            }}
          >
            ✕ Abandon Run
          </button>
        </div>
      </div>
    </div>
  );
}
