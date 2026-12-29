"use strict";

(function (game) {
  game.systems = game.systems || {};

  game.systems.conveyorContract = Object.freeze({
    requiredFields: Object.freeze([
      "id",
      "bounds",
      "direction",
      "speed",
      "enabled"
    ]),
    directions: Object.freeze(["left", "right", "up", "down"]),
    output: "Surface velocity applied to entities overlapping an enabled belt."
  });
})(window.MarimbaRheostat);
