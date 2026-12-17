/**
 * Dharatatva — Step 1 v3 Controller
 * - NO rope / NO dashed SVG line
 * - Oversized category name stamped in background behind curved product cards
 * - ZERO numeric count clutter anywhere (no 1/8, no 8 items)
 * - Atomic zero-lag sync across BG category word, jump rail, tint & bottom pill
 * - Extra breathing spacing around slim category divider plaques
 * - Crisp double concentric loader portal + 300ms emblem head-start
 */
(function () {
  "use strict";

  /* ==================== YAHAN SE SAARI SPEED SET KAREIN ==================== */
  var STEP1_TIMING = {
    splashSettleMs: 180,          // Blank parchment hold (OS splash double-flash fix)
    counterMs: 1800,              // 000% -> 100% + brass bar fill
    fullHoldShineMs: 420,         // 100% par calm hold + brass sheen pulse
    textFadeMs: 220,              // Wordmark/bar fade out (sirf emblem center mein)
    logoGlideMs: 960,             // Center emblem -> top header glide time
    ribbonDelayAfterGlideMs: 300, // Emblem ko head-start (zero card collision!)
    ribbonRiseMs: 1350,           // Niche se curved cards ka wave rise duration
    autoDrift: true,              // True = halka continuous vertical glide
    autoDriftItemsPerSec: 0.16,   // Calm pace (~6.2 sec per card)
    idleResumeMs: 2600            // Drag/wheel ke baad kitni der mein drift resume ho
  };

  var CATS = window.DT_CATEGORIES || [];
  var PRODUCTS = window.DT_PRODUCTS || [];

  var $ = function (id) { return document.getElementById(id); };
  var dom = {};

  var nodes = [];         // 34 sequential nodes with custom non-uniform helical positions
  var catMeta = {};       // { men: { label, dividerPos, firstProdPos }, ... }
  var totalSpan = 0;      // Total continuous loop span (includes extra divider breathing gaps!)

  // Scroll state (continuous helical position along totalSpan)
  var scrollPos = 1.28;   // Opens directly on Neem & Vetiver (Men #1)
  var prevScrollPos = 1.28;
  var scrollDir = 1;      // +1 forward/down, -1 backward/up
  var targetPos = null;
  var velocity = 0;
  var dragging = false;
  var pauseUntil = 0;

  // Dual-slot background category word state
  var activeWordSlot = "A"; // "A" or "B"

  var metrics = { shellW: 390, vh: 844, cardW: 126, cardH: 168, ampX: 134, stepY: 116, angleStep: 0.96 };

  var timers = [];
  var counterRafId = null;
  var mainRafId = null;
  var lastTs = 0;
  var loaderActive = false;
  var riseActive = false;
  var riseStartTs = 0;
  var activeProdNodeIdx = -1;
  var activeCatId = "";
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
    var cubic = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
    return p * 0.55 + cubic * 0.45;
  }

  function easeOutQuint(p) {
    return 1 - Math.pow(1 - p, 5);
  }

  function fmtPrice(val) {
    return "₹" + Number(val || 0).toLocaleString("en-IN");
  }

  function wrapDelta(raw, span) {
    var d = raw % span;
    if (d > span / 2) d -= span;
    if (d < -span / 2) d += span;
    return d;
  }

  function normalizePos(val) {
    if (!totalSpan) return 0;
    return ((val % totalSpan) + totalSpan) % totalSpan;
  }

  function calcMetrics() {
    var rect = dom.ribbonViewport ? dom.ribbonViewport.getBoundingClientRect() : null;
    var sw = Math.min(480, Math.max(320, (rect && rect.width) || window.innerWidth || 390));
    var vh = (rect && rect.height) || window.innerHeight || 844;
    var cw = Math.round(Math.min(138, Math.max(112, sw * 0.325)));
    var ch = Math.round(cw * 1.333);
    metrics.shellW = sw;
    metrics.vh = vh;
    metrics.cardW = cw;
    metrics.cardH = ch;
    metrics.ampX = Math.min(152, sw * 0.345);
    metrics.stepY = Math.min(122, Math.max(102, vh * 0.138));
    metrics.angleStep = 0.96;

    nodes.forEach(function (n) {
      if (n.type === "product") {
        n.el.style.width = cw + "px";
        n.el.style.height = ch + "px";
        n.el.style.marginLeft = (-cw / 2) + "px";
        n.el.style.marginTop = (-ch / 2) + "px";
      }
    });
  }

  /* ==================== 1. BUILD SEQUENTIAL NODES WITH EXTRA DIVIDER SPACING ==================== */
  function buildRibbon() {
    dom.ribbonLayer.innerHTML = "";
    nodes = [];
    catMeta = {};

    var pos = 0;

    CATS.forEach(function (cat) {
      var items = PRODUCTS.filter(function (p) { return p.category === cat.id; });
      if (!items.length) return;

      var divIdx = nodes.length;
      var divPos = pos;
      var divEl = document.createElement("button");
      divEl.type = "button";
      divEl.className = "ribbon-divider";
      divEl.setAttribute("aria-label", cat.label + " collection");
      divEl.innerHTML =
        '<span class="divider-dot" aria-hidden="true"></span>' +
        '<span class="divider-word">' + cat.label.toUpperCase() + '</span>' +
        '<span class="divider-dot" aria-hidden="true"></span>';

      var firstProdPos = divPos + 1.28;
      divEl.addEventListener("click", function () {
        if (wasDragged) return;
        jumpToPos(firstProdPos);
      });

      dom.ribbonLayer.appendChild(divEl);
      nodes.push({
        idx: divIdx,
        pos: divPos,
        type: "divider",
        catId: cat.id,
        catLabel: cat.label,
        el: divEl,
        lastVis: "",
        lastOpac: "",
        lastZ: ""
      });

      catMeta[cat.id] = {
        label: cat.label,
        dividerPos: divPos,
        firstProdPos: firstProdPos
      };

      pos += 1.28; // Extra clearance right after divider plaque

      items.forEach(function (prod, localI) {
        var nIdx = nodes.length;
        var pPos = pos;
        var cardEl = document.createElement("button");
        cardEl.type = "button";
        cardEl.className = "ribbon-card";
        cardEl.setAttribute("aria-label", prod.name);
        var img = document.createElement("img");
        img.src = prod.image;
        img.alt = prod.name;
        img.loading = nIdx < 10 ? "eager" : "lazy";
        cardEl.appendChild(img);

        cardEl.addEventListener("click", function () {
          if (wasDragged) return;
          jumpToPos(pPos);
        });

        dom.ribbonLayer.appendChild(cardEl);
        nodes.push({
          idx: nIdx,
          pos: pPos,
          type: "product",
          catId: cat.id,
          catLabel: cat.label,
          prod: prod,
          el: cardEl,
          lastVis: "",
          lastOpac: "",
          lastZ: ""
        });

        pos += (localI < items.length - 1 ? 1.0 : 1.28); // Extra clearance before next divider
      });
    });

    totalSpan = pos;
    scrollPos = (catMeta.men && catMeta.men.firstProdPos) || 1.28;
    prevScrollPos = scrollPos;
    calcMetrics();
  }

  /* ==================== 2. HELICAL CURVE MATH (NO ROPE!) ==================== */
  function helixCoords(d) {
    var theta = d * metrics.angleStep;
    var sinT = Math.sin(theta);
    var cosT = Math.cos(theta);
    var x = sinT * metrics.ampX;
    var y = d * metrics.stepY;
    var depth01 = (cosT + 1) * 0.5;
    var scale = 0.72 + 0.30 * depth01;
    var slope = (metrics.ampX * metrics.angleStep * cosT) / metrics.stepY;
    var rotZ = Math.max(-11, Math.min(11, -Math.atan(slope) * 57.2958 * 0.22));
    var rotY = -sinT * 28;
    var opac = 0.38 + 0.62 * depth01;
    var zIdx = Math.round(60 + cosT * 120); // Foreground cards cleanly above background word (z-index: 4)
    return { x: x, y: y, scale: scale, rotY: rotY, rotZ: rotZ, opac: opac, zIdx: zIdx };
  }

  function renderRibbon(riseElapsed) {
    var vh = metrics.vh;
    var bestProdIdx = -1;
    var bestProdDist = 999;

    // Track scroll direction for directional background category transition
    var stepDelta = wrapDelta(scrollPos - prevScrollPos, totalSpan);
    if (Math.abs(stepDelta) > 0.0005) {
      scrollDir = stepDelta >= 0 ? 1 : -1;
    }
    prevScrollPos = scrollPos;

    // Subtle organic parallax breath on background category word
    if (dom.bgCategoryStage) {
      var bgParallaxY = (Math.sin(scrollPos * 0.65) * 8).toFixed(1);
      dom.bgCategoryStage.style.transform = "translate3d(0," + bgParallaxY + "px,0)";
    }

    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      var d = wrapDelta(n.pos - scrollPos, totalSpan);
      var absD = Math.abs(d);

      if (absD > 4.6) {
        if (n.lastVis !== "hidden") { n.el.style.visibility = "hidden"; n.lastVis = "hidden"; }
        if (n.lastOpac !== "0") { n.el.style.opacity = "0"; n.lastOpac = "0"; }
        continue;
      }

      if (n.type === "product" && absD < bestProdDist) {
        bestProdDist = absD;
        bestProdIdx = i;
      }

      var h = helixCoords(d);
      var cardX = h.x;
      var cardY = h.y;
      var cardRotY = h.rotY;
      var cardRotZ = h.rotZ;
      var cardScale = h.scale;
      var cardOp = h.opac;

      // Soft vertical fade near extreme top/bottom edges
      if (absD > 3.4) {
        cardOp *= Math.max(0, 1 - (absD - 3.4) / 1.2);
      }

      // Organic fanned bottom-to-top rise when portal opens
      if (typeof riseElapsed === "number") {
        var stagger = Math.max(0, (d + 3.2) * 58);
        var localP = Math.max(0, Math.min(1, (riseElapsed - stagger) / STEP1_TIMING.ribbonRiseMs));
        var ep = easeOutQuint(localP);
        var inv = 1 - ep;
        cardY += inv * (vh * 0.96);
        cardX = cardX * (0.52 + 0.48 * ep) + Math.sin(inv * Math.PI) * (d >= 0 ? 18 : -18);
        cardRotZ += inv * (d >= 0 ? 16 : -14);
        cardScale *= (0.78 + 0.22 * ep);
        cardOp *= Math.min(1, localP * 2.2);
      }

      var opStr = cardOp.toFixed(2);
      var zStr = String(h.zIdx);
      if (n.lastVis !== "visible") { n.el.style.visibility = "visible"; n.lastVis = "visible"; }
      if (n.lastOpac !== opStr) { n.el.style.opacity = opStr; n.lastOpac = opStr; }
      if (n.lastZ !== zStr) { n.el.style.zIndex = zStr; n.lastZ = zStr; }

      n.el.style.transform =
        "translate3d(" + cardX.toFixed(1) + "px," + cardY.toFixed(1) + "px,0) " +
        "perspective(920px) rotateY(" + cardRotY.toFixed(1) + "deg) " +
        "rotateZ(" + cardRotZ.toFixed(1) + "deg) " +
        "scale(" + cardScale.toFixed(3) + ")";
    }

    if (bestProdIdx !== -1 && bestProdIdx !== activeProdNodeIdx) {
      updateActiveStateAtomic(bestProdIdx, typeof riseElapsed === "number" && riseElapsed === 0);
    }
  }

  /* ==================== 3. ATOMIC ZERO-LAG SYNC (NO setTimeout MISMATCH!) ==================== */
  function swapBackgroundCategory(newLabel, immediate) {
    var curEl = activeWordSlot === "A" ? dom.bgWordA : dom.bgWordB;
    var nextEl = activeWordSlot === "A" ? dom.bgWordB : dom.bgWordA;
    var upper = newLabel.toUpperCase();

    if (immediate) {
      curEl.className = "bg-cat-word no-anim is-active";
      curEl.textContent = upper;
      nextEl.className = "bg-cat-word no-anim";
      nextEl.textContent = "";
      void curEl.offsetWidth;
      curEl.classList.remove("no-anim");
      nextEl.classList.remove("no-anim");
      return;
    }

    // Prepare incoming slot without animation on opposite side of scroll direction
    nextEl.className = "bg-cat-word no-anim " + (scrollDir >= 0 ? "enter-from-below" : "enter-from-above");
    nextEl.textContent = upper;
    void nextEl.offsetWidth; // Commit starting transform

    // Exit current slot & glide incoming slot straight to center simultaneously!
    curEl.className = "bg-cat-word " + (scrollDir >= 0 ? "exit-up" : "exit-down");
    nextEl.className = "bg-cat-word is-active";
    activeWordSlot = activeWordSlot === "A" ? "B" : "A";
  }

  function updateActiveStateAtomic(nodeIdx, immediate) {
    activeProdNodeIdx = nodeIdx;
    var node = nodes[nodeIdx];
    if (!node || !node.prod) return;

    for (var i = 0; i < nodes.length; i++) {
      if (nodes[i].type === "product") {
        nodes[i].el.classList.toggle("is-focus", i === nodeIdx);
      }
    }

    // Bottom pill updates INSTANTLY on exact same frame (zero stale product names!)
    dom.pillName.textContent = node.prod.name;
    dom.pillPrice.textContent = fmtPrice(node.prod.price);
    if (!immediate) {
      dom.activeProductPill.classList.remove("is-pop");
      void dom.activeProductPill.offsetWidth;
      dom.activeProductPill.classList.add("is-pop");
    }

    // Background category word + tint + top jump rail update INSTANTLY when category changes
    if (node.catId !== activeCatId || immediate) {
      activeCatId = node.catId;
      document.body.setAttribute("data-active-cat", node.catId);
      dom.catJumpRail.querySelectorAll(".cat-jump-btn").forEach(function (b) {
        b.classList.toggle("is-active", b.getAttribute("data-jump-cat") === node.catId);
      });
      swapBackgroundCategory(node.catLabel, immediate);
    }
  }

  /* ==================== 4. JUMP, TOUCH DRAG & WHEEL SCROLL ==================== */
  function jumpToPos(posVal) {
    targetPos = normalizePos(posVal);
    velocity = 0;
    pauseUntil = performance.now() + STEP1_TIMING.idleResumeMs;
  }

  var wasDragged = false;
  function attachControls() {
    var lastY = 0, lastT = 0, movedPx = 0;

    function onStart(y) {
      if (loaderActive) return;
      lastY = y;
      lastT = performance.now();
      movedPx = 0;
      wasDragged = false;
      dragging = true;
      targetPos = null;
      velocity = 0;
    }

    function onMove(y) {
      if (!dragging || loaderActive) return;
      var dy = y - lastY;
      movedPx += Math.abs(dy);
      if (movedPx > 8) wasDragged = true;
      var now = performance.now();
      var dt = Math.max(8, now - lastT) / 1000;
      var dNodes = -dy / (metrics.stepY * 0.96);
      scrollPos = normalizePos(scrollPos + dNodes);
      velocity = dNodes / dt;
      lastY = y;
      lastT = now;
      renderRibbon(null);
    }

    function onEnd() {
      if (!dragging) return;
      dragging = false;
      pauseUntil = performance.now() + STEP1_TIMING.idleResumeMs;
      setTimeout(function () { wasDragged = false; }, 90);
    }

    dom.ribbonViewport.addEventListener("touchstart", function (e) {
      if (!e.touches.length) return;
      if (e.target && e.target.closest && e.target.closest("#bottomBar, #catJumpRail, #skipBtn")) return;
      onStart(e.touches[0].clientY);
    }, { passive: true });
    dom.ribbonViewport.addEventListener("touchmove", function (e) {
      if (!dragging || !e.touches.length) return;
      if (e.cancelable) e.preventDefault();
      onMove(e.touches[0].clientY);
    }, { passive: false });
    dom.ribbonViewport.addEventListener("touchend", onEnd, { passive: true });
    dom.ribbonViewport.addEventListener("touchcancel", onEnd, { passive: true });

    dom.ribbonViewport.addEventListener("mousedown", function (e) {
      if (e.target && e.target.closest && e.target.closest("#bottomBar, #catJumpRail, #skipBtn")) return;
      onStart(e.clientY);
    });
    window.addEventListener("mousemove", function (e) {
      if (!dragging) return;
      onMove(e.clientY);
    });
    window.addEventListener("mouseup", onEnd);

    dom.ribbonViewport.addEventListener("wheel", function (e) {
      if (loaderActive) return;
      e.preventDefault();
      targetPos = null;
      var dNodes = (e.deltaY || 0) / (metrics.stepY * 2.2);
      scrollPos = normalizePos(scrollPos + dNodes);
      velocity = dNodes * 5.2;
      pauseUntil = performance.now() + STEP1_TIMING.idleResumeMs;
      renderRibbon(null);
    }, { passive: false });

    dom.catJumpRail.querySelectorAll(".cat-jump-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var cid = btn.getAttribute("data-jump-cat");
        if (catMeta[cid]) jumpToPos(catMeta[cid].firstProdPos);
      });
    });
  }

  /* ==================== 5. MAIN LOOP ==================== */
  function startMainLoop() {
    if (mainRafId) return;
    lastTs = performance.now();

    function tick(now) {
      var dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      if (riseActive) {
        var elapsed = now - riseStartTs;
        renderRibbon(elapsed);
        if (elapsed >= STEP1_TIMING.ribbonRiseMs + 480) {
          riseActive = false;
          renderRibbon(null);
        }
      } else if (!loaderActive && !dragging) {
        if (targetPos !== null) {
          var diff = wrapDelta(targetPos - scrollPos, totalSpan);
          if (Math.abs(diff) < 0.004) {
            scrollPos = normalizePos(targetPos);
            targetPos = null;
          } else {
            scrollPos = normalizePos(scrollPos + diff * Math.min(1, dt * 7.2));
          }
          renderRibbon(null);
        } else if (Math.abs(velocity) > 0.025) {
          scrollPos = normalizePos(scrollPos + velocity * dt);
          velocity *= Math.pow(0.055, dt);
          renderRibbon(null);
        } else if (STEP1_TIMING.autoDrift && now > pauseUntil) {
          velocity = 0;
          scrollPos = normalizePos(scrollPos + STEP1_TIMING.autoDriftItemsPerSec * dt);
          renderRibbon(null);
        }
      }

      mainRafId = requestAnimationFrame(tick);
    }

    mainRafId = requestAnimationFrame(tick);
  }

  /* ==================== 6. POLISHED LOADER -> PORTAL -> HEAD-START GLIDE -> RISE ==================== */
  function finishImmediately() {
    clearTimers();
    loaderActive = false;
    riseActive = false;
    document.body.classList.remove("is-loading", "is-rising");
    document.body.classList.add("is-header-ready", "is-landed");
    dom.loaderOverlay.classList.add("is-done");
    dom.loaderOverlay.style.display = "none";
    dom.emblemWrap.style.transition = "";
    dom.emblemWrap.style.transform = "";
    dom.progressFill.style.transform = "scaleX(1)";
    renderRibbon(null);
    startMainLoop();
  }

  function runSequence(isReplay) {
    clearTimers();
    loaderActive = true;
    riseActive = false;
    dragging = false;
    targetPos = null;
    velocity = 0;
    scrollPos = (catMeta.men && catMeta.men.firstProdPos) || 1.28;
    prevScrollPos = scrollPos;
    scrollDir = 1;
    activeProdNodeIdx = -1;
    activeCatId = "";

    document.body.classList.add("is-loading");
    document.body.classList.remove("is-rising", "is-header-ready", "is-landed");

    renderRibbon(0);
    startMainLoop();

    dom.loaderOverlay.style.display = "flex";
    dom.loaderOverlay.classList.remove("is-ready", "is-full", "is-clearing", "is-revealing", "is-done");
    dom.emblemWrap.style.transition = "none";
    dom.emblemWrap.style.transform = "translate3d(0,0,0) scale(1)";
    dom.counterText.textContent = "000%";
    dom.progressFill.style.transform = "scaleX(0)";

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
          holdAndShine();
        }
      }
      counterRafId = requestAnimationFrame(tickCounter);
    }, settle));

    function holdAndShine() {
      dom.loaderOverlay.classList.add("is-full");
      timers.push(setTimeout(function () {
        dom.loaderOverlay.classList.add("is-clearing");
        timers.push(setTimeout(launchPortalAndHeadStartGlide, STEP1_TIMING.textFadeMs));
      }, STEP1_TIMING.fullHoldShineMs));
    }

    function launchPortalAndHeadStartGlide() {
      document.body.classList.remove("is-loading");
      dom.loaderOverlay.classList.add("is-revealing");

      // 1) Emblem starts gliding straight up over empty parchment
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

      // 2) After 300ms head start, fade in background category word + edge fades & rise cards!
      timers.push(setTimeout(function () {
        document.body.classList.add("is-rising");
        riseActive = true;
        riseStartTs = performance.now();
      }, STEP1_TIMING.ribbonDelayAfterGlideMs));

      // 3) Dock header lockup & reveal jump rail + bottom pill cleanly
      timers.push(setTimeout(function () {
        document.body.classList.remove("is-rising");
        document.body.classList.add("is-header-ready", "is-landed");
        dom.loaderOverlay.classList.add("is-done");
        loaderActive = false;

        timers.push(setTimeout(function () {
          dom.loaderOverlay.style.display = "none";
          dom.emblemWrap.style.transition = "";
          dom.emblemWrap.style.transform = "";
        }, 280));
      }, STEP1_TIMING.logoGlideMs - 25));
    }
  }

  function init() {
    [
      "siteHeader", "headerLogoImg", "headerWordmark", "catJumpRail",
      "ribbonViewport", "paperTintLayer", "bgCategoryStage", "bgWordA", "bgWordB", "ribbonLayer",
      "bottomBar", "activeProductPill", "pillName", "pillPrice", "replayBtn",
      "loaderOverlay", "loaderWash", "loaderPortalOuter", "loaderPortalInner", "skipBtn",
      "loaderCenter", "emblemWrap", "progressFill", "counterText"
    ].forEach(function (id) { dom[id] = $(id); });

    buildRibbon();
    attachControls();

    dom.skipBtn.addEventListener("click", finishImmediately);
    dom.replayBtn.addEventListener("click", function () { runSequence(true); });

    window.addEventListener("resize", function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        calcMetrics();
        if (!riseActive && !loaderActive) renderRibbon(null);
      }, 120);
    });

    runSequence(false);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
