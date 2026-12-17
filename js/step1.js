/**
 * Dharatatva — Step 1 Controller (Loader + Category-Wise Curved Entry)
 * Sirf STEP1_TIMING object se speed, pause, wave rise aur optional auto-drift
 * aaram se control kar sakte hain.
 */
(function () {
  "use strict";

  /* ==================== YAHAN SE SAARI SPEED SET KAREIN ==================== */
  var STEP1_TIMING = {
    splashSettleMs: 180,        // Blank parchment pause taaki OS splash flash na kare
    counterMs: 1850,            // 000% -> 100% + brass hairline bar fill time
    fullHoldShineMs: 440,       // 100% par calm hold + logo sheen pulse
    textFadeMs: 260,            // Text/bar fade out time (sirf logo center mein bache)
    logoGlideMs: 1050,          // Center logo -> header center glide time
    waveRiseMs: 1120,           // Niche se upar cards ka fanned entry wave duration
    categoryStaggerMs: 110,     // MEN -> WOMEN -> KIDS -> HEALTH wave gap
    autoDrift: true,            // True = slow gentle continuous drift; False = static swipe-only
    autoDriftCardsPerSec: 0.085 // ~12 sec per card (ultra calm, zero rush!)
  };

  var CATS = window.DT_CATEGORIES || [];
  var PRODUCTS = window.DT_PRODUCTS || [];

  var $ = function (id) { return document.getElementById(id); };
  var dom = {};
  var sections = [];
  var timers = [];
  var rafId = null;
  var counterRafId = null;
  var lastTs = 0;
  var waveActive = false;
  var waveStartTs = 0;
  var loaderActive = false;
  var resizeTimer = null;

  function clearTimers() {
    timers.forEach(function (id) { clearTimeout(id); });
    timers = [];
    if (counterRafId) {
      cancelAnimationFrame(counterRafId);
      counterRafId = null;
    }
  }

  function gentleCounterEase(p) {
    // Smooth blend so numbers read steadily (never jumps 004% -> 093%)
    var cubic = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
    return p * 0.55 + cubic * 0.45;
  }

  function easeOutQuint(p) {
    return 1 - Math.pow(1 - p, 5);
  }

  function fmtPrice(val) {
    return "₹" + Number(val || 0).toLocaleString("en-IN");
  }

  function getShellWidth() {
    var rect = dom.appShell ? dom.appShell.getBoundingClientRect() : null;
    return Math.min(480, Math.max(320, (rect && rect.width) || window.innerWidth || 390));
  }

  function wrapDelta(raw, count) {
    var d = raw % count;
    if (d > count / 2) d -= count;
    if (d < -count / 2) d += count;
    return d;
  }

  /* ==================== 1. BUILD CATEGORY-WISE CURVED GALLERIES ==================== */
  function buildCategories() {
    dom.categoryFeed.innerHTML = "";
    sections = [];

    CATS.forEach(function (cat, catIdx) {
      var items = PRODUCTS.filter(function (p) { return p.category === cat.id; });
      if (!items.length) return;

      var secEl = document.createElement("section");
      secEl.className = "cat-section";
      secEl.setAttribute("data-cat", cat.id);
      secEl.innerHTML =
        '<div class="cat-title-wrap" aria-hidden="true">' +
          '<h2 class="cat-title">' + cat.label.toUpperCase() + '</h2>' +
        '</div>' +
        '<div class="curve-stage"><div class="curve-track"></div></div>' +
        '<div class="active-pill" aria-live="polite">' +
          '<span class="pill-name"></span>' +
          '<span class="pill-sep" aria-hidden="true">·</span>' +
          '<span class="pill-price"></span>' +
        '</div>';

      var stage = secEl.querySelector(".curve-stage");
      var track = secEl.querySelector(".curve-track");
      var pill = secEl.querySelector(".active-pill");
      var pillName = secEl.querySelector(".pill-name");
      var pillPrice = secEl.querySelector(".pill-price");

      var cards = items.map(function (prod, i) {
        var cardEl = document.createElement("div");
        cardEl.className = "prod-card";
        cardEl.setAttribute("aria-label", prod.name);
        var img = document.createElement("img");
        img.src = prod.image;
        img.alt = prod.name;
        img.loading = catIdx < 3 ? "eager" : "lazy";
        cardEl.appendChild(img);
        track.appendChild(cardEl);
        return {
          el: cardEl,
          prod: prod,
          idx: i,
          lastVis: "",
          lastOpac: "",
          lastZ: ""
        };
      });

      var secObj = {
        catId: cat.id,
        catIdx: catIdx,
        el: secEl,
        stage: stage,
        track: track,
        pill: pill,
        pillName: pillName,
        pillPrice: pillPrice,
        cards: cards,
        items: items,
        count: items.length,
        cardW: 164,
        cardH: 219,
        offset: 0,           // Continuous active card index (fractional during drag/drift)
        velocity: 0,         // Cards per second momentum
        dragging: false,
        pauseUntil: 0,
        visible: true,
        activeIdx: -1,
        driftDir: (catIdx % 2 === 0 ? 1 : -1),
        swapTimer: null,
        titleShown: false
      };

      attachDrag(secObj);
      sections.push(secObj);
      dom.categoryFeed.appendChild(secEl);
    });

    recalcSizes();
    renderAllSections(0, true); // Park below viewport initially when loading

    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          var cid = entry.target.getAttribute("data-cat");
          sections.forEach(function (s) {
            if (s.catId === cid) s.visible = entry.isIntersecting;
          });
        });
      }, { rootMargin: "180px 0px" });
      sections.forEach(function (s) { io.observe(s.el); });
    }
  }

  function recalcSizes() {
    var shellW = getShellWidth();
    var cardW = Math.round(Math.min(176, Math.max(148, shellW * 0.42)));
    var cardH = Math.round(cardW * 1.333);

    sections.forEach(function (sec) {
      sec.cardW = cardW;
      sec.cardH = cardH;
      sec.track.style.width = cardW + "px";
      sec.track.style.height = cardH + "px";
      sec.stage.style.height = (cardH + 28) + "px";
    });
  }

  function attachDrag(sec) {
    var startX = 0, startY = 0, lastX = 0, lastT = 0, lock = null;

    function onStart(x, y) {
      if (loaderActive || waveActive) return;
      startX = lastX = x;
      startY = y;
      lastT = performance.now();
      lock = null;
      sec.velocity = 0;
    }

    function onMove(x, y, ev) {
      if (loaderActive || waveActive) return;
      var dx = x - startX;
      var dy = y - startY;
      if (!lock) {
        if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
        lock = Math.abs(dx) >= Math.abs(dy) ? "x" : "y";
      }
      if (lock === "x") {
        if (ev && ev.cancelable) ev.preventDefault();
        sec.dragging = true;
        var now = performance.now();
        var stepPx = x - lastX;
        var dt = Math.max(8, now - lastT) / 1000;
        var deltaCards = -stepPx / (sec.cardW * 0.92 + 14);
        sec.offset = ((sec.offset + deltaCards) % sec.count + sec.count) % sec.count;
        sec.velocity = deltaCards / dt;
        lastX = x;
        lastT = now;
        renderSection(sec, 1, false);
      }
    }

    function onEnd() {
      if (sec.dragging) {
        sec.dragging = false;
        sec.pauseUntil = performance.now() + 2600;
      }
      lock = null;
    }

    sec.stage.addEventListener("touchstart", function (e) {
      if (!e.touches.length) return;
      onStart(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });
    sec.stage.addEventListener("touchmove", function (e) {
      if (!e.touches.length) return;
      onMove(e.touches[0].clientX, e.touches[0].clientY, e);
    }, { passive: false });
    sec.stage.addEventListener("touchend", onEnd, { passive: true });
    sec.stage.addEventListener("touchcancel", onEnd, { passive: true });

    var mouseDown = false;
    sec.stage.addEventListener("mousedown", function (e) {
      mouseDown = true;
      onStart(e.clientX, e.clientY);
    });
    window.addEventListener("mousemove", function (e) {
      if (!mouseDown) return;
      onMove(e.clientX, e.clientY, e);
    });
    window.addEventListener("mouseup", function () {
      if (!mouseDown) return;
      mouseDown = false;
      onEnd();
    });
  }

  /* ==================== 2. ZERO-OVERLAP CURVED PROJECTION + BOTTOM-TO-TOP FANNED WAVE ==================== */
  function renderSection(sec, globalWaveElapsed, immediateText) {
    var cw = sec.cardW;
    var gap = 14;
    var vh = window.innerHeight || 820;
    var bestIdx = 0;
    var bestAbs = 999;

    // Entry wave progress for this category (0 = tucked below viewport, 1 = settled cleanly)
    var catDelay = sec.catIdx * STEP1_TIMING.categoryStaggerMs;
    var catLocalElapsed = (typeof globalWaveElapsed === "number")
      ? (globalWaveElapsed - catDelay)
      : (STEP1_TIMING.waveRiseMs + 500);
    var catWaveBase = catLocalElapsed <= 0
      ? 0
      : Math.min(1, catLocalElapsed / STEP1_TIMING.waveRiseMs);

    if (catWaveBase >= 0.45 && !sec.titleShown) {
      sec.titleShown = true;
      sec.el.classList.add("is-title-in");
    }

    sec.cards.forEach(function (c, i) {
      var s = wrapDelta(i - sec.offset, sec.count);
      var a = Math.abs(s);
      var sgn = s > 0 ? 1 : (s < 0 ? -1 : 0);

      if (a < bestAbs) {
        bestAbs = a;
        bestIdx = i;
      }

      if (a > 2.35) {
        if (c.lastVis !== "hidden") { c.el.style.visibility = "hidden"; c.lastVis = "hidden"; }
        if (c.lastOpac !== "0") { c.el.style.opacity = "0"; c.lastOpac = "0"; }
        return;
      }

      var t1 = Math.min(a, 1);
      var t2 = Math.max(0, Math.min(a - 1, 1));
      var baseScale = 1 - 0.13 * t1 - 0.13 * t2;
      var baseTiltY = -sgn * (26 * t1 + 12 * t2); // Curved inward ribbon wall
      var baseDropY = (a * a) * 7.5;
      var baseX = sgn * (0.91 * cw + gap) * t1 + sgn * (0.72 * cw + gap) * Math.max(0, a - 1);
      var baseOpac = Math.max(0, 1 - 0.18 * t1 - 0.45 * t2 - 0.37 * Math.max(0, a - 2));

      // Per-card micro-stagger during the fanned bottom-to-top wave rise (garcy.studio feel!)
      var cardStagger = (a < 0.25 ? 0 : (a < 1.25 ? 65 : 120));
      var cardRawP = (typeof globalWaveElapsed === "number")
        ? Math.max(0, Math.min(1, (catLocalElapsed - cardStagger) / STEP1_TIMING.waveRiseMs))
        : 1;
      var ep = easeOutQuint(cardRawP);
      var inv = 1 - ep;

      // Start fanned below screen with gentle deck rotation, unfold smoothly to curved resting wall
      var riseStartPx = vh * 0.92 + sec.catIdx * 48;
      var y = baseDropY + inv * riseStartPx;
      var x = baseX * (0.68 + 0.32 * ep); // Starts tighter like a fanned deck, spreads cleanly!
      var rotZ = sgn * inv * 13;          // Gentle organic tilt while rising, settles at 0 deg!
      var rotY = baseTiltY * (0.35 + 0.65 * ep);
      var scale = baseScale * (0.84 + 0.16 * ep);
      var op = baseOpac * Math.min(1, cardRawP * 2.2);

      var zStr = String(Math.round((3 - Math.min(a, 2.9)) * 100));
      var opStr = op.toFixed(2);

      if (c.lastVis !== "visible") { c.el.style.visibility = "visible"; c.lastVis = "visible"; }
      if (c.lastOpac !== opStr) { c.el.style.opacity = opStr; c.lastOpac = opStr; }
      if (c.lastZ !== zStr) { c.el.style.zIndex = zStr; c.lastZ = zStr; }

      c.el.style.transform =
        "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px,0) " +
        "perspective(880px) rotateY(" + rotY.toFixed(1) + "deg) " +
        "rotateZ(" + rotZ.toFixed(1) + "deg) " +
        "scale(" + scale.toFixed(3) + ")";
    });

    if (bestIdx !== sec.activeIdx) {
      sec.activeIdx = bestIdx;
      sec.cards.forEach(function (c, i) {
        c.el.classList.toggle("is-center", i === bestIdx);
      });
      var fp = sec.items[bestIdx];
      if (fp) {
        if (immediateText || !sec.pillName.textContent) {
          sec.pillName.textContent = fp.name;
          sec.pillPrice.textContent = fmtPrice(fp.price);
        } else {
          clearTimeout(sec.swapTimer);
          sec.pill.classList.add("is-swapping");
          sec.swapTimer = setTimeout(function () {
            sec.pillName.textContent = fp.name;
            sec.pillPrice.textContent = fmtPrice(fp.price);
            sec.pill.classList.remove("is-swapping");
          }, 120);
        }
      }
    }
  }

  function renderAllSections(globalWaveElapsed, immediateText) {
    sections.forEach(function (sec) {
      renderSection(sec, globalWaveElapsed, immediateText);
    });
  }

  function startMainLoop() {
    if (rafId) return;
    lastTs = performance.now();

    function tick(now) {
      var dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      if (waveActive) {
        var elapsed = now - waveStartTs;
        renderAllSections(elapsed, false);
        var maxWaveMs =
          STEP1_TIMING.waveRiseMs +
          (sections.length - 1) * STEP1_TIMING.categoryStaggerMs +
          160;
        if (elapsed >= maxWaveMs) {
          waveActive = false;
          renderAllSections(null, true);
        }
      } else if (!loaderActive) {
        sections.forEach(function (sec) {
          if (!sec.visible || sec.dragging) return;
          if (Math.abs(sec.velocity) > 0.04) {
            sec.offset = ((sec.offset + sec.velocity * dt) % sec.count + sec.count) % sec.count;
            sec.velocity *= Math.pow(0.06, dt);
            renderSection(sec, null, false);
          } else if (now > sec.pauseUntil) {
            if (STEP1_TIMING.autoDrift && STEP1_TIMING.autoDriftCardsPerSec > 0) {
              sec.offset = ((sec.offset + sec.driftDir * STEP1_TIMING.autoDriftCardsPerSec * dt) % sec.count + sec.count) % sec.count;
              renderSection(sec, null, false);
            } else {
              // Gentle snap to nearest card center when autoDrift is off
              var nearest = Math.round(sec.offset);
              var diff = nearest - sec.offset;
              if (Math.abs(diff) > 0.002) {
                sec.offset = ((sec.offset + diff * Math.min(1, dt * 8)) % sec.count + sec.count) % sec.count;
                renderSection(sec, null, false);
              }
            }
          }
        });
      }

      rafId = requestAnimationFrame(tick);
    }

    rafId = requestAnimationFrame(tick);
  }

  /* ==================== 3. PREYMAKER-STYLE LOADER -> ZOOM REVEAL -> HEADER GLIDE ==================== */
  function finishLoaderImmediately() {
    clearTimers();
    loaderActive = false;
    waveActive = false;
    document.body.classList.remove("is-loading");
    document.body.classList.add("is-header-ready", "is-landed");
    dom.loaderOverlay.classList.add("is-done");
    dom.loaderOverlay.style.display = "none";
    dom.emblemWrap.style.transition = "";
    dom.emblemWrap.style.transform = "";
    dom.progressFill.style.transform = "scaleX(1)";
    sections.forEach(function (sec) {
      sec.titleShown = true;
      sec.el.classList.add("is-title-in");
    });
    renderAllSections(null, true);
    startMainLoop();
  }

  function runStep1Sequence(isReplay) {
    clearTimers();
    loaderActive = true;
    waveActive = false;

    window.scrollTo(0, 0);
    document.body.classList.add("is-loading");
    document.body.classList.remove("is-header-ready", "is-landed");

    // Reset all category titles & park cards cleanly below viewport
    sections.forEach(function (sec) {
      sec.titleShown = false;
      sec.offset = 0;
      sec.velocity = 0;
      sec.el.classList.remove("is-title-in");
    });
    renderAllSections(0, true);
    startMainLoop();

    // Reset loader overlay
    dom.loaderOverlay.style.display = "flex";
    dom.loaderOverlay.classList.remove("is-ready", "is-full", "is-clearing", "is-revealing", "is-done");
    dom.emblemWrap.style.transition = "none";
    dom.emblemWrap.style.transform = "translate3d(0,0,0) scale(1)";
    dom.counterText.textContent = "000%";
    dom.progressFill.style.transform = "scaleX(0)";

    // Step A: Brief clean parchment settle (prevents Android splash double-flash)
    var settle = isReplay ? 60 : STEP1_TIMING.splashSettleMs;
    timers.push(setTimeout(function () {
      dom.loaderOverlay.classList.add("is-ready");
      var c0 = performance.now();
      function tickCounter(now) {
        var p = Math.min(1, (now - c0) / STEP1_TIMING.counterMs);
        var e = gentleCounterEase(p);
        dom.counterText.textContent = String(Math.round(e * 100)).padStart(3, "0") + "%";
        dom.progressFill.style.transform = "scaleX(" + e.toFixed(4) + ")";
        if (p < 1) {
          counterRafId = requestAnimationFrame(tickCounter);
        } else {
          counterRafId = null;
          dom.counterText.textContent = "100%";
          dom.progressFill.style.transform = "scaleX(1)";
          startHoldAndReveal();
        }
      }
      counterRafId = requestAnimationFrame(tickCounter);
    }, settle));

    // Step B: Pause at 100% with brass sheen sweep + gentle pulse
    function startHoldAndReveal() {
      dom.loaderOverlay.classList.add("is-full");
      timers.push(setTimeout(function () {
        // Step C: Fade out wordmark/tagline/bar/counter -> pure emblem centered
        dom.loaderOverlay.classList.add("is-clearing");
        timers.push(setTimeout(launchPortalAndWave, STEP1_TIMING.textFadeMs));
      }, STEP1_TIMING.fullHoldShineMs));
    }

    // Step D: Radial zoom portal + emblem glide to header + fanned bottom-to-top card wave!
    function launchPortalAndWave() {
      document.body.classList.remove("is-loading");
      dom.loaderOverlay.classList.add("is-revealing");

      // Trigger category cards rising upward from bottom right as portal opens!
      waveActive = true;
      waveStartTs = performance.now();

      // Measure pixel-exact center emblem -> top-center header logo target
      var fromRect = dom.emblemWrap.getBoundingClientRect();
      var toRect = dom.headerLogoImg.getBoundingClientRect();
      var dx = (toRect.left + toRect.width / 2) - (fromRect.left + fromRect.width / 2);
      var dy = (toRect.top + toRect.height / 2) - (fromRect.top + fromRect.height / 2);
      var sc = toRect.width / Math.max(1, fromRect.width);

      dom.emblemWrap.style.transition =
        "transform " + STEP1_TIMING.logoGlideMs + "ms cubic-bezier(0.45, 0, 0.20, 1)";
      requestAnimationFrame(function () {
        dom.emblemWrap.style.transform =
          "translate3d(" + dx.toFixed(1) + "px," + dy.toFixed(1) + "px,0) scale(" + sc.toFixed(4) + ")";
      });

      // Exact landing moment: reveal real header lockup 1:1 & dissolve overlay
      timers.push(setTimeout(function () {
        document.body.classList.add("is-header-ready", "is-landed");
        dom.loaderOverlay.classList.add("is-done");
        loaderActive = false;

        timers.push(setTimeout(function () {
          dom.loaderOverlay.style.display = "none";
          dom.emblemWrap.style.transition = "";
          dom.emblemWrap.style.transform = "";
        }, 320));
      }, STEP1_TIMING.logoGlideMs - 25));
    }
  }

  function init() {
    [
      "siteHeader", "headerLogoImg", "headerWordmark",
      "appShell", "categoryFeed", "pageFooter", "replayBtn",
      "loaderOverlay", "loaderWash", "loaderPortal", "skipBtn",
      "loaderCenter", "emblemWrap", "progressFill", "counterText"
    ].forEach(function (id) { dom[id] = $(id); });

    buildCategories();

    dom.skipBtn.addEventListener("click", finishLoaderImmediately);
    dom.replayBtn.addEventListener("click", function () { runStep1Sequence(true); });

    window.addEventListener("resize", function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        recalcSizes();
        if (!waveActive && !loaderActive) renderAllSections(null, true);
      }, 120);
    });

    runStep1Sequence(false);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
