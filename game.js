"use strict";

const canvas = document.getElementById("game-canvas");
const status = document.getElementById("canvas-status");
const conveyorSpeedInput = document.getElementById("conveyor-speed");

if (
  !(canvas instanceof HTMLCanvasElement)
  || !(status instanceof HTMLElement)
  || !(conveyorSpeedInput instanceof HTMLInputElement)
) {
  throw new Error("The game canvas, status element, or conveyor speed control is missing.");
}

const context = canvas.getContext("2d");

if (!context) {
  status.textContent = "Canvas is unavailable in this browser.";
  throw new Error("Unable to create a 2D canvas context.");
}

const SCENE_WIDTH = 960;
const SCENE_HEIGHT = 540;
const game = window.MarimbaRheostat;
const nodeColors = ["#ff817b", "#ffd16a", "#68f1de"];
let activeLevelId = game.config.levelOrder[0];
let speedMultiplier = Number(conveyorSpeedInput.value);
let activeConveyorSystem = game.systems.createConveyorSystem(game.config.levels[activeLevelId]);
let activeRheostatSystem = game.systems.createRheostatSystem(
  game.config.levels[activeLevelId],
  activeConveyorSystem
);
let hoveredNodeId = null;
let selectedNodeId = null;
let pointerDrag = null;
let lastSimulationTime = null;
activeConveyorSystem.setSpeedMultiplier(speedMultiplier);

function getActiveLevel() {
  const level = game.config.levels[activeLevelId];
  if (!level) {
    throw new Error(`The active visual level "${activeLevelId}" is not configured.`);
  }
  return level;
}

