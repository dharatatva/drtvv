/**
 * Dharatatva — v2 Main Interactive App Controller
 * Major 10/10 Upgrades:
 *  1. Cinematic ~5.0s Intro: S-curve 000%->100% + hairline -> 210deg Orbit -> Merge + Hold -> Visible Radial Blast -> 1:1 Emblem FLIP Glide
 *  2. Giant Merged Watermark Category Titles inked behind full-bleed 3D rotating product rings (subtle parallax!)
 *  3. Recessed 3D Cylinder Math (translateZ(-R)) + strict backface/cos culling -> zero side gaps, zero rear ghost slivers
 *  4. Reliable clip-path circular corner-morph 4-dot menu (z-index 320) & 3-column sliding Grid<->List dock
 *  5. Fixed dom.toast alias bug + List View cross-fade + Network-first SW v2
 */
(function () {
  "use strict";

  var CFG = window.DT_CONFIG;
  var CATS = window.DT_CATEGORIES;
  var PRODUCTS = window.DT_PRODUCTS;

  var CIRCUMFERENCE = 2 * Math.PI * 39;

  var state = {
    lang: "en",
    view: "grid",
    listCategory: "all",
    listIndex: 0,
    listPlayState: "idle",
    listUserPaused: false,
    detailProduct: null,
    detailVariantIdx: 0,
    detailQty: 1,
    detailOriginRect: null,
    detailOpen: false,
    detailCompact: false,
    menuOpen: false,
    catPopupOpen: false,
    cart: loadCart(),
    introRunning: false
  };

  var ringStates = [];
  var ringRafId = null;
  var lastRingTs = 0;
  var dwellTimer = null;
  var bufferTimer = null;
  var demoRafId = null;
  var demoStartTs = 0;
  var toastTimer = null;
  var resizeTimer = null;
  var introHandles = { timers: [], rafs: [] };

  var $ = function (id) { return document.getElementById(id); };
  var dom = {};

  function t(key) {
    var dict = CFG.labels[state.lang] || CFG.labels.en;
    return dict[key] !== undefined ? dict[key] : (CFG.labels.en[key] || key);
  }

  function catLabel(catId) {
    if (catId === "all") return t("all");
    var dict = CFG.labels[state.lang] || CFG.labels.en;
    return (dict.categories && dict.categories[catId]) || catId;
  }

  function fmtPrice(val) {
    return (CFG.currency || "₹") + Number(val || 0).toLocaleString("en-IN");
  }

  function loadCart() {
    try {
      var raw = localStorage.getItem("dt_cart");
      var arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (e) {
      return [];
    }
  }

  function saveCart() {
    try { localStorage.setItem("dt_cart", JSON.stringify(state.cart)); } catch (e) {}
    updateCartBadges();
  }

  function showToast(msg) {
    var el = dom.dtToast;
    if (!el) return;
    el.textContent = msg;
    el.classList.add("is-show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.remove("is-show");
    }, 2100);
  }

  function getFilteredListProducts() {
    if (state.listCategory === "all") return PRODUCTS;
    return PRODUCTS.filter(function (p) { return p.category === state.listCategory; });
  }

  function getShellWidth() {
    var r = dom.appShell ? dom.appShell.getBoundingClientRect().width : window.innerWidth;
    return Math.min(480, Math.max(320, r || window.innerWidth || 390));
  }

  function applyConfigBranding() {
    if (CFG.logoPath) {
      ["introLogoImg", "headerLogoImg"].forEach(function (id) {
        var el = $(id);
        if (el) el.src = CFG.logoPath;
      });
      var dImg = document.querySelector(".detail-header-brand img");
      if (dImg) dImg.src = CFG.logoPath;
    }
    var up = (CFG.brandName || "Dharatatva").toUpperCase();
    if ($("introWordmark")) $("introWordmark").textContent = up;
    if ($("headerBrandName")) $("headerBrandName").textContent = up;
    if ($("introTagline")) $("introTagline").textContent = CFG.brandTagline || "";
    if ($("menuBrandKicker")) $("menuBrandKicker").textContent = (CFG.brandTagline || "").toUpperCase();
    var dBrand = document.querySelector(".detail-header-brand span");
    if (dBrand) dBrand.textContent = up;
  }

  function applyTranslations() {
    document.documentElement.lang = state.lang === "hi" ? "hi" : "en";
    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      el.textContent = t(el.getAttribute("data-i18n"));
    });
    if ($("introStatusLeft")) $("introStatusLeft").textContent = t("loading");
    if ($("introSkipBtn")) $("introSkipBtn").textContent = t("skip");
    if ($("catPillLabel")) $("catPillLabel").textContent = catLabel(state.listCategory);
    document.querySelectorAll(".lang-opt").forEach(function (btn) {
      btn.classList.toggle("is-active", btn.getAttribute("data-lang") === state.lang);
    });
    document.querySelectorAll(".ring-wm-title[data-cat-id]").forEach(function (el) {
      el.textContent = catLabel(el.getAttribute("data-cat-id")).toUpperCase();
    });
    renderCatPopup();
    updateListPlayHint();
  }

  /* ==================== 1. CINEMATIC FRONT LOADER (~5.0s) ==================== */
  function clearIntroHandles() {
    introHandles.timers.forEach(function (id) { clearTimeout(id); });
    introHandles.rafs.forEach(function (id) { cancelAnimationFrame(id); });
    introHandles.timers = [];
    introHandles.rafs = [];
  }

  function buildIntroOrbitCards() {
    var stage = dom.introOrbitStage;
    stage.innerHTML = "";
    var picks = PRODUCTS.filter(function (p) { return p.featured; });
    if (picks.length < 9) {
      PRODUCTS.forEach(function (p) {
        if (picks.length < 9 && picks.indexOf(p) === -1) picks.push(p);
      });
    }
    var cards = [];
    picks.slice(0, 9).forEach(function (p) {
      var el = document.createElement("div");
      el.className = "orbit-card";
      var img = document.createElement("img");
      img.src = p.image;
      img.alt = "";
      el.appendChild(img);
      stage.appendChild(el);
      cards.push(el);
    });
    return cards;
  }

  function finishIntroImmediately() {
    clearIntroHandles();
    state.introRunning = false;
    document.body.classList.remove("intro-active");
    dom.introOverlay.classList.add("is-done");
    dom.introOverlay.style.display = "none";
    dom.introOverlay.classList.remove("is-orbiting", "is-merging", "is-docking", "is-revealing");
    if (dom.introEmblemWrap) {
      dom.introEmblemWrap.style.transition = "";
      dom.introEmblemWrap.style.transform = "";
      dom.introEmblemWrap.style.opacity = "";
    }
    if (dom.introProgressFill) {
      dom.introProgressFill.style.transform = "scaleX(1)";
    }
    dom.bottomDock.style.transition = "";
    dom.bottomDock.style.opacity = "";
    dom.bottomDock.style.transform = "";
    try { sessionStorage.setItem("dt_intro_done", "1"); } catch (e) {}
    startRingLoop();
  }

  function smoothSCurve(p) {
    // Graceful luxury ease-in-out cubic — readable 000% -> 100%, never jumps to 93% instantly!
    return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
  }

  function runIntroSequence(forceReplay) {
    if (!forceReplay) {
      try {
        if (sessionStorage.getItem("dt_intro_done") === "1") {
          finishIntroImmediately();
          return;
        }
      } catch (e) {}
    }

    clearIntroHandles();
    state.introRunning = true;
    document.body.classList.add("intro-active");

    dom.introOverlay.style.display = "flex";
    dom.introOverlay.classList.remove("is-done", "is-orbiting", "is-merging", "is-docking", "is-revealing");
    dom.introEmblemWrap.style.transition = "none";
    dom.introEmblemWrap.style.transform = "translate3d(0,0,0) scale(1)";
    dom.introEmblemWrap.style.opacity = "1";
    dom.introCounterRight.textContent = "000%";
    dom.introProgressFill.style.transform = "scaleX(0)";

    // Make sure bottom dock starts cleanly tucked below viewport during intro
    dom.bottomDock.style.transition = "";
    dom.bottomDock.style.opacity = "";
    dom.bottomDock.style.transform = "";

    var cards = buildIntroOrbitCards();
    var T = CFG.timings;
    var shellW = getShellWidth();
    var orbitRadius = Math.min(144, Math.max(114, shellW * 0.34));
    var totalMax = T.preloaderMs + T.counterSettleMs + T.orbitMs + T.mergeMs + T.mergeHoldMs + T.blastMs + T.logoDockMs + 1600;
    introHandles.timers.push(setTimeout(finishIntroImmediately, totalMax));

    // Stage 1: Smooth S-Curve Counter 000% -> 100% + Brass Hairline Fill
    var t0 = performance.now();
    function tickCounter(now) {
      var p = Math.min(1, (now - t0) / T.preloaderMs);
      var eased = smoothSCurve(p);
      var pct = Math.round(eased * 100);
      dom.introCounterRight.textContent = String(pct).padStart(3, "0") + "%";
      dom.introProgressFill.style.transform = "scaleX(" + eased.toFixed(4) + ")";
      if (p < 1) {
        introHandles.rafs.push(requestAnimationFrame(tickCounter));
      } else {
        dom.introCounterRight.textContent = "100%";
        dom.introProgressFill.style.transform = "scaleX(1)";
        introHandles.timers.push(setTimeout(startOrbitPhase, T.counterSettleMs));
      }
    }
    introHandles.rafs.push(requestAnimationFrame(tickCounter));

    // Stage 2: 9 Flagship Cards Bloom Outward & Orbit Gracefully ~210 deg
    function startOrbitPhase() {
      dom.introOverlay.classList.add("is-orbiting");
      var oStart = performance.now();
      function tickOrbit(now) {
        var p = Math.min(1, (now - oStart) / T.orbitMs);
        var spreadRaw = Math.min(1, p / 0.30);
        var easeSpread = 1 - Math.pow(1 - spreadRaw, 3);
        var orbitEase = smoothSCurve(p);
        var baseRot = orbitEase * (Math.PI * 1.18); // ~212 deg majestic sweep
        cards.forEach(function (card, i) {
          var ang = baseRot + (i / cards.length) * Math.PI * 2;
          var r = orbitRadius * easeSpread;
          var x = Math.cos(ang) * r;
          var y = Math.sin(ang) * r;
          var depthSc = 0.88 + 0.14 * Math.sin(ang);
          var sc = (0.28 + 0.72 * easeSpread) * depthSc;
          var tilt = Math.cos(ang) * 9;
          card.style.opacity = String(Math.min(1, spreadRaw * 1.35));
          card.style.transform =
            "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px,0) scale(" + sc.toFixed(3) + ") rotate(" + tilt.toFixed(1) + "deg)";
        });
        if (p < 1) {
          introHandles.rafs.push(requestAnimationFrame(tickOrbit));
        } else {
          startMergeHoldBlast(baseRot);
        }
      }
      introHandles.rafs.push(requestAnimationFrame(tickOrbit));
    }

    // Stage 3: Swirl Merge -> Micro Anticipation Hold -> Dramatic Radial Blast
    function startMergeHoldBlast(finalRot) {
      var mStart = performance.now();
      var mergeDur = T.mergeMs;
      var holdEnd = mergeDur + T.mergeHoldMs;
      var blastEnd = holdEnd + T.blastMs;
      var revealStarted = false;
      var logoGlided = false;

      dom.introOverlay.classList.add("is-merging");
      function tickMHB(now) {
        var elapsed = now - mStart;

        if (elapsed <= mergeDur) {
          var pm = elapsed / mergeDur;
          var em = pm * pm * pm;
          cards.forEach(function (card, i) {
            var ang = finalRot + (i / cards.length) * Math.PI * 2 + pm * 0.55;
            var r = orbitRadius * (1 - em);
            var x = Math.cos(ang) * r;
            var y = Math.sin(ang) * r;
            var sc = 0.94 - 0.28 * em;
            card.style.opacity = "1";
            card.style.transform =
              "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px,0) scale(" + sc.toFixed(3) + ") rotate(" + ((i % 2 ? 1 : -1) * 18 * em).toFixed(1) + "deg)";
          });
          dom.introEmblemWrap.style.transform = "translate3d(0,0,0) scale(" + (1 + 0.08 * em).toFixed(3) + ")";
          introHandles.rafs.push(requestAnimationFrame(tickMHB));
        } else if (elapsed <= holdEnd) {
          // Anticipation micro-breath with cards stacked behind emblem
          var ph = (elapsed - mergeDur) / T.mergeHoldMs;
          var pulse = 1.08 - 0.04 * Math.sin(ph * Math.PI);
          dom.introEmblemWrap.style.transform = "translate3d(0,0,0) scale(" + pulse.toFixed(3) + ")";
          cards.forEach(function (card, i) {
            card.style.transform = "translate3d(0,0,0) scale(0.66) rotate(" + ((i - 4) * 5) + "deg)";
            card.style.opacity = i === 0 || i === 3 || i === 6 ? "0.95" : "0.75";
          });
          introHandles.rafs.push(requestAnimationFrame(tickMHB));
        } else {
          var pb = Math.min(1, (elapsed - holdEnd) / T.blastMs);
          var eb = 1 - Math.pow(1 - pb, 2.7);
          var blastDist = Math.max(window.innerWidth, window.innerHeight) * 0.88;

          // Keep paper wash visible through first 42% of blast so all 9 blasting cards pop clearly!
          if (!revealStarted && pb >= 0.42) {
            revealStarted = true;
            dom.introOverlay.classList.add("is-revealing", "is-docking");
            triggerViewRise(dom.viewGrid);
            startRingLoop();
          }

          // Start 1:1 emblem FLIP glide cleanly once blast has cleared center
          if (!logoGlided && pb >= 0.56) {
            logoGlided = true;
            glideEmblemToHeader();
          }

          cards.forEach(function (card, i) {
            var ang = finalRot + 0.55 + (i / cards.length) * Math.PI * 2;
            var r = eb * blastDist;
            var x = Math.cos(ang) * r;
            var y = Math.sin(ang) * r;
            var sc = 0.66 + eb * 1.28;
            var fade = pb < 0.45 ? 1 : Math.max(0, 1 - ((pb - 0.45) / 0.55));
            card.style.opacity = fade.toFixed(3);
            card.style.transform =
              "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px,0) scale(" + sc.toFixed(3) + ") rotate(" + ((i % 2 ? 1 : -1) * 34 * eb).toFixed(1) + "deg)";
          });

          if (elapsed < blastEnd) {
            introHandles.rafs.push(requestAnimationFrame(tickMHB));
          }
        }
      }
      introHandles.rafs.push(requestAnimationFrame(tickMHB));
    }

    // Stage 4: Exact 1:1 Emblem-to-Emblem FLIP Glide Straight to Top-Center Header Slot
    function glideEmblemToHeader() {
      dom.introOverlay.classList.add("is-docking");
      var targetImg = dom.headerLogoImg;
      var fromRect = dom.introEmblemWrap.getBoundingClientRect();
      var toRect = targetImg.getBoundingClientRect();
      var dx = (toRect.left + toRect.width / 2) - (fromRect.left + fromRect.width / 2);
      var dy = (toRect.top + toRect.height / 2) - (fromRect.top + fromRect.height / 2);
      var sc = toRect.width / Math.max(1, fromRect.width);

      dom.introEmblemWrap.style.transition =
        "transform " + T.logoDockMs + "ms cubic-bezier(0.22, 1, 0.36, 1), opacity 0.24s ease";
      requestAnimationFrame(function () {
        dom.introEmblemWrap.style.transform =
          "translate3d(" + dx.toFixed(1) + "px," + dy.toFixed(1) + "px,0) scale(" + sc.toFixed(4) + ")";
      });

      // Exact landing moment: reveal real header & fade intro overlay out cleanly
      introHandles.timers.push(setTimeout(function () {
        document.body.classList.remove("intro-active");
        // Keep dock tucked briefly for T.bottomDockDelayMs then rise smoothly!
        dom.bottomDock.style.transition = "none";
        dom.bottomDock.style.opacity = "0";
        dom.bottomDock.style.transform = "translate3d(0, 92px, 0)";
        dom.introOverlay.classList.add("is-done");
        try { sessionStorage.setItem("dt_intro_done", "1"); } catch (e) {}

        // Trigger smooth delayed bottom dock rise
        requestAnimationFrame(function () {
          introHandles.timers.push(setTimeout(function () {
            dom.bottomDock.style.transition = "";
            dom.bottomDock.style.opacity = "";
            dom.bottomDock.style.transform = "";
          }, T.bottomDockDelayMs));
        });

        introHandles.timers.push(setTimeout(function () {
          dom.introOverlay.style.display = "none";
          dom.introEmblemWrap.style.transition = "";
          dom.introEmblemWrap.style.transform = "";
          state.introRunning = false;
        }, 460));
      }, T.logoDockMs - 55));
    }
  }

  /* ==================== 2. GRID VIEW: FULL-BLEED 3D RINGS + MERGED WATERMARK TITLES ==================== */
  function buildGridRings() {
    var wrap = dom.ringsContainer;
    wrap.innerHTML = "";
    ringStates = [];

    CATS.forEach(function (cat, catIdx) {
      var items = PRODUCTS.filter(function (p) { return p.category === cat.id; });
      if (!items.length) return;

      var sec = document.createElement("section");
      sec.className = "cat-ring-section";
      sec.setAttribute("data-cat", cat.id);

      // Giant merged watermark typography behind the rotating cards (no ugly header bar/line/count!)
      sec.innerHTML =
        '<div class="ring-watermark" aria-hidden="true">' +
          '<span class="ring-wm-title" data-cat-id="' + cat.id + '">' + catLabel(cat.id).toUpperCase() + '</span>' +
        '</div>' +
        '<div class="ring-stage"></div>' +
        '<button type="button" class="ring-active-pill" aria-label="View active product">' +
          '<span class="ring-active-name"></span>' +
          '<span class="ring-active-sep" aria-hidden="true">·</span>' +
          '<span class="ring-active-price"></span>' +
        '</button>';

      var watermark = sec.querySelector(".ring-watermark");
      var stage = sec.querySelector(".ring-stage");
      var pill = sec.querySelector(".ring-active-pill");
      var pillName = sec.querySelector(".ring-active-name");
      var pillPrice = sec.querySelector(".ring-active-price");

      var carousel = document.createElement("div");
      carousel.className = "ring-carousel";
      stage.appendChild(carousel);

      var cardNodes = items.map(function (prod, i) {
        var card = document.createElement("button");
        card.type = "button";
        card.className = "ring-card";
        card.setAttribute("aria-label", prod.name);
        var img = document.createElement("img");
        img.src = prod.image;
        img.alt = prod.name;
        img.loading = catIdx < 2 ? "eager" : "lazy";
        card.appendChild(img);
        carousel.appendChild(card);

        card.addEventListener("click", function (ev) {
          var rs = ringStates[catIdx];
          if (rs && rs.justDragged) {
            ev.preventDefault();
            return;
          }
          openProductDetail(prod, card.getBoundingClientRect());
        });

        return { el: card, prod: prod, baseAngle: (i / items.length) * 360, lastVis: '', lastPe: '', lastZ: '', lastOpac: '' };
      });

      var rs = {
        catId: cat.id,
        section: sec,
        watermark: watermark,
        stage: stage,
        carousel: carousel,
        cards: cardNodes,
        items: items,
        count: items.length,
        radius: 210,
        angle: catIdx * -26,
        speed: (catIdx % 2 === 0 ? -1 : 1) * ((CFG.ringSpeedDegPerSec || 9.5) + catIdx * 0.35), // Calm luxury ~4.5s/card
        velocity: 0,
        dragging: false,
        justDragged: false,
        visible: true,
        frontIdx: -1,
        pill: pill,
        pillName: pillName,
        pillPrice: pillPrice,
        pillSwapTimer: null
      };

      pill.addEventListener("click", function () {
        var frontCard = rs.cards[rs.frontIdx] || rs.cards[0];
        if (frontCard) openProductDetail(frontCard.prod, frontCard.el.getBoundingClientRect());
      });

      attachRingDrag(rs);
      ringStates.push(rs);
      wrap.appendChild(sec);
    });

    recalcRingGeometry();

    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          var catId = entry.target.getAttribute("data-cat");
          ringStates.forEach(function (rs) {
            if (rs.catId === catId) rs.visible = entry.isIntersecting;
          });
        });
      }, { rootMargin: "120px 0px" });
      ringStates.forEach(function (rs) { io.observe(rs.section); });
    }
  }

  function recalcRingGeometry() {
    var shellW = getShellWidth();
    var cardW = Math.round(Math.min(172, Math.max(142, shellW * 0.405)));
    var cardH = Math.round(cardW * 1.32);

    ringStates.forEach(function (rs) {
      var rFactor = rs.count >= 8 ? 0.56 : 0.51;
      rs.radius = Math.round(shellW * rFactor);
      rs.stage.style.height = (cardH + 34) + "px";
      rs.carousel.style.width = cardW + "px";
      rs.carousel.style.height = cardH + "px";
      rs.cards.forEach(function (c) {
        c.el.style.transform = "rotateY(" + c.baseAngle.toFixed(2) + "deg) translateZ(" + rs.radius + "px)";
      });
      updateRingVisuals(rs, true);
    });
  }

  function attachRingDrag(rs) {
    var startX = 0, startY = 0, lastX = 0, lastT = 0, lock = null;
    rs.pauseUntil = 0;

    function onStart(x, y) {
      startX = lastX = x;
      startY = y;
      lastT = performance.now();
      lock = null;
      rs.justDragged = false;
      rs.velocity = 0;
    }

    function onMove(x, y, ev) {
      var dx = x - startX;
      var dy = y - startY;
      if (!lock) {
        if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
        lock = Math.abs(dx) >= Math.abs(dy) ? "x" : "y";
      }
      if (lock === "x") {
        if (ev && ev.cancelable) ev.preventDefault();
        rs.dragging = true;
        rs.justDragged = true;
        var now = performance.now();
        var stepX = x - lastX;
        var dt = Math.max(8, now - lastT);
        rs.angle += stepX * 0.42;
        rs.velocity = (stepX * 0.42) / (dt / 1000);
        lastX = x;
        lastT = now;
        updateRingVisuals(rs, false);
      }
    }

    function onEnd() {
      if (rs.dragging) {
        rs.dragging = false;
        rs.pauseUntil = performance.now() + 1700;
        setTimeout(function () { rs.justDragged = false; }, 120);
      }
      lock = null;
    }

    rs.stage.addEventListener("touchstart", function (e) {
      if (!e.touches.length) return;
      onStart(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });
    rs.stage.addEventListener("touchmove", function (e) {
      if (!e.touches.length) return;
      onMove(e.touches[0].clientX, e.touches[0].clientY, e);
    }, { passive: false });
    rs.stage.addEventListener("touchend", onEnd, { passive: true });
    rs.stage.addEventListener("touchcancel", onEnd, { passive: true });

    var mouseDown = false;
    rs.stage.addEventListener("mousedown", function (e) {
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

  function updateRingVisuals(rs, immediateText) {
    // Recessed cylinder: translateZ(-R) keeps the dead-front card at exact z=0 (razor sharp!)
    rs.carousel.style.transform =
      "translateZ(" + (-rs.radius) + "px) rotateY(" + rs.angle.toFixed(2) + "deg)";

    // Subtle parallax sway on the compact category watermark behind the cards
    if (rs.watermark) {
      var sway = (Math.sin((rs.angle * Math.PI) / 180) * 7).toFixed(1);
      if (rs.lastSway !== sway) {
        rs.watermark.style.transform = "translate3d(" + sway + "px,0,0)";
        rs.lastSway = sway;
      }
    }

    var bestIdx = 0;
    var bestCos = -2;
    rs.cards.forEach(function (c, idx) {
      var rad = ((c.baseAngle + rs.angle) * Math.PI) / 180;
      var cosVal = Math.cos(rad);
      if (cosVal > bestCos) {
        bestCos = cosVal;
        bestIdx = idx;
      }
      // Strict front-hemisphere culling with dirty-checking (zero unnecessary style/hit-test thrash!)
      if (cosVal <= 0.10) {
        if (c.lastVis !== "hidden") { c.el.style.visibility = "hidden"; c.lastVis = "hidden"; }
        if (c.lastPe !== "none") { c.el.style.pointerEvents = "none"; c.lastPe = "none"; }
        if (c.lastOpac !== "0") { c.el.style.opacity = "0"; c.lastOpac = "0"; }
      } else {
        var opacNum = cosVal < 0.45
          ? ((cosVal - 0.10) / 0.35) * 0.72
          : 0.72 + ((cosVal - 0.45) / 0.55) * 0.28;
        var opacStr = opacNum.toFixed(2);
        var zStr = String(Math.round(cosVal * 100));
        if (c.lastVis !== "visible") { c.el.style.visibility = "visible"; c.lastVis = "visible"; }
        if (c.lastPe !== "auto") { c.el.style.pointerEvents = "auto"; c.lastPe = "auto"; }
        if (c.lastOpac !== opacStr) { c.el.style.opacity = opacStr; c.lastOpac = opacStr; }
        if (c.lastZ !== zStr) { c.el.style.zIndex = zStr; c.lastZ = zStr; }
      }
    });

    if (bestIdx !== rs.frontIdx) {
      rs.frontIdx = bestIdx;
      rs.cards.forEach(function (c, idx) {
        c.el.classList.toggle("is-front", idx === bestIdx);
      });
      var fp = rs.items[bestIdx];
      if (fp) {
        if (immediateText || !rs.pillName.textContent) {
          rs.pillName.textContent = fp.name;
          rs.pillPrice.textContent = fmtPrice(fp.price);
        } else {
          clearTimeout(rs.pillSwapTimer);
          rs.pill.classList.add("is-swapping");
          rs.pillSwapTimer = setTimeout(function () {
            rs.pillName.textContent = fp.name;
            rs.pillPrice.textContent = fmtPrice(fp.price);
            rs.pill.classList.remove("is-swapping");
          }, 120);
        }
      }
    }
  }

  function startRingLoop() {
    if (ringRafId) return;
    lastRingTs = performance.now();
    function tick(now) {
      var dt = Math.min(0.05, (now - lastRingTs) / 1000);
      lastRingTs = now;
      if (state.view === "grid" && !state.detailOpen && !state.menuOpen) {
        ringStates.forEach(function (rs) {
          if (!rs.visible || rs.dragging) return;
          if (Math.abs(rs.velocity) > 0.6) {
            rs.angle += rs.velocity * dt;
            rs.velocity *= Math.pow(0.08, dt);
            updateRingVisuals(rs, false);
          } else if (now > (rs.pauseUntil || 0)) {
            rs.velocity = 0;
            rs.angle += rs.speed * dt;
            updateRingVisuals(rs, false);
          }
        });
      }
      ringRafId = requestAnimationFrame(tick);
    }
    ringRafId = requestAnimationFrame(tick);
  }

  /* ==================== 3. VIEW SWITCHING (GUARANTEED DISPLAY + BOTTOM-TO-TOP RISE) ==================== */
  function triggerViewRise(el) {
    el.classList.remove("is-entering");
    void el.offsetWidth;
    el.classList.add("is-entering");
  }

  function switchView(nextView) {
    if (state.view === nextView) return;
    try { if (navigator.vibrate) navigator.vibrate(8); } catch (e) {}
    closeCatPopup();
    closeMenu();
    state.view = nextView;

    dom.bottomDock.setAttribute("data-mode", nextView);
    dom.btnViewGrid.classList.toggle("is-active", nextView === "grid");
    dom.btnViewGrid.setAttribute("aria-selected", String(nextView === "grid"));
    dom.btnViewList.classList.toggle("is-active", nextView === "list");
    dom.btnViewList.setAttribute("aria-selected", String(nextView === "list"));
    dom.listCatWrap.setAttribute("aria-hidden", String(nextView !== "list"));

    if (nextView === "grid") {
      stopListPlayback(true);
      dom.viewList.hidden = true;
      dom.viewList.style.display = "none";
      dom.viewGrid.hidden = false;
      dom.viewGrid.style.display = "";
      triggerViewRise(dom.viewGrid);
      recalcRingGeometry();
      startRingLoop();
    } else {
      dom.viewGrid.hidden = true;
      dom.viewGrid.style.display = "none";
      dom.viewList.hidden = false;
      dom.viewList.style.display = "flex";
      triggerViewRise(dom.viewList);
      renderListView(true);
    }
  }

  /* ==================== 4. LIST VIEW: HERO + DWELL/BUFFER/AUTOPLAY VIDEO + CIRCULAR SLIDER ==================== */
  function renderCatPopup() {
    var popup = dom.catPopup;
    if (!popup) return;
    popup.innerHTML = "";
    var entries = [
      { id: "all", label: catLabel("all"), sub: "Complete Collection", count: PRODUCTS.length, thumb: PRODUCTS[0].image }
    ].concat(CATS.map(function (c) {
      return {
        id: c.id,
        label: catLabel(c.id),
        sub: c.subtitle,
        count: PRODUCTS.filter(function (p) { return p.category === c.id; }).length,
        thumb: c.thumb
      };
    }));
    entries.forEach(function (entry) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "cat-popup-opt" + (state.listCategory === entry.id ? " is-active" : "");
      btn.setAttribute("role", "menuitemradio");
      btn.setAttribute("aria-checked", String(state.listCategory === entry.id));
      btn.innerHTML =
        '<span class="cat-popup-thumb"><img src="' + entry.thumb + '" alt="" /></span>' +
        '<span class="cat-popup-meta"><strong>' + entry.label + '</strong><small>' + entry.sub + '</small></span>' +
        '<span class="cat-popup-count">' + entry.count + '</span>';
      btn.addEventListener("click", function () {
        state.listCategory = entry.id;
        state.listIndex = 0;
        dom.catPillLabel.textContent = catLabel(entry.id);
        closeCatPopup();
        renderCatPopup();
        renderListView(true);
      });
      popup.appendChild(btn);
    });
  }

  function toggleCatPopup() {
    if (state.view !== "list") return;
    state.catPopupOpen = !state.catPopupOpen;
    dom.catPopup.classList.toggle("is-open", state.catPopupOpen);
    dom.catPopupScrim.classList.toggle("is-open", state.catPopupOpen);
    dom.catPillBtn.setAttribute("aria-expanded", String(state.catPopupOpen));
  }

  function closeCatPopup() {
    state.catPopupOpen = false;
    dom.catPopup.classList.remove("is-open");
    dom.catPopupScrim.classList.remove("is-open");
    dom.catPillBtn.setAttribute("aria-expanded", "false");
  }

  function stopListPlayback(resetProgress) {
    clearTimeout(dwellTimer);
    clearTimeout(bufferTimer);
    cancelAnimationFrame(demoRafId);
    dwellTimer = null;
    bufferTimer = null;
    demoRafId = null;

    dom.listDemoLayer.classList.remove("is-playing");
    dom.listHeroVideo.classList.remove("is-playing");
    dom.listPreviewBadge.classList.remove("is-show");
    try { dom.listHeroVideo.pause(); } catch (e) {}

    if (resetProgress) setActiveCircleProgress(0);
    var active = dom.listCirclesTrack.querySelector(".circle-thumb-item.is-active");
    if (active) active.classList.remove("is-buffering");
  }

  function setActiveCircleProgress(fraction) {
    var fill = dom.listCirclesTrack.querySelector(".circle-thumb-item.is-active .circle-ring-fill");
    if (!fill) return;
    var f = Math.max(0, Math.min(1, fraction));
    fill.style.strokeDasharray = CIRCUMFERENCE.toFixed(2);
    fill.style.strokeDashoffset = (CIRCUMFERENCE * (1 - f)).toFixed(2);
  }

  function updateListPlayHint() {
    var el = dom.listPlayStateHint;
    if (!el) return;
    if (state.listPlayState === "paused") el.textContent = t("videoPaused");
    else if (state.listPlayState === "playing") el.textContent = t("videoPlaying");
    else if (state.listPlayState === "buffering") el.textContent = "Buffering preview…";
    else el.textContent = "";
    var pDot = dom.listCirclesTrack.querySelector(".circle-thumb-item.is-active .circle-pause-dot");
    if (pDot) pDot.classList.toggle("is-visible", state.listPlayState === "paused");
  }

  function startListAutoplayForCurrent(skipDwell) {
    if (state.view !== "list" || state.detailOpen) return;
    var list = getFilteredListProducts();
    var prod = list[state.listIndex];
    if (!prod) return;

    stopListPlayback(true);
    state.listUserPaused = false;
    state.listPlayState = "dwell";
    updateListPlayHint();

    var waitMs = skipDwell ? 60 : CFG.listView.dwellBeforeBufferMs;
    dwellTimer = setTimeout(function () {
      if (state.view !== "list" || state.detailOpen || state.listUserPaused) return;
      state.listPlayState = "buffering";
      updateListPlayHint();
      var activeEl = dom.listCirclesTrack.querySelector(".circle-thumb-item.is-active");
      if (activeEl) activeEl.classList.add("is-buffering");

      if (prod.videoUrl && prod.videoUrl.trim()) {
        var v = dom.listHeroVideo;
        v.poster = prod.image;
        v.src = prod.videoUrl.trim();
        v.load();

        v.onplaying = function () {
          if (state.listUserPaused || state.view !== "list") { v.pause(); return; }
          if (activeEl) activeEl.classList.remove("is-buffering");
          v.classList.add("is-playing");
          dom.listPreviewBadge.classList.add("is-show");
          dom.listPreviewBadgeText.textContent = "Playing";
          state.listPlayState = "playing";
          updateListPlayHint();
        };
        v.ontimeupdate = function () {
          if (!v.duration || isNaN(v.duration)) return;
          setActiveCircleProgress(v.currentTime / v.duration);
        };
        v.onerror = function () {
          if (activeEl) activeEl.classList.remove("is-buffering");
          runDemoShowcaseLoop(prod);
        };
        v.play().catch(function () {
          if (activeEl) activeEl.classList.remove("is-buffering");
          runDemoShowcaseLoop(prod);
        });
      } else {
        bufferTimer = setTimeout(function () {
          if (state.view !== "list" || state.detailOpen || state.listUserPaused) return;
          if (activeEl) activeEl.classList.remove("is-buffering");
          runDemoShowcaseLoop(prod);
        }, CFG.listView.bufferPreviewMs);
      }
    }, waitMs);
  }

  function runDemoShowcaseLoop(prod) {
    dom.listDemoImg.src = prod.image;
    dom.listDemoLayer.classList.add("is-playing");
    dom.listPreviewBadge.classList.add("is-show");
    dom.listPreviewBadgeText.textContent = "Motion Preview";
    state.listPlayState = "playing";
    updateListPlayHint();

    demoStartTs = performance.now();
    var dur = CFG.listView.demoClipDurationMs;
    function step(now) {
      if (state.listPlayState !== "playing" || state.view !== "list" || state.detailOpen) return;
      var frac = ((now - demoStartTs) % dur) / dur;
      setActiveCircleProgress(frac);
      demoRafId = requestAnimationFrame(step);
    }
    demoRafId = requestAnimationFrame(step);
  }

  function toggleCenterCirclePlayPause() {
    if (state.listPlayState === "playing" || state.listPlayState === "buffering" || state.listPlayState === "dwell") {
      state.listUserPaused = true;
      stopListPlayback(true);
      state.listPlayState = "paused";
      updateListPlayHint();
    } else {
      startListAutoplayForCurrent(true);
    }
  }

  function renderListView(restartPlayback) {
    var list = getFilteredListProducts();
    if (!list.length) return;
    if (state.listIndex >= list.length) state.listIndex = 0;
    if (state.listIndex < 0) state.listIndex = list.length - 1;

    var prod = list[state.listIndex];
    // Soft cross-fade on hero swap
    dom.listHeroImg.classList.add("is-swapping");
    setTimeout(function () {
      dom.listHeroImg.src = prod.image;
      dom.listHeroImg.alt = prod.name;
      dom.listHeroImg.classList.remove("is-swapping");
    }, 90);

    dom.listHeroCat.textContent = catLabel(prod.category).toUpperCase();
    dom.listHeroName.textContent = prod.name;
    dom.listHeroPrice.textContent = fmtPrice(prod.price);
    dom.catPillLabel.textContent = catLabel(state.listCategory);

    var track = dom.listCirclesTrack;
    track.innerHTML = "";
    var offsets = list.length >= 7 ? [-3, -2, -1, 0, 1, 2, 3] :
                  list.length >= 5 ? [-2, -1, 0, 1, 2] :
                  list.map(function (_, i) { return i - state.listIndex; });

    offsets.forEach(function (off) {
      var idx = (state.listIndex + off + list.length) % list.length;
      var item = list[idx];
      var absOff = Math.abs(off);
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "circle-thumb-item" +
        (off === 0 ? " is-active" : absOff === 1 ? " is-near" : absOff >= 3 ? " is-far" : "");
      btn.setAttribute("aria-label", off === 0 ? "Pause or play preview" : item.name);

      btn.innerHTML =
        (off === 0
          ? '<svg class="circle-progress-svg" viewBox="0 0 84 84" aria-hidden="true">' +
              '<circle class="circle-ring-track" cx="42" cy="42" r="39"></circle>' +
              '<circle class="circle-ring-fill" cx="42" cy="42" r="39" stroke-dasharray="' + CIRCUMFERENCE.toFixed(2) + '" stroke-dashoffset="' + CIRCUMFERENCE.toFixed(2) + '"></circle>' +
            '</svg>'
          : "") +
        '<span class="circle-thumb-inner"><img src="' + item.image + '" alt="" /></span>' +
        (off === 0
          ? '<span class="circle-pause-dot" aria-hidden="true"><svg width="9" height="9" viewBox="0 0 12 12" fill="currentColor"><polygon points="3,1.5 10.5,6 3,10.5"/></svg></span>'
          : "");

      btn.addEventListener("click", function () {
        if (off === 0) toggleCenterCirclePlayPause();
        else {
          state.listIndex = idx;
          renderListView(true);
        }
      });
      track.appendChild(btn);
    });

    if (restartPlayback) startListAutoplayForCurrent(false);
    else updateListPlayHint();
  }

  function stepListIndex(delta) {
    var list = getFilteredListProducts();
    if (!list.length) return;
    state.listIndex = (state.listIndex + delta + list.length) % list.length;
    renderListView(true);
  }

  function attachListSwipe(el, isHero) {
    var sx = 0, sy = 0, swiped = false;
    el.addEventListener("touchstart", function (e) {
      if (!e.touches.length) return;
      sx = e.touches[0].clientX;
      sy = e.touches[0].clientY;
      swiped = false;
    }, { passive: true });
    el.addEventListener("touchend", function (e) {
      if (!e.changedTouches.length) return;
      var dx = e.changedTouches[0].clientX - sx;
      var dy = e.changedTouches[0].clientY - sy;
      if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        swiped = true;
        stepListIndex(dx < 0 ? 1 : -1);
      }
    }, { passive: true });
    if (isHero) {
      el.addEventListener("click", function () {
        if (swiped) { swiped = false; return; }
        var list = getFilteredListProducts();
        var prod = list[state.listIndex];
        if (prod) {
          openProductDetail(prod, dom.listHeroStage.querySelector(".list-hero-frame").getBoundingClientRect());
        }
      });
    }
  }

  /* ==================== 5. UNIFIED ZOOM-IN -> PRODUCT DETAIL PAGE (STABLE FOR PHASE 2) ==================== */
  function openProductDetail(prod, originRect) {
    if (!prod || state.detailOpen) return;
    closeMenu();
    closeCatPopup();
    stopListPlayback(false);

    state.detailProduct = prod;
    state.detailVariantIdx = 0;
    state.detailQty = 1;
    state.detailOriginRect = originRect;
    state.detailOpen = true;
    state.detailCompact = false;

    populateDetailContent(prod);
    dom.detailScroll.scrollTop = 0;
    dom.detailCartCard.classList.remove("is-compact");
    dom.detailVariantStrip.classList.remove("is-open");
    dom.detailOverlay.classList.remove("is-title-in");

    var shellRect = dom.appShell.getBoundingClientRect();
    var targetW = shellRect.width;
    var targetH = Math.min(680, Math.max(490, window.innerHeight * 0.80));
    var targetLeft = shellRect.left;

    var clone = document.createElement("img");
    clone.src = prod.image;
    clone.className = "zoom-clone-img";
    var startRect = originRect || {
      left: shellRect.left + shellRect.width / 2 - 60,
      top: window.innerHeight / 2 - 80,
      width: 120,
      height: 160
    };
    clone.style.left = targetLeft + "px";
    clone.style.top = "0px";
    clone.style.width = targetW + "px";
    clone.style.height = targetH + "px";

    var sx = startRect.width / Math.max(1, targetW);
    var sy = startRect.height / Math.max(1, targetH);
    var tx = startRect.left - targetLeft;
    var ty = startRect.top;

    clone.style.transformOrigin = "top left";
    clone.style.transition = "none";
    clone.style.transform = "translate3d(" + tx + "px," + ty + "px,0) scale(" + sx + "," + sy + ")";
    clone.style.borderRadius = "26px";
    dom.zoomCloneLayer.innerHTML = "";
    dom.zoomCloneLayer.appendChild(clone);

    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        clone.style.transition = "transform 0.46s cubic-bezier(0.22, 1, 0.36, 1), border-radius 0.46s ease, opacity 0.24s ease";
        clone.style.transform = "translate3d(0,0,0) scale(1,1)";
        clone.style.borderRadius = "0px";
      });
    });

    setTimeout(function () {
      dom.detailOverlay.classList.add("is-open");
      dom.detailOverlay.setAttribute("aria-hidden", "false");
      updateDetailStoryFill();
      setTimeout(function () { dom.detailOverlay.classList.add("is-title-in"); }, 40);
      setTimeout(function () {
        clone.style.opacity = "0";
        setTimeout(function () { dom.zoomCloneLayer.innerHTML = ""; }, 260);
      }, 150);
    }, 310);
  }

  function closeProductDetail() {
    if (!state.detailOpen) return;
    var prod = state.detailProduct;
    var originRect = state.detailOriginRect;

    dom.detailOverlay.classList.remove("is-title-in");
    if (prod && originRect) {
      var heroRect = dom.detailHeroImg.getBoundingClientRect();
      var clone = document.createElement("img");
      clone.src = prod.image;
      clone.className = "zoom-clone-img";
      clone.style.left = heroRect.left + "px";
      clone.style.top = heroRect.top + "px";
      clone.style.width = heroRect.width + "px";
      clone.style.height = heroRect.height + "px";
      clone.style.transformOrigin = "top left";
      clone.style.borderRadius = "0px";
      clone.style.transition = "none";
      dom.zoomCloneLayer.innerHTML = "";
      dom.zoomCloneLayer.appendChild(clone);

      dom.detailOverlay.classList.remove("is-open");
      dom.detailOverlay.setAttribute("aria-hidden", "true");

      var sx = originRect.width / Math.max(1, heroRect.width);
      var sy = originRect.height / Math.max(1, heroRect.height);
      var tx = originRect.left - heroRect.left;
      var ty = originRect.top - heroRect.top;

      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          clone.style.transition = "transform 0.4s cubic-bezier(0.22, 1, 0.36, 1), border-radius 0.4s ease, opacity 0.24s ease 0.22s";
          clone.style.transform = "translate3d(" + tx + "px," + ty + "px,0) scale(" + sx + "," + sy + ")";
          clone.style.borderRadius = "28px";
          clone.style.opacity = "0";
        });
      });
      setTimeout(function () { dom.zoomCloneLayer.innerHTML = ""; }, 490);
    } else {
      dom.detailOverlay.classList.remove("is-open");
      dom.detailOverlay.setAttribute("aria-hidden", "true");
    }

    state.detailOpen = false;
    if (state.view === "list" && !state.listUserPaused) {
      startListAutoplayForCurrent(false);
    }
  }

  function populateDetailContent(prod) {
    dom.detailHeroImg.src = prod.image;
    dom.detailHeroImg.alt = prod.name;
    dom.detailCatEyebrow.textContent = catLabel(prod.category).toUpperCase();
    dom.detailTitleLeft.textContent = prod.titlePart1 || prod.name.split(" ")[0];
    dom.detailTitleRight.textContent = prod.titlePart2 || prod.name.split(" ").slice(1).join(" ");

    dom.detailStoryFill.innerHTML = "";
    prod.story.split(/\s+/).forEach(function (w, i, arr) {
      var sp = document.createElement("span");
      sp.className = "fill-word";
      sp.textContent = w + (i < arr.length - 1 ? " " : "");
      dom.detailStoryFill.appendChild(sp);
    });

    dom.detailHerbs.innerHTML = "";
    (prod.herbs || []).forEach(function (h) {
      var ch = document.createElement("span");
      ch.className = "herb-chip";
      ch.textContent = h;
      dom.detailHerbs.appendChild(ch);
    });

    dom.detailSpecs.innerHTML = "";
    Object.keys(prod.meta || {}).forEach(function (k) {
      var box = document.createElement("div");
      box.className = "spec-card";
      box.innerHTML = "<small>" + k + "</small><strong>" + prod.meta[k] + "</strong>";
      dom.detailSpecs.appendChild(box);
    });

    dom.detailGallery.innerHTML = "";
    (prod.gallery || []).slice(1).forEach(function (src) {
      var im = document.createElement("img");
      im.src = src;
      im.alt = prod.name;
      im.loading = "lazy";
      dom.detailGallery.appendChild(im);
    });

    dom.detailRatingPill.textContent = "★ " + prod.rating + " (" + prod.reviewCount + ")";
    dom.detailReviews.innerHTML = "";
    (prod.reviews || []).forEach(function (r) {
      var card = document.createElement("div");
      card.className = "review-card";
      var stars = "★★★★★".slice(0, r.rating);
      card.innerHTML =
        '<div class="review-top"><strong>' + r.author + '</strong><span class="review-stars">' + stars + '</span></div>' +
        '<p class="review-text">' + r.text + '</p>' +
        '<span class="review-date">' + r.city + ' · ' + r.date + '</span>';
      dom.detailReviews.appendChild(card);
    });

    dom.detailFaqs.innerHTML = "";
    (prod.faqs || []).forEach(function (f) {
      var d = document.createElement("details");
      d.className = "faq-item";
      d.innerHTML = "<summary>" + f.q + "</summary><p>" + f.a + "</p>";
      dom.detailFaqs.appendChild(d);
    });

    var hasVars = Array.isArray(prod.variants) && prod.variants.length > 0;
    dom.dccOptionsBtn.hidden = !hasVars;
    dom.dccQtyStepper.hidden = hasVars;
    dom.detailVariantStrip.innerHTML = "";
    if (hasVars) {
      prod.variants.forEach(function (v, idx) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "variant-chip" + (idx === 0 ? " is-active" : "");
        b.innerHTML = "<strong>" + v.label + "</strong><small>" + fmtPrice(v.price) + "</small>";
        b.addEventListener("click", function () {
          state.detailVariantIdx = idx;
          dom.detailVariantStrip.querySelectorAll(".variant-chip").forEach(function (c, i) {
            c.classList.toggle("is-active", i === idx);
          });
          syncDetailCartPricing();
        });
        dom.detailVariantStrip.appendChild(b);
      });
    }

    syncDetailCartPricing();
    dom.dccQtyVal.textContent = "1";
    updateJumpPillsActive("secDetails");
  }

  function syncDetailCartPricing() {
    var prod = state.detailProduct;
    if (!prod) return;
    var hasVars = prod.variants && prod.variants.length > 0;
    var price = hasVars ? prod.variants[state.detailVariantIdx].price : prod.price;
    var mrp = hasVars ? prod.variants[state.detailVariantIdx].mrp : prod.mrp;
    var sz = hasVars ? prod.variants[state.detailVariantIdx].label : prod.sizeLabel;

    dom.dccThumb.src = prod.image;
    dom.dccName.textContent = prod.name;
    dom.dccPrice.textContent = fmtPrice(price);
    dom.dccMrp.textContent = mrp > price ? fmtPrice(mrp) : "";
    dom.dccSizeTag.textContent = sz;
    dom.detailHeroPriceLine.innerHTML =
      "<strong>" + fmtPrice(price) + "</strong>" +
      (mrp > price ? '<s style="opacity:.55">' + fmtPrice(mrp) + "</s>" : "") +
      "<span>· " + sz + "</span>";
  }

  var detailScrollAnchor = 0;
  var detailScrollRaf = null;

  function updateDetailStoryFill() {
    var words = dom.detailStoryFill.querySelectorAll(".fill-word");
    if (!words.length) return;
    var st = dom.detailScroll.scrollTop;
    var maxFillScroll = Math.max(220, dom.detailHeroImg.clientHeight * 0.62);
    var progress = Math.max(0.24, Math.min(1, 0.24 + (st / maxFillScroll) * 0.92));
    var filledCount = Math.round(progress * words.length);
    for (var i = 0; i < words.length; i++) {
      words[i].classList.toggle("is-filled", i < filledCount);
    }
  }

  function updateJumpPillsActive(activeId) {
    dom.detailJumpPills.querySelectorAll(".jump-pill").forEach(function (btn) {
      btn.classList.toggle("is-active", btn.getAttribute("data-target") === activeId);
    });
  }

  function onDetailScroll() {
    if (detailScrollRaf) return;
    detailScrollRaf = requestAnimationFrame(function () {
      detailScrollRaf = null;
      updateDetailStoryFill();

      var st = dom.detailScroll.scrollTop;
      if (st < 54) {
        state.detailCompact = false;
        detailScrollAnchor = st;
        dom.detailCartCard.classList.remove("is-compact");
      } else {
        var delta = st - detailScrollAnchor;
        if (delta > 64 && !state.detailCompact) {
          state.detailCompact = true;
          detailScrollAnchor = st;
          dom.detailCartCard.classList.add("is-compact");
          dom.detailVariantStrip.classList.remove("is-open");
        } else if (delta < -38 && state.detailCompact) {
          state.detailCompact = false;
          detailScrollAnchor = st;
          dom.detailCartCard.classList.remove("is-compact");
        } else if ((state.detailCompact && st > detailScrollAnchor) || (!state.detailCompact && st < detailScrollAnchor)) {
          detailScrollAnchor = st;
        }
      }

      var viewTop = st + dom.detailScroll.clientHeight * 0.38;
      var faqTop = $("secFaq").offsetTop;
      var revTop = $("secReviews").offsetTop;
      if (viewTop >= faqTop) updateJumpPillsActive("secFaq");
      else if (viewTop >= revTop) updateJumpPillsActive("secReviews");
      else updateJumpPillsActive("secDetails");
    });
  }

  /* ==================== 6. CART PLACEHOLDER LOGIC ==================== */
  function addCurrentDetailToCart() {
    var prod = state.detailProduct;
    if (!prod) return;
    var hasVars = prod.variants && prod.variants.length > 0;
    var label = hasVars ? prod.variants[state.detailVariantIdx].label : prod.sizeLabel;
    var price = hasVars ? prod.variants[state.detailVariantIdx].price : prod.price;
    var qtyToAdd = hasVars ? 1 : state.detailQty;
    var key = prod.id + "::" + label;

    var existing = state.cart.find(function (c) { return c.key === key; });
    if (existing) existing.qty += qtyToAdd;
    else {
      state.cart.push({
        key: key,
        id: prod.id,
        name: prod.name,
        label: label,
        price: price,
        image: prod.image,
        qty: qtyToAdd
      });
    }
    saveCart();
    [dom.dccAddBtn, dom.dccCompactAddBtn].forEach(function (b) {
      b.classList.add("is-added");
      b.textContent = t("addedToCart") + " ✓";
      setTimeout(function () {
        b.classList.remove("is-added");
        b.textContent = t("addToCart");
      }, 1100);
    });
    showToast(prod.name + " · " + t("addedToCart"));
  }

  function updateCartBadges() {
    var totalQty = state.cart.reduce(function (sum, c) { return sum + (c.qty || 0); }, 0);
    [dom.cartCountBadge, dom.detailCartBadge].forEach(function (badge) {
      if (!badge) return;
      badge.hidden = totalQty <= 0;
      badge.textContent = String(totalQty);
    });
  }

  function renderCartSheet() {
    var wrap = dom.cartItemsList;
    wrap.innerHTML = "";
    if (!state.cart.length) {
      wrap.innerHTML = '<div class="cart-empty-msg">' + t("cartEmpty") + "</div>";
      dom.cartFooter.hidden = true;
      return;
    }
    var sub = 0;
    state.cart.forEach(function (item, idx) {
      sub += item.price * item.qty;
      var row = document.createElement("div");
      row.className = "cart-row";
      row.innerHTML =
        '<img src="' + item.image + '" alt="" />' +
        '<div class="cart-row-info"><strong>' + item.name + '</strong><small>' + item.label + " · " + fmtPrice(item.price) + '</small></div>' +
        '<div class="cart-row-qty">' +
          '<button type="button" data-cart-dec="' + idx + '">−</button>' +
          '<span>' + item.qty + '</span>' +
          '<button type="button" data-cart-inc="' + idx + '">+</button>' +
        '</div>';
      wrap.appendChild(row);
    });
    wrap.querySelectorAll("[data-cart-dec]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var i = Number(btn.getAttribute("data-cart-dec"));
        state.cart[i].qty -= 1;
        if (state.cart[i].qty <= 0) state.cart.splice(i, 1);
        saveCart();
        renderCartSheet();
      });
    });
    wrap.querySelectorAll("[data-cart-inc]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var i = Number(btn.getAttribute("data-cart-inc"));
        state.cart[i].qty += 1;
        saveCart();
        renderCartSheet();
      });
    });
    dom.cartSubtotalVal.textContent = fmtPrice(sub);
    dom.cartFooter.hidden = false;
  }

  function openCartSheet() {
    closeMenu();
    closeCatPopup();
    renderCartSheet();
    dom.cartScrim.classList.add("is-open");
    dom.cartDrawer.classList.add("is-open");
    dom.cartDrawer.setAttribute("aria-hidden", "false");
  }
  function closeCartSheet() {
    dom.cartScrim.classList.remove("is-open");
    dom.cartDrawer.classList.remove("is-open");
    dom.cartDrawer.setAttribute("aria-hidden", "true");
  }

  /* ==================== 7. TOP-LEFT CORNER-MORPH MENU & INFO SHEETS ==================== */
  var menuOpenedAt = 0;
  function openMenu() {
    if (state.menuOpen) return;
    closeCatPopup();
    state.menuOpen = true;
    menuOpenedAt = performance.now();
    try { if (navigator.vibrate) navigator.vibrate(8); } catch (e) {}
    dom.cornerMenuScrim.classList.add("is-open");
    dom.cornerMenuPanel.classList.add("is-open");
    dom.cornerMenuPanel.setAttribute("aria-hidden", "false");
    dom.menuToggleBtn.setAttribute("aria-expanded", "true");
  }
  function closeMenu(fromScrim) {
    if (fromScrim && performance.now() - menuOpenedAt < 350) return;
    state.menuOpen = false;
    dom.cornerMenuScrim.classList.remove("is-open");
    dom.cornerMenuPanel.classList.remove("is-open");
    dom.cornerMenuPanel.setAttribute("aria-hidden", "true");
    dom.menuToggleBtn.setAttribute("aria-expanded", "false");
  }

  function openInfoSheet(type) {
    closeMenu();
    var body = dom.infoModalBody;
    body.innerHTML = "";
    if (type === "story") {
      dom.infoModalTitle.textContent = t("menuStory");
      var html = "<h4>" + CFG.brandStory.heading + "</h4>";
      CFG.brandStory.paragraphs.forEach(function (p) { html += "<p>" + p + "</p>"; });
      body.innerHTML = html;
    } else if (type === "faq") {
      dom.infoModalTitle.textContent = t("menuFaq");
      CFG.globalFaqs.forEach(function (f) {
        var d = document.createElement("details");
        d.className = "faq-item";
        d.innerHTML = "<summary>" + f.q + "</summary><p>" + f.a + "</p>";
        body.appendChild(d);
      });
    } else if (type === "track") {
      dom.infoModalTitle.textContent = t("menuTrack");
      body.innerHTML =
        "<p>Apna Order ID ya registered 10-digit mobile number daalein (demo preview — live courier sync checkout phase mein connect hoga).</p>" +
        '<input type="text" id="trackInput" class="track-input" placeholder="e.g. DT-1042 or 9876543210" />' +
        '<button type="button" id="trackBtn" class="sheet-btn-primary">Check Status</button>' +
        '<div id="trackOut" class="track-result" hidden></div>';
      setTimeout(function () {
        var btn = $("trackBtn");
        if (btn) btn.addEventListener("click", function () {
          var v = ($("trackInput").value || "").trim();
          var out = $("trackOut");
          out.hidden = false;
          out.textContent = v
            ? "Demo Status for “" + v + "”: Packed with fresh batch herbs — ready for dispatch."
            : "Please enter a valid Order ID or mobile number.";
        });
      }, 20);
    }
    dom.infoScrim.classList.add("is-open");
    dom.infoModal.classList.add("is-open");
    dom.infoModal.setAttribute("aria-hidden", "false");
  }

  function closeInfoSheet() {
    dom.infoScrim.classList.remove("is-open");
    dom.infoModal.classList.remove("is-open");
    dom.infoModal.setAttribute("aria-hidden", "true");
  }

  /* ==================== 8. INIT & EVENT BINDING ==================== */
  function init() {
    [
      "appShell", "introOverlay", "introSkipBtn", "introOrbitStage", "introLogo", "introEmblemWrap",
      "introLogoImg", "introProgressFill", "introCounterRight",
      "siteHeader", "menuToggleBtn", "menuCloseBtn", "headerLogoSlot", "headerLogoImg", "cartToggleBtn", "cartCountBadge",
      "cornerMenuScrim", "cornerMenuPanel",
      "viewGrid", "ringsContainer", "viewList",
      "listHeroStage", "listHeroImg", "listDemoLayer", "listDemoImg", "listHeroVideo",
      "listHeroCat", "listHeroName", "listHeroPrice", "listPreviewBadge", "listPreviewBadgeText",
      "listCirclesTrack", "listPlayStateHint",
      "bottomDock", "btnViewGrid", "btnViewList", "listCatWrap", "catPillBtn", "catPillLabel",
      "catPopup", "catPopupScrim", "soundToggleBtn",
      "zoomCloneLayer",
      "detailOverlay", "detailBackBtn", "detailCartBtn", "detailCartBadge", "detailScroll",
      "detailHeroImg", "detailCatEyebrow", "detailTitleLeft", "detailTitleRight", "detailHeroPriceLine",
      "detailStoryFill", "detailHerbs", "detailSpecs", "detailGallery",
      "detailRatingPill", "detailReviews", "detailFaqs",
      "detailVariantStrip", "detailJumpPills", "detailCartCard",
      "dccThumb", "dccName", "dccPrice", "dccMrp", "dccSizeTag",
      "dccOptionsBtn", "dccQtyStepper", "dccQtyMinus", "dccQtyVal", "dccQtyPlus",
      "dccAddBtn", "dccCompactAddBtn",
      "cartScrim", "cartDrawer", "cartCloseBtn", "cartItemsList", "cartFooter", "cartSubtotalVal", "cartClearBtn", "cartDoneBtn",
      "infoScrim", "infoModal", "infoModalTitle", "infoModalBody", "infoCloseBtn",
      "dtToast"
    ].forEach(function (id) { dom[id] = $(id); });

    applyConfigBranding();
    buildGridRings();
    renderCatPopup();
    applyTranslations();
    updateCartBadges();

    // Ensure initial view state cleanly matches CSS
    dom.viewList.hidden = true;
    dom.viewList.style.display = "none";

    // Intro controls
    dom.introSkipBtn.addEventListener("click", finishIntroImmediately);

    // Header controls
    dom.menuToggleBtn.addEventListener("click", openMenu);
    dom.menuCloseBtn.addEventListener("click", closeMenu);
    dom.cornerMenuScrim.addEventListener("click", function () { closeMenu(true); });
    dom.headerLogoSlot.addEventListener("click", function () {
      if (state.view === "list") switchView("grid");
      else window.scrollTo({ top: 0, behavior: "smooth" });
    });
    dom.cartToggleBtn.addEventListener("click", openCartSheet);
    dom.detailCartBtn.addEventListener("click", openCartSheet);

    // Corner menu items
    document.querySelectorAll("[data-menu-action]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var act = btn.getAttribute("data-menu-action");
        if (act === "story" || act === "track" || act === "faq") openInfoSheet(act);
        else if (act === "support") {
          closeMenu();
          var num = String(CFG.whatsappNumber || "").replace(/\D/g, "");
          window.open("https://wa.me/" + num + "?text=" + encodeURIComponent("Namaste! Mujhe Dharatatva products ke baare mein jaankari chahiye."), "_blank", "noopener");
        } else if (act === "replay") {
          closeMenu();
          closeProductDetail();
          if (state.view !== "grid") switchView("grid");
          window.scrollTo(0, 0);
          runIntroSequence(true);
        }
      });
    });

    // EN / HI toggle
    document.querySelectorAll(".lang-opt").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.lang = btn.getAttribute("data-lang");
        applyTranslations();
      });
    });

    // View toggle (Grid <-> List)
    dom.btnViewGrid.addEventListener("click", function () { switchView("grid"); });
    dom.btnViewList.addEventListener("click", function () { switchView("list"); });

    // List category switcher
    dom.catPillBtn.addEventListener("click", toggleCatPopup);
    dom.catPopupScrim.addEventListener("click", closeCatPopup);

    // List swipe + tap
    attachListSwipe(dom.listHeroStage, true);
    attachListSwipe(dom.listCirclesTrack, false);

    // Sound toggle synced to DT_AUDIO
    dom.soundToggleBtn.addEventListener("click", function () {
      if (!window.DT_AUDIO) return;
      var playing = window.DT_AUDIO.toggle();
      showToast(playing ? "Ambient sound on" : "Sound paused");
    });
    window.addEventListener("dt-audio-state", function (ev) {
      var playing = !!(ev.detail && ev.detail.playing);
      dom.soundToggleBtn.classList.toggle("is-playing", playing);
      dom.soundToggleBtn.setAttribute("aria-pressed", String(playing));
    });

    // Product detail controls
    dom.detailBackBtn.addEventListener("click", closeProductDetail);
    dom.detailScroll.addEventListener("scroll", onDetailScroll, { passive: true });
    dom.detailJumpPills.querySelectorAll(".jump-pill").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var target = $(btn.getAttribute("data-target"));
        if (target) {
          dom.detailScroll.scrollTo({ top: Math.max(0, target.offsetTop - 72), behavior: "smooth" });
        }
      });
    });
    dom.dccOptionsBtn.addEventListener("click", function () {
      dom.detailVariantStrip.classList.toggle("is-open");
    });
    dom.dccQtyMinus.addEventListener("click", function () {
      state.detailQty = Math.max(1, state.detailQty - 1);
      dom.dccQtyVal.textContent = String(state.detailQty);
    });
    dom.dccQtyPlus.addEventListener("click", function () {
      state.detailQty = Math.min(20, state.detailQty + 1);
      dom.dccQtyVal.textContent = String(state.detailQty);
    });
    dom.dccAddBtn.addEventListener("click", addCurrentDetailToCart);
    dom.dccCompactAddBtn.addEventListener("click", addCurrentDetailToCart);

    // Sheets close controls
    dom.cartScrim.addEventListener("click", closeCartSheet);
    dom.cartCloseBtn.addEventListener("click", closeCartSheet);
    dom.cartDoneBtn.addEventListener("click", closeCartSheet);
    dom.cartClearBtn.addEventListener("click", function () {
      state.cart = [];
      saveCart();
      renderCartSheet();
    });
    dom.infoScrim.addEventListener("click", closeInfoSheet);
    dom.infoCloseBtn.addEventListener("click", closeInfoSheet);

    // Responsive 3D ring geometry recalculation
    window.addEventListener("resize", function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(recalcRingGeometry, 120);
    });

    // Escape key closes active overlay
    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape") return;
      if (dom.cartDrawer.classList.contains("is-open")) closeCartSheet();
      else if (dom.infoModal.classList.contains("is-open")) closeInfoSheet();
      else if (state.catPopupOpen) closeCatPopup();
      else if (state.menuOpen) closeMenu();
      else if (state.detailOpen) closeProductDetail();
    });

    // bfcache back-button safety
    window.addEventListener("pageshow", function (ev) {
      if (ev.persisted && !state.introRunning) {
        dom.introOverlay.style.display = "none";
        document.body.classList.remove("intro-active");
      }
    });

    // Safety: show any unexpected runtime JS error as a toast on mobile (easy debugging without DevTools)
    window.addEventListener("error", function (ev) {
      if (ev && ev.message) showToast("Error: " + String(ev.message).slice(0, 60));
    });

    // Delegated tap fallback guarantees menu/list/grid buttons always fire even across quirky Android WebViews
    document.addEventListener("pointerup", function (ev) {
      if (!ev.target || !ev.target.closest) return;
      var mBtn = ev.target.closest("#menuToggleBtn");
      if (mBtn && !state.menuOpen && !state.introRunning) {
        openMenu();
        ev.preventDefault();
        return;
      }
      var lBtn = ev.target.closest("#btnViewList");
      if (lBtn && state.view !== "list" && !state.introRunning) {
        switchView("list");
        ev.preventDefault();
        return;
      }
      var gBtn = ev.target.closest("#btnViewGrid");
      if (gBtn && state.view !== "grid" && !state.introRunning) {
        switchView("grid");
        ev.preventDefault();
      }
    }, true);

    // Register offline SW v3 (purges v1/v2 caches automatically!)
    if ("serviceWorker" in navigator && /^https?:/.test(window.location.protocol)) {
      navigator.serviceWorker.register("./sw.js?v=3").then(function (reg) {
        try { reg.update(); } catch (e) {}
      }).catch(function () {});
    }

    // Launch cinematic intro once per session!
    runIntroSequence(false);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
