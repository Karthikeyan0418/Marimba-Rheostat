"use strict";

(function (game) {
  game.systems = game.systems || {};

  game.systems.progressionContract = Object.freeze({
    completionRules: Object.freeze(["all-rheostat-nodes-solved"]),
    events: Object.freeze([
      "level-started",
      "level-completed",
      "game-over",
      "next-level-requested"
    ]),
    output: "Level completion decision and next-level request."
  });
})(window.MarimbaRheostat);
