"use strict";

(function (game) {
  game.systems = game.systems || {};

  game.systems.inputContract = Object.freeze({
    bindings: Object.freeze({
      moveLeft: Object.freeze(["ArrowLeft", "KeyA"]),
      moveRight: Object.freeze(["ArrowRight", "KeyD"]),
      interact: Object.freeze(["KeyE"]),
      pause: Object.freeze(["Escape"])
    }),
    output: "Per-frame player intent and one-shot interaction/pause commands."
  });
})(window.MarimbaRheostat);
