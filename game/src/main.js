"use strict";
/* Boot, main loop and screenshot staging (?shot=flight|menu|sunset). */
var canvas = document.getElementById("game");
var ctx = canvas.getContext("2d");
Input.attach(canvas);

function setupShot(mode) {
  G.frozen = true;
  G.time = 12.4;
  if (mode === "menu") {
    toMenu();
    G.tod = 0.3;
    G.throttle = 0.12;
    G.propAngle = 0.7;
    return;
  }
  /* flight and sunset share a composed mid-flight scene. */
  resetRun();
  G.phase = "flying";
  G.tod = mode === "sunset" ? 0.63 : 0.34;
  G.score = 1875;
  G.distance = 2640;
  G.fuel = 71;
  G.hearts = 3;
  G.speed = 121;
  G.throttle = 0.78;
  G.planeY = 268;
  G.vy = -36;
  G.pitch = -0.07;
  G.heading = 88;
  G.propAngle = 0.9;
  G.scroll = 4200;
  G.runwayX = 330; // home strip visible on the ground below
  G.entities = [
    { kind: "ring", x: 618, y: 252, r: 47, passed: false, spin: 1.2 },
    { kind: "ring", x: 872, y: 196, r: 47, passed: false, spin: 3.4 },
    { kind: "star", x: 470, y: 330, r: 15, spin: 0.6 },
    { kind: "star", x: 526, y: 356, r: 15, spin: 2.1 },
    { kind: "star", x: 582, y: 366, r: 15, spin: 4.0 },
    { kind: "fuel", x: 742, y: 352, r: 17, spin: 1.0 },
    { kind: "balloon", x: 812, y: 392, r: 30, bobPhase: 1.4, baseY: 392, counted: false },
    { kind: "mine", x: 520, y: 150, r: 24, spin: 2.2, counted: false },
    { kind: "heart", x: 930, y: 300, r: 16, spin: 0.4 }
  ];
  G.popups = [{ x: 322, y: 196, vy: 0, life: 1, text: "PERFECT +250" }];
  G.message = "";
  G.messageT = 0;
}

var shot = null;
try {
  shot = new URLSearchParams(window.location.search).get("shot");
} catch (e) { shot = null; }
if (shot === "flight" || shot === "menu" || shot === "sunset") {
  setupShot(shot);
  draw(ctx);
} else {
  var last = null;
  var frame = function (now) {
    if (last === null) last = now;
    var dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (G.phase !== "paused") update(dt);
    else G.time += dt; // keep overlay blink alive while paused
    draw(ctx);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
