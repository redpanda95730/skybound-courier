"use strict";
/* Central game state. Phases: menu -> takeoff -> flying <-> paused -> over. */
var G = {
  phase: "menu",
  frozen: false,          // screenshot staging: render one composed frame
  time: 0,                // seconds since load (animation clock)
  tod: 0.3,               // time of day 0..1
  score: 0, best: 0, distance: 0,
  hearts: 3, fuel: 100,
  planeY: CFG.GROUND_Y - 26, vy: 0, pitch: 0,
  speed: 0,               // knots
  throttle: 0,            // 0..1
  heading: 90,            // degrees, drifts with climb/dive
  invuln: 0,              // seconds of post-hit invincibility left
  stalled: false, stallBeep: 0,
  scroll: 0,              // world pixels scrolled (parallax + runway)
  runwayX: -80,           // screen x of the home runway's near end
  propAngle: 0,
  shake: 0,
  message: "", messageT: 0,
  entities: [],           // rings, stars, fuel, hearts, balloons, mines
  particles: [],
  popups: [],             // floating score text
  clouds: [], birds: [],
  spawnT: 1.2,
  newBest: false
};

function loadBest() {
  try { G.best = parseInt(localStorage.getItem(CFG.BEST_KEY), 10) || 0; }
  catch (e) { G.best = 0; }
}
function saveBest() {
  if (Math.floor(G.score) > G.best) {
    G.best = Math.floor(G.score);
    G.newBest = true;
    try { localStorage.setItem(CFG.BEST_KEY, String(G.best)); } catch (e) {}
  }
}
function altitudeFt() {
  /* Ground level reads ~120 ft; the ceiling is a little over 4,000 ft. */
  return Math.max(0, Math.round((CFG.GROUND_Y - 26 - G.planeY) * 9.5 + 120));
}
function difficulty() {
  /* 0 at the runway, growing roughly one step per 900 m flown. */
  return Math.min(6, G.distance / 900);
}
function resetRun() {
  G.score = 0; G.distance = 0; G.hearts = 3; G.fuel = 100;
  G.planeY = CFG.GROUND_Y - 26; G.vy = 0; G.pitch = 0;
  G.speed = 0; G.throttle = 0; G.heading = 90;
  G.invuln = 0; G.stalled = false; G.shake = 0;
  G.entities = []; G.particles = []; G.popups = [];
  G.spawnT = 1.4; G.newBest = false; G.message = ""; G.messageT = 0;
}
function startTakeoff() {
  resetRun();
  G.phase = "takeoff";
  G.runwayX = -80;
  showMessage("Throttle up — hold \u2192 or Space, then pull up at 58 kt!", 3.2);
}
function toMenu() {
  resetRun();
  G.phase = "menu";
  G.runwayX = -80;
}
function endGame(reason) {
  G.phase = "over";
  G.overReason = reason || "";
  saveBest();
  Sound.setEngine(0, 0, false);
  Sound.gameOver();
  burst(CFG.PLANE_X, G.planeY, "#ff8c42", 42, 260);
  burst(CFG.PLANE_X, G.planeY, "#5a5a5a", 26, 150);
}
function showMessage(text, secs) {
  G.message = text;
  G.messageT = secs || 2;
}
function addScore(points, x, y, label) {
  G.score += points;
  G.popups.push({
    x: x, y: y, vy: -46, life: 1.1,
    text: (label ? label + " " : "") + "+" + points
  });
}
function burst(x, y, color, count, power) {
  for (var i = 0; i < count; i++) {
    var a = rand(0, Math.PI * 2), sp = rand(power * 0.25, power);
    G.particles.push({
      x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40,
      life: rand(0.4, 1.1), maxLife: 1.1, r: rand(2, 5), color: color
    });
  }
}
function damage(source) {
  if (G.invuln > 0 || G.phase !== "flying") return;
  G.hearts -= 1;
  G.invuln = 1.6;
  G.shake = 0.45;
  Sound.hurt();
  burst(CFG.PLANE_X, G.planeY, "#e63946", 22, 220);
  if (G.hearts <= 0) {
    endGame(source === "ground" ? "You came down hard once too often."
                                : "The little courier plane went down.");
  } else {
    showMessage(source === "ground" ? "Hard landing! Climb!" : "Ouch! " + G.hearts + " hearts left.", 1.6);
  }
}
loadBest();
