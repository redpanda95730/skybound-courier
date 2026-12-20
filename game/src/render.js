"use strict";
/* Procedural rendering: sky, parallax terrain, entities and the plane.
   Every pixel is drawn in code — there are no image assets. */
function draw(ctx) {
  var sky = skyAt(G.tod);
  var dark = darknessAt(G.tod);
  ctx.save();
  if (G.shake > 0) {
    var m = G.shake * 13;
    ctx.translate(rand(-m, m), rand(-m, m));
  }
  drawSky(ctx, sky, dark);
  drawMountains(ctx, sky);
  drawClouds(ctx, dark);
  drawBirds(ctx, dark);
  drawGround(ctx, sky, dark);
  drawEntities(ctx, dark);
  drawParticles(ctx);
  if (!(G.invuln > 0 && Math.floor(G.time * 12) % 2 === 0)) drawPlane(ctx);
  ctx.restore();
  drawHUD(ctx);
  drawOverlays(ctx);
}

function drawSky(ctx, sky, dark) {
  var grad = ctx.createLinearGradient(0, 0, 0, CFG.GROUND_Y);
  grad.addColorStop(0, sky.top);
  grad.addColorStop(1, sky.bot);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CFG.W, CFG.H);

  /* Stars fade in with darkness, fixed pattern so they do not swim. */
  if (dark > 0.03) {
    ctx.fillStyle = "#ffffff";
    for (var i = 0; i < 130; i++) {
      var sx = seeded(i * 3 + 1) * CFG.W;
      var sy = seeded(i * 3 + 2) * 380;
      var tw = 0.55 + 0.45 * Math.sin(G.time * 2 + i);
      ctx.globalAlpha = dark * tw * (0.35 + seeded(i) * 0.65);
      ctx.fillRect(sx, sy, seeded(i * 7) > 0.85 ? 2.4 : 1.4, 1.4);
    }
    ctx.globalAlpha = 1;
  }

  /* Sun travels an arc by day; the moon takes the night shift. */
  var dayT = clamp((G.tod - 0.0) / 0.68, 0, 1);
  if (G.tod < 0.72) {
    var sunX = lerp(90, CFG.W - 110, dayT);
    var sunY = 400 - Math.sin(dayT * Math.PI) * 300;
    var glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 120);
    glow.addColorStop(0, "rgba(255,236,170,0.95)");
    glow.addColorStop(0.35, "rgba(255,205,110,0.45)");
    glow.addColorStop(1, "rgba(255,190,90,0)");
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(sunX, sunY, 120, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffdf8e";
    ctx.beginPath(); ctx.arc(sunX, sunY, 30, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#fff3c4";
    ctx.beginPath(); ctx.arc(sunX, sunY, 24, 0, Math.PI * 2); ctx.fill();
  }
  if (dark > 0.05) {
    var moonT = clamp((G.tod - 0.68) / 0.34, 0, 1);
    var mx = lerp(140, CFG.W - 160, moonT);
    var my = 330 - Math.sin(moonT * Math.PI) * 210;
    ctx.globalAlpha = dark;
    ctx.fillStyle = "#eef1f8";
    ctx.beginPath(); ctx.arc(mx, my, 24, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = sky.top;
    ctx.beginPath(); ctx.arc(mx + 11, my - 6, 20, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }
}

function ridge(ctx, baseY, amp, parallax, seedBase, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-4, CFG.GROUND_Y + 4);
  var step = 64;
  var off = (G.scroll * parallax) % step;
  var first = Math.floor(G.scroll * parallax / step);
  for (var x = -step; x <= CFG.W + step; x += step) {
    var idx = first + Math.round((x + off) / step);
    var peak = baseY - amp * (0.35 + seeded(seedBase + idx) * 0.85);
    ctx.lineTo(x - off + step / 2, peak);
    ctx.lineTo(x - off + step, baseY - amp * 0.18 * seeded(seedBase + idx + 50));
  }
  ctx.lineTo(CFG.W + 4, CFG.GROUND_Y + 4);
  ctx.closePath();
  ctx.fill();
}
function drawMountains(ctx, sky) {
  ridge(ctx, CFG.GROUND_Y - 66, 190, 0.14, 1000, sky.far);
  /* Snow caps on the far ridge. */
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  var step = 64, off = (G.scroll * 0.14) % step;
  var first = Math.floor(G.scroll * 0.14 / step);
  for (var x = -step; x <= CFG.W + step; x += step) {
    var idx = first + Math.round((x + off) / step);
    var h = 0.35 + seeded(1000 + idx) * 0.85;
    if (h < 0.78) continue;
    var px = x - off + step / 2, py = CFG.GROUND_Y - 66 - 190 * h;
    ctx.beginPath();
    ctx.moveTo(px - 13, py + 22); ctx.lineTo(px, py); ctx.lineTo(px + 13, py + 22);
    ctx.lineTo(px + 5, py + 15); ctx.lineTo(px, py + 20); ctx.lineTo(px - 6, py + 14);
    ctx.closePath(); ctx.fill();
  }
  ridge(ctx, CFG.GROUND_Y - 18, 96, 0.38, 5000, sky.hill);
}

function drawClouds(ctx, dark) {
  for (var i = 0; i < G.clouds.length; i++) {
    var c = G.clouds[i];
    ctx.fillStyle = dark > 0.5 ? "rgba(70,82,110,0.85)" : "rgba(255,255,255,0.92)";
    blob(ctx, c.x, c.y, 30 * c.s);
    blob(ctx, c.x + 34 * c.s, c.y + 6 * c.s, 22 * c.s);
    blob(ctx, c.x - 34 * c.s, c.y + 8 * c.s, 20 * c.s);
    blob(ctx, c.x + 4 * c.s, c.y - 12 * c.s, 22 * c.s);
  }
}
function blob(ctx, x, y, r) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
}
function drawBirds(ctx, dark) {
  ctx.strokeStyle = dark > 0.5 ? "rgba(20,26,44,0.9)" : "rgba(40,55,80,0.85)";
  ctx.lineWidth = 2.2;
  ctx.lineCap = "round";
  for (var i = 0; i < G.birds.length; i++) {
    var b = G.birds[i], flap = Math.sin(b.phase) * 5;
    ctx.beginPath();
    ctx.moveTo(b.x - 10, b.y + flap);
    ctx.quadraticCurveTo(b.x - 3, b.y - 4, b.x, b.y);
    ctx.quadraticCurveTo(b.x + 3, b.y - 4, b.x + 10, b.y + flap);
    ctx.stroke();
  }
}

