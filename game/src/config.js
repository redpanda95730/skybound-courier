"use strict";
/* Skybound Courier — shared constants and small math helpers. */
var CFG = {
  W: 1024, H: 600,
  GROUND_Y: 508,          // top edge of the ground strip
  PLANE_X: 228,           // the plane holds this screen x; the world scrolls past
  CEILING_Y: 64,
  STALL_SPEED: 56,        // knots; below this the wing stops flying
  LIFTOFF_SPEED: 58,
  MAX_SPEED: 168,
  MIN_SPEED: 30,
  DAY_LENGTH: 150,        // seconds for a full dawn->dawn cycle
  BEST_KEY: "skybound-courier-best"
};

function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
function lerp(a, b, t) { return a + (b - a) * t; }
function rand(lo, hi) { return lo + Math.random() * (hi - lo); }
function randInt(lo, hi) { return Math.floor(rand(lo, hi + 1)); }
function dist2(ax, ay, bx, by) {
  var dx = ax - bx, dy = ay - by;
  return dx * dx + dy * dy;
}
/* Deterministic pseudo-random from an integer seed, for stable scenery. */
function seeded(n) {
  var x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}
function hexRgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16),
          parseInt(hex.slice(5, 7), 16)];
}
function mixColor(a, b, t) {
  var ca = hexRgb(a), cb = hexRgb(b);
  return "rgb(" + Math.round(lerp(ca[0], cb[0], t)) + "," +
                  Math.round(lerp(ca[1], cb[1], t)) + "," +
                  Math.round(lerp(ca[2], cb[2], t)) + ")";
}
/* Sky palettes keyed by time of day t in [0,1): dawn, noon, sunset, night. */
var SKY_KEYS = [
  { t: 0.00, top: "#5b7fb8", bot: "#f6c98b", hill: "#5d7a5e", far: "#7d94b8", ground: "#6f9a52" },
  { t: 0.22, top: "#3f8fd2", bot: "#bfe3f5", hill: "#4e8a4c", far: "#8fb0cc", ground: "#67a34b" },
  { t: 0.45, top: "#3a86c8", bot: "#cdeaf7", hill: "#4c8749", far: "#93b4cf", ground: "#65a04a" },
  { t: 0.62, top: "#4a5fa5", bot: "#ff9e5e", hill: "#4c6b4e", far: "#7a7fae", ground: "#5d8a46" },
  { t: 0.74, top: "#1d2a52", bot: "#5a4a7a", hill: "#2e4a3a", far: "#3c4a72", ground: "#3c6638" },
  { t: 0.86, top: "#0e1730", bot: "#27355c", hill: "#223d2e", far: "#2b3a5e", ground: "#2f552e" },
  { t: 1.00, top: "#5b7fb8", bot: "#f6c98b", hill: "#5d7a5e", far: "#7d94b8", ground: "#6f9a52" }
];
function skyAt(t) {
  t = ((t % 1) + 1) % 1;
  for (var i = 0; i < SKY_KEYS.length - 1; i++) {
    var a = SKY_KEYS[i], b = SKY_KEYS[i + 1];
    if (t >= a.t && t <= b.t) {
      var f = (t - a.t) / (b.t - a.t);
      return {
        top: mixColor(a.top, b.top, f), bot: mixColor(a.bot, b.bot, f),
        hill: mixColor(a.hill, b.hill, f), far: mixColor(a.far, b.far, f),
        ground: mixColor(a.ground, b.ground, f)
      };
    }
  }
  return SKY_KEYS[0];
}
/* How dark it is (0 = full day, 1 = deep night), for stars and lamps. */
function darknessAt(t) {
  t = ((t % 1) + 1) % 1;
  if (t < 0.58) return 0;
  if (t < 0.72) return (t - 0.58) / 0.14;
  if (t < 0.92) return 1;
  return 1 - (t - 0.92) / 0.08;
}
