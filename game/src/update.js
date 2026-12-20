"use strict";
/* Flight model, entity motion and collisions. */
function worldSpeedPx() {
  /* Screen scroll speed derived from airspeed. */
  return G.speed * 2.35;
}

function update(dt) {
  G.time += dt;
  G.tod = (G.tod + dt / CFG.DAY_LENGTH) % 1;
  if (G.messageT > 0) G.messageT -= dt;
  if (G.shake > 0) G.shake = Math.max(0, G.shake - dt);
  G.propAngle += dt * (6 + G.throttle * 55 + G.speed * 0.22);

  var keys = Input.down();
  if (G.phase === "takeoff") updateTakeoff(dt, keys);
  else if (G.phase === "flying") updateFlying(dt, keys);
  else if (G.phase === "menu") {
    G.throttle = Math.max(0, G.throttle - dt * 0.6);
    Sound.setEngine(G.throttle, 0, false);
  }

  var ws = (G.phase === "takeoff" || G.phase === "flying") ? worldSpeedPx() : 0;
  G.scroll += ws * dt;
  if (G.phase === "takeoff" || G.phase === "flying") G.runwayX -= ws * dt;
  updateScenery(dt, ws);
  updateEntities(dt, ws);
  updateParticles(dt, ws);
  updateSpawning(dt);
}

function applyThrottle(dt, keys) {
  if (Input.dragging && Input.dragThrottle !== null) {
    G.throttle += clamp(Input.dragThrottle - G.throttle, -dt * 1.6, dt * 1.6);
  } else if (keys.throttle) {
    G.throttle = clamp(G.throttle + dt * 0.85, 0, 1);
  } else if (keys.brake) {
    G.throttle = clamp(G.throttle - dt * 1.5, 0, 1);
  }
}

function updateTakeoff(dt, keys) {
  applyThrottle(dt, keys);
  var target = G.fuel > 0 ? G.throttle * 118 : 0;
  G.speed += clamp(target - G.speed, -46 * dt, 30 * dt);
  G.distance += G.speed * 0.514 * dt;
  G.planeY = CFG.GROUND_Y - 26 + Math.sin(G.time * 31) * Math.min(1.6, G.speed * 0.02);
  G.pitch = lerp(G.pitch, G.speed > 40 ? -0.05 : 0, dt * 4);
  Sound.setEngine(G.throttle, G.speed, G.fuel > 0);
  var pullUp = keys.climb || (Input.dragging && Input.dragY < G.planeY - 30);
  if (G.speed >= CFG.LIFTOFF_SPEED && pullUp) {
    G.phase = "flying";
    G.vy = -120;
    showMessage("Airborne! Thread the golden rings.", 2.2);
    Sound.liftoff();
  } else if (G.speed >= 96) {
    /* The runway runs out eventually — she lifts off on her own. */
    G.phase = "flying";
    G.vy = -80;
    showMessage("Airborne!", 1.6);
    Sound.liftoff();
  }
}

function updateFlying(dt, keys) {
  applyThrottle(dt, keys);
  var powered = G.fuel > 0;
  if (powered) G.fuel = Math.max(0, G.fuel - dt * (1.05 + G.throttle * 1.9));
  if (!powered && G.fuelWarned !== true) {
    G.fuelWarned = true;
    showMessage("Out of fuel — glide to a fuel can!", 2.6);
  }
  if (G.fuel > 0) G.fuelWarned = false;

  /* Airspeed chases a throttle-set target; climbing bleeds speed,
     diving trades height for speed. */
  var target = powered ? 44 + G.throttle * (CFG.MAX_SPEED - 44) : CFG.MIN_SPEED;
  target -= clamp(-G.vy, 0, 240) * 0.10;
  target += clamp(G.vy, 0, 300) * 0.07;
  if (keys.brake) target -= 34;
  G.speed += clamp(target - G.speed, -38 * dt, 26 * dt);
  G.speed = clamp(G.speed, 18, CFG.MAX_SPEED + 24);
  G.distance += G.speed * 0.514 * dt;
  G.score += dt * 2; // survival trickle, keeps the counter alive

  /* Vertical control, with a real stall: too slow and the nose drops. */
  var lift = clamp((G.speed - 34) / 60, 0, 1);
  var wantVy = 0;
  if (keys.climb) wantVy = -265 * lift;
  else if (keys.dive) wantVy = 300;
  if (Input.dragging && Input.dragY !== null) {
    wantVy = clamp((Input.dragY - G.planeY) * 3.4, -280 * lift, 310);
  }
  G.stalled = G.speed < CFG.STALL_SPEED;
  if (G.stalled) {
    wantVy = Math.max(wantVy, 210 + (CFG.STALL_SPEED - G.speed) * 7);
    G.stallBeep -= dt;
    if (G.stallBeep <= 0) { Sound.stallWarn(); G.stallBeep = 0.55; }
  }
  G.vy += clamp(wantVy - G.vy, -620 * dt, 620 * dt);
  G.planeY += G.vy * dt;
  G.pitch = lerp(G.pitch, clamp(G.vy / 620, -0.42, 0.5) + (G.stalled ? 0.22 : 0), dt * 6);
  G.heading = 90 + clamp(G.vy * 0.045, -14, 14) + Math.sin(G.time * 0.4) * 1.5;

  if (G.planeY < CFG.CEILING_Y) { G.planeY = CFG.CEILING_Y; G.vy = Math.max(G.vy, 0); }
  if (G.planeY >= CFG.GROUND_Y - 24) {
    G.planeY = CFG.GROUND_Y - 24;
    if (G.vy > 130 || G.stalled) {
      damage("ground");
      G.vy = -190;
      G.speed = Math.max(G.speed, 74);
    } else {
      /* A gentle brush with the meadow just bounces her back up. */
      G.vy = -120;
    }
  }
  if (G.invuln > 0) G.invuln -= dt;
  Sound.setEngine(G.throttle, G.speed, powered);
}

