"use strict";

(function (game) {
  game.core = game.core || {};

  game.core.createStateMachine = function (initialState) {
    const states = Object.values(game.config.states);
    const transitions = game.config.stateTransitions;

    if (!states.includes(initialState)) {
      throw new Error(`Unknown initial game state: ${initialState}`);
    }

    let currentState = initialState;
    const listeners = new Set();

    return Object.freeze({
      get current() {
        return currentState;
      },

      transition(nextState, payload) {
        if (!states.includes(nextState)) {
          throw new Error(`Unknown game state: ${nextState}`);
        }
        if (nextState === currentState) {
          return false;
        }
        if (!transitions[currentState].includes(nextState)) {
          throw new Error(`Invalid game-state transition: ${currentState} -> ${nextState}`);
        }

        const change = Object.freeze({
          from: currentState,
          to: nextState,
          payload: payload || null
        });
        currentState = nextState;
        listeners.forEach((listener) => listener(change));
        return true;
      },

      subscribe(listener) {
        if (typeof listener !== "function") {
          throw new TypeError("A state-change listener must be a function.");
        }
        listeners.add(listener);
        return () => listeners.delete(listener);
      }
    });
  };
})(window.MarimbaRheostat);
