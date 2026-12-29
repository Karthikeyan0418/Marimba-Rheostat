"use strict";

(function (game) {
  game.rendering = game.rendering || {};

  game.rendering.createCanvasRenderer = function (canvas, context, width, height, drawFrame) {
    if (!(canvas instanceof HTMLCanvasElement) || !context || typeof drawFrame !== "function") {
      throw new TypeError("Canvas renderer requires a canvas, 2D context, and draw function.");
    }

    const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let motionSetting = "system";
    let pixelRatio = 1;
    let running = false;
    let frameId = null;
    let lastTime = 0;

    function shouldReduceMotion() {
      return motionSetting === "reduced"
        || (motionSetting === "system" && motionPreference.matches);
    }

    function renderFrame(timestamp) {
      frameId = null;
      if (!running) {
        return;
      }

      lastTime = timestamp / 1000;
      const reduced = shouldReduceMotion();
      drawFrame(context, reduced ? 0 : lastTime);
      if (!reduced) {
        frameId = window.requestAnimationFrame(renderFrame);
      }
    }

    function refresh() {
      if (frameId !== null) {
        window.cancelAnimationFrame(frameId);
        frameId = null;
      }
      if (!running) {
        return;
      }
      if (shouldReduceMotion()) {
        drawFrame(context, 0);
        return;
      }
      frameId = window.requestAnimationFrame(renderFrame);
    }

    function resize() {
      pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      refresh();
    }

    function start() {
      if (running) {
        return;
      }
      running = true;
      refresh();
    }

    function stop() {
      running = false;
      if (frameId !== null) {
        window.cancelAnimationFrame(frameId);
        frameId = null;
      }
    }

    function setMotionSetting(mode) {
      if (!["system", "reduced", "full"].includes(mode)) {
        throw new Error(`Unknown background motion setting: ${mode}`);
      }
      motionSetting = mode;
      refresh();
    }

    function renderNow() {
      drawFrame(context, shouldReduceMotion() ? 0 : lastTime);
    }

    window.addEventListener("resize", resize);
    motionPreference.addEventListener("change", refresh);
    resize();

    return Object.freeze({
      start,
      stop,
      resize,
      renderNow,
      setMotionSetting,
      get motionSetting() {
        return motionSetting;
      }
    });
  };
})(window.MarimbaRheostat);
