"use strict";

(function (game) {
  game.systems = game.systems || {};

  const directions = new Set(["left", "right", "up", "down"]);

  function laneLength(belt) {
    return belt.direction === "left" || belt.direction === "right"
      ? belt.bounds.width
      : belt.bounds.height;
  }

  function placeCargo(item, belt) {
    const bounds = belt.bounds;
    let centerX = bounds.x + bounds.width / 2;
    let centerY = bounds.y + bounds.height / 2;

    if (belt.direction === "right") {
      centerX = bounds.x + item.distance;
    } else if (belt.direction === "left") {
      centerX = bounds.x + bounds.width - item.distance;
    } else if (belt.direction === "up") {
      centerY = bounds.y + bounds.height - item.distance;
    } else {
      centerY = bounds.y + item.distance;
    }

    item.x = centerX - item.width / 2;
    item.y = centerY - item.height / 2;
  }

  game.systems.createConveyorSystem = function (level) {
    if (!level || !Array.isArray(level.conveyors) || !Array.isArray(level.cargo)) {
      throw new TypeError("A conveyor system requires level conveyor and cargo definitions.");
    }
    if (
      !level.conveyorRecycle
      || !Number.isFinite(level.conveyorRecycle.delay)
      || level.conveyorRecycle.delay < 0
    ) {
      throw new Error(`Level "${level.id}" requires a conveyor recycle configuration.`);
    }

    const belts = new Map();
    level.conveyors.forEach((belt) => {
      if (!belt.id || belts.has(belt.id)) {
        throw new Error(`Level "${level.id}" has a missing or duplicate conveyor ID.`);
      }
      if (!directions.has(belt.direction)) {
        throw new Error(`Conveyor "${belt.id}" has an invalid direction.`);
      }
      if (
        !belt.bounds
        || belt.bounds.width <= 0
        || belt.bounds.height <= 0
        || !Number.isFinite(belt.speed)
        || belt.speed < 0
      ) {
        throw new Error(`Conveyor "${belt.id}" has invalid bounds or speed.`);
      }
      belts.set(belt.id, belt);
    });

    belts.forEach((belt) => {
      if (belt.nextBeltId && !belts.has(belt.nextBeltId)) {
        throw new Error(`Conveyor "${belt.id}" links to missing conveyor "${belt.nextBeltId}".`);
      }
    });

    const recycleStartBeltId = level.conveyorRecycle.startBeltId;
    if (!belts.has(recycleStartBeltId)) {
      throw new Error(`Level "${level.id}" recycles cargo to a missing conveyor.`);
    }

    const cargo = level.cargo.map((definition) => {
      const belt = belts.get(definition.beltId);
      if (!belt) {
        throw new Error(`Cargo "${definition.id}" starts on a missing conveyor.`);
      }
      if (
        !Number.isFinite(definition.width)
        || !Number.isFinite(definition.height)
        || definition.width <= 0
        || definition.height <= 0
        || !Number.isFinite(definition.offset)
        || definition.offset < 0
        || definition.offset > laneLength(belt)
      ) {
        throw new Error(`Cargo "${definition.id}" has invalid dimensions or offset.`);
      }

      const item = {
        id: definition.id,
        type: definition.type,
        color: definition.color,
        beltId: definition.beltId,
        width: definition.width,
        height: definition.height,
        distance: definition.offset,
        x: 0,
        y: 0,
        visible: true,
        recycling: false,
        recycleRemaining: 0
      };
      placeCargo(item, belt);
      return item;
    });

    let speedMultiplier = 1;
    const beltResistances = new Map();
    belts.forEach((belt) => beltResistances.set(belt.id, 0));

    function getEffectiveSpeed(belt) {
      return belt.enabled
        ? belt.speed * speedMultiplier * (1 - beltResistances.get(belt.id))
        : 0;
    }

    function getBeltReadouts() {
      return Array.from(belts.values(), (belt) => Object.freeze({
        id: belt.id,
        direction: belt.direction,
        baseSpeed: belt.speed,
        resistance: beltResistances.get(belt.id),
        effectiveSpeed: getEffectiveSpeed(belt)
      }));
    }

    function getCargo() {
      return cargo.map((item) => Object.freeze({
        id: item.id,
        type: item.type,
        color: item.color,
        beltId: item.beltId,
        width: item.width,
        height: item.height,
        x: item.x,
        y: item.y,
        visible: item.visible
      }));
    }

    function update(deltaSeconds) {
      if (!Number.isFinite(deltaSeconds) || deltaSeconds < 0) {
        throw new TypeError("Conveyor delta time must be a non-negative number.");
      }

      const delta = Math.min(deltaSeconds, 0.05);
      if (speedMultiplier === 0 || delta === 0) {
        return getCargo();
      }

      cargo.forEach((item) => {
        if (item.recycling) {
          item.recycleRemaining -= delta;
          if (item.recycleRemaining <= 0) {
            item.recycling = false;
            item.visible = true;
            item.beltId = recycleStartBeltId;
            item.distance = 0;
            placeCargo(item, belts.get(item.beltId));
          }
          return;
        }

        let timeRemaining = delta;
        let transitions = 0;

        while (timeRemaining > 0) {
          const belt = belts.get(item.beltId);
          const speed = getEffectiveSpeed(belt);
          if (!belt.enabled || speed === 0) {
            break;
          }

          const timeToBeltEnd = (laneLength(belt) - item.distance) / speed;
          if (timeRemaining < timeToBeltEnd) {
            item.distance += speed * timeRemaining;
            timeRemaining = 0;
          } else {
            timeRemaining -= timeToBeltEnd;
            if (belt.nextBeltId) {
              item.beltId = belt.nextBeltId;
              item.distance = 0;
            } else {
              item.visible = false;
              item.recycling = true;
              item.recycleRemaining = level.conveyorRecycle.delay;
              timeRemaining = 0;
            }

            transitions += 1;
            if (transitions > belts.size) {
              throw new Error(`Cargo "${item.id}" crossed too many conveyor segments in one update.`);
            }
          }
        }

        if (item.visible) {
          placeCargo(item, belts.get(item.beltId));
        }
      });

      return getCargo();
    }

    function setSpeedMultiplier(multiplier) {
      if (!Number.isFinite(multiplier) || multiplier < 0 || multiplier > 2) {
        throw new RangeError("Conveyor speed multiplier must be between 0 and 2.");
      }
      speedMultiplier = multiplier;
    }

    function setBeltResistance(beltId, resistance) {
      if (!belts.has(beltId)) {
        throw new Error(`Cannot set resistance for unknown conveyor "${beltId}".`);
      }
      if (!Number.isFinite(resistance) || resistance < 0 || resistance > 1) {
        throw new RangeError("Conveyor resistance must be between 0 and 1.");
      }
      beltResistances.set(beltId, resistance);
    }

    return Object.freeze({
      update,
      getCargo,
      getBeltReadouts,
      setBeltResistance,
      setSpeedMultiplier,
      get speedMultiplier() {
        return speedMultiplier;
      }
    });
  };
})(window.MarimbaRheostat);
