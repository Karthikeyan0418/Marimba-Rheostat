"use strict";

(function (game) {
  game.systems = game.systems || {};

  const directions = new Set(["left", "right", "up", "down"]);
  const directionAngles = Object.freeze({
    right: 0,
    down: Math.PI / 2,
    left: Math.PI,
    up: -Math.PI / 2
  });
  const spawnEffectDuration = 0.65;
  const deliveryEffectDuration = 0.6;
  const turnEffectDuration = 0.28;

  function laneLength(belt) {
    return belt.direction === "left" || belt.direction === "right"
      ? belt.bounds.width
      : belt.bounds.height;
  }

  function normalizeAngle(angle) {
    const fullTurn = Math.PI * 2;
    return ((angle % fullTurn) + fullTurn) % fullTurn;
  }

  function angleDifference(from, to) {
    return normalizeAngle(to - from + Math.PI) - Math.PI;
  }

  function objectOrientation(belt, item) {
    const longAxisAngle = item.width >= item.height ? 0 : Math.PI / 2;
    return normalizeAngle(directionAngles[belt.direction] - longAxisAngle);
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

  function intersects(first, second) {
    return first.x < second.x + second.width
      && first.x + first.width > second.x
      && first.y < second.y + second.height
      && first.y + first.height > second.y;
  }

  game.systems.createConveyorSystem = function (level) {
    if (
      !level
      || !Array.isArray(level.conveyors)
      || !Array.isArray(level.cargo)
      || level.cargo.length === 0
    ) {
      throw new TypeError("A conveyor system requires conveyor and cargo definitions.");
    }
    if (
      !level.conveyorRecycle
      || !Number.isFinite(level.conveyorRecycle.delay)
      || level.conveyorRecycle.delay < 0
    ) {
      throw new Error(`Level "${level.id}" requires a conveyor recycle configuration.`);
    }
    if (
      !level.cargoSpawner
      || !Number.isFinite(level.cargoSpawner.interval)
      || level.cargoSpawner.interval <= 0
      || !Number.isInteger(level.cargoSpawner.maxObjects)
      || level.cargoSpawner.maxObjects < level.cargo.length
    ) {
      throw new Error(`Level "${level.id}" requires a valid cargo spawner configuration.`);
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
        || !Number.isFinite(belt.bounds.x)
        || !Number.isFinite(belt.bounds.y)
        || !Number.isFinite(belt.bounds.width)
        || !Number.isFinite(belt.bounds.height)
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

    const startBeltId = level.conveyorRecycle.startBeltId;
    if (!belts.has(startBeltId)) {
      throw new Error(`Level "${level.id}" recycles cargo to a missing conveyor.`);
    }
    const destination = level.cargoDestination;
    if (
      !destination
      || !destination.id
      || !belts.has(destination.beltId)
      || !destination.bounds
      || !Number.isFinite(destination.bounds.x)
      || !Number.isFinite(destination.bounds.y)
      || !Number.isFinite(destination.bounds.width)
      || !Number.isFinite(destination.bounds.height)
      || destination.bounds.width <= 0
      || destination.bounds.height <= 0
    ) {
      throw new Error(`Level "${level.id}" requires a valid cargo destination.`);
    }

    const route = [];
    const routeIndexByBeltId = new Map();
    const routeDistanceByBeltId = new Map();
    const visited = new Set();
    let routeBeltId = startBeltId;
    let routeLength = 0;
    while (routeBeltId) {
      if (visited.has(routeBeltId)) {
        throw new Error(`Level "${level.id}" has a circular conveyor route.`);
      }
      const belt = belts.get(routeBeltId);
      if (!belt) {
        throw new Error(`Level "${level.id}" has a broken conveyor route.`);
      }
      visited.add(routeBeltId);
      routeIndexByBeltId.set(belt.id, route.length);
      routeDistanceByBeltId.set(belt.id, routeLength);
      route.push(belt);
      routeLength += laneLength(belt);
      routeBeltId = belt.nextBeltId;
    }
    if (route.length !== belts.size) {
      throw new Error(`Level "${level.id}" has conveyors outside its cargo route.`);
    }
    if (route[route.length - 1].id !== destination.beltId) {
      throw new Error(`Cargo destination "${destination.id}" must be on the route's final conveyor.`);
    }

    const beltResistances = new Map();
    belts.forEach((belt) => beltResistances.set(belt.id, 0));
    let speedMultiplier = 1;
    let totalSpawned = 0;
    let totalDelivered = 0;
    let totalRecycled = 0;
    let nextTemplateIndex = 0;
    let spawnSequence = 0;
    let spawnElapsed = 0;
    const listeners = new Set();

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

    function getProgress(item) {
      if (item.status === "delivered" || item.status === "recycling") {
        return 1;
      }
      const beltDistance = routeDistanceByBeltId.get(item.beltId);
      return Math.min(1, Math.max(0, (beltDistance + item.distance) / routeLength));
    }

    function getObjectState(item) {
      return Object.freeze({
        id: item.id,
        sourceId: item.sourceId,
        type: item.type,
        color: item.color,
        beltId: item.beltId,
        direction: item.direction,
        width: item.width,
        height: item.height,
        x: item.x,
        y: item.y,
        rotation: item.rotation,
        progress: getProgress(item),
        status: item.status,
        visible: item.visible,
        spawnEffectRemaining: item.spawnEffectRemaining,
        turnEffectRemaining: item.turnEffectRemaining,
        deliveryEffectRemaining: item.deliveryEffectRemaining
      });
    }

    const cargo = [];

    function getCargo() {
      return cargo.map(getObjectState);
    }

    function getTracking() {
      const objects = getCargo();
      return Object.freeze({
        spawned: totalSpawned,
        moving: objects.filter((item) => item.status === "moving").length,
        delivering: objects.filter((item) => item.status === "delivered").length,
        recycling: objects.filter((item) => item.status === "recycling").length,
        delivered: totalDelivered,
        recycled: totalRecycled,
        objects: Object.freeze(objects)
      });
    }

    function emit(type, item) {
      const event = Object.freeze({
        type,
        object: item ? getObjectState(item) : null,
        tracking: getTracking()
      });
      listeners.forEach((listener) => listener(event));
    }

    function createObject(definition, id, beltId, distance) {
      const belt = belts.get(beltId);
      const item = {
        id,
        sourceId: definition.id,
        type: definition.type,
        color: definition.color,
        beltId,
        direction: belt.direction,
        width: definition.width,
        height: definition.height,
        distance,
        x: 0,
        y: 0,
        rotation: 0,
        targetRotation: 0,
        visible: true,
        status: "moving",
        recycleRemaining: 0,
        spawnEffectRemaining: spawnEffectDuration,
        turnEffectRemaining: 0,
        deliveryEffectRemaining: 0
      };
      item.rotation = objectOrientation(belt, item);
      item.targetRotation = item.rotation;
      placeCargo(item, belt);
      return item;
    }

    const templateIds = new Set();
    level.cargo.forEach((definition) => {
      const belt = belts.get(definition.beltId);
      if (!definition.id || templateIds.has(definition.id)) {
        throw new Error(`Level "${level.id}" has a missing or duplicate cargo ID.`);
      }
      if (!belt || !routeIndexByBeltId.has(definition.beltId)) {
        throw new Error(`Cargo "${definition.id}" starts outside the conveyor route.`);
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
      templateIds.add(definition.id);
      cargo.push(createObject(definition, definition.id, definition.beltId, definition.offset));
    });
    totalSpawned = cargo.length;

    function spawnCargo() {
      if (cargo.length >= level.cargoSpawner.maxObjects) {
        return false;
      }
      const template = level.cargo[nextTemplateIndex % level.cargo.length];
      nextTemplateIndex += 1;
      spawnSequence += 1;
      const item = createObject(
        template,
        `${template.id}-spawn-${spawnSequence}`,
        startBeltId,
        0
      );
      cargo.push(item);
      totalSpawned += 1;
      emit("object-spawned", item);
      return true;
    }

    function isAtDestination(item) {
      return item.beltId === destination.beltId && intersects(item, destination.bounds);
    }

    function deliver(item) {
      if (item.status !== "moving") {
        return;
      }
      item.status = "delivered";
      item.progress = 1;
      item.deliveryEffectRemaining = deliveryEffectDuration;
      totalDelivered += 1;
      emit("object-delivered", item);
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

    function updateRotation(item, delta) {
      const difference = angleDifference(item.rotation, item.targetRotation);
      if (Math.abs(difference) < 0.01) {
        item.rotation = item.targetRotation;
        return;
      }
      item.rotation = normalizeAngle(item.rotation + difference * Math.min(1, delta * 12));
    }

    function updateStationaryObject(item, delta) {
      if (item.status === "delivered") {
        item.deliveryEffectRemaining = Math.max(0, item.deliveryEffectRemaining - delta);
        if (item.deliveryEffectRemaining === 0) {
          item.status = "recycling";
          item.visible = false;
          item.recycleRemaining = level.conveyorRecycle.delay;
          emit("object-recycling", item);
        }
        return;
      }

      if (item.status === "recycling") {
        item.recycleRemaining -= delta;
        if (item.recycleRemaining <= 0) {
          item.status = "moving";
          item.visible = true;
          item.beltId = startBeltId;
          item.distance = 0;
          item.direction = belts.get(startBeltId).direction;
          item.rotation = objectOrientation(belts.get(startBeltId), item);
          item.targetRotation = item.rotation;
          item.spawnEffectRemaining = spawnEffectDuration;
          item.turnEffectRemaining = 0;
          item.deliveryEffectRemaining = 0;
          placeCargo(item, belts.get(startBeltId));
          totalRecycled += 1;
          emit("object-recycled", item);
        }
      }
    }

    function update(deltaSeconds) {
      if (!Number.isFinite(deltaSeconds) || deltaSeconds < 0) {
        throw new TypeError("Conveyor delta time must be a non-negative number.");
      }

      const delta = Math.min(deltaSeconds, 0.05);
      if (speedMultiplier === 0 || delta === 0) {
        return getCargo();
      }

      if (
        cargo.length < level.cargoSpawner.maxObjects
        && getEffectiveSpeed(belts.get(startBeltId)) > 0
      ) {
        spawnElapsed += delta;
        while (
          spawnElapsed >= level.cargoSpawner.interval
          && cargo.length < level.cargoSpawner.maxObjects
        ) {
          spawnElapsed -= level.cargoSpawner.interval;
          spawnCargo();
        }
      }

      cargo.forEach((item) => {
        item.spawnEffectRemaining = Math.max(0, item.spawnEffectRemaining - delta);
        item.turnEffectRemaining = Math.max(0, item.turnEffectRemaining - delta);
        if (item.status !== "moving") {
          updateStationaryObject(item, delta);
          return;
        }
        if (isAtDestination(item)) {
          deliver(item);
          return;
        }

        let timeRemaining = delta;
        let transitions = 0;
        while (timeRemaining > 0 && item.status === "moving") {
          const belt = belts.get(item.beltId);
          const speed = getEffectiveSpeed(belt);
          if (speed === 0) {
            break;
          }

          const timeToEnd = (laneLength(belt) - item.distance) / speed;
          if (timeRemaining < timeToEnd) {
            item.distance += speed * timeRemaining;
            timeRemaining = 0;
            placeCargo(item, belt);
            if (isAtDestination(item)) {
              deliver(item);
            }
          } else {
            item.distance = laneLength(belt);
            placeCargo(item, belt);
            timeRemaining = Math.max(0, timeRemaining - timeToEnd);
            if (isAtDestination(item)) {
              deliver(item);
              break;
            }
            if (!belt.nextBeltId) {
              throw new Error(
                `Cargo "${item.id}" reached the end of its route without detecting destination "${destination.id}".`
              );
            }

            const nextBelt = belts.get(belt.nextBeltId);
            const previousDirection = item.direction;
            item.beltId = nextBelt.id;
            item.distance = 0;
            item.direction = nextBelt.direction;
            item.targetRotation = objectOrientation(nextBelt, item);
            placeCargo(item, nextBelt);
            transitions += 1;
            emit("object-transferred", item);
            if (previousDirection !== nextBelt.direction) {
              item.turnEffectRemaining = turnEffectDuration;
              emit("object-turned", item);
            }
            if (isAtDestination(item)) {
              deliver(item);
            }
            if (transitions > route.length) {
              throw new Error(`Cargo "${item.id}" crossed too many conveyor segments in one update.`);
            }
          }
        }

        if (item.status === "moving") {
          updateRotation(item, delta);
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

    level.conveyors.forEach((belt) => beltResistances.set(belt.id, 0));
    return Object.freeze({
      update,
      getCargo,
      getTracking,
      getBeltReadouts,
      setBeltResistance,
      setSpeedMultiplier,
      subscribe(listener) {
        if (typeof listener !== "function") {
          throw new TypeError("Conveyor event subscribers must be functions.");
        }
        listeners.add(listener);
        return () => listeners.delete(listener);
      },
      get speedMultiplier() {
        return speedMultiplier;
      }
    });
  };
})(window.MarimbaRheostat);
