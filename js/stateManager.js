/**
 * Game state machine for Glyph Bolometer.
 * Centralizes state transitions and notifies subscribers (UI, audio, loop).
 */
export const GameStates = Object.freeze({
  MENU: 'MENU',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  LEVEL_COMPLETE: 'LEVEL_COMPLETE',
  GAME_OVER: 'GAME_OVER',
});

export class StateManager {
  constructor(initialState = GameStates.MENU) {
    this.current = initialState;
    this.previous = null;
    this.listeners = new Set();
  }

  onChange(callback) {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  is(state) {
    return this.current === state;
  }

  transition(nextState) {
    if (this.current === nextState) return;
    this.previous = this.current;
    this.current = nextState;
    for (const listener of this.listeners) {
      listener(nextState, this.previous);
    }
  }
}
