"use strict";

(function (game) {
  game.systems = game.systems || {};

  game.systems.collisionContract = Object.freeze({
    shape: "axis-aligned bounding box",
    boundsFields: Object.freeze(["x", "y", "width", "height"]),
    categories: Object.freeze([
      "player",
      "solid",
      "conveyor",
      "rheostat-node",
      "exit"
    ]),
    output: "Resolved solid contacts and trigger-overlap events."
  });
})(window.MarimbaRheostat);
