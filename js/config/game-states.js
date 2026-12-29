"use strict";

(function (game) {
  game.config = game.config || {};

  game.config.states = Object.freeze({
    BOOT: "boot",
    TITLE: "title",
    LEVEL_LOADING: "level-loading",
    PLAYING: "playing",
    PAUSED: "paused",
    LEVEL_COMPLETE: "level-complete",
    GAME_OVER: "game-over",
    ERROR: "error"
  });

  game.config.stateTransitions = Object.freeze({
    boot: Object.freeze(["title", "error"]),
    title: Object.freeze(["level-loading", "error"]),
    "level-loading": Object.freeze(["playing", "title", "error"]),
    playing: Object.freeze(["paused", "level-complete", "game-over", "error"]),
    paused: Object.freeze(["playing", "title", "error"]),
    "level-complete": Object.freeze(["level-loading", "title"]),
    "game-over": Object.freeze(["level-loading", "title"]),
    error: Object.freeze(["title"])
  });
})(window.MarimbaRheostat);
