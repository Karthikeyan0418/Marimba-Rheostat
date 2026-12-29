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

const SCENE_WIDTH = 960;
const SCENE_HEIGHT = 540;
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const nodeColors = ["#ff817b", "#ffd16a", "#68f1de"];
let animationFrame = null;
let pixelRatio = 1;
let motionSetting = "system";

function shouldReduceMotion() {
  return motionSetting === "reduced"
    || (motionSetting === "system" && prefersReducedMotion.matches);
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

  const nodeXs = [382, 480, 578];
  nodeXs.forEach((x, index) => drawRheostatNode(ctx, x, 366, index, time));

  ctx.restore();

  drawGear(ctx, 279, 356, 26, time, "#ff9f7b", false);
  drawGear(ctx, 681, 356, 23, time, "#67e9df", true);

  ctx.fillStyle = "#171c35";
  ctx.strokeStyle = "rgba(225, 190, 131, 0.66)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(317, 416);
  ctx.lineTo(643, 416);
  ctx.lineTo(676, 460);
  ctx.lineTo(284, 460);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  const belt = ctx.createLinearGradient(0, 426, 0, 457);
  belt.addColorStop(0, "#525776");
  belt.addColorStop(0.45, "#202944");
  belt.addColorStop(1, "#141c34");
  roundedRect(ctx, 242, 425, 476, 34, 14);
  ctx.fillStyle = belt;
  ctx.fill();
  ctx.strokeStyle = "rgba(115, 236, 225, 0.78)";
  ctx.lineWidth = 2;
  ctx.shadowColor = "rgba(68, 237, 224, 0.75)";
  ctx.shadowBlur = 13;
  ctx.stroke();
  ctx.shadowBlur = 0;

  ctx.save();
  ctx.beginPath();
  roundedRect(ctx, 248, 428, 464, 28, 11);
  ctx.clip();
  const offset = (time * 55) % 36;
  for (let x = 226 - offset; x < 738; x += 36) {
    ctx.strokeStyle = "rgba(116, 244, 225, 0.74)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, 434);
    ctx.lineTo(x + 11, 442);
    ctx.lineTo(x, 450);
    ctx.stroke();
  }
  ctx.restore();

  [249, 711].forEach((x, index) => {
    ctx.beginPath();
    ctx.arc(x, 442, 11, 0, Math.PI * 2);
    ctx.fillStyle = "#11192e";
    ctx.fill();
    ctx.strokeStyle = index === 0 ? "#ff9e80" : "#68f1de";
    ctx.lineWidth = 3;
    ctx.stroke();
  });

  ctx.fillStyle = "rgba(223, 230, 255, 0.65)";
  ctx.font = "700 9px 'Trebuchet MS', sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("RHYTHM FOUNDRY  •  MK-03", 480, 480);
}

function drawRheostatNode(ctx, x, y, index, time) {
  const color = nodeColors[index];
  const pulse = 0.78 + (Math.sin(time * 2.4 + index * 1.7) + 1) * 0.11;
  drawGlow(ctx, x, y, 47, "rgba(255, 255, 255, ALPHA)", 0.09 * pulse);

  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.shadowColor = color;
  ctx.shadowBlur = 11 * pulse;
  ctx.beginPath();
  ctx.arc(0, 0, 26, 0, Math.PI * 2);
  ctx.stroke();
  ctx.shadowBlur = 0;

  for (let tick = 0; tick < 12; tick += 1) {
    const angle = (tick / 12) * Math.PI * 2 + time * 0.12 * (index % 2 === 0 ? 1 : -1);
    const inner = tick % 3 === 0 ? 29 : 31;
    const outer = tick % 3 === 0 ? 36 : 34;
    ctx.strokeStyle = tick % 3 === 0 ? color : "rgba(220, 228, 255, 0.55)";
    ctx.lineWidth = tick % 3 === 0 ? 2 : 1;
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * inner, Math.sin(angle) * inner);
    ctx.lineTo(Math.cos(angle) * outer, Math.sin(angle) * outer);
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.arc(0, 0, 18, 0, Math.PI * 2);
  ctx.fillStyle = "#19213c";
  ctx.fill();
  ctx.strokeStyle = "rgba(242, 244, 255, 0.68)";
  ctx.lineWidth = 1;
  ctx.stroke();

  const dialAngle = -Math.PI / 2 + Math.sin(time * 0.7 + index) * 0.72;
  ctx.rotate(dialAngle);
  roundedRect(ctx, -2, -15, 4, 17, 2);
  ctx.fillStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = 8;
  ctx.fill();
  ctx.restore();

  ctx.textAlign = "center";
  ctx.font = "700 8px 'Trebuchet MS', sans-serif";
  ctx.fillStyle = "rgba(232, 239, 255, 0.83)";
  ctx.fillText(`NODE 0${index + 1}`, x, y + 51);
}

function drawDecor(ctx, time) {
  ctx.textAlign = "left";
  ctx.font = "700 10px 'Trebuchet MS', sans-serif";
  ctx.fillStyle = "rgba(222, 224, 255, 0.67)";
  ctx.fillText("THE GRAND AMPHITHEATER", 34, 38);
  ctx.textAlign = "right";
  ctx.fillStyle = "rgba(114, 244, 226, 0.8)";
  ctx.fillText("VISUAL SYSTEMS // ONLINE", 926, 38);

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

function drawScene(time) {
  context.clearRect(0, 0, SCENE_WIDTH, SCENE_HEIGHT);
  drawBackground(context, time);
  drawSpotlights(context, time);
  drawMarimba(context, time);
  drawDecor(context, time);
}

function renderFrame(timestamp) {
  drawScene(shouldReduceMotion() ? 0 : timestamp / 1000);
  animationFrame = window.requestAnimationFrame(renderFrame);
}

function syncMotionPreference() {
  if (animationFrame !== null) {
    window.cancelAnimationFrame(animationFrame);
    animationFrame = null;
  }

  if (shouldReduceMotion()) {
    drawScene(0);
    return;
  }

  animationFrame = window.requestAnimationFrame(renderFrame);
}

function resizeCanvas() {
  pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(SCENE_WIDTH * pixelRatio);
  canvas.height = Math.round(SCENE_HEIGHT * pixelRatio);
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  syncMotionPreference();
}

status.textContent = "Animated visual preview. Gameplay is not active.";
window.addEventListener("resize", resizeCanvas);
prefersReducedMotion.addEventListener("change", syncMotionPreference);
window.addEventListener("marimba:motion-setting", (event) => {
  const mode = event.detail && event.detail.mode;
  if (!["system", "reduced", "full"].includes(mode)) {
    throw new Error(`Unknown background motion setting: ${mode}`);
  }
  motionSetting = mode;
  syncMotionPreference();
});
resizeCanvas();
