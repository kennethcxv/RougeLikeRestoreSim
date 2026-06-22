import { useGame } from '../state/store';
import { GameCanvas } from '../render/GameCanvas';
import { Hud } from './Hud';
import { ToolPalette } from './ToolPalette';
import { TutorialOverlay } from './TutorialOverlay';
import { PauseMenu } from './PauseMenu';
import { TOOLS } from '../content/tools';

export function RunView() {
  const { state } = useGame();
  const run = state.run;
  if (!run) return null;
  const sel = state.selectedTool ? TOOLS[state.selectedTool] : null;

  return (
    <div className="run-view">
      <Hud />
      <div className="board-area">
        <GameCanvas />
      </div>
      <div className="board-hint">
        {sel ? (
          <span>
            <b>{sel.glyph} {sel.name}</b> selected — {sel.kind === 'clear' ? 'click a hazard tile to clear it' : sel.kind === 'drone' || sel.kind === 'generator' ? 'click a tile to place it' : sel.kind === 'utility' ? 'click anywhere to use it' : 'click a tile to restore it'}
          </span>
        ) : (
          <span className="dim">Select a tool below, then click the district to act.</span>
        )}
      </div>
      <ToolPalette />
      {state.tutorialStep != null && <TutorialOverlay />}
      {state.paused && <PauseMenu />}
    </div>
  );
}