function roundedRect(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawGlow(ctx, x, y, radius, color, alpha) {
  const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
  glow.addColorStop(0, color.replace("ALPHA", alpha));
  glow.addColorStop(1, color.replace("ALPHA", "0"));
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function drawBackground(ctx, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, SCENE_HEIGHT);
  sky.addColorStop(0, "#171b3b");
  sky.addColorStop(0.48, "#242449");
  sky.addColorStop(1, "#11172c");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, SCENE_WIDTH, SCENE_HEIGHT);

  drawGlow(ctx, 480, 270, 345, "rgba(112, 80, 193, ALPHA)", 0.28);
  drawGlow(ctx, 480, 392, 250, "rgba(39, 195, 196, ALPHA)", 0.13);

  for (let i = 0; i < 64; i += 1) {
    const x = (i * 157 + 29) % SCENE_WIDTH;
    const y = (i * 71 + 18) % 270;
    const twinkle = 0.35 + (Math.sin(time * 1.2 + i) + 1) * 0.22;
    ctx.fillStyle = `rgba(220, 226, 255, ${twinkle})`;
    ctx.beginPath();
    ctx.arc(x, y, i % 7 === 0 ? 1.5 : 0.8, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.save();
  ctx.lineWidth = 1;
  for (let i = 0; i < 6; i += 1) {
    ctx.strokeStyle = `rgba(177, 158, 255, ${0.2 - i * 0.022})`;
    ctx.beginPath();
    ctx.ellipse(480, 271, 152 + i * 67, 107 + i * 35, 0, Math.PI, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  for (let row = 0; row < 5; row += 1) {
    const y = 144 + row * 34;
    const halfWidth = 235 + row * 51;
    const seats = 25 + row * 5;
    for (let seat = 0; seat < seats; seat += 1) {
      const x = 480 - halfWidth + (seat / (seats - 1)) * halfWidth * 2;
      const hue = (seat * 23 + row * 42) % 360;
      const flicker = 0.4 + (Math.sin(time * 0.7 + seat * 0.9 + row) + 1) * 0.1;
      roundedRect(ctx, x - 4, y, 8, 13, 3);
      ctx.fillStyle = `hsla(${hue}, 77%, 69%, ${flicker})`;
      ctx.fill();
      roundedRect(ctx, x - 5, y + 9, 10, 4, 2);
      ctx.fillStyle = "rgba(25, 27, 57, 0.9)";
      ctx.fill();
    }
  }

  const floor = ctx.createLinearGradient(0, 425, 0, 520);
  floor.addColorStop(0, "rgba(100, 112, 168, 0.22)");
  floor.addColorStop(1, "rgba(11, 17, 34, 0.98)");
  ctx.fillStyle = floor;
  ctx.beginPath();
  ctx.moveTo(0, 432);
  ctx.quadraticCurveTo(480, 388, 960, 432);
  ctx.lineTo(960, 540);
  ctx.lineTo(0, 540);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = "rgba(158, 177, 232, 0.18)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 432);
  ctx.quadraticCurveTo(480, 388, 960, 432);
  ctx.stroke();

  for (let i = 0; i < 9; i += 1) {
    const y = 455 + i * 13;
    ctx.strokeStyle = `rgba(120, 148, 207, ${0.11 - i * 0.008})`;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(SCENE_WIDTH, y);
    ctx.stroke();
  }
}

function drawSpotlights(ctx, time) {
  const beams = [
    { x: 116, color: "rgba(95, 224, 246, 0.11)", drift: 8 },
    { x: 844, color: "rgba(255, 129, 166, 0.12)", drift: -8 },
    { x: 480, color: "rgba(255, 221, 127, 0.1)", drift: 5 }
  ];

  beams.forEach((beam, index) => {
    const sway = Math.sin(time * 0.45 + index * 2) * beam.drift;
    const endX = 480 + sway;
    const gradient = ctx.createLinearGradient(beam.x, 75, endX, 428);
    gradient.addColorStop(0, beam.color);
    gradient.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.moveTo(beam.x - 12, 75);
    ctx.lineTo(beam.x + 12, 75);
    ctx.lineTo(endX + 110, 428);
    ctx.lineTo(endX - 110, 428);
    ctx.closePath();
    ctx.fill();

    drawGlow(ctx, beam.x, 78, 22, "rgba(255, 225, 156, ALPHA)", 0.75);
  });
}

function drawGear(ctx, x, y, radius, time, color, reverse) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(time * (reverse ? -0.28 : 0.28));
  ctx.shadowColor = color;
  ctx.shadowBlur = 14;
  ctx.fillStyle = "#273252";
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;

  ctx.beginPath();
  for (let tooth = 0; tooth < 24; tooth += 1) {
    const angle = (tooth / 24) * Math.PI * 2;
    const toothRadius = tooth % 3 === 0 ? radius : radius * 0.83;
    const pointX = Math.cos(angle) * toothRadius;
    const pointY = Math.sin(angle) * toothRadius;
    if (tooth === 0) {
      ctx.moveTo(pointX, pointY);
    } else {
      ctx.lineTo(pointX, pointY);
    }
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.shadowBlur = 0;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.53, 0, Math.PI * 2);
  ctx.fillStyle = "#151c36";
  ctx.fill();
  ctx.strokeStyle = "rgba(226, 235, 255, 0.5)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.14, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function drawMarimba(ctx, time) {
  ctx.save();
  ctx.shadowColor = "rgba(84, 230, 226, 0.2)";
  ctx.shadowBlur = 28;
  const housing = ctx.createLinearGradient(0, 280, 0, 411);
  housing.addColorStop(0, "#51527c");
  housing.addColorStop(0.34, "#30385f");
  housing.addColorStop(1, "#171f3c");
  roundedRect(ctx, 294, 307, 372, 111, 18);
  ctx.fillStyle = housing;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = "rgba(173, 225, 245, 0.55)";
  ctx.lineWidth = 2;
  ctx.stroke();

  roundedRect(ctx, 322, 287, 316, 37, 12);
  ctx.fillStyle = "#242d4f";
  ctx.fill();
  ctx.strokeStyle = "rgba(164, 186, 235, 0.45)";
  ctx.stroke();

  for (let i = 0; i < 9; i += 1) {
    const x = 342 + i * 34;
    const height = [24, 32, 20, 37, 28, 40, 25, 34, 22][i];
    const hue = [186, 205, 238, 267, 286, 325, 350, 29, 47][i];
    const color = `hsl(${hue}, 85%, 68%)`;
    const bar = ctx.createLinearGradient(x, 0, x + 25, 0);
    bar.addColorStop(0, `hsla(${hue}, 75%, 48%, 1)`);
    bar.addColorStop(0.5, color);
    bar.addColorStop(1, `hsla(${hue}, 86%, 45%, 1)`);
    roundedRect(ctx, x, 317 - height * 0.35, 25, height, 6);
    ctx.fillStyle = bar;
    ctx.shadowColor = color;
    ctx.shadowBlur = 10;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.52)";
    ctx.lineWidth = 1;
    ctx.stroke();

    const pulse = Math.max(0, Math.sin(time * 2.2 + i * 0.9));
    const malletY = 265 + pulse * 8;
    ctx.strokeStyle = "rgba(246, 222, 193, 0.68)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 12, 244);
    ctx.lineTo(x + 12, malletY);
    ctx.stroke();
    ctx.fillStyle = i % 2 === 0 ? "#ffe3a1" : "#ff9b90";
    ctx.shadowColor = ctx.fillStyle;
    ctx.shadowBlur = 10 + pulse * 10;
    ctx.beginPath();
    ctx.arc(x + 12, malletY, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  roundedRect(ctx, 324, 340, 312, 55, 11);
  ctx.fillStyle = "rgba(11, 17, 36, 0.65)";
  ctx.fill();
  ctx.strokeStyle = "rgba(160, 184, 231, 0.25)";
  ctx.stroke();

  ctx.restore();

  drawGear(ctx, 279, 356, 26, time, "#ff9f7b", false);
  drawGear(ctx, 681, 356, 23, time, "#67e9df", true);

  ctx.fillStyle = "rgba(223, 230, 255, 0.65)";
  ctx.font = "700 9px 'Trebuchet MS', sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("RHYTHM FOUNDRY  •  MK-03", 480, 407);
}

function drawPlatform(ctx, bounds) {
  const surface = ctx.createLinearGradient(bounds.x, bounds.y, bounds.x, bounds.y + bounds.height);
  surface.addColorStop(0, "#6a7193");
  surface.addColorStop(0.16, "#424b70");
  surface.addColorStop(1, "#202944");
  roundedRect(ctx, bounds.x, bounds.y, bounds.width, bounds.height, 7);
  ctx.fillStyle = surface;
  ctx.fill();
  ctx.strokeStyle = "rgba(191, 211, 255, 0.6)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = "rgba(111, 244, 226, 0.68)";
  roundedRect(ctx, bounds.x + 7, bounds.y + 3, bounds.width - 14, 2, 1);
  ctx.fill();

  const rivetCount = Math.max(2, Math.floor(bounds.width / 88));
  for (let index = 0; index < rivetCount; index += 1) {
    const x = bounds.x + 16 + (index / (rivetCount - 1)) * (bounds.width - 32);
    ctx.beginPath();
    ctx.arc(x, bounds.y + bounds.height - 7, 1.5, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(221, 229, 255, 0.42)";
    ctx.fill();
  }
}

function drawDrumStack(ctx, bounds) {
  const drumHeight = bounds.height * 0.53;
  const frontY = bounds.y + bounds.height - drumHeight;
  const drum = ctx.createLinearGradient(bounds.x, frontY, bounds.x + bounds.width, frontY);
  drum.addColorStop(0, "#ae4d78");
  drum.addColorStop(0.46, "#754c9c");
  drum.addColorStop(1, "#3d4778");
  roundedRect(ctx, bounds.x, frontY, bounds.width, drumHeight, 10);
  ctx.fillStyle = drum;
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 191, 220, 0.8)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(bounds.x + bounds.width / 2, frontY + 3, bounds.width / 2, 8, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#f4b6d0";
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 232, 243, 0.9)";
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(bounds.x + bounds.width / 2, frontY + drumHeight * 0.54, bounds.width * 0.34, drumHeight * 0.31, 0, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(255, 209, 233, 0.48)";
  ctx.lineWidth = 2;
  ctx.stroke();

  const smaller = bounds.width * 0.62;
  roundedRect(ctx, bounds.x + (bounds.width - smaller) / 2, bounds.y, smaller, drumHeight * 0.52, 7);
  ctx.fillStyle = "#52639b";
  ctx.fill();
  ctx.strokeStyle = "rgba(162, 222, 255, 0.74)";
  ctx.stroke();
}

function drawCrate(ctx, bounds) {
  const crate = ctx.createLinearGradient(bounds.x, bounds.y, bounds.x + bounds.width, bounds.y + bounds.height);
  crate.addColorStop(0, "#d18a59");
  crate.addColorStop(1, "#785274");
  roundedRect(ctx, bounds.x, bounds.y, bounds.width, bounds.height, 7);
  ctx.fillStyle = crate;
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 218, 156, 0.82)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.strokeStyle = "rgba(255, 224, 173, 0.63)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(bounds.x + 8, bounds.y + 8);
  ctx.lineTo(bounds.x + bounds.width - 8, bounds.y + bounds.height - 8);
  ctx.moveTo(bounds.x + bounds.width - 8, bounds.y + 8);
  ctx.lineTo(bounds.x + 8, bounds.y + bounds.height - 8);
  ctx.stroke();
}

function drawCymbalStand(ctx, bounds) {
  const centerX = bounds.x + bounds.width / 2;
  ctx.strokeStyle = "rgba(223, 230, 255, 0.85)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(centerX, bounds.y + 17);
  ctx.lineTo(centerX, bounds.y + bounds.height - 4);
  ctx.moveTo(centerX, bounds.y + bounds.height - 4);
  ctx.lineTo(bounds.x + 3, bounds.y + bounds.height);
  ctx.moveTo(centerX, bounds.y + bounds.height - 4);
  ctx.lineTo(bounds.x + bounds.width - 3, bounds.y + bounds.height);
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(centerX, bounds.y + 13, bounds.width * 0.72, 6, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#ffd36b";
  ctx.shadowColor = "#ffb85c";
  ctx.shadowBlur = 13;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = "rgba(255, 242, 192, 0.9)";
  ctx.stroke();
}

function drawSolids(ctx, level) {
  level.solids.forEach((solid) => {
    if (solid.type === "platform") {
      drawPlatform(ctx, solid.bounds);
    } else if (solid.type === "drum-stack") {
      drawDrumStack(ctx, solid.bounds);
    } else if (solid.type === "crate") {
      drawCrate(ctx, solid.bounds);
    } else if (solid.type === "cymbal-stand") {
      drawCymbalStand(ctx, solid.bounds);
    } else {
      throw new Error(`Unknown visual solid type: ${solid.type}`);
    }
  });
}

function drawChevron(ctx, x, y, direction) {
  ctx.beginPath();
  if (direction === "right") {
    ctx.moveTo(x - 5, y - 6);
    ctx.lineTo(x + 2, y);
    ctx.lineTo(x - 5, y + 6);
  } else if (direction === "left") {
    ctx.moveTo(x + 5, y - 6);
    ctx.lineTo(x - 2, y);
    ctx.lineTo(x + 5, y + 6);
  } else if (direction === "up") {
    ctx.moveTo(x - 6, y + 5);
    ctx.lineTo(x, y - 2);
    ctx.lineTo(x + 6, y + 5);
  } else if (direction === "down") {
    ctx.moveTo(x - 6, y - 5);
    ctx.lineTo(x, y + 2);
    ctx.lineTo(x + 6, y - 5);
  } else {
    throw new Error(`Unknown conveyor direction: ${direction}`);
  }
  ctx.stroke();
}

function drawConveyor(ctx, belt, time, effectiveSpeed) {
  const bounds = belt.bounds;
  const active = belt.enabled && effectiveSpeed > 0;
  const track = ctx.createLinearGradient(bounds.x, bounds.y, bounds.x, bounds.y + bounds.height);
  track.addColorStop(0, active ? "#626b8d" : "#444a60");
  track.addColorStop(0.45, "#252d49");
  track.addColorStop(1, "#151d35");

  roundedRect(ctx, bounds.x, bounds.y, bounds.width, bounds.height, Math.min(12, bounds.height / 2));
  ctx.fillStyle = track;
  ctx.fill();
  ctx.strokeStyle = active ? "rgba(105, 244, 226, 0.86)" : "rgba(142, 154, 186, 0.45)";
  ctx.lineWidth = 2;
  ctx.shadowColor = active ? "rgba(68, 237, 224, 0.7)" : "transparent";
  ctx.shadowBlur = active ? 12 : 0;
  ctx.stroke();
  ctx.shadowBlur = 0;

  ctx.save();
  roundedRect(ctx, bounds.x + 4, bounds.y + 4, bounds.width - 8, bounds.height - 8, Math.min(8, bounds.height / 2));
  ctx.clip();
  ctx.strokeStyle = active ? "rgba(116, 244, 225, 0.82)" : "rgba(159, 169, 197, 0.44)";
  ctx.lineWidth = 2.5;

  const spacing = 31;
  const offset = active ? (time * effectiveSpeed) % spacing : 0;
  if (bounds.width >= bounds.height) {
    for (let x = bounds.x - spacing + offset; x < bounds.x + bounds.width + spacing; x += spacing) {
      drawChevron(ctx, x + spacing / 2, bounds.y + bounds.height / 2, belt.direction);
    }
  } else {
    for (let y = bounds.y + bounds.height + spacing - offset; y > bounds.y - spacing; y -= spacing) {
      drawChevron(ctx, bounds.x + bounds.width / 2, y - spacing / 2, belt.direction);
    }
  }
  ctx.restore();

  if (bounds.width >= bounds.height) {
    [bounds.x + 7, bounds.x + bounds.width - 7].forEach((x) => {
      ctx.beginPath();
      ctx.arc(x, bounds.y + bounds.height / 2, Math.min(7, bounds.height / 4), 0, Math.PI * 2);
      ctx.fillStyle = "#11192e";
      ctx.fill();
      ctx.strokeStyle = active ? "#ff9e80" : "#8791ab";
      ctx.lineWidth = 2;
      ctx.stroke();
    });
  }
}

function drawRheostatWiring(ctx, level) {
  level.rheostatNodes.forEach((node, index) => {
    const startX = node.bounds.x + node.bounds.width / 2;
    const startY = node.bounds.y + node.bounds.height;
    node.linkedConveyorIds.forEach((beltId) => {
      const belt = level.conveyors.find((item) => item.id === beltId);
      if (!belt) {
        throw new Error(`Rheostat node "${node.id}" links to missing conveyor "${beltId}".`);
      }

      const endX = belt.bounds.x + belt.bounds.width / 2;
      const endY = belt.bounds.y + belt.bounds.height / 2;
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.bezierCurveTo(startX, startY + 16, endX, endY - 18, endX, endY);
      ctx.strokeStyle = `${nodeColors[index % nodeColors.length]}55`;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([3, 5]);
      ctx.stroke();
      ctx.setLineDash([]);
    });
  });
}

function drawSpawnMarker(ctx, spawn, time, isHighlighted) {
  const pulse = 0.5 + (Math.sin(time * 2) + 1) * 0.18;
  drawGlow(ctx, spawn.x, spawn.y, isHighlighted ? 62 : 44, "rgba(102, 242, 227, ALPHA)", pulse);

  ctx.save();
  ctx.setLineDash([4, 5]);
  ctx.strokeStyle = `rgba(102, 242, 227, ${0.48 + pulse * 0.3})`;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(spawn.x, spawn.y, 27 + pulse * 3, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  roundedRect(ctx, spawn.x - 8, spawn.y - 22, 16, 22, 6);
  ctx.fillStyle = "#68dccc";
  ctx.shadowColor = "#66f2e3";
  ctx.shadowBlur = isHighlighted ? 18 : 9;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.beginPath();
  ctx.arc(spawn.x, spawn.y - 27, 7, 0, Math.PI * 2);
  ctx.fillStyle = "#ffe0a0";
  ctx.fill();
  ctx.fillStyle = "#222c4b";
  ctx.beginPath();
  ctx.arc(spawn.x - 2, spawn.y - 28, 1, 0, Math.PI * 2);
  ctx.arc(spawn.x + 2, spawn.y - 28, 1, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#d7e9f8";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(spawn.x + 15, spawn.y - 12);
  ctx.lineTo(spawn.x + 15, spawn.y - 50);
  ctx.stroke();
  ctx.fillStyle = "#66f2e3";
  ctx.beginPath();
  ctx.moveTo(spawn.x + 16, spawn.y - 49);
  ctx.lineTo(spawn.x + 34, spawn.y - 43);
  ctx.lineTo(spawn.x + 16, spawn.y - 36);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.textAlign = "center";
  ctx.font = "800 8px 'Trebuchet MS', sans-serif";
  ctx.fillStyle = "#9af7e8";
  ctx.fillText("START", spawn.x, spawn.y + 17);
}

function drawDestination(ctx, exit, time, isHighlighted) {
  const bounds = exit.bounds;
  const centerX = bounds.x + bounds.width / 2;
  const centerY = bounds.y + bounds.height / 2;
  const pulse = 0.76 + (Math.sin(time * 2.6) + 1) * 0.12;
  drawGlow(ctx, centerX, centerY, isHighlighted ? 88 : 67, "rgba(255, 211, 107, ALPHA)", pulse * 0.55);

  ctx.save();
  roundedRect(ctx, bounds.x, bounds.y, bounds.width, bounds.height, bounds.width / 2);
  ctx.fillStyle = "rgba(22, 29, 57, 0.7)";
  ctx.fill();
  ctx.lineWidth = isHighlighted ? 4 : 2.5;
  ctx.strokeStyle = "#ffd36b";
  ctx.shadowColor = "#ffc65f";
  ctx.shadowBlur = 13 * pulse;
  ctx.stroke();
  ctx.shadowBlur = 0;

  ctx.beginPath();
  ctx.ellipse(centerX, centerY, bounds.width * 0.28, bounds.height * 0.36, 0, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(255, 228, 158, 0.83)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(centerX, centerY, 5 + pulse * 2, 0, Math.PI * 2);
  ctx.fillStyle = "#fff2c7";
  ctx.shadowColor = "#ffd36b";
  ctx.shadowBlur = 17;
  ctx.fill();
  ctx.restore();

  ctx.textAlign = "center";
  ctx.font = "800 8px 'Trebuchet MS', sans-serif";
  ctx.fillStyle = "#ffe5a0";
  ctx.fillText("DESTINATION", centerX, bounds.y - 8);
}

function drawCargo(ctx, items, time) {
  items.forEach((item) => {
    if (!item.visible) {
      return;
    }

    const centerX = item.x + item.width / 2;
    const centerY = item.y + item.height / 2;

    if (item.spawnEffectRemaining > 0) {
      const progress = 1 - item.spawnEffectRemaining / 0.65;
      ctx.save();
      ctx.globalAlpha = item.spawnEffectRemaining / 0.65;
      ctx.strokeStyle = item.color;
      ctx.lineWidth = 2;
      ctx.shadowColor = item.color;
      ctx.shadowBlur = 12 + Math.sin(time * 10) * 3;
      ctx.beginPath();
      ctx.arc(centerX, centerY, 9 + progress * 17, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    if (item.turnEffectRemaining > 0) {
      const pulse = 0.55 + Math.sin(time * 28) * 0.2;
      ctx.save();
      ctx.globalAlpha = item.turnEffectRemaining / 0.28;
      ctx.strokeStyle = `rgba(255, 218, 130, ${pulse})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(centerX, centerY, 16 + pulse * 3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(centerX - 20, centerY);
      ctx.lineTo(centerX - 14, centerY);
      ctx.moveTo(centerX + 14, centerY);
      ctx.lineTo(centerX + 20, centerY);
      ctx.moveTo(centerX, centerY - 20);
      ctx.lineTo(centerX, centerY - 14);
      ctx.moveTo(centerX, centerY + 14);
      ctx.lineTo(centerX, centerY + 20);
      ctx.stroke();
      ctx.restore();
    }

    if (item.status === "delivered") {
      const progress = 1 - item.deliveryEffectRemaining / 0.6;
      ctx.save();
      ctx.globalAlpha = item.deliveryEffectRemaining / 0.6;
      ctx.strokeStyle = "#ffe28a";
      ctx.lineWidth = 2;
      ctx.shadowColor = "#ffd36b";
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.arc(centerX, centerY, 9 + progress * 25, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(centerX, centerY);
    ctx.rotate(item.rotation);
    ctx.globalAlpha = item.status === "delivered"
      ? Math.max(0.15, item.deliveryEffectRemaining / 0.6)
      : 1;
    ctx.shadowColor = item.color;
    ctx.shadowBlur = 9;
    const x = -item.width / 2;
    const y = -item.height / 2;
    if (item.type === "canister") {
      roundedRect(ctx, x, y, item.width, item.height, item.width / 2);
      ctx.fillStyle = item.color;
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = "rgba(255, 255, 255, 0.8)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, y + 5, item.width / 2, 3, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (item.type === "case") {
      roundedRect(ctx, x, y, item.width, item.height, 5);
      ctx.fillStyle = item.color;
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = "rgba(22, 27, 52, 0.75)";
      roundedRect(ctx, x + item.width * 0.42, y + 3, 3, item.height - 6, 1);
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.72)";
      ctx.stroke();
    } else if (item.type === "crate") {
      roundedRect(ctx, x, y, item.width, item.height, 4);
      ctx.fillStyle = item.color;
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = "rgba(255, 255, 255, 0.74)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + 5, y + 5);
      ctx.lineTo(x + item.width - 5, y + item.height - 5);
      ctx.moveTo(x + item.width - 5, y + 5);
      ctx.lineTo(x + 5, y + item.height - 5);
      ctx.stroke();
    } else {
      ctx.restore();
      throw new Error(`Unknown conveyor cargo type: ${item.type}`);
    }
    ctx.restore();
  });
}

function drawCargoDestination(ctx, destination, time, deliveredCount) {
  const bounds = destination.bounds;
  const centerX = bounds.x + bounds.width / 2;
  const centerY = bounds.y + bounds.height / 2;
  const pulse = 0.7 + (Math.sin(time * 3.2) + 1) * 0.12;

  drawGlow(ctx, centerX, centerY, 40 + pulse * 7, "rgba(255, 211, 107, ALPHA)", 0.24 * pulse);
  ctx.save();
  ctx.setLineDash([3, 4]);
  ctx.strokeStyle = `rgba(255, 219, 134, ${0.45 + pulse * 0.35})`;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(centerX, centerY, 17 + pulse * 2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.arc(centerX, centerY, 5 + pulse, 0, Math.PI * 2);
  ctx.fillStyle = "#fff0b7";
  ctx.shadowColor = "#ffd36b";
  ctx.shadowBlur = 12;
  ctx.fill();
  ctx.restore();

  ctx.textAlign = "center";
  ctx.font = "800 7px 'Trebuchet MS', sans-serif";
  ctx.fillStyle = "#ffe5a0";
  ctx.fillText(`CARGO OUT · ${deliveredCount}`, centerX, centerY + 31);
}

function drawLevelObjects(ctx, level, time, cargo, beltReadouts, tracking) {
  drawSolids(ctx, level);
  drawMarimba(ctx, time);
  drawRheostatWiring(ctx, level);

  activeRheostatSystem.getNodes().forEach((node, index) => {
    const highlighted = node.id === hoveredNodeId || node.id === selectedNodeId;
    drawRheostatNode(ctx, node, index, time, highlighted);
  });

  const beltSpeeds = new Map(beltReadouts.map((belt) => [belt.id, belt.effectiveSpeed]));
  level.conveyors.forEach((belt) => drawConveyor(ctx, belt, time, beltSpeeds.get(belt.id)));
  drawCargoDestination(ctx, level.cargoDestination, time, tracking.delivered);
  drawCargo(ctx, cargo, time);
  drawSpawnMarker(ctx, level.playerSpawn, time, hoveredNodeId === "player-start");
  drawDestination(ctx, level.exit, time, hoveredNodeId === level.exit.id);
}

function drawRheostatNode(ctx, node, index, time, isHighlighted) {
  const x = node.bounds.x + node.bounds.width / 2;
  const y = node.bounds.y + node.bounds.height / 2;
  const color = nodeColors[index % nodeColors.length];
  const pulse = 0.78 + (Math.sin(time * 2.4 + index * 1.7) + 1) * 0.11;
  const emphasis = isHighlighted ? 1.6 : 1;
  drawGlow(
    ctx,
    x,
    y,
    isHighlighted ? 65 : 47,
    node.solved ? "rgba(126, 255, 198, ALPHA)" : "rgba(255, 255, 255, ALPHA)",
    (isHighlighted ? 0.18 : 0.09) * pulse
  );

  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = node.solved ? "#7effc6" : color;
  ctx.lineWidth = isHighlighted ? 3 : 2;
  ctx.shadowColor = node.solved ? "#7effc6" : color;
  ctx.shadowBlur = 11 * pulse * emphasis;
  ctx.beginPath();
  ctx.arc(0, 0, 26, 0, Math.PI * 2);
  ctx.stroke();
  ctx.shadowBlur = 0;

  for (let tick = 0; tick < 12; tick += 1) {
    const angle = (tick / 12) * Math.PI * 2 - Math.PI / 2;
    const inner = tick % 3 === 0 ? 29 : 31;
    const outer = tick % 3 === 0 ? 36 : 34;
    ctx.strokeStyle = (tick + 1) / 12 <= node.value
      ? color
      : "rgba(220, 228, 255, 0.4)";
    ctx.lineWidth = tick % 3 === 0 ? 2 : 1;
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * inner, Math.sin(angle) * inner);
    ctx.lineTo(Math.cos(angle) * outer, Math.sin(angle) * outer);
    ctx.stroke();
  }

  const targetAngle = -Math.PI / 2 + node.targetValue * Math.PI * 2;
  ctx.beginPath();
  ctx.moveTo(Math.cos(targetAngle) * 28, Math.sin(targetAngle) * 28);
  ctx.lineTo(Math.cos(targetAngle) * 38, Math.sin(targetAngle) * 38);
  ctx.strokeStyle = "#fff4ca";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, 18, 0, Math.PI * 2);
  ctx.fillStyle = "#19213c";
  ctx.fill();
  ctx.strokeStyle = "rgba(242, 244, 255, 0.68)";
  ctx.lineWidth = 1;
  ctx.stroke();

  const dialAngle = -Math.PI / 2 + node.value * Math.PI * 2;
  ctx.rotate(dialAngle);
  roundedRect(ctx, -2, -15, 4, 17, 2);
  ctx.fillStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = 8;
  ctx.fill();
  ctx.restore();

  ctx.textAlign = "center";
  ctx.font = "700 8px 'Trebuchet MS', sans-serif";
  ctx.fillStyle = node.solved ? "#95ffd2" : "rgba(232, 239, 255, 0.83)";
  ctx.fillText(
    `${node.id.replace("node-", "NODE ").toUpperCase()} · ${Math.round(node.value * 100)}%`,
    x,
    y + 51
  );
}

function drawDecor(ctx, time) {
  ctx.textAlign = "left";
  ctx.font = "700 10px 'Trebuchet MS', sans-serif";
  ctx.fillStyle = "rgba(222, 224, 255, 0.67)";
  ctx.fillText("THE GRAND AMPHITHEATER", 34, 38);
  ctx.textAlign = "right";
  ctx.fillStyle = "rgba(114, 244, 226, 0.8)";
  ctx.fillText(`MASTER DRIVE  ${speedMultiplier.toFixed(2)}×`, 926, 38);

  ctx.textAlign = "center";
  ctx.font = "700 8px 'Trebuchet MS', sans-serif";
  ctx.fillStyle = "rgba(237, 203, 255, 0.72)";
  ctx.fillText("A STAGE FOR SOUND & SPARK", 480, 88);

  const sparks = [
    [186, 351, 0.2],
    [754, 326, 1.4],
    [211, 259, 2.5],
    [751, 245, 3.2],
    [306, 207, 4.1],
    [662, 221, 5.4]
  ];
  sparks.forEach(([x, y, phase], index) => {
    const shimmer = 0.5 + (Math.sin(time * 2 + phase) + 1) * 0.25;
    const driftY = Math.sin(time * 0.8 + phase) * 5;
    ctx.fillStyle = `rgba(255, 220, 142, ${shimmer})`;
    ctx.shadowColor = "#ffd98b";
    ctx.shadowBlur = 9;
    ctx.beginPath();
    ctx.arc(x + Math.sin(time * 0.5 + phase) * 4, y + driftY, index % 2 === 0 ? 2 : 1.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  });

  const vignette = ctx.createRadialGradient(480, 275, 190, 480, 275, 600);
  vignette.addColorStop(0, "rgba(6, 10, 24, 0)");
  vignette.addColorStop(1, "rgba(5, 8, 19, 0.53)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, SCENE_WIDTH, SCENE_HEIGHT);
}

function drawScene(ctx, time) {
 const level = getActiveLevel();
 const deltaTime = lastSimulationTime === null || time < lastSimulationTime
   ? 0
   : Math.min(time - lastSimulationTime, 0.05);
 lastSimulationTime = time;
 const cargo = activeConveyorSystem.update(deltaTime);
 const beltReadouts = activeConveyorSystem.getBeltReadouts();

 ctx.clearRect(0, 0, SCENE_WIDTH, SCENE_HEIGHT);
 drawBackground(ctx, time);
 drawSpotlights(ctx, time);
 drawLevelObjects(ctx, level, time, cargo, beltReadouts);
 drawDecor(ctx, time);
}

function findCanvasTarget(point, level) {
 for (let index = 0; index < level.rheostatNodes.length; index += 1) {
   const node = level.rheostatNodes[index];
   const centerX = node.bounds.x + node.bounds.width / 2;
   const centerY = node.bounds.y + node.bounds.height / 2;
   const distanceX = point.x - centerX;
   const distanceY = point.y - centerY;
   if (distanceX * distanceX + distanceY * distanceY <= 42 * 42) {
     return { id: node.id, kind: "node", index };
   }
 }

 const exit = level.exit.bounds;
 if (
   point.x >= exit.x
   && point.x <= exit.x + exit.width
   && point.y >= exit.y
   && point.y <= exit.y + exit.height
 ) {
   return { id: level.exit.id, kind: "exit" };
 }

 const spawnX = point.x - level.playerSpawn.x;
 const spawnY = point.y - level.playerSpawn.y;
 if (spawnX * spawnX + spawnY * spawnY <= 32 * 32) {
   return { id: "player-start", kind: "spawn" };
 }

 return null;
}

function pointerPosition(event) {
 const rect = canvas.getBoundingClientRect();
 return {
   x: ((event.clientX - rect.left) / rect.width) * SCENE_WIDTH,
   y: ((event.clientY - rect.top) / rect.height) * SCENE_HEIGHT
 };
}

function describeTarget(target) {
 if (!target) {
   return "Select a rheostat node to tune its pitch and conveyor resistance.";
 }
 if (target.kind === "node") {
   return describeRheostatNode(activeRheostatSystem.getNode(target.id));
 }
 if (target.kind === "exit") {
   return "Destination marker. Level completion is not active in this preview.";
 }
 return "Player starting point. Character movement is not active in this preview.";
}

function describeRheostatNode(node) {
 if (!node) {
   return "Select a rheostat node to tune its pitch and conveyor resistance.";
 }
 const label = node.id.replace("node-", "Node ");
 const lanes = node.linkedBelts
   .map((belt) => `${belt.id.replace(/-/g, " ")} ${belt.effectiveSpeed.toFixed(1)} px/s`)
   .join(", ");
 return `${label}: ${Math.round(node.resistance * 100)}% resistance, ${node.pitchHz} Hz. `
   + `${node.solved ? "In tune" : `Tune to ${Math.round(node.targetValue * 100)}%`}. `
   + `Linked belt speed: ${lanes}.`;
}

function selectRheostatNode(nodeId) {
 const node = activeRheostatSystem.getNode(nodeId);
 if (!node) {
   throw new Error(`Cannot select unknown rheostat node "${nodeId}".`);
 }
 selectedNodeId = nodeId;
 status.textContent = describeRheostatNode(node);
 renderer.renderNow();
 window.dispatchEvent(new CustomEvent("marimba:rheostat-selected", {
   detail: { nodeId }
 }));
}

function setRheostatValue(nodeId, value) {
 selectedNodeId = nodeId;
 activeRheostatSystem.setValue(nodeId, value);
 status.textContent = describeRheostatNode(activeRheostatSystem.getNode(nodeId));
 renderer.renderNow();
}

function updatePointerTarget(event) {
 const point = pointerPosition(event);
 if (pointerDrag && pointerDrag.pointerId === event.pointerId) {
   const distanceX = point.x - pointerDrag.startX;
   const distanceY = point.y - pointerDrag.startY;
   if (!pointerDrag.moved && distanceX * distanceX + distanceY * distanceY > 4) {
     pointerDrag.moved = true;
   }
   if (pointerDrag.moved) {
     const node = activeRheostatSystem.getNode(pointerDrag.nodeId);
     const centerX = node.bounds.x + node.bounds.width / 2;
     const centerY = node.bounds.y + node.bounds.height / 2;
     const fullTurn = Math.PI * 2;
     const rawAngle = Math.atan2(point.y - centerY, point.x - centerX) + Math.PI / 2;
     const normalizedValue = ((rawAngle % fullTurn) + fullTurn) % fullTurn / fullTurn;
     const dialValue = Math.round(normalizedValue * 100) / 100;
     setRheostatValue(node.id, dialValue);
   }
   canvas.style.cursor = "grabbing";
   return;
 }

 const target = findCanvasTarget(point, getActiveLevel());
 const targetId = target && target.id;
 if (targetId !== hoveredNodeId) {
   hoveredNodeId = targetId;
   status.textContent = describeTarget(target);
   renderer.renderNow();
 }
 canvas.style.cursor = target ? "pointer" : "default";
}

canvas.addEventListener("pointermove", updatePointerTarget);
canvas.addEventListener("pointerleave", () => {
 if (pointerDrag) {
   return;
 }
 hoveredNodeId = null;
 canvas.style.cursor = "default";
 renderer.renderNow();
 if (!selectedNodeId) {
   status.textContent = "Select a rheostat node to tune its pitch and conveyor resistance.";
 }
});
canvas.addEventListener("pointerdown", (event) => {
 if (event.button !== 0) {
   return;
 }
 const point = pointerPosition(event);
 const target = findCanvasTarget(point, getActiveLevel());
 if (target && target.kind === "node") {
   canvas.focus();
   selectRheostatNode(target.id);
   pointerDrag = {
     pointerId: event.pointerId,
     nodeId: target.id,
     startX: point.x,
     startY: point.y,
     moved: false
   };
   if (canvas.setPointerCapture) {
     canvas.setPointerCapture(event.pointerId);
   }
   canvas.style.cursor = "grabbing";
   return;
 }

 selectedNodeId = null;
 status.textContent = describeTarget(target);
 renderer.renderNow();
});
canvas.addEventListener("pointerup", (event) => {
 if (!pointerDrag || pointerDrag.pointerId !== event.pointerId) {
   return;
 }
 const drag = pointerDrag;
 pointerDrag = null;
 if (!drag.moved) {
   activeRheostatSystem.adjustBy(drag.nodeId, 0.05);
   status.textContent = describeRheostatNode(activeRheostatSystem.getNode(drag.nodeId));
   renderer.renderNow();
 }
 if (canvas.hasPointerCapture && canvas.hasPointerCapture(event.pointerId)) {
   canvas.releasePointerCapture(event.pointerId);
 }
 canvas.style.cursor = "pointer";
});
canvas.addEventListener("pointercancel", () => {
 pointerDrag = null;
 canvas.style.cursor = "default";
});
canvas.addEventListener("keydown", (event) => {
 const nodeNumber = Number(event.key);
 if (nodeNumber >= 1 && nodeNumber <= activeRheostatSystem.getNodes().length) {
   event.preventDefault();
   selectRheostatNode(`node-${String(nodeNumber).padStart(2, "0")}`);
   return;
 }

 const adjustments = {
   ArrowLeft: -0.05,
   ArrowDown: -0.05,
   ArrowRight: 0.05,
   ArrowUp: 0.05
 };
 if (Object.prototype.hasOwnProperty.call(adjustments, event.key)) {
   event.preventDefault();
   if (!selectedNodeId) {
     selectRheostatNode(activeRheostatSystem.getNodes()[0].id);
   }
   const node = activeRheostatSystem.getNode(selectedNodeId);
   setRheostatValue(node.id, node.value + adjustments[event.key]);
 } else if (event.key === "Home" || event.key === "End") {
   event.preventDefault();
   if (!selectedNodeId) {
     selectRheostatNode(activeRheostatSystem.getNodes()[0].id);
   }
   setRheostatValue(selectedNodeId, event.key === "Home" ? 0 : 1);
 }
});

game.setActiveLevel = function (levelId) {
 if (!game.config.levels[levelId]) {
   throw new Error(`Cannot display unknown level "${levelId}".`);
 }
 activeLevelId = levelId;
 activeConveyorSystem = game.systems.createConveyorSystem(game.config.levels[levelId]);
 activeConveyorSystem.setSpeedMultiplier(speedMultiplier);
 activeRheostatSystem = game.systems.createRheostatSystem(
   game.config.levels[levelId],
   activeConveyorSystem
 );
 lastSimulationTime = null;
 hoveredNodeId = null;
 selectedNodeId = null;
 pointerDrag = null;
 status.textContent = `${game.config.levels[levelId].name}: adjust rheostats to change pitch and conveyor speed.`;
 bindRheostatSystem();
 renderer.renderNow();
};

const renderer = game.rendering.createCanvasRenderer(
 canvas,
 context,
 SCENE_WIDTH,
 SCENE_HEIGHT,
 drawScene
);

let unsubscribeRheostatEvents = null;

function bindRheostatSystem() {
 if (unsubscribeRheostatEvents) {
  unsubscribeRheostatEvents();
 }
 game.rheostatSystem = activeRheostatSystem;
 unsubscribeRheostatEvents = activeRheostatSystem.subscribe((event) => {
  renderer.renderNow();
  window.dispatchEvent(new CustomEvent("marimba:rheostat-change", { detail: event }));
 });
 window.dispatchEvent(new CustomEvent("marimba:level-change", {
  detail: { levelId: activeLevelId }
 }));
}

game.selectRheostatNode = selectRheostatNode;
game.getSelectedRheostatNodeId = () => selectedNodeId;
bindRheostatSystem();

function setConveyorSpeed(multiplier) {
 activeConveyorSystem.setSpeedMultiplier(multiplier);
 speedMultiplier = multiplier;
 renderer.renderNow();
 window.dispatchEvent(new CustomEvent("marimba:rheostat-refresh"));
}

game.conveyorTransport = Object.freeze({
 setSpeedMultiplier: setConveyorSpeed,
 get speedMultiplier() {
   return speedMultiplier;
 },
 get cargo() {
   return activeConveyorSystem.getCargo();
 }
});

window.addEventListener("marimba:motion-setting", (event) => {
 const mode = event.detail && event.detail.mode;
 renderer.setMotionSetting(mode);
});
window.addEventListener("marimba:conveyor-speed", (event) => {
 const multiplier = event.detail && event.detail.multiplier;
 game.conveyorTransport.setSpeedMultiplier(multiplier);
});

status.textContent = "Tune a rheostat node: click to increase resistance, drag to set it, or use the keyboard.";
renderer.start();
