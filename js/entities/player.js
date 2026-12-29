"use strict";

(function (game) {
  game.entities = game.entities || {};

  game.entities.playerContract = Object.freeze({
    components: Object.freeze([
      "transform",
      "collider",
      "movement",
      "interaction"
    ]),
    transformFields: Object.freeze(["x", "y", "width", "height"]),
    movementFields: Object.freeze(["velocityX", "velocityY", "moveSpeed", "grounded"]),
    interactionFields: Object.freeze(["range", "targetNodeId"])
  });
})(window.MarimbaRheostat);
