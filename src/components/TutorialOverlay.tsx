import { useGame } from '../state/store';

const STEPS: { title: string; body: string; auto: boolean }[] = [
  {
    title: 'Welcome, Restorer',
    body: 'This district is gray and dead. Pick a tool from the palette below to begin.',
    auto: true,
  },
  {
    title: 'Bring it to life',
    body: 'Click a tile on the map to restore it. Watch the colour bloom in — chain restorations together for cascades!',
    auto: true,
  },
  {
    title: 'Hazards & the clock',
    body: 'Tiles marked with ≈ ⚠ ☢ are hazards — clear them first (e.g. the Fog Scrubber). The sky darkens as your Hours run out: that is nightfall.',
    auto: false,
  },
  {
    title: 'Reach the target',
    body: 'Fill the bar past the target marker, then press “Finish District” to win and choose a reward. Good luck!',
    auto: false,
  },
];

export function TutorialOverlay() {
  const { state, actions } = useGame();
  const step = state.tutorialStep;
  if (step == null || step >= STEPS.length) return null;
  const s = STEPS[step];
  const last = step === STEPS.length - 1;

  return (
    <div className="tutorial">
      <div className="tutorial-card">
        <div className="tutorial-step">Tutorial · {step + 1}/{STEPS.length}</div>
        <h3>{s.title}</h3>
        <p>{s.body}</p>
        <div className="tutorial-actions">
          <button className="btn ghost small" onClick={() => actions.skipTutorial()}>
            Skip tutorial
          </button>
          {!s.auto && (
            <button className="btn primary small" onClick={() => (last ? actions.skipTutorial() : actions.advanceTutorial())}>
              {last ? 'Got it!' : 'Next'}
            </button>
          )}
          {s.auto && <span className="tutorial-hint">…waiting for you</span>}
        </div>
      </div>
    </div>
  );
}
