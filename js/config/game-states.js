"use strict";

(function (game) {
  game.config = game.config || {};

  game.config.states = Object.freeze({
    BOOT: "boot",
    TITLE: "title",
    LEVEL_SELECT: "level-select",
    HOW_TO_PLAY: "how-to-play",
    SETTINGS: "settings",
    CREDITS: "credits",
    LEVEL_LOADING: "level-loading",
    PLAYING: "playing",
    PAUSED: "paused",
    LEVEL_COMPLETE: "level-complete",
    GAME_OVER: "game-over",
    ERROR: "error"
  });

  game.config.stateTransitions = Object.freeze({
    boot: Object.freeze(["title", "error"]),
    title: Object.freeze(["level-select", "how-to-play", "settings", "credits", "level-loading", "error"]),
    "level-select": Object.freeze(["title", "level-loading"]),
    "how-to-play": Object.freeze(["title"]),
    settings: Object.freeze(["title"]),
    credits: Object.freeze(["title"]),
    "level-loading": Object.freeze(["playing", "title", "error"]),
    playing: Object.freeze(["paused", "level-complete", "game-over", "title", "error"]),
    paused: Object.freeze(["playing", "title", "error"]),
    "level-complete": Object.freeze(["level-loading", "title"]),
    "game-over": Object.freeze(["level-loading", "title"]),
    error: Object.freeze(["title"])
  });
})(window.MarimbaRheostat);