function drawGround(ctx, sky, dark) {
  ctx.fillStyle = sky.ground;
  ctx.fillRect(0, CFG.GROUND_Y, CFG.W, CFG.H - CFG.GROUND_Y);
  /* Field stripes scrolling at full world speed. */
  var stripeW = 92, off = G.scroll % (stripeW * 2);
  ctx.fillStyle = "rgba(0,0,0,0.10)";
  for (var x = -stripeW * 2; x < CFG.W + stripeW; x += stripeW * 2) {
    ctx.fillRect(x - off, CFG.GROUND_Y, stripeW, CFG.H - CFG.GROUND_Y);
  }
  ctx.fillStyle = "rgba(255,255,255,0.20)";
  ctx.fillRect(0, CFG.GROUND_Y, CFG.W, 3);
  drawTrees(ctx, dark);
  drawRunway(ctx, dark);
}
function drawTrees(ctx, dark) {
  var spacing = 150, off = G.scroll % spacing;
  var first = Math.floor(G.scroll / spacing);
  for (var x = -spacing; x < CFG.W + spacing; x += spacing) {
    var idx = first + Math.round((x + off) / spacing);
    if (seeded(idx * 13) < 0.3) continue;
    var tx = x - off + seeded(idx * 17) * 70;
    var s = 0.8 + seeded(idx * 19) * 0.7;
    ctx.fillStyle = "#6b4a2f";
    ctx.fillRect(tx - 3 * s, CFG.GROUND_Y - 16 * s, 6 * s, 18 * s);
    ctx.fillStyle = dark > 0.5 ? "#1f4030" : "#2e6b34";
    blob(ctx, tx, CFG.GROUND_Y - 34 * s, 17 * s);
    blob(ctx, tx - 13 * s, CFG.GROUND_Y - 22 * s, 12 * s);
    blob(ctx, tx + 13 * s, CFG.GROUND_Y - 22 * s, 12 * s);
  }
}
function drawRunway(ctx, dark) {
  /* The home strip, plus a fresh one scrolling by every ~2.4 km. */
  var period = 5600;
  var start = G.runwayX;
  while (start < CFG.W + 700) {
    if (start > -900) drawStrip(ctx, start, dark);
    start += period;
  }
}
function drawStrip(ctx, x, dark) {
  var w = 760, y = CFG.GROUND_Y + 6, h = 40;
  ctx.fillStyle = "#3d4450";
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = "#4a5260";
  ctx.fillRect(x, y, w, 5);
  /* Centreline dashes. */
  ctx.fillStyle = "#f5f7fa";
  for (var d = 26; d < w - 40; d += 74) ctx.fillRect(x + d, y + h / 2 - 2, 40, 4);
  /* Threshold bars at both ends. */
  for (var i = 0; i < 4; i++) {
    ctx.fillRect(x + 8, y + 5 + i * 9, 30, 5);
    ctx.fillRect(x + w - 38, y + 5 + i * 9, 30, 5);
  }
  /* Edge lights, lit at dusk and night. */
  for (var lx = 10; lx < w; lx += 62) {
    ctx.fillStyle = dark > 0.25 ? "#ffd166" : "#cfd8e3";
    blob(ctx, x + lx, y - 2, dark > 0.25 ? 3.4 : 2.4);
    blob(ctx, x + lx, y + h + 2, dark > 0.25 ? 3.4 : 2.4);
  }
  /* Little windsock by the threshold. */
  var wx = x + 56, wy = y - 4;
  ctx.strokeStyle = "#e8eef7"; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(wx, wy - 44); ctx.stroke();
  var wave = Math.sin(G.time * 6) * 3;
  ctx.fillStyle = "#ff7b33";
  ctx.beginPath();
  ctx.moveTo(wx, wy - 44);
  ctx.lineTo(wx + 30, wy - 39 + wave);
  ctx.lineTo(wx, wy - 33);
  ctx.closePath(); ctx.fill();
}

