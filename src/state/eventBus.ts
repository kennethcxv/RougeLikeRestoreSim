import type { GameEvent, RunState } from '../game/types';

export interface EventContext {
  run: RunState;
}

type Listener = (events: GameEvent[], ctx: EventContext) => void;

/**
 * Tiny pub/sub that carries batches of engine GameEvents (plus the post-action
 * run) to the render + audio layers, keeping "juice" decoupled from React.
 */
class EventBus {
  private listeners = new Set<Listener>();

  on(fn: Listener): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  emit(events: GameEvent[], ctx: EventContext): void {
    if (events.length === 0) return;
    for (const fn of this.listeners) fn(events, ctx);
  }
}

export const gameBus = new EventBus();
