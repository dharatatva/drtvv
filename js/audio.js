/**
 * Dharatatva — Context-Aware Multi-Layer Audio Engine (v33)
 * - Home / Grid / List: Plays Admin-configured Global Ambient Sound (MP3/M4A),
 *   or gently synthesizes a warm Indian classical tanpura drone via Web Audio API if none is uploaded!
 * - Product Detail Page (PDP): If the active product has an `audioUrl` (voiceover / herbal sound),
 *   smoothly crossfades down ambient sound and plays the product's own audio.
 * - Closing PDP (< Back): Smoothly stops product voice and resumes Home ambient sound!
 */
(function () {
  "use strict";

  var isPlaying = false;
  var autoArmAttached = false;
  var ambientUrl = "";
  var productUrl = "";

  var ambientEl = null;
  var productEl = null;

  // Built-in Web Audio API serene Indian classical tanpura fallback (0 KB)
  var actx = null;
  var droneGain = null;
  var droneNodes = [];
  var fadeTimer = null;

  function emitState() {
    try {
      window.dispatchEvent(new CustomEvent("dt-audio-state", { detail: { playing: isPlaying, hasProductVoice: Boolean(productUrl) } }));
    } catch (e) {}
  }

  function ensureAmbientEl() {
    if (!ambientEl) {
      ambientEl = document.createElement("audio");
      ambientEl.loop = true;
      ambientEl.preload = "none";
      ambientEl.volume = 0.28;
      ambientEl.setAttribute("playsinline", "");
    }
    return ambientEl;
  }

  function ensureProductEl() {
    if (!productEl) {
      productEl = document.createElement("audio");
      productEl.loop = true;
      productEl.preload = "none";
      productEl.volume = 0.85;
      productEl.setAttribute("playsinline", "");
    }
    return productEl;
  }

  function startSynthDrone() {
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      if (!actx) actx = new AC();
      if (actx.state === "suspended") actx.resume().catch(function () {});

      if (!droneGain) {
        droneGain = actx.createGain();
        droneGain.gain.setValueAtTime(0.0001, actx.currentTime);
        var filter = actx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(420, actx.currentTime);
        filter.connect(droneGain);
        droneGain.connect(actx.destination);

        // Warm Sa-Pa-Sa tanpura triad (C3, G3, C4 — serene earthy overtone)
        [130.81, 196.0, 261.63].forEach(function (freq, i) {
          var osc = actx.createOscillator();
          osc.type = i === 1 ? "triangle" : "sine";
          osc.frequency.setValueAtTime(freq, actx.currentTime);
          var g = actx.createGain();
          g.gain.setValueAtTime(i === 0 ? 0.34 : i === 1 ? 0.16 : 0.10, actx.currentTime);
          osc.connect(g);
          g.connect(filter);
          osc.start();
          droneNodes.push(osc);
        });
      }
      droneGain.gain.cancelScheduledValues(actx.currentTime);
      droneGain.gain.linearRampToValueAtTime(0.065, actx.currentTime + 0.55);
      return true;
    } catch (e) {
      return false;
    }
  }

  function stopSynthDrone() {
    try {
      if (actx && droneGain) {
        droneGain.gain.cancelScheduledValues(actx.currentTime);
        droneGain.gain.linearRampToValueAtTime(0.0001, actx.currentTime + 0.28);
      }
    } catch (e) {}
  }

  function playAmbientTrack() {
    if (ambientUrl) {
      stopSynthDrone();
      var el = ensureAmbientEl();
      if (el.getAttribute("data-src") !== ambientUrl) {
        el.setAttribute("data-src", ambientUrl);
        el.src = ambientUrl;
      }
      el.volume = 0.30;
      var p = el.play();
      if (p && typeof p.catch === "function") {
        p.catch(function () { startSynthDrone(); });
      }
    } else {
      if (ambientEl) { try { ambientEl.pause(); } catch (e) {} }
      startSynthDrone();
    }
  }

  function pauseAmbientTrack() {
    if (ambientEl) { try { ambientEl.pause(); } catch (e) {} }
    stopSynthDrone();
  }

  function playProductTrack() {
    if (!productUrl) {
      playAmbientTrack();
      return;
    }
    pauseAmbientTrack();
    var pel = ensureProductEl();
    if (pel.getAttribute("data-src") !== productUrl) {
      pel.setAttribute("data-src", productUrl);
      pel.src = productUrl;
      pel.currentTime = 0;
    }
    pel.volume = 0.88;
    var p = pel.play();
    if (p && typeof p.catch === "function") {
      p.catch(function () {
        // Fallback to ambient if product audio URL fails
        playAmbientTrack();
      });
    }
  }

  function pauseProductTrack(resetTime) {
    if (productEl) {
      try {
        productEl.pause();
        if (resetTime) productEl.currentTime = 0;
      } catch (e) {}
    }
  }

  function startCurrentContext() {
    if (productUrl) playProductTrack();
    else playAmbientTrack();
  }

  function stopAll() {
    pauseProductTrack(false);
    pauseAmbientTrack();
  }

  function toggle() {
    isPlaying = !isPlaying;
    if (isPlaying) startCurrentContext();
    else stopAll();
    emitState();
    return isPlaying;
  }

  function setAmbientUrl(url) {
    var clean = String(url || "").trim();
    if (clean === ambientUrl) return;
    ambientUrl = clean;
    if (isPlaying && !productUrl) {
      playAmbientTrack();
    }
  }

  function setProductAudio(url) {
    var clean = String(url || "").trim();
    clearTimeout(fadeTimer);
    if (clean === productUrl) {
      if (isPlaying && productUrl) playProductTrack();
      return;
    }
    pauseProductTrack(true);
    productUrl = clean;
    if (isPlaying) {
      if (productUrl) playProductTrack();
      else playAmbientTrack();
    }
    emitState();
  }

  function clearProductAudio() {
    if (!productUrl) return;
    pauseProductTrack(true);
    productUrl = "";
    if (isPlaying) {
      fadeTimer = setTimeout(function () {
        if (isPlaying && !productUrl) playAmbientTrack();
      }, 120);
    }
    emitState();
  }

  function enableAutoPlay() {
    if (autoArmAttached) return;
    autoArmAttached = true;
    // Pause gracefully when user switches app / locks phone, resume when back!
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        if (isPlaying) stopAll();
      } else if (isPlaying) {
        startCurrentContext();
      }
    });
  }

  window.DT_AUDIO = {
    toggle: toggle,
    isPlaying: function () { return isPlaying; },
    enableAutoPlay: enableAutoPlay,
    setAmbientUrl: setAmbientUrl,
    setProductAudio: setProductAudio,
    clearProductAudio: clearProductAudio,
    stopAll: function () { isPlaying = false; stopAll(); emitState(); }
  };
})();
