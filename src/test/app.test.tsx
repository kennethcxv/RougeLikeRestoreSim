// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { GameProvider } from '../state/store';
import { MainMenu } from '../components/MainMenu';
import { HowTo } from '../components/HowTo';
import { UnlockTree } from '../components/UnlockTree';

/**
 * Render smoke tests: the component trees must render without throwing. This
 * catches undefined reads / bad props during render (effects + canvas are
 * exercised at runtime and guarded for non-DOM environments).
 */
describe('UI render smoke', () => {
  it('renders the main menu with the title', () => {
    const html = renderToStaticMarkup(
      <GameProvider>
        <MainMenu />
      </GameProvider>,
    );
    expect(html).toContain('Dead City');
    expect(html).toContain('Quick Expedition');
  });

  it('renders the How to Play screen', () => {
    const html = renderToStaticMarkup(
      <GameProvider>
        <HowTo />
      </GameProvider>,
    );
    expect(html).toContain('How to Play');
  });

  it('renders the unlock tree with tiers', () => {
    const html = renderToStaticMarkup(
      <GameProvider>
        <UnlockTree />
      </GameProvider>,
    );
    expect(html).toContain('Unlock Tree');
    expect(html).toContain('Tier');
  });
});
