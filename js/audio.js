/**
 * Dharatatva — Ambient Soundscape Engine (v13 · Battery-Safe Visibility Pause + Mobile Chrome Unlock)
 * 100% offline Web Audio: warm Raag Bhupali meditative chimes + tanpura drone + forest breeze.
 * - Creates & resumes AudioContext inside Chrome-trusted user activation events.
 * - Automatically suspends audio when tab goes hidden / phone locks (zero background battery drain)
 *   and cleanly resumes when user returns (unless manually muted).
 */
(function () {
  "use strict";

  var ctx = null;
  var masterGain = null;
  var isPlaying = false;
  var wasPlayingBeforeHide = false;
  var userMuted = false;
  var initialized = false;
  var unlockBound = false;
  var melodyTimer = null;
  var breezeTimer = null;
  var noteIdx = 0;

  var SCALE = [293.66, 329.63, 369.99, 440.00, 493.88, 587.33];
  var PATTERN = [0, 3, 2, 4, 3, 5, 4, 2, 1, 3, 0, 2];

  function emit() {
    window.dispatchEvent(new CustomEvent("dt-audio-state", { detail: { playing: isPlaying } }));
  }

  function playSoftChime(freq, dur) {
    if (!ctx || !masterGain || !isPlaying || document.hidden || ctx.state !== "running") return;
    try {
      var now = ctx.currentTime;
      var osc = ctx.createOscillator();
      var overtone = ctx.createOscillator();
      var env = ctx.createGain();
      var ovGain = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now);

      overtone.type = "triangle";
      overtone.frequency.setValueAtTime(freq * 2, now);
      ovGain.gain.setValueAtTime(0.11, now);

      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(0.15, now + 0.14);
      env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      osc.connect(env);
      overtone.connect(ovGain);
      ovGain.connect(env);
      env.connect(masterGain);

      osc.start(now);
      overtone.start(now);
      osc.stop(now + dur + 0.05);
      overtone.stop(now + dur + 0.05);
    } catch (e) {}
  }

  function initSynth() {
    if (initialized && ctx) return true;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try {
      ctx = new AC();
      masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
      masterGain.connect(ctx.destination);

      ctx.onstatechange = function () {
        if (!userMuted && !document.hidden && ctx.state === "running" && !isPlaying) {
          rampIn();
          removeUnlockListeners();
        }
      };

      var lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(520, ctx.currentTime);
      lp.Q.setValueAtTime(0.65, ctx.currentTime);
      lp.connect(masterGain);

      var drones = [
        { f: 146.83, type: "sine", g: 0.14 },
        { f: 220.00, type: "triangle", g: 0.048 },
        { f: 293.66, type: "sine", g: 0.048 },
        { f: 73.42,  type: "sine", g: 0.10 }
      ];
      drones.forEach(function (spec, idx) {
        var osc = ctx.createOscillator();
        var g = ctx.createGain();
        osc.type = spec.type;
        osc.frequency.setValueAtTime(spec.f, ctx.currentTime);
        g.gain.setValueAtTime(spec.g, ctx.currentTime);

        var lfo = ctx.createOscillator();
        var lfoG = ctx.createGain();
        lfo.frequency.setValueAtTime(0.10 + idx * 0.035, ctx.currentTime);
        lfoG.gain.setValueAtTime(spec.g * 0.28, ctx.currentTime);
        lfo.connect(lfoG);
        lfoG.connect(g.gain);
        lfo.start();

        osc.connect(g);
        g.connect(lp);
        osc.start();
      });

      var bufLen = ctx.sampleRate * 3;
      var buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
      var data = buf.getChannelData(0);
      var lastOut = 0.0;
      for (var i = 0; i < bufLen; i++) {
        var white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = data[i];
        data[i] *= 0.85;
      }
      var noise = ctx.createBufferSource();
      noise.buffer = buf;
      noise.loop = true;

      var nFilter = ctx.createBiquadFilter();
      nFilter.type = "bandpass";
      nFilter.frequency.setValueAtTime(360, ctx.currentTime);
      nFilter.Q.setValueAtTime(0.9, ctx.currentTime);

      var nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.045, ctx.currentTime);
      noise.connect(nFilter);
      nFilter.connect(nGain);
      nGain.connect(masterGain);
      noise.start();

      breezeTimer = setInterval(function () {
        if (!ctx || !isPlaying || document.hidden || ctx.state !== "running") return;
        var t = ctx.currentTime;
        nFilter.frequency.linearRampToValueAtTime(280 + Math.random() * 240, t + 2.6);
      }, 2800);

      initialized = true;
      return true;
    } catch (e) {
      return false;
    }
  }

  function startMelody() {
    clearInterval(melodyTimer);
    playSoftChime(SCALE[PATTERN[noteIdx % PATTERN.length]], 2.6);
    noteIdx += 1;
    melodyTimer = setInterval(function () {
      if (!isPlaying || document.hidden) return;
      var freq = SCALE[PATTERN[noteIdx % PATTERN.length]];
      noteIdx += 1;
      playSoftChime(freq, 2.7);
    }, 2200);
  }

  function stopMelody() {
    clearInterval(melodyTimer);
    melodyTimer = null;
  }

  function rampIn() {
    if (!ctx || !masterGain || document.hidden) return;
    var now = ctx.currentTime;
    masterGain.gain.cancelScheduledValues(now);
    masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value), now);
    masterGain.gain.exponentialRampToValueAtTime(0.42, now + 0.45);
    isPlaying = true;
    startMelody();
    emit();
  }

  function play(isAuto) {
    if (!isAuto) userMuted = false;
    if (isAuto && userMuted) return false;
    if (document.hidden) return false;
    if (!initSynth()) return false;

    if (ctx.state === "running") {
      if (!isPlaying) rampIn();
      removeUnlockListeners();
      return true;
    }

    try {
      var res = ctx.resume();
      if (res && typeof res.then === "function") {
        res.then(function () {
          if (!userMuted && !document.hidden && ctx.state === "running") {
            rampIn();
            removeUnlockListeners();
          }
        }).catch(function () {});
      }
    } catch (e) {}

    if (ctx.state === "running") {
      rampIn();
      removeUnlockListeners();
      return true;
    }

    bindUnlockListeners();
    return false;
  }

  function pause(isManual) {
    if (isManual) {
      userMuted = true;
      wasPlayingBeforeHide = false;
      removeUnlockListeners();
    }
    stopMelody();
    if (ctx && masterGain) {
      var now = ctx.currentTime;
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value), now);
      masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
    }
    isPlaying = false;
    emit();
    return false;
  }

  function toggle() {
    if (isPlaying) return pause(true);
    userMuted = false;
    removeUnlockListeners();
    return play(false);
  }

  function onFirstTrustedGesture(e) {
    if (userMuted || isPlaying) {
      removeUnlockListeners();
      return;
    }
    if (e && e.target && e.target.closest && (e.target.closest("#soundToggleBtn") || e.target.closest("#pdpSoundBtn"))) {
      return;
    }
    play(true);
  }

  function bindUnlockListeners() {
    if (unlockBound) return;
    unlockBound = true;
    ["touchend", "pointerup", "click", "keydown"].forEach(function (ev) {
      document.addEventListener(ev, onFirstTrustedGesture, { passive: true, capture: true });
    });
  }

  function removeUnlockListeners() {
    if (!unlockBound) return;
    unlockBound = false;
    ["touchend", "pointerup", "click", "keydown"].forEach(function (ev) {
      document.removeEventListener(ev, onFirstTrustedGesture, { capture: true });
    });
  }

  // Zero-battery-drain visibility lifecycle: suspend on tab hide / phone lock!
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) {
      if (isPlaying) {
        wasPlayingBeforeHide = true;
        pause(false);
        if (ctx && ctx.state === "running" && typeof ctx.suspend === "function") {
          try { ctx.suspend(); } catch (e) {}
        }
      }
    } else if (wasPlayingBeforeHide && !userMuted) {
      wasPlayingBeforeHide = false;
      play(true);
    }
  });

  function enableAutoPlay() {
    bindUnlockListeners();
    var isTouch = ("ontouchstart" in window) || (navigator.maxTouchPoints > 0);
    if (!isTouch && !document.hidden) {
      play(true);
    }
  }

  window.DT_AUDIO = {
    play: function () { return play(false); },
    pause: function () { return pause(true); },
    toggle: toggle,
    enableAutoPlay: enableAutoPlay,
    isPlaying: function () { return isPlaying; }
  };
})();
