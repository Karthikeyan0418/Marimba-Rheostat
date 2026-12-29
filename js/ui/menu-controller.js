"use strict";

(function (game) {
  const states = game.config.states;
  const stateMachine = game.core.createStateMachine(states.BOOT);
  const menuPanel = document.getElementById("menu-panel");
  const levelOptions = document.getElementById("level-options");
  const emptyLevels = document.getElementById("empty-levels");
  const playMessage = document.getElementById("play-message");
  const motionSetting = document.getElementById("motion-setting");
  const screens = new Map();

  if (!menuPanel || !levelOptions || !emptyLevels || !playMessage || !motionSetting) {
    throw new Error("The main menu is missing a required element.");
  }

  document.querySelectorAll("[data-menu-screen]").forEach((screen) => {
    screens.set(screen.dataset.menuScreen, screen);
  });

  const screenByState = new Map([
    [states.TITLE, "title"],
    [states.LEVEL_SELECT, "level-select"],
    [states.HOW_TO_PLAY, "how-to-play"],
    [states.SETTINGS, "settings"],
    [states.CREDITS, "credits"],
    [states.LEVEL_LOADING, "level-loading"],
    [states.PLAYING, "playing"]
  ]);

  const actionHandlers = {
    play: () => startLevel(null),
    "level-select": () => stateMachine.transition(states.LEVEL_SELECT),
    "how-to-play": () => stateMachine.transition(states.HOW_TO_PLAY),
    settings: () => stateMachine.transition(states.SETTINGS),
    credits: () => stateMachine.transition(states.CREDITS),
    title: () => stateMachine.transition(states.TITLE)
  };

  function renderLevelOptions() {
    levelOptions.replaceChildren();

    const levelIds = game.config.levelOrder;
    const levels = game.config.levels;
    const playableLevels = levelIds.map((id) => {
      const level = levels[id];
      if (!level) {
        throw new Error(`Level order references missing level "${id}".`);
      }
      return level;
    });

    emptyLevels.hidden = playableLevels.length !== 0;
    levelOptions.hidden = playableLevels.length === 0;

    playableLevels.forEach((level) => {
      const button = document.createElement("button");
      button.className = "level-option";
      button.type = "button";
      button.dataset.levelId = level.id;
      button.textContent = level.name || level.id;
      levelOptions.append(button);
    });
  }

  function startLevel(levelId) {
    if (levelId && !game.config.levels[levelId]) {
      throw new Error(`Cannot start unknown level "${levelId}".`);
    }
    if (levelId) {
      game.setActiveLevel(levelId);
    }

    playMessage.textContent = levelId
      ? `${game.config.levels[levelId].name || levelId} is selected. Rheostat tuning and conveyor transport are interactive; player movement and level progression are still in development.`
      : "Rheostat tuning and conveyor transport are interactive. Player movement and level progression are still in development.";
    stateMachine.transition(states.LEVEL_LOADING, { levelId });

    window.setTimeout(() => {
      if (stateMachine.current === states.LEVEL_LOADING) {
        stateMachine.transition(states.PLAYING, { levelId });
      }
    }, 420);
  }

  function showScreen(stateChange) {
    const screenName = screenByState.get(stateChange.to);
    const activeScreen = screenName && screens.get(screenName);

    if (!activeScreen) {
      throw new Error(`No menu screen is registered for state "${stateChange.to}".`);
    }

    screens.forEach((screen) => {
      screen.hidden = screen !== activeScreen;
    });

    menuPanel.setAttribute(
      "aria-label",
      stateChange.to === states.TITLE ? "Main menu" : `${screenName.replace(/-/g, " ")} screen`
    );

    if (stateChange.from !== states.BOOT) {
      const firstButton = activeScreen.querySelector("button");
      if (firstButton) {
        firstButton.focus({ preventScroll: true });
      }
    }
  }

  menuPanel.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button || !menuPanel.contains(button)) {
      return;
    }

    if (button.dataset.levelId) {
      startLevel(button.dataset.levelId);
      return;
    }

    const action = button.dataset.gameAction;
    const handler = actionHandlers[action];
    if (!handler) {
      throw new Error(`Unknown main-menu action: ${action}`);
    }
    handler();
  });

  motionSetting.addEventListener("change", () => {
    window.dispatchEvent(new CustomEvent("marimba:motion-setting", {
      detail: { mode: motionSetting.value }
    }));
  });

  stateMachine.subscribe(showScreen);
  game.stateMachine = stateMachine;
  renderLevelOptions();
  stateMachine.transition(states.TITLE);
})(window.MarimbaRheostat);
