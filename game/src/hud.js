"use strict";
/* Heads-up display: score, hearts, fuel and the flight instruments. */
function drawHUD(ctx) {
  if (G.phase === "menu") return;
  ctx.save();

  /* Top-left: score block on a translucent panel. */
  panel(ctx, 14, 12, 252, 86);
  ctx.textAlign = "left";
  ctx.fillStyle = "#9fb3cc";
  ctx.font = "700 12px system-ui, sans-serif";
  ctx.fillText("SCORE", 28, 34);
  ctx.fillText("DISTANCE", 138, 34);
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 27px ui-monospace, monospace";
  ctx.fillText(String(Math.floor(G.score)), 28, 64);
  ctx.fillText(Math.floor(G.distance) + "m", 138, 64);
  ctx.fillStyle = "#ffd166";
  ctx.font = "700 13px system-ui, sans-serif";
  ctx.fillText("BEST " + Math.max(G.best, Math.floor(G.score)), 28, 86);
  for (var i = 0; i < 3; i++) {
    heartPath(ctx, 158 + i * 30, 78, 10);
    ctx.fillStyle = i < G.hearts ? "#ef476f" : "rgba(255,255,255,0.22)";
    ctx.fill();
  }

  /* Top-right: fuel gauge. */
  panel(ctx, CFG.W - 226, 12, 212, 58);
  ctx.fillStyle = "#9fb3cc";
  ctx.font = "700 12px system-ui, sans-serif";
  ctx.fillText("FUEL", CFG.W - 212, 34);
  ctx.fillStyle = "rgba(255,255,255,0.16)";
  roundRect(ctx, CFG.W - 212, 42, 184, 16, 8); ctx.fill();
  var frac = clamp(G.fuel / 100, 0, 1);
  ctx.fillStyle = frac > 0.32 ? "#7ac74f" : (frac > 0.15 ? "#f4a91f" : "#e63946");
  if (frac > 0.01) {
    roundRect(ctx, CFG.W - 212, 42, Math.max(14, 184 * frac), 16, 8); ctx.fill();
  }
  if (frac <= 0.15 && Math.floor(G.time * 3) % 2 === 0) {
    ctx.fillStyle = "#ff5964";
    ctx.font = "800 13px system-ui, sans-serif";
    ctx.fillText("LOW FUEL", CFG.W - 140, 34);
  }

  drawInstruments(ctx);

  /* Centre message line. */
  if (G.messageT > 0 && G.message) {
    ctx.globalAlpha = clamp(G.messageT, 0, 1);
    ctx.textAlign = "center";
    ctx.font = "800 24px system-ui, sans-serif";
    ctx.fillStyle = "rgba(10,16,28,0.55)";
    var w = ctx.measureText(G.message).width + 44;
    roundRect(ctx, CFG.W / 2 - w / 2, 96, w, 42, 21); ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillText(G.message, CFG.W / 2, 125);
    ctx.globalAlpha = 1;
  }

  /* Stall warning, flashing red under the message line. */
  if (G.phase === "flying" && G.stalled && Math.floor(G.time * 4) % 2 === 0) {
    ctx.textAlign = "center";
    ctx.font = "900 30px system-ui, sans-serif";
    ctx.fillStyle = "#ff3b30";
    ctx.strokeStyle = "rgba(0,0,0,0.6)"; ctx.lineWidth = 5;
    ctx.strokeText("STALL — DIVE OR THROTTLE UP", CFG.W / 2, 176);
    ctx.fillText("STALL — DIVE OR THROTTLE UP", CFG.W / 2, 176);
  }

  /* Floating score popups. */
  ctx.textAlign = "center";
  ctx.font = "800 19px system-ui, sans-serif";
  for (var j = 0; j < G.popups.length; j++) {
    var p = G.popups[j];
    ctx.globalAlpha = clamp(p.life, 0, 1);
    ctx.strokeStyle = "rgba(20,26,40,0.75)"; ctx.lineWidth = 4;
    ctx.strokeText(p.text, p.x, p.y);
    ctx.fillStyle = "#ffd166";
    ctx.fillText(p.text, p.x, p.y);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = "rgba(13,20,34,0.62)";
  roundRect(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.18)";
  ctx.lineWidth = 1.2;
  roundRect(ctx, x, y, w, h, 12); ctx.stroke();
}

/* The instrument cluster: airspeed, altitude and heading, big and lit. */
function drawInstruments(ctx) {
  var x = 14, y = CFG.H - 118, w = 330, h = 104;
  panel(ctx, x, y, w, h);
  var cells = [
    { label: "SPD", value: String(Math.round(G.speed)), unit: "kt",
      warn: G.phase === "flying" && G.stalled },
    { label: "ALT", value: String(altitudeFt()), unit: "ft", warn: false },
    { label: "HDG", value: pad3(Math.round(((G.heading % 360) + 360) % 360)), unit: "\u00B0", warn: false }
  ];
  for (var i = 0; i < 3; i++) {
    var cx = x + 18 + i * 108;
    if (i > 0) {
      ctx.strokeStyle = "rgba(255,255,255,0.16)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(cx - 12, y + 14); ctx.lineTo(cx - 12, y + h - 14);
      ctx.stroke();
    }
    ctx.textAlign = "left";
    ctx.fillStyle = "#8fd0ff";
    ctx.font = "800 15px system-ui, sans-serif";
    ctx.fillText(cells[i].label, cx, y + 32);
    ctx.fillStyle = cells[i].warn && Math.floor(G.time * 4) % 2 === 0 ? "#ff5964" : "#ffffff";
    ctx.font = "800 38px ui-monospace, monospace";
    ctx.fillText(cells[i].value, cx, y + 76);
    var vw = ctx.measureText(cells[i].value).width;
    ctx.fillStyle = "#9fb3cc";
    ctx.font = "700 15px system-ui, sans-serif";
    ctx.fillText(cells[i].unit, cx + vw + 5, y + 76);
  }
  /* Throttle bar along the bottom of the cluster. */
  ctx.fillStyle = "rgba(255,255,255,0.16)";
  roundRect(ctx, x + 18, y + h - 16, w - 36, 7, 3.5); ctx.fill();
  ctx.fillStyle = "#f4a91f";
  if (G.throttle > 0.01) {
    roundRect(ctx, x + 18, y + h - 16, Math.max(8, (w - 36) * G.throttle), 7, 3.5);
    ctx.fill();
  }
}
function pad3(n) {
  return (n < 10 ? "00" : (n < 100 ? "0" : "")) + n;
}

function drawOverlays(ctx) {
  if (G.phase === "menu") {
    ctx.save();
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(10,16,28,0.38)";
    roundRect(ctx, CFG.W / 2 - 330, 92, 660, 252, 20); ctx.fill();
    ctx.fillStyle = "#ffd166";
    ctx.font = "900 54px system-ui, sans-serif";
    ctx.fillText("SKYBOUND COURIER", CFG.W / 2, 162);
    ctx.fillStyle = "#ffffff";
    ctx.font = "600 19px system-ui, sans-serif";
    ctx.fillText("Deliver the mail through the golden rings.", CFG.W / 2, 198);
    ctx.fillStyle = "#c4d2e6";
    ctx.font = "500 16.5px system-ui, sans-serif";
    ctx.fillText("\u2191/W climb   \u2193/S dive   \u2192/D/Space throttle   \u2190/A brake", CFG.W / 2, 238);
    ctx.fillText("P pause   R restart   M mute   or drag to steer", CFG.W / 2, 264);
    if (G.best > 0) {
      ctx.fillStyle = "#ffd166";
      ctx.font = "700 16px system-ui, sans-serif";
      ctx.fillText("Best score: " + G.best, CFG.W / 2, 292);
    }
    if (Math.floor(G.time * 1.6) % 2 === 0 || G.frozen) {
      ctx.fillStyle = "#ffffff";
      ctx.font = "800 23px system-ui, sans-serif";
      ctx.fillText("Press ENTER or tap to take off", CFG.W / 2, 326);
    }
    ctx.restore();
  } else if (G.phase === "paused") {
    dim(ctx);
    ctx.save();
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 46px system-ui, sans-serif";
    ctx.fillText("PAUSED", CFG.W / 2, CFG.H / 2 - 8);
    ctx.font = "600 18px system-ui, sans-serif";
    ctx.fillStyle = "#c4d2e6";
    ctx.fillText("P or Enter to resume — R to restart", CFG.W / 2, CFG.H / 2 + 30);
    ctx.restore();
  } else if (G.phase === "over") {
    dim(ctx);
    ctx.save();
    ctx.textAlign = "center";
    ctx.fillStyle = "#ff5964";
    ctx.font = "900 50px system-ui, sans-serif";
    ctx.fillText("FLIGHT OVER", CFG.W / 2, 196);
    ctx.fillStyle = "#ffffff";
    ctx.font = "600 19px system-ui, sans-serif";
    if (G.overReason) ctx.fillText(G.overReason, CFG.W / 2, 232);
    ctx.font = "800 30px ui-monospace, monospace";
    ctx.fillText("Score " + Math.floor(G.score) + "   Distance " + Math.floor(G.distance) + "m",
                 CFG.W / 2, 288);
    ctx.fillStyle = "#ffd166";
    ctx.font = "700 19px system-ui, sans-serif";
    ctx.fillText(G.newBest ? "New best score!" : "Best score: " + G.best, CFG.W / 2, 326);
    if (Math.floor(G.time * 1.6) % 2 === 0) {
      ctx.fillStyle = "#ffffff";
      ctx.font = "800 22px system-ui, sans-serif";
      ctx.fillText("Press ENTER or tap to fly again", CFG.W / 2, 378);
    }
    ctx.restore();
  }
}
function dim(ctx) {
  ctx.fillStyle = "rgba(8,12,22,0.52)";
  ctx.fillRect(0, 0, CFG.W, CFG.H);
}
