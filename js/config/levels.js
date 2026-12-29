"use strict";

(function (game) {
  game.config = game.config || {};

  game.config.levelTemplate = Object.freeze({
    id: null,
    name: null,
    world: Object.freeze({ width: 960, height: 540 }),
    playerSpawn: null,
    solids: Object.freeze([]),
    conveyors: Object.freeze([]),
    rheostatNodes: Object.freeze([]),
    exit: null,
    completion: Object.freeze({
      rule: "all-rheostat-nodes-solved",
      nextLevelId: null
    })
  });

  game.config.levelOrder = Object.freeze([]);
  game.config.levels = Object.freeze({});
})(window.MarimbaRheostat);
