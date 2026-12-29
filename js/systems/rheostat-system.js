"use strict";

(function (game) {
  game.systems = game.systems || {};

  const VALUE_MIN = 0;
  const VALUE_MAX = 1;

  game.systems.rheostatContract = Object.freeze({
    requiredFields: Object.freeze([
      "id",
      "bounds",
      "initialValue",
      "targetValue",
      "tolerance",
      "linkedConveyorIds"
    ]),
    valueRange: Object.freeze({ min: VALUE_MIN, max: VALUE_MAX }),
    events: Object.freeze(["node-adjusted", "node-solved", "node-unsolved"]),
    output: "Normalized node tuning, pitch, and linked conveyor resistance."
  });

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  game.systems.createRheostatSystem = function (level, conveyorSystem) {
    if (!level || !Array.isArray(level.rheostatNodes) || !conveyorSystem) {
      throw new Error("A level and conveyor system are required for rheostat controls.");
    }

    const conveyorIds = new Set(level.conveyors.map((belt) => belt.id));
    const nodes = level.rheostatNodes.map((definition) => {
      if (!definition.id || !Array.isArray(definition.linkedConveyorIds)) {
        throw new Error("Every rheostat node needs an id and linked conveyor ids.");
      }
      if (definition.linkedConveyorIds.some((id) => !conveyorIds.has(id))) {
        throw new Error(`Rheostat node "${definition.id}" links to an unknown conveyor.`);
      }
      if (
        !Number.isFinite(definition.initialValue)
        || !Number.isFinite(definition.targetValue)
        || !Number.isFinite(definition.tolerance)
        || definition.initialValue < VALUE_MIN
        || definition.initialValue > VALUE_MAX
        || definition.targetValue < VALUE_MIN
        || definition.targetValue > VALUE_MAX
        || definition.tolerance < 0
        || definition.tolerance > VALUE_MAX
      ) {
        throw new Error(`Rheostat node "${definition.id}" has invalid tuning values.`);
      }

      const pitchRange = definition.pitchRange || [220, 880];
      if (
        !Array.isArray(pitchRange)
        || pitchRange.length !== 2
        || !pitchRange.every(Number.isFinite)
        || pitchRange[0] <= 0
        || pitchRange[1] < pitchRange[0]
      ) {
        throw new Error(`Rheostat node "${definition.id}" has an invalid pitch range.`);
      }

      return {
        ...definition,
        value: clamp(definition.initialValue, VALUE_MIN, VALUE_MAX),
        pitchRange
      };
    });
    const listeners = new Set();

    function resistanceForBelt(beltId) {
      const linkedNodes = nodes.filter((node) => node.linkedConveyorIds.includes(beltId));
      if (!linkedNodes.length) {
        return 0;
      }
      return linkedNodes.reduce((total, node) => total + node.value, 0) / linkedNodes.length;
    }

    function syncConveyorResistance() {
      level.conveyors.forEach((belt) => {
        conveyorSystem.setBeltResistance(belt.id, resistanceForBelt(belt.id));
      });
    }

    function getNodeState(node) {
      const [minPitch, maxPitch] = node.pitchRange;
      const linkedBelts = conveyorSystem.getBeltReadouts()
        .filter((belt) => node.linkedConveyorIds.includes(belt.id));
      const solved = Math.abs(node.value - node.targetValue) <= node.tolerance;

      return Object.freeze({
        id: node.id,
        bounds: node.bounds,
        value: node.value,
        resistance: node.value,
        targetValue: node.targetValue,
        tolerance: node.tolerance,
        solved,
        pitchHz: Math.round(minPitch + node.value * (maxPitch - minPitch)),
        targetPitchHz: Math.round(minPitch + node.targetValue * (maxPitch - minPitch)),
        linkedConveyorIds: node.linkedConveyorIds,
        linkedBelts: Object.freeze(linkedBelts)
      });
    }

    function emit(event) {
      listeners.forEach((listener) => listener(event));
    }

    function setValue(nodeId, value) {
      const node = nodes.find((entry) => entry.id === nodeId);
      if (!node) {
        throw new Error(`Cannot adjust unknown rheostat node "${nodeId}".`);
      }
      if (!Number.isFinite(value)) {
        throw new Error(`Rheostat value for "${nodeId}" must be a finite number.`);
      }

      const previousValue = node.value;
      const wasSolved = Math.abs(previousValue - node.targetValue) <= node.tolerance;
      node.value = Math.round(clamp(value, VALUE_MIN, VALUE_MAX) * 1000) / 1000;
      const isSolved = Math.abs(node.value - node.targetValue) <= node.tolerance;

      if (node.value !== previousValue) {
        syncConveyorResistance();
        const state = getNodeState(node);
        emit(Object.freeze({ type: "node-adjusted", node: state }));
        if (isSolved !== wasSolved) {
          emit(Object.freeze({
            type: isSolved ? "node-solved" : "node-unsolved",
            node: state
          }));
        }
      }

      return getNodeState(node);
    }

    syncConveyorResistance();

    return Object.freeze({
      getNodes() {
        return nodes.map(getNodeState);
      },
      getNode(nodeId) {
        const node = nodes.find((entry) => entry.id === nodeId);
        return node ? getNodeState(node) : null;
      },
      setValue,
      adjustBy(nodeId, delta) {
        const node = nodes.find((entry) => entry.id === nodeId);
        if (!node) {
          throw new Error(`Cannot adjust unknown rheostat node "${nodeId}".`);
        }
        if (!Number.isFinite(delta)) {
          throw new Error(`Rheostat adjustment for "${nodeId}" must be a finite number.`);
        }
        return setValue(nodeId, node.value + delta);
      },
      subscribe(listener) {
        if (typeof listener !== "function") {
          throw new Error("Rheostat event subscribers must be functions.");
        }
        listeners.add(listener);
        return () => listeners.delete(listener);
      }
    });
  };
})(window.MarimbaRheostat);
