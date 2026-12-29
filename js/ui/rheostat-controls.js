"use strict";

(function (game) {
  const panel = document.getElementById("rheostat-controls");
  if (!(panel instanceof HTMLElement)) {
    throw new Error("The rheostat controls panel is missing.");
  }

  const nodeColors = ["#ff817b", "#ffd16a", "#68f1de"];
  let unsubscribe = null;

  function renderNode(node, index) {
    const card = Array.from(panel.children)
      .find((element) => element.dataset.nodeId === node.id);
    if (!card) {
      throw new Error(`Rheostat control card "${node.id}" is missing.`);
    }

    const percent = Math.round(node.resistance * 100);
    const targetPercent = Math.round(node.targetValue * 100);
    const speedSummary = node.linkedBelts
      .map((belt) => `${belt.id.replace(/-/g, " ")} ${belt.effectiveSpeed.toFixed(1)} px/s`)
      .join(" · ");
    const selectButton = card.querySelector("[data-rheostat-select]");
    const slider = card.querySelector("[data-rheostat-slider]");
    const resistanceOutput = card.querySelector("[data-resistance-output]");
    const pitchOutput = card.querySelector("[data-pitch-output]");
    const targetPitchOutput = card.querySelector("[data-target-pitch-output]");
    const beltOutput = card.querySelector("[data-belt-speed]");
    const tuneState = card.querySelector("[data-tune-state]");
    const selected = game.getSelectedRheostatNodeId() === node.id;

    card.style.setProperty("--node-color", nodeColors[index % nodeColors.length]);
    card.classList.toggle("is-selected", selected);
    card.classList.toggle("is-solved", node.solved);
    selectButton.setAttribute("aria-pressed", String(selected));
    slider.value = String(percent);
    slider.setAttribute(
      "aria-valuetext",
      `${percent}% resistance, ${node.pitchHz} hertz. ${speedSummary}`
    );
    resistanceOutput.value = `${percent}%`;
    resistanceOutput.textContent = `${percent}%`;
    pitchOutput.textContent = `Pitch ${node.pitchHz} Hz`;
    targetPitchOutput.textContent = `Target ${node.targetPitchHz} Hz`;
    beltOutput.textContent = speedSummary;
    tuneState.textContent = node.solved
      ? "IN TUNE"
      : `TARGET ${targetPercent}% RESISTANCE`;
  }

  function renderAll() {
    game.rheostatSystem.getNodes().forEach(renderNode);
  }

  function buildCards() {
    panel.innerHTML = game.rheostatSystem.getNodes().map((node, index) => {
      const label = node.id.replace("node-", "Node ");
      const color = nodeColors[index % nodeColors.length];
      return `
        <article class="rheostat-card" data-node-id="${node.id}">
          <button class="rheostat-select" type="button" data-rheostat-select="${node.id}" aria-pressed="false">
            <span class="rheostat-node-name"><span class="rheostat-node-dot" style="--node-color: ${color}"></span>${label}</span>
            <span class="rheostat-target">Target ${Math.round(node.targetValue * 100)}%</span>
          </button>
          <label class="rheostat-resistance-label" for="rheostat-${node.id}">
            <span>Resistance</span>
            <output data-resistance-output for="rheostat-${node.id}"></output>
          </label>
          <input class="rheostat-slider" id="rheostat-${node.id}" type="range" min="0" max="100" step="1"
            value="${Math.round(node.resistance * 100)}" data-rheostat-slider data-node-id="${node.id}"
            aria-label="${label} resistance">
          <div class="rheostat-metrics">
            <span data-pitch-output></span>
            <span data-target-pitch-output></span>
          </div>
          <p class="rheostat-belt-speed" data-belt-speed></p>
          <p class="rheostat-tune-state" data-tune-state></p>
        </article>`;
    }).join("");
    renderAll();
  }

  function bindSystem() {
    if (unsubscribe) {
      unsubscribe();
    }
    buildCards();
    unsubscribe = game.rheostatSystem.subscribe(renderAll);
  }

  panel.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) {
      return;
    }
    const button = event.target.closest("[data-rheostat-select]");
    if (button) {
      game.selectRheostatNode(button.dataset.rheostatSelect);
      renderAll();
    }
  });

  panel.addEventListener("input", (event) => {
    const slider = event.target;
    if (!slider.matches("[data-rheostat-slider]")) {
      return;
    }
    const nodeId = slider.dataset.nodeId;
    const value = Number(slider.value) / 100;
    game.selectRheostatNode(nodeId);
    game.rheostatSystem.setValue(nodeId, value);
  });

  window.addEventListener("marimba:level-change", bindSystem);
  window.addEventListener("marimba:conveyor-speed", renderAll);
  window.addEventListener("marimba:rheostat-selected", renderAll);
  window.addEventListener("marimba:rheostat-refresh", renderAll);
  bindSystem();
})(window.MarimbaRheostat);
