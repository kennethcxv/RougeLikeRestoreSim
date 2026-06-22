// @vitest-environment jsdom
import { describe, it, expect, beforeAll } from 'vitest';
import { createRoot, type Root } from 'react-dom/client';
import { act } from 'react';
import { GameProvider } from '../state/store';
import { App } from '../App';

/**
 * Full-app runtime smoke: mount <App/>, walk menu -> run -> tool select using the
 * real handlers + effects. Canvas/audio are guarded for jsdom (no 2d context /
 * no AudioContext), rAF + ResizeObserver are polyfilled.
 */
beforeAll(() => {
  (globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  if (!globalThis.requestAnimationFrame) {
    globalThis.requestAnimationFrame = ((cb: FrameRequestCallback) =>
      setTimeout(() => cb(Date.now()), 0) as unknown as number) as typeof requestAnimationFrame;
    globalThis.cancelAnimationFrame = ((id: number) => clearTimeout(id)) as typeof cancelAnimationFrame;
  }
  if (!(globalThis as unknown as { ResizeObserver?: unknown }).ResizeObserver) {
    (globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
  if (typeof HTMLCanvasElement !== 'undefined') {
    HTMLCanvasElement.prototype.getContext = (() => null) as unknown as HTMLCanvasElement['getContext'];
  }
});

function clickText(container: HTMLElement, text: string) {
  const btn = Array.from(container.querySelectorAll('button')).find((b) => b.textContent?.includes(text));
  if (!btn) throw new Error(`button not found: ${text}`);
  act(() => {
    btn.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });
}

describe('app integration', () => {
  let container: HTMLElement;
  let root: Root;

  beforeAll(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    act(() => {
      root.render(<GameProvider><App /></GameProvider>);
    });
  });

  it('boots to the main menu', () => {
    expect(container.textContent).toContain('Dead City');
    expect(container.textContent).toContain('Quick Expedition');
  });

  it('starts a run and shows the HUD + board', () => {
    clickText(container, 'Quick Expedition');
    expect(container.textContent).toContain('Pass Hour');
    expect(container.querySelector('.game-canvas')).toBeTruthy();
    expect(container.querySelector('.tool-card')).toBeTruthy();
  });

  it('selects a tool from the palette', () => {
    const tool = container.querySelector('.tool-card') as HTMLElement;
    act(() => {
      tool.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    expect(container.querySelector('.tool-card.selected')).toBeTruthy();
  });

  it('can open the pause menu and resume', () => {
    clickText(container, '⏸');
    expect(container.textContent).toContain('Paused');
    clickText(container, 'Resume');
    expect(container.textContent).not.toContain('Paused');
  });
});
