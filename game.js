"use strict";

const canvas = document.getElementById("game-canvas");
const status = document.getElementById("canvas-status");

if (!(canvas instanceof HTMLCanvasElement) || !(status instanceof HTMLElement)) {
  throw new Error("The game canvas or its status element is missing.");
}

const context = canvas.getContext("2d");

if (!context) {
  status.textContent = "Canvas is unavailable in this browser.";
  throw new Error("Unable to create a 2D canvas context.");
}

context.fillStyle = "#182630";
context.fillRect(0, 0, canvas.width, canvas.height);

context.fillStyle = "#f2f5f7";
context.textAlign = "center";
context.textBaseline = "middle";
context.font = "28px Arial, Helvetica, sans-serif";
context.fillText("Canvas ready", canvas.width / 2, canvas.height / 2 - 18);

context.fillStyle = "#bdc9d0";
context.font = "16px Arial, Helvetica, sans-serif";
context.fillText("Gameplay not implemented", canvas.width / 2, canvas.height / 2 + 22);

status.textContent = "Canvas initialized. Gameplay has not been implemented.";