function updateEntities(dt, ws) {
  var px = CFG.PLANE_X, py = G.planeY;
  for (var i = G.entities.length - 1; i >= 0; i--) {
    var e = G.entities[i];
    e.x -= ws * dt;
    e.spin += dt * 2.4;
    if (e.kind === "balloon") e.y = e.baseY + Math.sin(G.time * 1.3 + e.bobPhase) * 16;
    if (e.x < -110) { G.entities.splice(i, 1); continue; }
    if (G.phase !== "flying") continue;

    if (e.kind === "ring") {
      if (!e.passed && e.x < px) {
        e.passed = true;
        var off = Math.abs(py - e.y);
        if (off < e.r - 6) {
          var perfect = off < 15;
          addScore(perfect ? 250 : 150, px + 30, py - 44, perfect ? "PERFECT" : "RING");
          Sound.ring(perfect);
          burst(px + 24, py, "#ffd166", perfect ? 30 : 18, 190);
          G.entities.splice(i, 1);
          continue;
        }
      }
    } else if (e.kind === "star" || e.kind === "fuel" || e.kind === "heart") {
      if (dist2(px, py, e.x, e.y) < 46 * 46) {
        collect(e);
        G.entities.splice(i, 1);
        continue;
      }
    } else { /* balloon or mine */
      var hitR = e.r + 20;
      if (dist2(px, py, e.x, e.y) < hitR * hitR) {
        burst(e.x, e.y, e.kind === "mine" ? "#ffb703" : "#8ecae6", 26, 240);
        G.entities.splice(i, 1);
        damage(e.kind);
        continue;
      }
      if (!e.counted && e.x < px - 10) {
        e.counted = true;
        var gap = Math.abs(py - e.y);
        if (gap < e.r + 52) {
          addScore(25, px + 26, py - 40, "NEAR MISS");
          Sound.nearMiss();
        }
      }
    }
  }
}

function collect(e) {
  if (e.kind === "star") {
    addScore(50, e.x, e.y - 26, "STAR");
    Sound.star();
    burst(e.x, e.y, "#ffe66d", 14, 150);
  } else if (e.kind === "fuel") {
    G.fuel = clamp(G.fuel + 38, 0, 100);
    addScore(20, e.x, e.y - 26, "FUEL");
    Sound.fuel();
    burst(e.x, e.y, "#90e07a", 14, 150);
  } else if (e.kind === "heart") {
    if (G.hearts < 3) {
      G.hearts += 1;
      addScore(30, e.x, e.y - 26, "+HEART");
    } else {
      addScore(100, e.x, e.y - 26, "HEART");
    }
    Sound.heart();
    burst(e.x, e.y, "#ff8fa3", 16, 160);
  }
}

function updateParticles(dt, ws) {
  var i, p;
  for (i = G.particles.length - 1; i >= 0; i--) {
    p = G.particles[i];
    p.x += (p.vx - ws * 0.55) * dt;
    p.y += p.vy * dt;
    p.vy += 260 * dt;
    p.life -= dt;
    if (p.life <= 0) G.particles.splice(i, 1);
  }
  for (i = G.popups.length - 1; i >= 0; i--) {
    p = G.popups[i];
    p.y += p.vy * dt;
    p.life -= dt;
    if (p.life <= 0) G.popups.splice(i, 1);
  }
  /* Exhaust puffs while the engine works hard. */
  if ((G.phase === "flying" || G.phase === "takeoff") && G.throttle > 0.35 &&
      Math.random() < dt * 22) {
    G.particles.push({
      x: CFG.PLANE_X - 52, y: G.planeY + 8,
      vx: rand(-70, -40), vy: rand(6, 30),
      life: rand(0.5, 0.9), maxLife: 0.9, r: rand(3, 6),
      color: "rgba(235,240,245,0.75)"
    });
  }
}
