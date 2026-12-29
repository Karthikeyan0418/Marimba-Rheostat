"use strict";

(function (game) {
  game.config = game.config || {};

  const bounds = (x, y, width, height) => Object.freeze({ x, y, width, height });

  const foundryLevel = Object.freeze({
    id: "foundry-preview-01",
    name: "The Rhythm Foundry",
    world: Object.freeze({ width: 960, height: 540 }),
    playerSpawn: Object.freeze({ x: 98, y: 391 }),
    solids: Object.freeze([
      Object.freeze({
        id: "main-catwalk",
        type: "platform",
        bounds: bounds(62, 414, 836, 46)
      }),
      Object.freeze({
        id: "upper-landing",
        type: "platform",
        bounds: bounds(700, 340, 190, 18)
      }),
      Object.freeze({
        id: "bass-drum-stack",
        type: "drum-stack",
        bounds: bounds(155, 354, 57, 60)
      }),
      Object.freeze({
        id: "resonance-crate",
        type: "crate",
        bounds: bounds(729, 367, 49, 47)
      }),
      Object.freeze({
        id: "cymbal-stand",
        type: "cymbal-stand",
        bounds: bounds(711, 268, 29, 72)
      })
    ]),
    conveyors: Object.freeze([
      Object.freeze({
        id: "lower-feed",
        bounds: bounds(120, 425, 112, 34),
        direction: "right",
        speed: 54,
        enabled: true
      }),
      Object.freeze({
        id: "marimba-run",
        bounds: bounds(232, 425, 486, 34),
        direction: "right",
        speed: 66,
        enabled: true
      }),
      Object.freeze({
        id: "lift-belt",
        bounds: bounds(817, 340, 34, 85),
        direction: "up",
        speed: 44,
        enabled: true
      }),
      Object.freeze({
        id: "upper-run",
        bounds: bounds(740, 310, 111, 30),
        direction: "right",
        speed: 58,
        enabled: true
      })
    ]),
    rheostatNodes: Object.freeze([
      Object.freeze({
        id: "node-01",
        bounds: bounds(360, 342, 44, 48),
        initialValue: 0.25,
        targetValue: 0.72,
        tolerance: 0.04,
        linkedConveyorIds: Object.freeze(["lower-feed"])
      }),
      Object.freeze({
        id: "node-02",
        bounds: bounds(458, 342, 44, 48),
        initialValue: 0.5,
        targetValue: 0.2,
        tolerance: 0.04,
        linkedConveyorIds: Object.freeze(["marimba-run"])
      }),
      Object.freeze({
        id: "node-03",
        bounds: bounds(556, 342, 44, 48),
        initialValue: 0.35,
        targetValue: 0.9,
        tolerance: 0.04,
        linkedConveyorIds: Object.freeze(["lift-belt", "upper-run"])
      })
    ]),
    exit: Object.freeze({
      id: "foundry-exit",
      bounds: bounds(856, 250, 54, 90)
    }),
    completion: Object.freeze({
      rule: "all-rheostat-nodes-solved",
      nextLevelId: null
    })
  });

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

  game.config.levelOrder = Object.freeze([foundryLevel.id]);
  game.config.levels = Object.freeze({
    [foundryLevel.id]: foundryLevel
  });
})(window.MarimbaRheostat);
