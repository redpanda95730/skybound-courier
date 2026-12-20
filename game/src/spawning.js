"use strict";
/* Entity and scenery spawning. Entities drift left as the world scrolls. */
function initScenery() {
  G.clouds = [];
  for (var i = 0; i < 14; i++) {
    G.clouds.push({
      x: rand(0, CFG.W), y: rand(36, 300),
      s: rand(0.6, 1.7), drift: rand(2, 7)
    });
  }
  G.birds = [];
  for (var j = 0; j < 7; j++) {
    G.birds.push({
      x: rand(0, CFG.W), y: rand(70, 260),
      vx: rand(14, 30), phase: rand(0, Math.PI * 2)
    });
  }
}

function spawnEntity() {
  var d = difficulty();
  var roll = Math.random();
  var x = CFG.W + 90;
  var skyY = function () { return rand(110, CFG.GROUND_Y - 120); };
  /* Rings stay the backbone; hazards grow more common with distance. */
  var hazardShare = 0.20 + d * 0.035;
  if (roll < 0.34) {
    G.entities.push({ kind: "ring", x: x, y: skyY(), r: 47, passed: false, spin: rand(0, 6) });
  } else if (roll < 0.52) {
    /* A little arc of three stars invites a swoop. */
    var cy = skyY();
    for (var i = 0; i < 3; i++) {
      G.entities.push({ kind: "star", x: x + i * 56, y: cy + Math.sin(i * 1.1) * 34,
                        r: 15, spin: rand(0, 6) });
    }
  } else if (roll < 0.52 + hazardShare) {
    if (Math.random() < 0.55) {
      G.entities.push({ kind: "balloon", x: x, y: skyY(), r: 30,
                        bobPhase: rand(0, 6), baseY: 0, counted: false });
      var b = G.entities[G.entities.length - 1];
      b.baseY = b.y;
    } else {
      G.entities.push({ kind: "mine", x: x, y: skyY(), r: 24,
                        spin: rand(0, 6), counted: false });
    }
  } else if (roll < 0.90) {
    G.entities.push({ kind: "fuel", x: x, y: skyY(), r: 17, spin: rand(0, 6) });
  } else {
    G.entities.push({ kind: "heart", x: x, y: skyY(), r: 16, spin: rand(0, 6) });
  }
}

function updateSpawning(dt) {
  if (G.phase !== "flying") return;
  G.spawnT -= dt;
  if (G.spawnT <= 0) {
    spawnEntity();
    var base = 1.55 - difficulty() * 0.13;
    G.spawnT = Math.max(0.72, base) * rand(0.8, 1.25);
  }
}

function updateScenery(dt, worldSpeed) {
  var i, c, b;
  for (i = 0; i < G.clouds.length; i++) {
    c = G.clouds[i];
    c.x -= (worldSpeed * 0.16 + c.drift) * dt;
    if (c.x < -170) { c.x = CFG.W + rand(20, 160); c.y = rand(36, 300); }
  }
  for (i = 0; i < G.birds.length; i++) {
    b = G.birds[i];
    b.x -= (worldSpeed * 0.35 + b.vx) * dt;
    b.phase += dt * 9;
    if (b.x < -40) { b.x = CFG.W + rand(10, 200); b.y = rand(70, 260); }
  }
}
initScenery();
