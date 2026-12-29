"use strict";

(function (game) {
  const trackingStatus = document.getElementById("object-tracking");
  if (!(trackingStatus instanceof HTMLElement)) {
    throw new Error("The conveyor object tracking readout is missing.");
  }

  function renderTracking() {
    const tracking = game.conveyorTransport.getTracking();
    trackingStatus.textContent = `${tracking.moving} ON BELTS · ${tracking.delivered} DELIVERED`;
    trackingStatus.title = `${tracking.spawned} objects spawned; ${tracking.delivering} at the destination; ${tracking.recycling} recycling.`;
    trackingStatus.setAttribute(
      "aria-label",
      `${tracking.moving} objects on conveyors, ${tracking.delivered} delivered, ${tracking.recycling} recycling`
    );
  }

  window.addEventListener("marimba:transport-level", renderTracking);
  window.addEventListener("marimba:transport-event", (event) => {
    if (
      event.detail
      && ["object-spawned", "object-delivered", "object-recycling", "object-recycled"]
        .includes(event.detail.type)
    ) {
      renderTracking();
    }
  });

  renderTracking();
})(window.MarimbaRheostat);
