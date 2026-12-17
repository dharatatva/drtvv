/**
 * Dharatatva — Step 1 v2 Controller
 * Polished Preloader (zero emblem/card collision + double brass portal zoom)
 * + Single Continuous Helical Curved Ribbon ("rassi ki patti"):
 *   MEN -> WOMEN -> KIDS -> HEALTH (30 products + 4 woven brass divider plaques)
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
    ribbonDelayAfterGlideMs: 300, // Emblem ko head-start taaki kisi card se na takraye!
    ribbonRiseMs: 1350,           // Niche se coiled S-curve ribbon upar aane ka duration
    autoDrift: true,              // True = halka continuous vertical rope glide
    autoDriftItemsPerSec: 0.16,   // Calm pace (~6.2 sec per card)
    idleResumeMs: 2600            // Drag/wheel ke baad kitni der mein drift resume ho
  };

  var CATS = window.DT_CATEGORIES || [];
  var PRODUCTS = window.DT_PRODUCTS || [];

  var $ = function (id) { return document.getElementById(id); };
  var dom = {};

  var nodes = [];          // 34 sequential nodes: [DIVIDER MEN] + 8 Men + [DIVIDER WOMEN] + ...
  var catMeta = {};        // { men: { count, startIdx, firstProdIdx }, ... }
  var totalCount = 0;

  // Ribbon scroll state (continuous floating node index)
  var scrollPos = 1;       // Starts on index 1 (Neem & Vetiver Face Wash, Men divider right above at d=-1!)
  var targetPos = null;    // Smooth category jump / card tap target
  var velocity = 0;        // Nodes per second inertia
  var dragging = false;
  var pauseUntil = 0;

  // Layout metrics (responsive 360px - 480px)
  var metrics = { shellW: 390, vh: 844, cardW: 126, cardH: 168, ampX: 134, stepY: 116, angleStep: 0.96 };

  // Animation handles
  var timers = [];
  var counterRafId = null;
  var mainRafId = null;
  var lastTs = 0;
  var loaderActive = false;
  var riseActive = false;
  var riseStartTs = 0;
  var activeProdNodeIdx = -1;
  var activeCatId = "";
  var activeCatLocal = -1;
  var catSwapTimer = null;
  var pillSwapTimer = null;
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

  function wrapDelta(raw, count) {
    var d = raw % count;
    if (d > count / 2) d -= count;
    if (d < -count / 2) d += count;
    return d;
  }

  function normalizePos(val) {
    if (!totalCount) return 0;
    return ((val % totalCount) + totalCount) % totalCount;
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

  /* ==================== 1. BUILD ONE CONTINUOUS RIBBON (MEN -> WOMEN -> KIDS -> HEALTH) ==================== */
  function buildRibbon() {
    dom.ribbonLayer.innerHTML = "";
    nodes = [];
    catMeta = {};

    CATS.forEach(function (cat) {
      var items = PRODUCTS.filter(function (p) { return p.category === cat.id; });
      if (!items.length) return;

      var divIdx = nodes.length;
      var divEl = document.createElement("button");
      divEl.type = "button";
      divEl.className = "ribbon-divider";
      divEl.setAttribute("aria-label", cat.label + " collection start");
      divEl.innerHTML =
        '<span class="divider-word">' + cat.label.toUpperCase() + '</span>' +
        '<span class="divider-meta">' + items.length + ' items ↓</span>';

      var divNode = {
        idx: divIdx,
        type: "divider",
        catId: cat.id,
        catLabel: cat.label,
        catCount: items.length,
        el: divEl,
        lastVis: "",
        lastOpac: "",
        lastZ: ""
      };
      divEl.addEventListener("click", function () {
        if (wasDragged) return;
        jumpToIndex(divIdx + 1);
      });
      dom.ribbonLayer.appendChild(divEl);
      nodes.push(divNode);

      catMeta[cat.id] = {
        label: cat.label,
        count: items.length,
        dividerIdx: divIdx,
        firstProdIdx: nodes.length
      };

      items.forEach(function (prod, localI) {
        var nIdx = nodes.length;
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
          jumpToIndex(nIdx);
        });

        dom.ribbonLayer.appendChild(cardEl);
        nodes.push({
          idx: nIdx,
          type: "product",
          catId: cat.id,
          catLabel: cat.label,
          localNum: localI + 1,
          catCount: items.length,
          prod: prod,
          el: cardEl,
          lastVis: "",
          lastOpac: "",
          lastZ: ""
        });
      });
    });

    totalCount = nodes.length;
    scrollPos = 1; // Land directly on Men's first product (Neem & Vetiver) with MEN plaque just above!
    calcMetrics();
  }

  /* ==================== 2. HELICAL CURVE MATH + BRAIDED SVG ROPE THREAD ==================== */
  function helixCoords(d) {
    var theta = d * metrics.angleStep;
    var sinT = Math.sin(theta);
    var cosT = Math.cos(theta);
    var x = sinT * metrics.ampX;
    var y = d * metrics.stepY;
    var depth01 = (cosT + 1) * 0.5; // 0 = far behind, 1 = close in front
    var scale = 0.72 + 0.30 * depth01;
    var slope = (metrics.ampX * metrics.angleStep * cosT) / metrics.stepY;
    var rotZ = Math.max(-11, Math.min(11, -Math.atan(slope) * 57.2958 * 0.22));
    var rotY = -sinT * 28;
    var opac = 0.36 + 0.64 * depth01;
    var zIdx = Math.round(60 + cosT * 120); // Back ~0..60, Front ~60..180 (center spotlight stays crisp at 260!)
    return { x: x, y: y, scale: scale, rotY: rotY, rotZ: rotZ, opac: opac, zIdx: zIdx, depth01: depth01 };
  }

  function renderRopeSvg(riseFactor) {
    if (!dom.ropePathCore || !dom.ropePathGlow) return;
    var cx = metrics.shellW * 0.5;
    var cy = metrics.vh * 0.5;
    var dMin = -4.8;
    var dMax = 4.8;
    var step = 0.18;
    var pts = [];

    for (var rel = dMin; rel <= dMax + 0.01; rel += step) {
      // Shift curve parameter by scrollPos fraction so rope visually travels smoothly with cards!
      var worldD = rel;
      var h = helixCoords(worldD);
      var riseOff = (1 - riseFactor) * (metrics.vh * 0.92);
      var px = cx + h.x * (0.72 + 0.28 * riseFactor);
      var py = cy + h.y + riseOff;
      pts.push(px.toFixed(1) + "," + py.toFixed(1));
    }

    var dStr = "M " + pts.join(" L ");
    dom.ropePathGlow.setAttribute("d", dStr);
    dom.ropePathCore.setAttribute("d", dStr);
    // Scroll the dash pattern right along the thread as user scrolls the ribbon!
    var dashOff = scrollPos * (metrics.stepY * 0.55);
    dom.ropePathCore.style.strokeDashoffset = dashOff.toFixed(1);
  }

  function renderRibbon(riseElapsed) {
    var vh = metrics.vh;
    var bestProdIdx = -1;
    var bestProdDist = 999;

    var globalRiseP = (typeof riseElapsed === "number")
      ? Math.max(0, Math.min(1, riseElapsed / STEP1_TIMING.ribbonRiseMs))
      : 1;
    var ropeEase = easeOutQuint(globalRiseP);

    renderRopeSvg(ropeEase);

    for (var i = 0; i < totalCount; i++) {
      var n = nodes[i];
      var d = wrapDelta(i - scrollPos, totalCount);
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
      if (absD > 3.6) {
        cardOp *= Math.max(0, 1 - (absD - 3.6) / 1.0);
      }

      // Organic snake-coil bottom-to-top rise when reveal starts (garcy.studio 00:00 -> 00:02!)
      if (typeof riseElapsed === "number") {
        // Items lower down trail slightly behind items entering first
        var stagger = Math.max(0, (d + 3.2) * 58);
        var localP = Math.max(0, Math.min(1, (riseElapsed - stagger) / STEP1_TIMING.ribbonRiseMs));
        var ep = easeOutQuint(localP);
        var inv = 1 - ep;
        cardY += inv * (vh * 0.96);
        cardX = cardX * (0.52 + 0.48 * ep) + Math.sin(inv * Math.PI) * (d % 2 === 0 ? 18 : -18);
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
      updateSpotlightAndPill(bestProdIdx, typeof riseElapsed === "number" && riseElapsed === 0);
    }
  }

  function updateSpotlightAndPill(nodeIdx, immediate) {
    activeProdNodeIdx = nodeIdx;
    var node = nodes[nodeIdx];
    if (!node || !node.prod) return;

    nodes.forEach(function (n, idx) {
      if (n.type === "product") n.el.classList.toggle("is-focus", idx === nodeIdx);
    });

    // Update bottom active product pill smoothly
    if (immediate) {
      dom.pillName.textContent = node.prod.name;
      dom.pillPrice.textContent = fmtPrice(node.prod.price);
    } else {
      clearTimeout(pillSwapTimer);
      dom.activeProductPill.classList.add("is-swapping");
      pillSwapTimer = setTimeout(function () {
        dom.pillName.textContent = node.prod.name;
        dom.pillPrice.textContent = fmtPrice(node.prod.price);
        dom.activeProductPill.classList.remove("is-swapping");
      }, 95);
    }

    // Update center category spotlight + jump rail + ambient paper tint
    var catChanged = node.catId !== activeCatId;
    var countText = node.localNum + " / " + node.catCount;

    if (catChanged || immediate) {
      activeCatId = node.catId;
      activeCatLocal = node.localNum;
      document.body.setAttribute("data-active-cat", node.catId);
      dom.catJumpRail.querySelectorAll(".cat-jump-btn").forEach(function (b) {
        b.classList.toggle("is-active", b.getAttribute("data-jump-cat") === node.catId);
      });

      if (immediate) {
        dom.spotlightTitle.textContent = node.catLabel.toUpperCase();
        dom.spotlightCount.textContent = countText;
      } else {
        clearTimeout(catSwapTimer);
        dom.centerSpotlight.classList.add("is-swapping");
        catSwapTimer = setTimeout(function () {
          dom.spotlightTitle.textContent = node.catLabel.toUpperCase();
          dom.spotlightCount.textContent = countText;
          dom.centerSpotlight.classList.remove("is-swapping");
        }, 120);
      }
    } else if (node.localNum !== activeCatLocal) {
      activeCatLocal = node.localNum;
      dom.spotlightCount.textContent = countText;
    }
  }

  /* ==================== 3. JUMP, TOUCH DRAG & WHEEL SCROLL ==================== */
  function jumpToIndex(idx) {
    targetPos = normalizePos(idx);
    velocity = 0;
    pauseUntil = performance.now() + STEP1_TIMING.idleResumeMs;
  }

  var wasDragged = false;
  function attachControls() {
    var startY = 0, lastY = 0, lastT = 0, movedPx = 0;

    function onStart(y) {
      if (loaderActive) return;
      startY = lastY = y;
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

    // Desktop trackpad / mouse wheel smooth scrolling along the rope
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

    // Category quick-jump strip
    dom.catJumpRail.querySelectorAll(".cat-jump-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var cid = btn.getAttribute("data-jump-cat");
        if (catMeta[cid]) jumpToIndex(catMeta[cid].firstProdIdx);
      });
    });
  }

  /* ==================== 4. MAIN ANIMATION LOOP ==================== */
  function startMainLoop() {
    if (mainRafId) return;
    lastTs = performance.now();

    function tick(now) {
      var dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      if (riseActive) {
        var elapsed = now - riseStartTs;
        renderRibbon(elapsed);
        var doneMs = STEP1_TIMING.ribbonRiseMs + 480;
        if (elapsed >= doneMs) {
          riseActive = false;
          renderRibbon(null);
        }
      } else if (!loaderActive && !dragging) {
        if (targetPos !== null) {
          var diff = wrapDelta(targetPos - scrollPos, totalCount);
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

  /* ==================== 5. POLISHED PRELOADER -> HEAD-START GLIDE -> RIBBON COIL ==================== */
  function finishImmediately() {
    clearTimers();
    loaderActive = false;
    riseActive = false;
    document.body.classList.remove("is-loading");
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
    scrollPos = 1; // Always open cleanly at Men #1
    activeProdNodeIdx = -1;

    document.body.classList.add("is-loading");
    document.body.classList.remove("is-header-ready", "is-landed");

    // Park ribbon completely below screen
    renderRibbon(0);
    startMainLoop();

    // Reset loader overlay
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

      // 1) Start emblem gliding UP IMMEDIATELY over empty parchment (zero card collision!)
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

      // 2) Give emblem a 300ms head-start BEFORE coiling the continuous ribbon upward!
      timers.push(setTimeout(function () {
        riseActive = true;
        riseStartTs = performance.now();
      }, STEP1_TIMING.ribbonDelayAfterGlideMs));

      // 3) Dock header lockup 1:1 & reveal center spotlight + jump rail + bottom pill
      timers.push(setTimeout(function () {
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
      "ribbonViewport", "paperTintLayer", "ribbonRopeSvg", "ropePathGlow", "ropePathCore", "ribbonLayer",
      "centerSpotlight", "spotlightTitle", "spotlightCount",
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
