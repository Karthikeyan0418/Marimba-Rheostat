"use strict";

(function (game) {
  game.systems = game.systems || {};

  game.systems.rheostatContract = Object.freeze({
    requiredFields: Object.freeze([
      "id",
      "bounds",
      "initialValue",
      "targetValue",
      "tolerance",
      "linkedConveyorIds"
    ]),
    valueRange: Object.freeze({ min: 0, max: 1 }),
    events: Object.freeze(["node-adjusted", "node-solved"]),
    output: "Node state changes and enabled/disabled conveyor link updates."
  });
})(window.MarimbaRheostat);
