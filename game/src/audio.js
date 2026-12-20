"use strict";
/* All sound is synthesized with WebAudio — no audio files. */
var Sound = {
  ctx: null, master: null, engineOsc: null, engineGain: null,
  engineFilter: null, engineSub: null, muted: false,

  ensure: function () {
    if (this.ctx) {
      if (this.ctx.state === "suspended") this.ctx.resume();
      return;
    }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.9;
    this.master.connect(this.ctx.destination);
    this.startEngine();
  },

  startEngine: function () {
    var c = this.ctx;
    this.engineOsc = c.createOscillator();
    this.engineOsc.type = "sawtooth";
    this.engineOsc.frequency.value = 55;
    this.engineSub = c.createOscillator();
    this.engineSub.type = "square";
    this.engineSub.frequency.value = 28;
    this.engineFilter = c.createBiquadFilter();
    this.engineFilter.type = "lowpass";
    this.engineFilter.frequency.value = 420;
    this.engineGain = c.createGain();
    this.engineGain.gain.value = 0;
    var subGain = c.createGain();
    subGain.gain.value = 0.5;
    this.engineOsc.connect(this.engineFilter);
    this.engineSub.connect(subGain);
    subGain.connect(this.engineFilter);
    this.engineFilter.connect(this.engineGain);
    this.engineGain.connect(this.master);
    this.engineOsc.start();
    this.engineSub.start();
  },

  /* Engine pitch and loudness track throttle and airspeed. */
  setEngine: function (throttle, speedKt, running) {
    if (!this.ctx) return;
    var t = this.ctx.currentTime;
    var rpm = running ? 0.25 + throttle * 0.75 : 0;
    var freq = 42 + rpm * 68 + speedKt * 0.12;
    this.engineOsc.frequency.setTargetAtTime(freq, t, 0.08);
    this.engineSub.frequency.setTargetAtTime(freq / 2, t, 0.08);
    this.engineFilter.frequency.setTargetAtTime(320 + rpm * 900, t, 0.1);
    this.engineGain.gain.setTargetAtTime(running ? 0.028 + rpm * 0.05 : 0, t, 0.12);
  },

  tone: function (freq, dur, type, vol, slideTo, delay) {
    if (!this.ctx) return;
    var c = this.ctx, t0 = c.currentTime + (delay || 0);
    var osc = c.createOscillator(), g = c.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol || 0.12, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g); g.connect(this.master);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  },

  ring: function (perfect) {
    this.tone(880, 0.16, "sine", 0.12);
    this.tone(1318, 0.22, "sine", 0.1, null, 0.07);
    if (perfect) this.tone(1760, 0.3, "triangle", 0.12, null, 0.14);
  },
  star: function () { this.tone(1568, 0.14, "triangle", 0.1, 2093); },
  fuel: function () { this.tone(392, 0.18, "triangle", 0.12, 587); },
  heart: function () {
    this.tone(659, 0.16, "sine", 0.12);
    this.tone(988, 0.24, "sine", 0.12, null, 0.1);
  },
  hurt: function () { this.tone(220, 0.32, "sawtooth", 0.14, 82); },
  nearMiss: function () { this.tone(1175, 0.1, "sine", 0.05, 1568); },
  stallWarn: function () { this.tone(740, 0.09, "square", 0.035); },
  liftoff: function () { this.tone(523, 0.35, "triangle", 0.1, 784); },
  gameOver: function () {
    this.tone(392, 0.4, "triangle", 0.12);
    this.tone(330, 0.4, "triangle", 0.12, null, 0.28);
    this.tone(262, 0.7, "triangle", 0.12, null, 0.56);
  },

  toggleMute: function () {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.9;
    return this.muted;
  }
};
