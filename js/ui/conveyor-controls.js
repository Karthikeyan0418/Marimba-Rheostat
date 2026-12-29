"use strict";

(function () {
  const speedInput = document.getElementById("conveyor-speed");
  const speedOutput = document.getElementById("conveyor-speed-output");

  if (!(speedInput instanceof HTMLInputElement) || !(speedOutput instanceof HTMLOutputElement)) {
    throw new Error("The conveyor speed control or readout is missing.");
  }

  speedInput.addEventListener("input", () => {
    const multiplier = Number(speedInput.value);
    if (!Number.isFinite(multiplier) || multiplier < 0 || multiplier > 2) {
      throw new RangeError("Conveyor speed must be between 0 and 2.");
    }

    const formattedSpeed = `${multiplier.toFixed(2)}×`;
    speedOutput.value = formattedSpeed;
    speedOutput.textContent = formattedSpeed;
    speedInput.setAttribute("aria-valuetext", `${multiplier.toFixed(2)} times speed`);
    window.dispatchEvent(new CustomEvent("marimba:conveyor-speed", {
      detail: { multiplier }
    }));
  });
})();