function drawEntities(ctx, dark) {
  for (var i = 0; i < G.entities.length; i++) {
    var e = G.entities[i];
    if (e.kind === "ring") drawRing(ctx, e);
    else if (e.kind === "star") drawStar(ctx, e);
    else if (e.kind === "fuel") drawFuel(ctx, e);
    else if (e.kind === "heart") drawHeartPickup(ctx, e);
    else if (e.kind === "balloon") drawBalloon(ctx, e, dark);
    else if (e.kind === "mine") drawMine(ctx, e);
  }
}
function drawRing(ctx, e) {
  var pulse = 1 + Math.sin(G.time * 3.4 + e.spin) * 0.035;
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.scale(pulse, pulse);
  ctx.lineWidth = 9;
  ctx.strokeStyle = "#f4a91f";
  ctx.beginPath(); ctx.arc(0, 0, e.r, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 4;
  ctx.strokeStyle = "#ffd166";
  ctx.beginPath(); ctx.arc(0, 0, e.r, 0, Math.PI * 2); ctx.stroke();
  /* Sparkles travelling around the rim. */
  ctx.fillStyle = "#fff6d8";
  for (var i = 0; i < 3; i++) {
    var a = e.spin + i * (Math.PI * 2 / 3);
    blob(ctx, Math.cos(a) * e.r, Math.sin(a) * e.r, 3.4);
  }
  ctx.restore();
}
function starPath(ctx, x, y, r, rot) {
  ctx.beginPath();
  for (var i = 0; i < 10; i++) {
    var rad = i % 2 === 0 ? r : r * 0.45;
    var a = rot + i * Math.PI / 5 - Math.PI / 2;
    var px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
}
function drawStar(ctx, e) {
  var bobY = e.y + Math.sin(G.time * 3 + e.spin) * 4;
  ctx.fillStyle = "rgba(255,230,109,0.30)";
  blob(ctx, e.x, bobY, 24);
  starPath(ctx, e.x, bobY, 16, Math.sin(G.time * 2 + e.spin) * 0.25);
  ctx.fillStyle = "#ffe66d"; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = "#e0a81c"; ctx.stroke();
}
function drawFuel(ctx, e) {
  var bobY = e.y + Math.sin(G.time * 2.6 + e.spin) * 4;
  ctx.save();
  ctx.translate(e.x, bobY);
  ctx.rotate(Math.sin(G.time * 2 + e.spin) * 0.1);
  ctx.fillStyle = "rgba(144,224,122,0.28)";
  blob(ctx, 0, 0, 26);
  ctx.fillStyle = "#d64541";
  roundRect(ctx, -13, -17, 26, 34, 5); ctx.fill();
  ctx.fillStyle = "#b2322e";
  ctx.fillRect(-13, -17, 26, 8);
  ctx.fillStyle = "#f7c948";
  ctx.fillRect(4, -22, 9, 7);
  ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-7, -4); ctx.lineTo(7, 10);
  ctx.moveTo(7, -4); ctx.lineTo(-7, 10);
  ctx.stroke();
  ctx.restore();
}
function heartPath(ctx, x, y, s) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.85);
  ctx.bezierCurveTo(x - s * 1.25, y + s * 0.1, x - s * 0.72, y - s * 0.95, x, y - s * 0.32);
  ctx.bezierCurveTo(x + s * 0.72, y - s * 0.95, x + s * 1.25, y + s * 0.1, x, y + s * 0.85);
  ctx.closePath();
}
function drawHeartPickup(ctx, e) {
  var bobY = e.y + Math.sin(G.time * 3.2 + e.spin) * 4;
  var beat = 1 + Math.sin(G.time * 6 + e.spin) * 0.08;
  ctx.fillStyle = "rgba(255,143,163,0.30)";
  blob(ctx, e.x, bobY, 25);
  heartPath(ctx, e.x, bobY, 15 * beat);
  ctx.fillStyle = "#ef476f"; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = "#c21847"; ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  blob(ctx, e.x - 5, bobY - 5, 3.4);
}
function drawBalloon(ctx, e, dark) {
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.rotate(Math.sin(G.time * 1.1 + e.bobPhase) * 0.06);
  /* Storm-grey envelope with moody stripes. */
  var cols = ["#5a6b8c", "#43536f", "#71829f", "#43536f"];
  for (var i = 0; i < 4; i++) {
    ctx.fillStyle = cols[i];
    ctx.beginPath();
    ctx.ellipse(0, -6, 30 - Math.abs(i - 1.5) * 7, 36, 0, 0, Math.PI * 2);
    ctx.globalAlpha = i === 0 ? 1 : 0.55;
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  /* Lightning badge: this balloon is trouble. */
  ctx.fillStyle = "#ffd166";
  ctx.beginPath();
  ctx.moveTo(3, -26); ctx.lineTo(-8, -2); ctx.lineTo(0, -2);
  ctx.lineTo(-4, 16); ctx.lineTo(10, -8); ctx.lineTo(1, -8);
  ctx.closePath(); ctx.fill();
  /* Ropes and basket. */
  ctx.strokeStyle = "#3a2e22"; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-16, 24); ctx.lineTo(-10, 42);
  ctx.moveTo(16, 24); ctx.lineTo(10, 42);
  ctx.stroke();
  ctx.fillStyle = "#8a623d";
  roundRect(ctx, -13, 42, 26, 17, 3); ctx.fill();
  ctx.fillStyle = "#6f4c2c";
  ctx.fillRect(-13, 48, 26, 3);
  ctx.restore();
}
function drawMine(ctx, e) {
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.rotate(e.spin * 0.45);
  ctx.strokeStyle = "#39424f";
  ctx.lineWidth = 5; ctx.lineCap = "round";
  for (var i = 0; i < 8; i++) {
    var a = i * Math.PI / 4;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 14, Math.sin(a) * 14);
    ctx.lineTo(Math.cos(a) * 27, Math.sin(a) * 27);
    ctx.stroke();
    ctx.fillStyle = "#39424f";
    blob(ctx, Math.cos(a) * 29, Math.sin(a) * 29, 4);
  }
  var body = ctx.createRadialGradient(-7, -8, 3, 0, 0, 22);
  body.addColorStop(0, "#7d8a99");
  body.addColorStop(1, "#333c47");
  ctx.fillStyle = body;
  blob(ctx, 0, 0, 20);
  /* Blinking red eye. */
  if (Math.sin(G.time * 5 + e.spin) > 0) {
    ctx.fillStyle = "#ff3b30";
    blob(ctx, 0, 0, 5);
    ctx.fillStyle = "rgba(255,59,48,0.35)";
    blob(ctx, 0, 0, 10);
  }
  ctx.restore();
}
function drawParticles(ctx) {
  for (var i = 0; i < G.particles.length; i++) {
    var p = G.particles[i];
    ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
    ctx.fillStyle = p.color;
    blob(ctx, p.x, p.y, p.r);
  }
  ctx.globalAlpha = 1;
}
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/* The little red courier plane, drawn nose-right. */
function drawPlane(ctx) {
  ctx.save();
  ctx.translate(CFG.PLANE_X, G.planeY);
  ctx.rotate(G.pitch);

  /* Tail fin and tailplane. */
  ctx.fillStyle = "#c1272d";
  ctx.beginPath();
  ctx.moveTo(-44, -4); ctx.lineTo(-58, -26); ctx.lineTo(-42, -27); ctx.lineTo(-34, -6);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#a51f26";
  ctx.beginPath();
  ctx.moveTo(-46, 4); ctx.lineTo(-62, 14); ctx.lineTo(-44, 15); ctx.lineTo(-34, 6);
  ctx.closePath(); ctx.fill();

  /* Fuselage. */
  var body = ctx.createLinearGradient(0, -16, 0, 16);
  body.addColorStop(0, "#f0564a");
  body.addColorStop(0.55, "#d92b2b");
  body.addColorStop(1, "#a51f26");
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-52, -3);
  ctx.quadraticCurveTo(-30, -14, 2, -14);
  ctx.quadraticCurveTo(38, -13, 52, -4);
  ctx.quadraticCurveTo(58, 0, 52, 5);
  ctx.quadraticCurveTo(30, 14, -6, 13);
  ctx.quadraticCurveTo(-38, 11, -52, 4);
  ctx.closePath(); ctx.fill();

  /* Cream cheatline and mail roundel. */
  ctx.fillStyle = "#ffe8c9";
  ctx.fillRect(-40, 2, 82, 4.5);
  ctx.fillStyle = "#ffffff";
  blob(ctx, -24, -3, 8.5);
  ctx.fillStyle = "#f4a91f";
  ctx.fillRect(-30, -7, 12, 8);
  ctx.strokeStyle = "#c1272d"; ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-30, -7); ctx.lineTo(-24, -2); ctx.lineTo(-18, -7);
  ctx.stroke();

  /* Main wing, slightly swept, with a cream tip. */
  ctx.fillStyle = "#c1272d";
  ctx.beginPath();
  ctx.moveTo(-4, 6); ctx.lineTo(16, 6); ctx.lineTo(26, 30); ctx.lineTo(8, 31);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#ffe8c9";
  ctx.beginPath();
  ctx.moveTo(19, 22); ctx.lineTo(26, 30); ctx.lineTo(8, 31); ctx.lineTo(5, 23);
  ctx.closePath(); ctx.fill();

  /* Cockpit canopy with a glint. */
  ctx.fillStyle = "#bfe6f7";
  ctx.beginPath();
  ctx.ellipse(12, -13, 17, 9, -0.12, Math.PI, Math.PI * 2);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#7fb6cf"; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,0.9)"; ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(2, -18); ctx.quadraticCurveTo(10, -21, 18, -18);
  ctx.stroke();
  /* Pilot silhouette. */
  ctx.fillStyle = "#5a4632";
  blob(ctx, 10, -14, 4.6);

  /* Landing gear. */
  ctx.strokeStyle = "#39424f"; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(14, 12); ctx.lineTo(18, 24);
  ctx.moveTo(-38, 9); ctx.lineTo(-42, 18);
  ctx.stroke();
  ctx.fillStyle = "#22282f";
  blob(ctx, 19, 27, 6.5);
  blob(ctx, -43, 20, 4.2);
  ctx.fillStyle = "#cfd8e3";
  blob(ctx, 19, 27, 2.6);

  /* Nose cone and spinning propeller. */
  ctx.fillStyle = "#39424f";
  ctx.beginPath();
  ctx.moveTo(50, -7); ctx.lineTo(62, 0); ctx.lineTo(50, 7);
  ctx.closePath(); ctx.fill();
  var blur = clamp(G.throttle + G.speed / 240, 0.12, 1);
  ctx.fillStyle = "rgba(40,46,56," + (0.16 * blur) + ")";
  ctx.beginPath(); ctx.ellipse(63, 0, 4.5, 34, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(30,34,42,0.85)";
  ctx.lineWidth = 4.5; ctx.lineCap = "round";
  for (var i = 0; i < 2; i++) {
    var a = G.propAngle + i * Math.PI;
    ctx.beginPath();
    ctx.moveTo(63, Math.sin(a) * -30);
    ctx.lineTo(63, Math.sin(a) * 30);
    ctx.stroke();
  }
  ctx.fillStyle = "#f4a91f";
  blob(ctx, 63, 0, 4.6);

  ctx.restore();
}
