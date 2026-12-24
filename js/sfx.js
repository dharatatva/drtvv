/**
 * Dharatatva v55 — Phase 1 Ayurvedic Web Audio Synthesizer (0 KB · 0ms Latency)
 * Synthesizes authentic, whisper-refined Indian classical & apothecary micro-sounds:
 *  - cartAdd:       Warm ceramic/wood tap + 528Hz Kansa bronze singing-bowl chime
 *  - cartStep:      Subtle wooden bead click (qty / variant)
 *  - paperOpen:     Whispered Bhojpatra handmade parchment turn + 396Hz breath
 *  - checkoutStart: Ascending 2-note Santoor pluck (D4 -> A4)
 *  - orderSeal:     Brass/Wax Mudra impact thud + 4-note Santoor chord + temple bell decay
 *  - loginWelcome:  Calm breathy Bansuri harmonic swell (G4 -> C5)
 *  - rewardChime:   Delicate 3-bell pentatonic gold shimmer (coupon / voucher / review)
 *  - chime:         Single warm Kansa confirmation tone (sound unmute)
 *  - errorSoft:     Gentle low muted baya double-tap (empty checkout fields)
 */
(function () {
  "use strict";

  var STORAGE_KEY = "dt_sfx_muted";
  var ctx = null;
  var masterGain = null;
  var noiseBuffer = null;
  var muted = false;
  var lastPlayTs = {};

  try {
    muted = localStorage.getItem(STORAGE_KEY) === "1";
  } catch (e) {
    muted = false;
  }

  function ensureContext() {
    if (ctx) {
      if (ctx.state === "suspended") {
        try { ctx.resume(); } catch (e) {}
      }
      return ctx;
    }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      ctx = new AC();
      var comp = ctx.createDynamicsCompressor();
      comp.threshold.setValueAtTime(-16, ctx.currentTime);
      comp.knee.setValueAtTime(18, ctx.currentTime);
      comp.ratio.setValueAtTime(4, ctx.currentTime);
      comp.attack.setValueAtTime(0.004, ctx.currentTime);
      comp.release.setValueAtTime(0.18, ctx.currentTime);

      masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.88, ctx.currentTime);
      masterGain.connect(comp);
      comp.connect(ctx.destination);
      return ctx;
    } catch (e) {
      ctx = null;
      return null;
    }
  }

  function getNoiseBuffer(ac) {
    if (noiseBuffer && noiseBuffer.sampleRate === ac.sampleRate) return noiseBuffer;
    var len = Math.floor(ac.sampleRate * 0.45);
    var buf = ac.createBuffer(1, len, ac.sampleRate);
    var data = buf.getChannelData(0);
    // Warm pink-tinted noise (less hiss, more handmade paper texture!)
    var b0 = 0, b1 = 0, b2 = 0;
    for (var i = 0; i < len; i++) {
      var white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.14) * 0.55;
    }
    noiseBuffer = buf;
    return buf;
  }

  function playTone(ac, opts) {
    var t0 = opts.start || ac.currentTime;
    var dur = opts.dur || 0.4;
    var osc = ac.createOscillator();
    var g = ac.createGain();

    osc.type = opts.type || "sine";
    osc.frequency.setValueAtTime(opts.freq || 528, t0);
    if (opts.freqEnd) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.freqEnd), t0 + (opts.glideDur || dur));
    }

    var peak = opts.gain || 0.12;
    var atk = opts.attack || 0.012;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(peak, t0 + atk);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    if (opts.lpf) {
      var filt = ac.createBiquadFilter();
      filt.type = "lowpass";
      filt.frequency.setValueAtTime(opts.lpf, t0);
      osc.connect(filt);
      filt.connect(g);
    } else {
      osc.connect(g);
    }

    g.connect(masterGain);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  }

  function playFilteredNoise(ac, opts) {
    var t0 = opts.start || ac.currentTime;
    var dur = opts.dur || 0.16;
    var src = ac.createBufferSource();
    src.buffer = getNoiseBuffer(ac);

    var filt = ac.createBiquadFilter();
    filt.type = opts.filterType || "bandpass";
    filt.frequency.setValueAtTime(opts.freq || 1500, t0);
    if (opts.freqEnd) {
      filt.frequency.exponentialRampToValueAtTime(Math.max(80, opts.freqEnd), t0 + dur);
    }
    filt.Q.setValueAtTime(opts.q || 1.6, t0);

    var g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(opts.gain || 0.06, t0 + (opts.attack || 0.025));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    src.connect(filt);
    filt.connect(g);
    g.connect(masterGain);
    src.start(t0);
    src.stop(t0 + dur + 0.02);
  }

  var SOUNDS = {
    // 0. Full-Screen Water-Wave Launch: Authentic liquid droplet plip + outward water-ripple wash
    tarangLaunch: function (ac, now) {
      // Crisp liquid droplet plip (classic upward pitch bend of a water drop)
      playTone(ac, { start: now, freq: 210, freqEnd: 560, glideDur: 0.095, dur: 0.145, attack: 0.005, gain: 0.072, type: "sine", lpf: 1500 });
      // Outward sweeping water-wave crest wash (filtered pink noise rising & settling like liquid ripple)
      playFilteredNoise(ac, { start: now + 0.025, freq: 340, freqEnd: 1380, q: 2.1, dur: 0.38, attack: 0.06, gain: 0.058 });
      playFilteredNoise(ac, { start: now + 0.24, freq: 1220, freqEnd: 410, q: 1.7, dur: 0.44, attack: 0.05, gain: 0.044 });
      // Subtle grounded water resonance harmonic underneath
      playTone(ac, { start: now + 0.04, freq: 396, dur: 0.78, attack: 0.055, gain: 0.032, type: "sine" });
      playTone(ac, { start: now + 0.11, freq: 594, dur: 0.62, attack: 0.060, gain: 0.016, type: "sine" });
    },

    // 1. Add to Cart Landing: Delicate botanical leaf-whisper + warm 528Hz Kansa bronze chime
    cartAdd: function (ac, now) {
      playFilteredNoise(ac, { start: now, freq: 2200, freqEnd: 3500, q: 1.8, dur: 0.115, attack: 0.014, gain: 0.038 });
      playTone(ac, { start: now + 0.010, freq: 390, freqEnd: 175, dur: 0.040, attack: 0.003, gain: 0.068, type: "triangle", lpf: 900 });
      playTone(ac, { start: now + 0.020, freq: 528, dur: 0.66, attack: 0.014, gain: 0.125, type: "sine" });
      playTone(ac, { start: now + 0.022, freq: 530.8, dur: 0.60, attack: 0.022, gain: 0.050, type: "sine" });
      playTone(ac, { start: now + 0.024, freq: 1056, dur: 0.32, attack: 0.010, gain: 0.032, type: "sine" });
    },

    // 2. Soft Wooden Bead Click: Qty +/- & Size Variant Pills
    cartStep: function (ac, now) {
      playTone(ac, { start: now, freq: 290, freqEnd: 410, dur: 0.046, attack: 0.004, gain: 0.058, type: "triangle", lpf: 1200 });
    },

    // 3. Whispered Bhojpatra Parchment Page Turn: PDP Tab Open / Switch
    paperOpen: function (ac, now) {
      playFilteredNoise(ac, { start: now, freq: 1150, freqEnd: 2350, q: 1.35, dur: 0.165, attack: 0.032, gain: 0.065 });
      playTone(ac, { start: now + 0.02, freq: 396, dur: 0.24, attack: 0.045, gain: 0.028, type: "sine" });
    },

    // 4. Santoor 2-Note Ascending Pluck: Entering Checkout
    checkoutStart: function (ac, now) {
      playTone(ac, { start: now, freq: 293.66, dur: 0.42, attack: 0.008, gain: 0.095, type: "triangle", lpf: 1900 });
      playTone(ac, { start: now, freq: 587.33, dur: 0.28, attack: 0.008, gain: 0.032, type: "sine" });
      playTone(ac, { start: now + 0.088, freq: 440.0, dur: 0.56, attack: 0.008, gain: 0.115, type: "triangle", lpf: 2100 });
      playTone(ac, { start: now + 0.088, freq: 880.0, dur: 0.36, attack: 0.008, gain: 0.038, type: "sine" });
    },

    // 5. Grand Brass/Wax Mudra Stamp + Santoor Blessing Triad + Temple Ghanti Resonance
    orderSeal: function (ac, now) {
      // Impact thud synchronized at ~110ms when the wax seal slams onto paper
      var tHit = now + 0.11;
      playTone(ac, { start: tHit, freq: 124, freqEnd: 46, glideDur: 0.11, dur: 0.19, attack: 0.004, gain: 0.22, type: "sine", lpf: 260 });
      playFilteredNoise(ac, { start: tHit, freq: 420, freqEnd: 160, q: 1.0, dur: 0.075, attack: 0.003, gain: 0.075, filterType: "lowpass" });

      // Ascending Santoor / Tanpura blessing chord (C4 -> E4 -> G4 -> C5)
      var notes = [261.63, 329.63, 392.0, 523.25];
      for (var i = 0; i < notes.length; i++) {
        var st = tHit + 0.07 + i * 0.078;
        playTone(ac, { start: st, freq: notes[i], dur: 1.15 - i * 0.10, attack: 0.010, gain: 0.095, type: "triangle", lpf: 2200 });
        playTone(ac, { start: st, freq: notes[i] * 2, dur: 0.65, attack: 0.012, gain: 0.026, type: "sine" });
      }
      // Subtle temple ghanti shimmer tail
      playTone(ac, { start: tHit + 0.30, freq: 1567.98, dur: 1.55, attack: 0.018, gain: 0.034, type: "sine" });
      playTone(ac, { start: tHit + 0.31, freq: 1571.5, dur: 1.45, attack: 0.022, gain: 0.022, type: "sine" });
    },

    // 6. Bansuri Breath Swell: Customer Login / Sanctuary Unlock
    loginWelcome: function (ac, now) {
      playFilteredNoise(ac, { start: now, freq: 1850, freqEnd: 1350, q: 2.2, dur: 0.42, attack: 0.12, gain: 0.024 });
      playTone(ac, { start: now, freq: 392.0, freqEnd: 523.25, glideDur: 0.24, dur: 0.78, attack: 0.11, gain: 0.105, type: "sine", lpf: 1600 });
      playTone(ac, { start: now + 0.14, freq: 659.25, dur: 0.72, attack: 0.10, gain: 0.068, type: "sine" });
      playTone(ac, { start: now + 0.24, freq: 783.99, dur: 0.68, attack: 0.08, gain: 0.042, type: "sine" });
    },

    // 7. Golden Leaf / Prana Reward Sparkle: Coupon, Voucher, Verified Review
    rewardChime: function (ac, now) {
      var seq = [528, 660, 792];
      for (var i = 0; i < seq.length; i++) {
        playTone(ac, { start: now + i * 0.072, freq: seq[i], dur: 0.54, attack: 0.010, gain: 0.092, type: "sine" });
        playTone(ac, { start: now + i * 0.072, freq: seq[i] * 2, dur: 0.28, attack: 0.010, gain: 0.022, type: "sine" });
      }
    },

    // 8. Single Warm Kansa Confirmation Tone (Sound Toggle ON)
    chime: function (ac, now) {
      playTone(ac, { start: now, freq: 528, dur: 0.72, attack: 0.016, gain: 0.12, type: "sine" });
      playTone(ac, { start: now, freq: 792, dur: 0.55, attack: 0.024, gain: 0.045, type: "sine" });
    },

    // 9. Gentle Muted Low Baya Double-Tap (Non-Jarring Checkout Validation Cue)
    errorSoft: function (ac, now) {
      playTone(ac, { start: now, freq: 152, freqEnd: 112, dur: 0.10, attack: 0.006, gain: 0.11, type: "sine", lpf: 360 });
      playTone(ac, { start: now + 0.11, freq: 132, freqEnd: 96, dur: 0.13, attack: 0.006, gain: 0.10, type: "sine", lpf: 320 });
    },

    // 10. Soft Reed-Nib / Mor-Pankh Scratch on Handmade Parchment (Subtle Pitch Variance per Letter!)
    quillScratch: function (ac, now) {
      var jitter = 0.88 + Math.random() * 0.24;
      playFilteredNoise(ac, {
        start: now,
        freq: 2350 * jitter,
        freqEnd: 3450 * jitter,
        q: 2.8,
        dur: 0.044,
        attack: 0.005,
        gain: 0.026
      });
      playTone(ac, {
        start: now + 0.004,
        freq: 620 * jitter,
        freqEnd: 420 * jitter,
        dur: 0.024,
        attack: 0.003,
        gain: 0.012,
        type: "triangle",
        lpf: 1200
      });
    },

    // 11. Antique Farmaan Scroll Unroll Rustle (Warm Paper Unfurl + Soft Wooden Roller Settle)
    scrollUnroll: function (ac, now) {
      playFilteredNoise(ac, { start: now, freq: 720, freqEnd: 1760, q: 1.4, dur: 0.28, attack: 0.045, gain: 0.056 });
      playFilteredNoise(ac, { start: now + 0.14, freq: 1480, freqEnd: 880, q: 1.5, dur: 0.22, attack: 0.03, gain: 0.036 });
      playTone(ac, { start: now + 0.06, freq: 192, freqEnd: 124, dur: 0.18, attack: 0.016, gain: 0.048, type: "sine", lpf: 340 });
    }
  };

  function play(name) {
    if (muted || !SOUNDS[name]) return;
    if (document.hidden) return;
    var nowMs = performance.now();
    // Anti-spam throttle (55ms per sound type)
    if (lastPlayTs[name] && (nowMs - lastPlayTs[name]) < 55) return;
    lastPlayTs[name] = nowMs;

    var ac = ensureContext();
    if (!ac) return;
    var run = function () {
      try { SOUNDS[name](ac, ac.currentTime + 0.005); } catch (e) {}
    };
    if (ac.state === "suspended" && typeof ac.resume === "function") {
      ac.resume().then(run).catch(function () {});
    } else {
      run();
    }
  }

  function setMuted(isMuted) {
    muted = Boolean(isMuted);
    try { localStorage.setItem(STORAGE_KEY, muted ? "1" : "0"); } catch (e) {}
  }

  function isMuted() {
    return muted;
  }

  function unlock() {
    ensureContext();
  }

  // Unlock AudioContext silently on very first user gesture
  ["pointerdown", "touchstart", "keydown"].forEach(function (evName) {
    window.addEventListener(evName, function onFirstGesture() {
      if (!muted) ensureContext();
      window.removeEventListener(evName, onFirstGesture, true);
    }, { capture: true, passive: true });
  });

  window.DT_SFX = {
    play: play,
    setMuted: setMuted,
    isMuted: isMuted,
    unlock: unlock
  };
})();
