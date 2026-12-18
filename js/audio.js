/**
 * Dharatatva — Ambient Soundscape Engine (v4 · 100% Offline Web Audio)
 * Plays a warm, soothing Raag Bhupali meditative chime + tanpura drone + soft forest breeze.
 * Clearly audible on mobile speakers immediately on first tap — zero broken MP3 links!
 */
(function () {
  "use strict";

  var ctx = null;
  var masterGain = null;
  var isPlaying = false;
  var initialized = false;
  var melodyTimer = null;
  var breezeTimer = null;
  var noteIdx = 0;

  // Soft Raag Bhupali pentatonic notes (D4, E4, F#4, A4, B4, D5) — calm Ayurvedic spa feel
  var SCALE = [293.66, 329.63, 369.99, 440.00, 493.88, 587.33];
  var PATTERN = [0, 3, 2, 4, 3, 5, 4, 2, 1, 3, 0, 2];

  function playSoftChime(freq, dur) {
    if (!ctx || !masterGain || !isPlaying) return;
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
      ovGain.gain.setValueAtTime(0.12, now);

      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(0.16, now + 0.14);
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
    if (initialized) return true;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try {
      ctx = new AC();
      masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
      masterGain.connect(ctx.destination);

      // Warm low-pass filter for organic tanpura bed
      var lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(520, ctx.currentTime);
      lp.Q.setValueAtTime(0.65, ctx.currentTime);
      lp.connect(masterGain);

      // Tanpura Sa (D3 146.83), Pa (A3 220), Upper Sa (D4 293.66), Low Sa (D2 73.42)
      var drones = [
        { f: 146.83, type: "sine", g: 0.15 },
        { f: 220.00, type: "triangle", g: 0.05 },
        { f: 293.66, type: "sine", g: 0.05 },
        { f: 73.42,  type: "sine", g: 0.11 }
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
        lfoG.gain.setValueAtTime(spec.g * 0.30, ctx.currentTime);
        lfo.connect(lfoG);
        lfoG.connect(g.gain);
        lfo.start();

        osc.connect(g);
        g.connect(lp);
        osc.start();
      });

      // Gentle forest breeze noise bed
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
      nGain.gain.setValueAtTime(0.05, ctx.currentTime);
      noise.connect(nFilter);
      nFilter.connect(nGain);
      nGain.connect(masterGain);
      noise.start();

      breezeTimer = setInterval(function () {
        if (!ctx || !isPlaying) return;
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
    // Play a gentle welcoming chime immediately so user hears confirmation right away
    playSoftChime(SCALE[PATTERN[noteIdx % PATTERN.length]], 2.6);
    noteIdx += 1;
    melodyTimer = setInterval(function () {
      if (!isPlaying) return;
      var freq = SCALE[PATTERN[noteIdx % PATTERN.length]];
      noteIdx += 1;
      playSoftChime(freq, 2.7);
    }, 2150);
  }

  function stopMelody() {
    clearInterval(melodyTimer);
    melodyTimer = null;
  }

  function play() {
    if (!initSynth()) return false;
    if (ctx.state === "suspended") {
      ctx.resume().catch(function () {});
    }
    var now = ctx.currentTime;
    masterGain.gain.cancelScheduledValues(now);
    masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value), now);
    masterGain.gain.exponentialRampToValueAtTime(0.42, now + 0.55);
    isPlaying = true;
    startMelody();
    emit();
    return true;
  }

  function pause() {
    stopMelody();
    if (ctx && masterGain) {
      var now = ctx.currentTime;
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value), now);
      masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
    }
    isPlaying = false;
    emit();
    return false;
  }

  function toggle() {
    return isPlaying ? pause() : play();
  }

  function emit() {
    window.dispatchEvent(new CustomEvent("dt-audio-state", { detail: { playing: isPlaying } }));
  }

  window.DT_AUDIO = {
    play: play,
    pause: pause,
    toggle: toggle,
    isPlaying: function () { return isPlaying; }
  };
})();
