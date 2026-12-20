"use strict";
/* Keyboard plus mouse/touch drag steering. */
var Input = {
  keys: {},
  dragging: false,
  dragY: null,        // target plane y while dragging
  dragThrottle: null, // 0..1 from horizontal drag position

  down: function () {
    var k = this.keys;
    return {
      climb: !!(k.ArrowUp || k.KeyW),
      dive: !!(k.ArrowDown || k.KeyS),
      throttle: !!(k.ArrowRight || k.KeyD || k.Space),
      brake: !!(k.ArrowLeft || k.KeyA)
    };
  },

  attach: function (canvas) {
    var self = this;
    window.addEventListener("keydown", function (e) {
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].indexOf(e.code) >= 0) {
        e.preventDefault();
      }
      if (e.repeat) return;
      self.keys[e.code] = true;
      Sound.ensure();
      self.onPress(e.code);
    });
    window.addEventListener("keyup", function (e) { self.keys[e.code] = false; });

    function pos(e) {
      var r = canvas.getBoundingClientRect();
      var cx = (e.touches ? e.touches[0].clientX : e.clientX);
      var cy = (e.touches ? e.touches[0].clientY : e.clientY);
      return {
        x: (cx - r.left) * CFG.W / r.width,
        y: (cy - r.top) * CFG.H / r.height
      };
    }
    function startDrag(e) {
      Sound.ensure();
      var p = pos(e);
      self.dragging = true;
      self.dragY = p.y;
      self.dragThrottle = clamp(p.x / CFG.W, 0, 1);
      if (G.phase === "menu" || G.phase === "over") startTakeoff();
      e.preventDefault();
    }
    function moveDrag(e) {
      if (!self.dragging) return;
      var p = pos(e);
      self.dragY = p.y;
      self.dragThrottle = clamp(p.x / CFG.W, 0, 1);
      e.preventDefault();
    }
    function endDrag() {
      self.dragging = false;
      self.dragY = null;
      self.dragThrottle = null;
    }
    canvas.addEventListener("mousedown", startDrag);
    canvas.addEventListener("mousemove", moveDrag);
    window.addEventListener("mouseup", endDrag);
    canvas.addEventListener("touchstart", startDrag, { passive: false });
    canvas.addEventListener("touchmove", moveDrag, { passive: false });
    canvas.addEventListener("touchend", endDrag);
  },

  onPress: function (code) {
    if (code === "KeyM") {
      showMessage(Sound.toggleMute() ? "Sound off" : "Sound on", 1.2);
      return;
    }
    if (code === "Enter") {
      if (G.phase === "menu" || G.phase === "over") startTakeoff();
      else if (G.phase === "paused") G.phase = G.pausedFrom || "flying";
    } else if (code === "KeyR") {
      if (G.phase !== "menu") startTakeoff();
    } else if (code === "KeyP" || code === "Escape") {
      if (G.phase === "flying" || G.phase === "takeoff") {
        G.pausedFrom = G.phase;
        G.phase = "paused";
        Sound.setEngine(0, 0, false);
      } else if (G.phase === "paused") {
        G.phase = G.pausedFrom || "flying";
      }
    }
  }
};
