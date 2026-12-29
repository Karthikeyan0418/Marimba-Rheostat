"use strict";

(function (game) {
  game.config = game.config || {};

  const freezeBounds = (x, y, width, height) => Object.freeze({ x, y, width, height });
  const beltIds = ["lower-feed", "marimba-run", "lower-transfer", "lift-belt", "upper-run"];

  function createConveyors(speeds, flow) {
    const bounds = {
      "lower-feed": freezeBounds(120, 425, 112, 34),
      "marimba-run": freezeBounds(232, 425, 486, 34),
      "lower-transfer": freezeBounds(718, 425, 116, 34),
      "lift-belt": freezeBounds(817, 325, 34, 117),
      "upper-run": freezeBounds(834, 308, 76, 34)
    };
    const forward = flow === "forward";
    const directions = forward
      ? ["right", "right", "right", "up", "right"]
      : ["left", "left", "left", "down", "left"];
    const nextBelts = forward
      ? ["marimba-run", "lower-transfer", "lift-belt", "upper-run", null]
      : [null, "lower-feed", "marimba-run", "lower-transfer", "lift-belt"];

    return Object.freeze(beltIds.map((id, index) => Object.freeze({
      id,
      bounds: bounds[id],
      direction: directions[index],
      speed: speeds[index],
      enabled: true,
      nextBeltId: nextBelts[index]
    })));
  }

  function createRheostatNodes(initialValues, targetValues) {
    return Object.freeze([
      {
        id: "node-01",
        x: 360,
        pitchRange: Object.freeze([220, 440]),
        linkedConveyorIds: Object.freeze(["lower-feed"])
      },
      {
        id: "node-02",
        x: 458,
        pitchRange: Object.freeze([293, 587]),
        linkedConveyorIds: Object.freeze(["marimba-run"])
      },
      {
        id: "node-03",
        x: 556,
        pitchRange: Object.freeze([349, 698]),
        linkedConveyorIds: Object.freeze(["lift-belt", "upper-run"])
      }
    ].map((node, index) => Object.freeze({
      ...node,
      bounds: freezeBounds(node.x, 342, 44, 48),
      initialValue: initialValues[index],
      targetValue: targetValues[index],
      tolerance: 0.04
    })));
  }

  function createCargo(definitions) {
    return Object.freeze(definitions.map((item) => Object.freeze(item)));
  }

  function createCargoDestination(flow, conveyors) {
    const beltId = flow === "forward" ? "upper-run" : "lower-feed";
    const belt = conveyors.find((item) => item.id === beltId);
    const centerX = belt.direction === "right"
      ? belt.bounds.x + belt.bounds.width
      : belt.direction === "left"
        ? belt.bounds.x
        : belt.bounds.x + belt.bounds.width / 2;
    const centerY = belt.direction === "down"
      ? belt.bounds.y + belt.bounds.height
      : belt.direction === "up"
        ? belt.bounds.y
        : belt.bounds.y + belt.bounds.height / 2;

    return Object.freeze({
      id: "cargo-destination",
      beltId,
      bounds: freezeBounds(centerX - 18, centerY - 18, 36, 36)
    });
  }

  function createLevel(options) {
    const conveyors = createConveyors(options.speeds, options.flow);
    const solids = [
      Object.freeze({
        id: "main-catwalk",
        type: "platform",
        bounds: freezeBounds(62, 414, 836, 46)
      }),
      Object.freeze({
        id: "upper-landing",
        type: "platform",
        bounds: freezeBounds(700, 340, 190, 18)
      }),
      ...options.obstacles.map((obstacle) => Object.freeze({
        id: obstacle.id,
        type: obstacle.type,
        bounds: freezeBounds(...obstacle.bounds)
      }))
    ];

    return Object.freeze({
      id: options.id,
      name: options.name,
      world: Object.freeze({ width: 960, height: 540 }),
      playerSpawn: Object.freeze({ x: 98, y: 391 }),
      solids: Object.freeze(solids),
      conveyors,
      conveyorRecycle: Object.freeze({
        startBeltId: options.flow === "forward" ? "lower-feed" : "upper-run",
        delay: 0.8
      }),
      cargoSpawner: Object.freeze({ interval: 2.25, maxObjects: 7 }),
      cargoDestination: createCargoDestination(options.flow, conveyors),
      cargo: createCargo(options.cargo),
      rheostatNodes: createRheostatNodes(options.initialValues, options.targetValues),
      exit: Object.freeze({
        id: "foundry-exit",
        bounds: freezeBounds(856, 250, 54, 90)
      }),
      completion: Object.freeze({
        rule: "all-rheostat-nodes-solved",
        nextLevelId: options.nextLevelId || null
      })
    });
  }

  const levels = [
    createLevel({
      id: "foundry-preview-01",
      name: "The Rhythm Foundry",
      nextLevelId: "cymbal-switchyard-02",
      flow: "forward",
      speeds: [54, 66, 52, 44, 60],
      initialValues: [0.25, 0.5, 0.35],
      targetValues: [0.72, 0.28, 0.68],
      obstacles: [
        { id: "bass-drum-stack", type: "drum-stack", bounds: [155, 354, 57, 60] },
        { id: "resonance-crate", type: "crate", bounds: [729, 367, 49, 47] },
        { id: "cymbal-stand", type: "cymbal-stand", bounds: [711, 268, 29, 72] }
      ],
      cargo: [
        { id: "mallet-case-01", type: "case", beltId: "lower-feed", offset: 35, width: 24, height: 18, color: "#ff927e" },
        { id: "tone-crate-01", type: "crate", beltId: "marimba-run", offset: 190, width: 26, height: 20, color: "#7ce9dc" },
        { id: "resonator-01", type: "canister", beltId: "lift-belt", offset: 42, width: 19, height: 25, color: "#ffd36b" },
        { id: "mallet-case-02", type: "case", beltId: "upper-run", offset: 26, width: 23, height: 17, color: "#bba6ff" }
      ]
    }),
    createLevel({
      id: "cymbal-switchyard-02",
      name: "Cymbal Switchyard",
      nextLevelId: "bassline-causeway-03",
      flow: "reverse",
      speeds: [72, 48, 63, 38, 68],
      initialValues: [0.6, 0.3, 0.85],
      targetValues: [0.3, 0.78, 0.42],
      obstacles: [
        { id: "switchyard-drums", type: "drum-stack", bounds: [185, 354, 57, 60] },
        { id: "switchyard-crate", type: "crate", bounds: [750, 367, 49, 47] },
        { id: "switchyard-cymbal", type: "cymbal-stand", bounds: [706, 268, 29, 72] }
      ],
      cargo: [
        { id: "switchyard-case", type: "case", beltId: "upper-run", offset: 22, width: 24, height: 18, color: "#ff927e" },
        { id: "switchyard-crate", type: "crate", beltId: "marimba-run", offset: 250, width: 27, height: 20, color: "#7ce9dc" },
        { id: "switchyard-canister", type: "canister", beltId: "lift-belt", offset: 55, width: 19, height: 25, color: "#ffd36b" }
      ]
    }),
    createLevel({
      id: "bassline-causeway-03",
      name: "Bassline Causeway",
      nextLevelId: "polyrhythm-lift-04",
      flow: "forward",
      speeds: [42, 78, 58, 70, 46],
      initialValues: [0.35, 0.75, 0.2],
      targetValues: [0.62, 0.25, 0.82],
      obstacles: [
        { id: "causeway-drum", type: "drum-stack", bounds: [165, 354, 57, 60] },
        { id: "causeway-crate", type: "crate", bounds: [741, 367, 49, 47] },
        { id: "causeway-cymbal", type: "cymbal-stand", bounds: [722, 268, 29, 72] }
      ],
      cargo: [
        { id: "causeway-case", type: "case", beltId: "lower-feed", offset: 52, width: 24, height: 18, color: "#ff927e" },
        { id: "causeway-crate", type: "crate", beltId: "marimba-run", offset: 90, width: 27, height: 20, color: "#7ce9dc" },
        { id: "causeway-canister", type: "canister", beltId: "upper-run", offset: 38, width: 19, height: 25, color: "#ffd36b" }
      ]
    }),
    createLevel({
      id: "polyrhythm-lift-04",
      name: "Polyrhythm Lift",
      nextLevelId: "grand-finale-05",
      flow: "reverse",
      speeds: [64, 56, 76, 48, 82],
      initialValues: [0.8, 0.4, 0.65],
      targetValues: [0.18, 0.66, 0.38],
      obstacles: [
        { id: "lift-drum", type: "drum-stack", bounds: [145, 354, 57, 60] },
        { id: "lift-crate", type: "crate", bounds: [718, 367, 49, 47] },
        { id: "lift-cymbal", type: "cymbal-stand", bounds: [730, 268, 29, 72] }
      ],
      cargo: [
        { id: "lift-case", type: "case", beltId: "upper-run", offset: 45, width: 24, height: 18, color: "#ff927e" },
        { id: "lift-crate-cargo", type: "crate", beltId: "lower-transfer", offset: 53, width: 27, height: 20, color: "#7ce9dc" },
        { id: "lift-canister", type: "canister", beltId: "lift-belt", offset: 76, width: 19, height: 25, color: "#ffd36b" }
      ]
    }),
    createLevel({
      id: "grand-finale-05",
      name: "Grand Finale",
      nextLevelId: null,
      flow: "forward",
      speeds: [84, 92, 70, 76, 88],
      initialValues: [0.15, 0.9, 0.55],
      targetValues: [0.86, 0.32, 0.58],
      obstacles: [
        { id: "finale-drum", type: "drum-stack", bounds: [175, 354, 57, 60] },
        { id: "finale-crate", type: "crate", bounds: [739, 367, 49, 47] },
        { id: "finale-cymbal", type: "cymbal-stand", bounds: [699, 268, 29, 72] }
      ],
      cargo: [
        { id: "finale-case-01", type: "case", beltId: "lower-feed", offset: 18, width: 24, height: 18, color: "#ff927e" },
        { id: "finale-case-02", type: "case", beltId: "marimba-run", offset: 325, width: 24, height: 18, color: "#bba6ff" },
        { id: "finale-crate", type: "crate", beltId: "lower-transfer", offset: 62, width: 27, height: 20, color: "#7ce9dc" },
        { id: "finale-canister", type: "canister", beltId: "lift-belt", offset: 91, width: 19, height: 25, color: "#ffd36b" }
      ]
    })
  ];

  const levelMap = {};
  levels.forEach((level) => {
    levelMap[level.id] = level;
  });

  game.config.levelTemplate = Object.freeze({
    id: null,
    name: null,
    world: Object.freeze({ width: 960, height: 540 }),
    playerSpawn: null,
    solids: Object.freeze([]),
    conveyors: Object.freeze([]),
    conveyorRecycle: Object.freeze({ startBeltId: null, delay: 0.8 }),
    cargoSpawner: Object.freeze({ interval: 2.25, maxObjects: 0 }),
    cargoDestination: null,
    cargo: Object.freeze([]),
    rheostatNodes: Object.freeze([]),
    exit: null,
    completion: Object.freeze({
      rule: "all-rheostat-nodes-solved",
      nextLevelId: null
    })
  });

  game.config.levelOrder = Object.freeze(levels.map((level) => level.id));
  game.config.levels = Object.freeze(levelMap);
})(window.MarimbaRheostat);
