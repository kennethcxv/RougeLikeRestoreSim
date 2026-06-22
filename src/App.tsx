import { useEffect } from 'react';
import { useGame } from './state/store';
import { audio } from './audio/AudioEngine';
import { restorationPct, dayNightRatio } from './game/selectors';
import { MainMenu } from './components/MainMenu';
import { CityMap } from './components/CityMap';
import { RunView } from './components/RunView';
import { RewardScreen } from './components/RewardScreen';
import { RunSummary } from './components/RunSummary';
import { UnlockTree } from './components/UnlockTree';
import { SettingsScreen } from './components/SettingsScreen';
import { HowTo } from './components/HowTo';

export function App() {
  const { state } = useGame();

  // Start audio + generative music on the first user gesture (autoplay policy).
  useEffect(() => {
    const onFirst = () => {
      audio.unlock();
      audio.startMusic();
      window.removeEventListener('pointerdown', onFirst);
      window.removeEventListener('keydown', onFirst);
    };
    window.addEventListener('pointerdown', onFirst);
    window.addEventListener('keydown', onFirst);
    return () => {
      window.removeEventListener('pointerdown', onFirst);
      window.removeEventListener('keydown', onFirst);
    };
  }, []);

  // Music mood follows restoration + time of day.
  useEffect(() => {
    const run = state.run;
    if (run) audio.setMood(restorationPct(run.district), dayNightRatio(run));
    else audio.setMood(0.25, 0);
  });

  // Honour reduce-motion at the document level too.
  useEffect(() => {
    document.body.classList.toggle('reduce-motion', state.meta.settings.reduceMotion);
  }, [state.meta.settings.reduceMotion]);

  return (
    <div className="app">
      {state.screen === 'menu' && <MainMenu />}
      {state.screen === 'city' && <CityMap />}
      {state.screen === 'run' && <RunView />}
      {state.screen === 'reward' && <RewardScreen />}
      {state.screen === 'summary' && <RunSummary />}
      {state.screen === 'unlocks' && <UnlockTree />}
      {state.screen === 'settings' && <SettingsScreen />}
      {state.screen === 'howto' && <HowTo />}
    </div>
  );
}
