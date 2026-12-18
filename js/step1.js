/**
 * Dharatatva — Step 1 v6 Controller
 * - Full-bleed mobile viewport (zero side bars) + equal 8px edge gap everywhere
 * - Pill-free & background-free Bottom Controls (bare Grid/List icons, bare Category + arrow, bare Sound)
 * - Auto-play ambient sound on load + instant first-touch unlock
 * - Top-Left Corner-Morph Menu + Top-Right Corner-Morph User Drawer (identical expand/pull-back!)
 * - Full-Page Card-Morph Product Detail Drawer (equal 8px on all 4 sides, morphs from tapped card!)
 * - Instagram-Story style List View: auto video/reel play after 1.3s pause, live top progress bar,
 *   tap center round circle to pause/freeze bar & restore product front image, tap again to resume!
 */
(function () {
  "use strict";

  var TIMING = {
    splashSettleMs: 180,
    counterMs: 1800,
    fullHoldShineMs: 420,
    textFadeMs: 220,
    logoGlideMs: 960,
    ribbonDelayAfterGlideMs: 280,
    ribbonRiseMs: 1450,
    chromeRevealAfterRiseMs: 120,
    autoDrift: true,
    autoDriftItemsPerSec: 0.14,
    idleResumeMs: 2600,
    listVideoDelayMs: 1300,       // Pause on a List View photo -> auto-play video/reel after 1.3s
    listReelDurationMs: 9000      // 9s smooth 3-scene cinematic botanical reel (when videoUrl is empty)
  };

  var LABELS = {
    en: {
      menuStory: "Our Story",
      menuTrack: "Track Order",
      menuFaq: "FAQ",
      menuSupport: "WhatsApp Support",
      menuReplay: "Replay Intro",
      cartTitle: "Your Bag",
      subtotal: "Subtotal",
      clearBag: "Clear",
      checkout: "Checkout",
      all: "All",
      categories: { men: "Men", women: "Women", kids: "Kids", health: "Health" }
    },
    hi: {
      menuStory: "Hamari Kahani",
      menuTrack: "Order Track Karein",
      menuFaq: "Sawaal-Jawaab",
      menuSupport: "WhatsApp Madad",
      menuReplay: "Intro Dobara Dekhein",
      cartTitle: "Aapka Bag",
      subtotal: "Kul Rashi",
      clearBag: "Khaali Karein",
      checkout: "Order Karein",
      all: "Sabhi",
      categories: { men: "Men", women: "Women", kids: "Kids", health: "Health" }
    }
  };

  var STORY_PARAGRAPHS = [
    "Dharatatva began with a quiet belief: everyday care should come straight from whole roots, barks, leaves, and cold-pressed seed oils — never synthetic fillers or harsh foaming agents.",
    "Every Men, Women, Kids, and Health formulation is steeped, filtered, and prepared in small seasonal batches using traditional Ayurvedic wisdom alongside modern hygiene standards.",
    "Our dark granular churnas preserve volatile herbal aroma longer than fine powders, while our cleansers, oils, and moisturizers simplify daily rituals into honest, all-in-one care."
  ];

  var GLOBAL_FAQS = [
    { q: "Are all products free from synthetic preservatives?", a: "Yes — all formulations use pure botanical extracts, plant oils, and low-moisture granular formats with zero parabens or sulphates." },
    { q: "How long does delivery take across India?", a: "Orders usually dispatch within 1–2 working days and arrive in 3–6 working days across India." },
    { q: "What is the shelf life of herbal churnas and oils?", a: "Unopened bottles and granular jars stay fresh for 12–18 months when stored in a cool, dry place." }
  ];

  var CATS = window.DT_CATEGORIES || [];
  var PRODUCTS = window.DT_PRODUCTS || [];

  var $ = function (id) { return document.getElementById(id); };
  var dom = {};

  var state = {
    lang: "en",
    view: "grid",
    listCategory: "all",
    listIndex: 0,
    menuOpen: false,
    menuClosing: false,
    userOpen: false,
    userClosing: false,
    pdpOpen: false,
    pdpClosing: false,
    pdpProduct: null,
    pdpVariantIdx: 0,
    pdpQty: 1,
    pdpOriginRect: null,
    catPopupOpen: false,
    cartOpen: false,
    infoOpen: false,
    cart: loadCart(),
    userPhone: loadUserPhone()
  };

  // List View Instagram-story reel / video state
  var reelState = {
    status: "idle",         // "idle" (showing front photo) | "playing" | "paused"
    mode: "reel",           // "video" (real MP4) | "reel" (cinematic multi-scene gallery)
    progress: 0,            // 0 .. 1 (persists exact position when paused!)
    delayTimer: null,
    activeSceneIdx: -1,
    usingSlotA: true,
    scenes: []
  };

  var nodes = [];
  var catMeta = {};
  var totalCount = 0;

  var scrollPos = 0;
  var prevScrollPos = 0;
  var scrollDir = 1;
  var targetPos = null;
  var velocity = 0;
  var dragging = false;
  var wasDragged = false;
  var pauseUntil = 0;

  var activeWordSlot = "A";
  var activeProdIdx = -1;
  var activeCatId = "";

  var metrics = {
    shellW: 390,
    vh: 844,
    yLogo: 24,
    cardW: 119,
    cardH: 159,
    ampX: 126,
    stepY: 176,
    omega: 2.28 * Math.PI
  };

  var timers = [];
  var menuCloseTimers = [];
  var userCloseTimers = [];
  var pdpCloseTimers = [];
  var counterRafId = null;
  var mainRafId = null;
  var lastTs = 0;
  var loaderActive = false;
  var riseActive = false;
  var riseStartTs = 0;
  var menuOpenedAt = 0;
  var userOpenedAt = 0;
  var pdpOpenedAt = 0;
  var toastTimer = null;
  var resizeTimer = null;

  function t(key) {
    var d = LABELS[state.lang] || LABELS.en;
    return d[key] !== undefined ? d[key] : (LABELS.en[key] || key);
  }

  function catLabel(cid) {
    if (cid === "all") return t("all");
    var d = LABELS[state.lang] || LABELS.en;
    return (d.categories && d.categories[cid]) || cid;
  }

  function fmtPrice(val) {
    return "₹" + Number(val || 0).toLocaleString("en-IN");
  }

  function loadCart() {
    try {
      var raw = localStorage.getItem("dt_v6_cart");
      var parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) { return []; }
  }

  function saveCart() {
    try { localStorage.setItem("dt_v6_cart", JSON.stringify(state.cart)); } catch (e) {}
    updateCartBadge();
  }

  function loadUserPhone() {
    try { return localStorage.getItem("dt_v6_phone") || ""; } catch (e) { return ""; }
  }

  function showToast(msg) {
    if (!dom.dtToast) return;
    dom.dtToast.textContent = msg;
    dom.dtToast.classList.add("is-show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      dom.dtToast.classList.remove("is-show");
    }, 2000);
  }

  function clearTimers() {
    timers.forEach(function (id) { clearTimeout(id); });
    timers = [];
    if (counterRafId) { cancelAnimationFrame(counterRafId); counterRafId = null; }
  }
  function clearListTimers(arr) { arr.forEach(function (id) { clearTimeout(id); }); arr.length = 0; }

  function gentleCounterEase(p) {
    var cubic = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
    return p * 0.55 + cubic * 0.45;
  }

  function easeOutQuint(p) { return 1 - Math.pow(1 - p, 5); }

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
    var sw = Math.max(320, (rect && rect.width) || window.innerWidth || 390);
    var vh = (rect && rect.height) || window.innerHeight || 844;
    var cw = Math.round(Math.min(138, Math.max(108, sw * 0.305)));
    var ch = Math.round(cw * 1.333);

    var yLogo = 22;
    if (dom.headerLogoImg && rect) {
      var lRect = dom.headerLogoImg.getBoundingClientRect();
      if (lRect.height > 0) yLogo = (lRect.top - rect.top) + lRect.height * 0.5;
    }

    metrics.shellW = sw;
    metrics.vh = vh;
    metrics.yLogo = yLogo;
    metrics.cardW = cw;
    metrics.cardH = ch;
    metrics.ampX = Math.min(156, sw * 0.325);
    metrics.stepY = Math.max(ch * 1.12, vh * 0.195);
    metrics.omega = 2.28 * Math.PI;

    nodes.forEach(function (n) {
      n.el.style.width = cw + "px";
      n.el.style.height = ch + "px";
      n.el.style.marginLeft = (-cw / 2) + "px";
      n.el.style.marginTop = (-ch / 2) + "px";
    });

    if (dom.cornerMenuAnchor && dom.cornerMenuInner) {
      var aw = dom.cornerMenuAnchor.getBoundingClientRect().width || (sw - 16);
      dom.cornerMenuInner.style.width = Math.round(aw) + "px";
    }
    if (dom.userMenuAnchor && dom.userMenuInner) {
      var uw = dom.userMenuAnchor.getBoundingClientRect().width || (sw - 16);
      dom.userMenuInner.style.width = Math.round(uw) + "px";
    }
  }

  /* ==================== 1. BUILD PURE 30-PRODUCT CONTINUOUS CURVED RIBBON ==================== */
  function buildRibbon() {
    dom.ribbonLayer.innerHTML = "";
    nodes = [];
    catMeta = {};

    CATS.forEach(function (cat) {
      var items = PRODUCTS.filter(function (p) { return p.category === cat.id; });
      if (!items.length) return;

      catMeta[cat.id] = {
        id: cat.id,
        label: cat.label,
        subtitle: cat.subtitle,
        thumb: cat.thumb,
        firstIdx: nodes.length
      };

      items.forEach(function (prod) {
        var idx = nodes.length;
        var cardEl = document.createElement("button");
        cardEl.type = "button";
        cardEl.className = "ribbon-card";
        cardEl.setAttribute("aria-label", prod.name);
        var img = document.createElement("img");
        img.src = prod.image;
        img.alt = prod.name;
        img.loading = idx < 10 ? "eager" : "lazy";
        cardEl.appendChild(img);

        // Tap ANY card -> opens Full-Page Product Detail Drawer morphing straight out of that card!
        cardEl.addEventListener("click", function () {
          if (wasDragged) return;
          openProductDrawer(prod, cardEl.getBoundingClientRect());
        });

        dom.ribbonLayer.appendChild(cardEl);
        nodes.push({
          idx: idx,
          catId: cat.id,
          catLabel: cat.label,
          prod: prod,
          el: cardEl,
          lastVis: "",
          lastOpac: "",
          lastZ: ""
        });
      });
    });

    totalCount = nodes.length;
    scrollPos = 0;
    prevScrollPos = 0;
    calcMetrics();
  }

  /* ==================== 2. ANCHORED CURVE MATH (TOP -> LOGO CENTER · BOTTOM -> LEFT!) ==================== */
  function curveAtY(absY) {
    var spanH = Math.max(200, metrics.vh - metrics.yLogo);
    var u = (absY - metrics.yLogo) / spanH;
    var theta = u * metrics.omega;
    var sinT = Math.sin(theta);
    var cosT = Math.cos(theta);

    var x = -sinT * metrics.ampX;
    var cosFront = -cosT;
    var depth01 = (cosFront + 1) * 0.5;
    var scale = 0.78 + 0.24 * depth01;
    var slope = -metrics.ampX * (metrics.omega / spanH) * cosT;
    var rotZ = Math.max(-10, Math.min(10, -Math.atan(slope) * 57.2958 * 0.22));
    var rotY = (x / Math.max(1, metrics.ampX)) * -24;
    var opac = 0.48 + 0.52 * depth01;
    var zIdx = Math.round(60 + cosFront * 90);
    return { x: x, yOffset: absY - metrics.vh * 0.5, u: u, scale: scale, rotY: rotY, rotZ: rotZ, opac: opac, zIdx: zIdx };
  }

  function renderRopeSvg(riseFactor) {
    if (!dom.ropePathCore || !dom.ropePathGlow) return;
    var cx = metrics.shellW * 0.5;
    var yStart = metrics.yLogo;
    var yEnd = metrics.vh + 40;
    var steps = 54;
    var pts = [];
    var riseShift = (1 - riseFactor) * (metrics.vh * 0.90);

    for (var s = 0; s <= steps; s++) {
      var absY = yStart + (s / steps) * (yEnd - yStart);
      var pt = curveAtY(absY);
      var px = cx + pt.x * (0.76 + 0.24 * riseFactor);
      var py = absY + riseShift;
      pts.push(px.toFixed(1) + "," + py.toFixed(1));
    }

    var dStr = "M " + pts.join(" L ");
    dom.ropePathGlow.setAttribute("d", dStr);
    dom.ropePathCore.setAttribute("d", dStr);
    dom.ropePathCore.style.strokeDashoffset = (scrollPos * metrics.stepY * 0.52).toFixed(1);
  }

  function renderRibbon(riseElapsed) {
    var vh = metrics.vh;
    var cy = vh * 0.5;
    var bestIdx = -1;
    var bestDist = 999;

    var stepDelta = wrapDelta(scrollPos - prevScrollPos, totalCount);
    if (Math.abs(stepDelta) > 0.0005) scrollDir = stepDelta >= 0 ? 1 : -1;
    prevScrollPos = scrollPos;

    var globalRiseP = (typeof riseElapsed === "number")
      ? Math.max(0, Math.min(1, riseElapsed / TIMING.ribbonRiseMs))
      : 1;
    renderRopeSvg(easeOutQuint(globalRiseP));

    if (dom.bgCategoryStage) {
      var bgParallaxY = (Math.sin(scrollPos * 0.7) * 7).toFixed(1);
      dom.bgCategoryStage.style.transform = "translate3d(0," + bgParallaxY + "px,0)";
    }

    for (var i = 0; i < totalCount; i++) {
      var n = nodes[i];
      var d = wrapDelta(i - scrollPos, totalCount);
      var absD = Math.abs(d);

      if (absD > 3.55) {
        if (n.lastVis !== "hidden") { n.el.style.visibility = "hidden"; n.lastVis = "hidden"; }
        if (n.lastOpac !== "0") { n.el.style.opacity = "0"; n.lastOpac = "0"; }
        continue;
      }

      if (absD < bestDist) { bestDist = absD; bestIdx = i; }

      var absY = cy + d * metrics.stepY;
      var pt = curveAtY(absY);
      var cardX = pt.x;
      var cardY = pt.yOffset;
      var cardRotY = pt.rotY;
      var cardRotZ = pt.rotZ;
      var cardScale = pt.scale;
      var cardOp = pt.opac;

      if (pt.u < 0.14) {
        var topFade = Math.max(0, (pt.u - 0.01) / 0.13);
        cardOp *= topFade;
        cardScale *= (0.76 + 0.24 * topFade);
      }
      if (pt.u > 0.96) {
        cardOp *= Math.max(0, 1 - (pt.u - 0.96) / 0.22);
      }

      if (typeof riseElapsed === "number") {
        var stagger = Math.max(0, (d + 2.6) * 65);
        var localP = Math.max(0, Math.min(1, (riseElapsed - stagger) / TIMING.ribbonRiseMs));
        var ep = easeOutQuint(localP);
        var inv = 1 - ep;
        cardY += inv * (vh * 0.96);
        cardX = cardX * (0.58 + 0.42 * ep) - inv * 24;
        cardRotZ += inv * (d >= 0 ? 12 : -10);
        cardScale *= (0.82 + 0.18 * ep);
        cardOp *= Math.min(1, localP * 2.2);
      }

      var opStr = cardOp.toFixed(2);
      var zStr = String(pt.zIdx);
      if (n.lastVis !== "visible") { n.el.style.visibility = "visible"; n.lastVis = "visible"; }
      if (n.lastOpac !== opStr) { n.el.style.opacity = opStr; n.lastOpac = opStr; }
      if (n.lastZ !== zStr) { n.el.style.zIndex = zStr; n.lastZ = zStr; }

      n.el.style.transform =
        "translate3d(" + cardX.toFixed(1) + "px," + cardY.toFixed(1) + "px,0) " +
        "perspective(920px) rotateY(" + cardRotY.toFixed(1) + "deg) " +
        "rotateZ(" + cardRotZ.toFixed(1) + "deg) " +
        "scale(" + cardScale.toFixed(3) + ")";
    }

    if (bestIdx !== -1 && bestIdx !== activeProdIdx) {
      syncActiveProductAtomic(bestIdx, typeof riseElapsed === "number" && riseElapsed === 0);
    }
  }

  /* ==================== 3. ATOMIC ZERO-LAG SYNC ==================== */
  function swapBackgroundCategory(labelText, immediate) {
    var curEl = activeWordSlot === "A" ? dom.bgWordA : dom.bgWordB;
    var nextEl = activeWordSlot === "A" ? dom.bgWordB : dom.bgWordA;
    var upper = labelText.toUpperCase();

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

    nextEl.className = "bg-cat-word no-anim " + (scrollDir >= 0 ? "enter-from-below" : "enter-from-above");
    nextEl.textContent = upper;
    void nextEl.offsetWidth;

    curEl.className = "bg-cat-word " + (scrollDir >= 0 ? "exit-up" : "exit-down");
    nextEl.className = "bg-cat-word is-active";
    activeWordSlot = activeWordSlot === "A" ? "B" : "A";
  }

  function syncActiveProductAtomic(idx, immediate) {
    activeProdIdx = idx;
    var node = nodes[idx];
    if (!node) return;

    for (var i = 0; i < totalCount; i++) {
      nodes[i].el.classList.toggle("is-focus", i === idx);
    }

    dom.gridProdTitle.textContent = node.prod.name;
    dom.gridProdPrice.textContent = fmtPrice(node.prod.price);
    dom.gridProdMrp.textContent = fmtPrice(node.prod.mrp);
    if (!immediate) {
      dom.gridProductCaption.classList.remove("is-pop");
      void dom.gridProductCaption.offsetWidth;
      dom.gridProductCaption.classList.add("is-pop");
    }

    if (node.catId !== activeCatId || immediate) {
      activeCatId = node.catId;
      document.body.setAttribute("data-active-cat", node.catId);
      if (state.view === "grid") {
        dom.catPillLabel.textContent = catLabel(node.catId);
        renderCatPopup();
      }
      swapBackgroundCategory(catLabel(node.catId), immediate);
    }
  }

  function jumpToIndex(idx) {
    targetPos = normalizePos(idx);
    velocity = 0;
    pauseUntil = performance.now() + TIMING.idleResumeMs;
  }

  /* ==================== 4. LIST VIEW — INSTAGRAM STORY / REEL PLAYBACK ENGINE ==================== */
  function stopListMediaCompletely() {
    clearTimeout(reelState.delayTimer);
    reelState.delayTimer = null;
    reelState.status = "idle";
    reelState.progress = 0;
    reelState.activeSceneIdx = -1;
    dom.listStoryFill.style.transform = "scaleX(0)";
    dom.listReelLayer.classList.remove("is-active");
    dom.listReelImgA.classList.remove("is-visible");
    dom.listReelImgB.classList.remove("is-visible");
    if (dom.listHeroVideo) {
      try { dom.listHeroVideo.pause(); } catch (e) {}
      dom.listHeroVideo.hidden = true;
    }
    dom.listHeroImg.style.opacity = "1";
    syncActiveCircleBadge();
  }

  function scheduleListVideoAutoPlay(prod) {
    stopListMediaCompletely();
    if (!prod || state.view !== "list") return;

    reelState.scenes = (prod.gallery && prod.gallery.length) ? prod.gallery.slice() : [prod.image];
    reelState.mode = prod.videoUrl ? "video" : "reel";
    if (prod.videoUrl && dom.listHeroVideo) {
      dom.listHeroVideo.src = prod.videoUrl;
      dom.listHeroVideo.currentTime = 0;
    }

    // Wait 1.3s while user pauses on product front image -> then auto-start video/reel!
    reelState.delayTimer = setTimeout(function () {
      if (state.view !== "list" || anyOverlayOpen()) return;
      startOrResumeListMedia();
    }, TIMING.listVideoDelayMs);
  }

  function startOrResumeListMedia() {
    if (state.view !== "list") return;
    clearTimeout(reelState.delayTimer);
    reelState.delayTimer = null;
    reelState.status = "playing";

    if (reelState.mode === "video" && dom.listHeroVideo) {
      dom.listHeroVideo.hidden = false;
      dom.listHeroVideo.play().catch(function () {});
    } else {
      dom.listReelLayer.classList.add("is-active");
      updateReelVisuals(reelState.progress, true);
    }
    syncActiveCircleBadge();
  }

  function pauseListMediaToFrontImage() {
    clearTimeout(reelState.delayTimer);
    reelState.delayTimer = null;
    reelState.status = "paused";

    // Freeze Instagram bar at exact current progress & immediately restore product's crisp front image!
    if (reelState.mode === "video" && dom.listHeroVideo) {
      try { dom.listHeroVideo.pause(); } catch (e) {}
      dom.listHeroVideo.hidden = true;
    }
    dom.listReelLayer.classList.remove("is-active");
    dom.listHeroImg.style.opacity = "1";
    syncActiveCircleBadge();
  }

  function toggleCenterCircleMedia() {
    try { if (navigator.vibrate) navigator.vibrate(8); } catch (e) {}
    if (reelState.status === "playing") {
      pauseListMediaToFrontImage();
    } else {
      startOrResumeListMedia();
    }
  }

  function updateReelVisuals(progress01, forceScene) {
    var scenes = reelState.scenes;
    if (!scenes.length) return;
    var count = scenes.length;
    var scaled = progress01 * count;
    var sIdx = Math.min(count - 1, Math.floor(scaled));
    var localP = scaled - sIdx; // 0 .. 1 within current scene

    if (sIdx !== reelState.activeSceneIdx || forceScene) {
      reelState.activeSceneIdx = sIdx;
      var inEl = reelState.usingSlotA ? dom.listReelImgA : dom.listReelImgB;
      var outEl = reelState.usingSlotA ? dom.listReelImgB : dom.listReelImgA;
      inEl.src = scenes[sIdx];
      inEl.classList.add("is-visible");
      outEl.classList.remove("is-visible");
      reelState.usingSlotA = !reelState.usingSlotA;
    }

    // Smooth Ken Burns cinematic motion on active scene
    var curEl = reelState.usingSlotA ? dom.listReelImgB : dom.listReelImgA;
    var zoom = 1.03 + localP * 0.085;
    var panX = (sIdx % 2 === 0 ? 1 : -1) * (localP - 0.5) * 14;
    var panY = (localP - 0.5) * -10;
    curEl.style.transform = "translate3d(" + panX.toFixed(1) + "px," + panY.toFixed(1) + "px,0) scale(" + zoom.toFixed(4) + ")";
  }

  function tickListMedia(dt) {
    if (state.view !== "list" || reelState.status !== "playing" || anyOverlayOpen()) return;

    if (reelState.mode === "video" && dom.listHeroVideo && dom.listHeroVideo.duration) {
      reelState.progress = Math.max(0, Math.min(1, dom.listHeroVideo.currentTime / dom.listHeroVideo.duration));
    } else {
      reelState.progress += (dt * 1000) / TIMING.listReelDurationMs;
      if (reelState.progress >= 1) {
        reelState.progress = 0;
      }
      updateReelVisuals(reelState.progress, false);
    }

    dom.listStoryFill.style.transform = "scaleX(" + reelState.progress.toFixed(4) + ")";
  }

  function syncActiveCircleBadge() {
    var activeBtn = dom.listCirclesTrack ? dom.listCirclesTrack.querySelector(".circle-thumb-item.is-active") : null;
    if (!activeBtn) return;
    var playing = reelState.status === "playing";
    activeBtn.classList.toggle("is-playing", playing);
    var badge = activeBtn.querySelector(".circle-state-badge");
    if (badge) {
      badge.innerHTML = playing
        ? '<svg width="9" height="9" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"></rect><rect x="14" y="5" width="4" height="14" rx="1"></rect></svg>'
        : '<svg width="9" height="9" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="7,4 20,12 7,20"></polygon></svg>';
    }
  }

  function switchView(nextView) {
    if (state.view === nextView) return;
    try { if (navigator.vibrate) navigator.vibrate(8); } catch (e) {}
    closeAllPopups();
    state.view = nextView;
    document.body.setAttribute("data-view", nextView);

    dom.bottomDock.setAttribute("data-mode", nextView);
    dom.btnViewGrid.classList.toggle("is-active", nextView === "grid");
    dom.btnViewGrid.setAttribute("aria-selected", String(nextView === "grid"));
    dom.btnViewList.classList.toggle("is-active", nextView === "list");
    dom.btnViewList.setAttribute("aria-selected", String(nextView === "list"));

    if (nextView === "grid") {
      stopListMediaCompletely();
      dom.listViewport.hidden = true;
      dom.ribbonViewport.hidden = false;
      dom.catPillLabel.textContent = catLabel(activeCatId || "men");
      renderCatPopup();
      renderRibbon(null);
    } else {
      dom.ribbonViewport.hidden = true;
      dom.listViewport.hidden = false;
      var focusNode = nodes[activeProdIdx];
      state.listCategory = (focusNode && focusNode.catId) || activeCatId || "all";
      var list = getListProducts();
      var matchIdx = focusNode ? list.findIndex(function (p) { return p.id === focusNode.prod.id; }) : 0;
      state.listIndex = matchIdx >= 0 ? matchIdx : 0;
      dom.catPillLabel.textContent = catLabel(state.listCategory);
      renderCatPopup();
      renderListView();
    }
  }

  function getListProducts() {
    if (state.listCategory === "all") return PRODUCTS;
    return PRODUCTS.filter(function (p) { return p.category === state.listCategory; });
  }

  function renderListView() {
    var list = getListProducts();
    if (!list.length) return;
    if (state.listIndex >= list.length) state.listIndex = 0;
    if (state.listIndex < 0) state.listIndex = list.length - 1;

    var prod = list[state.listIndex];
    dom.listHeroImg.classList.add("is-swapping");
    setTimeout(function () {
      dom.listHeroImg.src = prod.image;
      dom.listHeroImg.alt = prod.name;
      dom.listHeroImg.classList.remove("is-swapping");
    }, 60);

    dom.listHeroName.textContent = prod.name;
    dom.listHeroPrice.textContent = fmtPrice(prod.price);
    dom.listHeroMrp.textContent = fmtPrice(prod.mrp);
    dom.listProductCaption.classList.remove("is-pop");
    void dom.listProductCaption.offsetWidth;
    dom.listProductCaption.classList.add("is-pop");
    document.body.setAttribute("data-active-cat", prod.category);

    var track = dom.listCirclesTrack;
    track.innerHTML = "";
    var offsets = list.length >= 5 ? [-2, -1, 0, 1, 2] : list.map(function (_, i) { return i - state.listIndex; });
    offsets.forEach(function (off) {
      var idx = (state.listIndex + off + list.length) % list.length;
      var item = list[idx];
      var isCenter = off === 0;
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "circle-thumb-item" + (isCenter ? " is-active" : Math.abs(off) === 1 ? " is-near" : "");
      btn.setAttribute("aria-label", isCenter ? (item.name + " play or pause preview") : item.name);
      btn.innerHTML =
        '<span class="circle-thumb-inner"><img src="' + item.image + '" alt="" /></span>' +
        (isCenter ? '<span class="circle-state-badge" aria-hidden="true"></span>' : '');

      btn.addEventListener("click", function (ev) {
        ev.stopPropagation();
        if (isCenter) {
          // Clicking center active round circle toggles Play/Pause + restores crisp front image!
          toggleCenterCircleMedia();
        } else {
          state.listIndex = idx;
          renderListView();
        }
      });
      track.appendChild(btn);
    });

    scheduleListVideoAutoPlay(prod);
  }

  function renderCatPopup() {
    var popup = dom.catPopup;
    if (!popup) return;
    popup.innerHTML = "";

    var entries = [];
    if (state.view === "list") {
      entries.push({ id: "all", label: catLabel("all"), sub: "Complete Collection", thumb: PRODUCTS[0].image });
    }
    CATS.forEach(function (c) {
      entries.push({ id: c.id, label: catLabel(c.id), sub: c.subtitle, thumb: c.thumb });
    });

    var currentSelected = state.view === "grid" ? (activeCatId || "men") : state.listCategory;

    entries.forEach(function (entry) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "cat-popup-opt" + (currentSelected === entry.id ? " is-active" : "");
      btn.setAttribute("role", "menuitemradio");
      btn.setAttribute("aria-checked", String(currentSelected === entry.id));
      btn.innerHTML =
        '<span class="cat-popup-thumb"><img src="' + entry.thumb + '" alt="" /></span>' +
        '<span class="cat-popup-meta"><strong>' + entry.label + '</strong><small>' + entry.sub + '</small></span>';
      btn.addEventListener("click", function () {
        closeCatPopup();
        if (state.view === "grid") {
          if (catMeta[entry.id]) jumpToIndex(catMeta[entry.id].firstIdx);
        } else {
          state.listCategory = entry.id;
          state.listIndex = 0;
          dom.catPillLabel.textContent = catLabel(entry.id);
          renderCatPopup();
          renderListView();
        }
      });
      popup.appendChild(btn);
    });
  }

  function toggleCatPopup() {
    if (loaderActive) return;
    var next = !state.catPopupOpen;
    closeAllPopups();
    state.catPopupOpen = next;
    dom.catPopup.classList.toggle("is-open", next);
    dom.catPopupScrim.classList.toggle("is-open", next);
    dom.catPillBtn.setAttribute("aria-expanded", String(next));
  }

  function closeCatPopup() {
    state.catPopupOpen = false;
    dom.catPopup.classList.remove("is-open");
    dom.catPopupScrim.classList.remove("is-open");
    dom.catPillBtn.setAttribute("aria-expanded", "false");
  }

  /* ==================== 5. CORNER-MORPH MENU (LEFT) & USER DRAWER (RIGHT) ==================== */
  function closeAllPopups() {
    closeCatPopup();
    closeMenu(false, true);
    closeUserMenu(false, true);
    closeProductDrawer(false, true);
    closeCartSheet();
    closeInfoSheet();
  }

  function openMenu() {
    if (loaderActive || state.menuOpen) return;
    clearListTimers(menuCloseTimers);
    closeCatPopup(); closeUserMenu(false, true); closeProductDrawer(false, true); closeCartSheet(); closeInfoSheet();

    state.menuOpen = true;
    state.menuClosing = false;
    menuOpenedAt = performance.now();
    try { if (navigator.vibrate) navigator.vibrate(8); } catch (e) {}

    var fullW = Math.round(dom.cornerMenuAnchor.getBoundingClientRect().width || (metrics.shellW - 16));
    dom.cornerMenuInner.style.width = fullW + "px";
    var fullH = Math.ceil(dom.cornerMenuInner.scrollHeight) + 2;

    dom.cornerMenuPanel.classList.remove("is-closing");
    dom.cornerMenuPanel.style.width = "38px";
    dom.cornerMenuPanel.style.height = "38px";
    void dom.cornerMenuPanel.offsetWidth;

    document.body.classList.add("is-menu-open");
    dom.cornerMenuScrim.classList.add("is-open");
    dom.cornerMenuPanel.classList.add("is-open");
    dom.cornerMenuPanel.setAttribute("aria-hidden", "false");
    dom.menuToggleBtn.setAttribute("aria-expanded", "true");

    requestAnimationFrame(function () {
      dom.cornerMenuPanel.style.width = fullW + "px";
      dom.cornerMenuPanel.style.height = fullH + "px";
    });
  }

  function closeMenu(fromScrim, immediate) {
    if (!state.menuOpen && !state.menuClosing) return;
    if (fromScrim === true && performance.now() - menuOpenedAt < 280) return;

    clearListTimers(menuCloseTimers);
    state.menuOpen = false;
    dom.menuToggleBtn.setAttribute("aria-expanded", "false");

    if (immediate) {
      state.menuClosing = false;
      document.body.classList.remove("is-menu-open");
      dom.cornerMenuScrim.classList.remove("is-open");
      dom.cornerMenuPanel.classList.remove("is-open", "is-closing");
      dom.cornerMenuPanel.style.width = "38px";
      dom.cornerMenuPanel.style.height = "38px";
      dom.cornerMenuPanel.setAttribute("aria-hidden", "true");
      return;
    }

    state.menuClosing = true;
    dom.cornerMenuPanel.classList.add("is-closing");
    dom.cornerMenuScrim.classList.remove("is-open");

    menuCloseTimers.push(setTimeout(function () {
      dom.cornerMenuPanel.classList.remove("is-open");
      dom.cornerMenuPanel.style.width = "38px";
      dom.cornerMenuPanel.style.height = "38px";
      dom.cornerMenuPanel.setAttribute("aria-hidden", "true");
      document.body.classList.remove("is-menu-open");
    }, 115));

    menuCloseTimers.push(setTimeout(function () {
      dom.cornerMenuPanel.classList.remove("is-closing");
      state.menuClosing = false;
    }, 500));
  }

  function openUserMenu() {
    if (loaderActive || state.userOpen) return;
    clearListTimers(userCloseTimers);
    closeCatPopup(); closeMenu(false, true); closeProductDrawer(false, true); closeCartSheet(); closeInfoSheet();

    state.userOpen = true;
    state.userClosing = false;
    userOpenedAt = performance.now();
    syncAccountUI();
    try { if (navigator.vibrate) navigator.vibrate(8); } catch (e) {}

    var fullW = Math.round(dom.userMenuAnchor.getBoundingClientRect().width || (metrics.shellW - 16));
    dom.userMenuInner.style.width = fullW + "px";
    var fullH = Math.ceil(dom.userMenuInner.scrollHeight) + 2;

    dom.userMenuPanel.classList.remove("is-closing");
    dom.userMenuPanel.style.width = "38px";
    dom.userMenuPanel.style.height = "38px";
    void dom.userMenuPanel.offsetWidth;

    document.body.classList.add("is-user-open");
    dom.userMenuScrim.classList.add("is-open");
    dom.userMenuPanel.classList.add("is-open");
    dom.userMenuPanel.setAttribute("aria-hidden", "false");
    dom.userToggleBtn.setAttribute("aria-expanded", "true");

    requestAnimationFrame(function () {
      dom.userMenuPanel.style.width = fullW + "px";
      dom.userMenuPanel.style.height = fullH + "px";
    });
  }

  function closeUserMenu(fromScrim, immediate) {
    if (!state.userOpen && !state.userClosing) return;
    if (fromScrim === true && performance.now() - userOpenedAt < 280) return;

    clearListTimers(userCloseTimers);
    state.userOpen = false;
    dom.userToggleBtn.setAttribute("aria-expanded", "false");

    if (immediate) {
      state.userClosing = false;
      document.body.classList.remove("is-user-open");
      dom.userMenuScrim.classList.remove("is-open");
      dom.userMenuPanel.classList.remove("is-open", "is-closing");
      dom.userMenuPanel.style.width = "38px";
      dom.userMenuPanel.style.height = "38px";
      dom.userMenuPanel.setAttribute("aria-hidden", "true");
      return;
    }

    state.userClosing = true;
    dom.userMenuPanel.classList.add("is-closing");
    dom.userMenuScrim.classList.remove("is-open");

    userCloseTimers.push(setTimeout(function () {
      dom.userMenuPanel.classList.remove("is-open");
      dom.userMenuPanel.style.width = "38px";
      dom.userMenuPanel.style.height = "38px";
      dom.userMenuPanel.setAttribute("aria-hidden", "true");
      document.body.classList.remove("is-user-open");
    }, 115));

    userCloseTimers.push(setTimeout(function () {
      dom.userMenuPanel.classList.remove("is-closing");
      state.userClosing = false;
    }, 500));
  }

  /* ==================== 6. FULL-PAGE MORPH PRODUCT DETAIL DRAWER (EQUAL 8px ON ALL 4 SIDES!) ==================== */
  function populateProductDrawer(prod) {
    state.pdpProduct = prod;
    state.pdpVariantIdx = 0;
    state.pdpQty = 1;

    var catObj = CATS.find(function (c) { return c.id === prod.category; });
    dom.pdpCatKicker.textContent = (catObj ? (catObj.label + " · " + catObj.subtitle) : prod.category).toUpperCase();
    dom.pdpTitle.textContent = prod.name;
    dom.pdpRating.textContent = "★ " + (prod.rating || 4.9);
    dom.pdpReviewCount.textContent = (prod.reviewCount || 18) + " reviews";
    dom.pdpStory.textContent = prod.story || "";

    // Gallery slides + dots
    var imgs = (prod.gallery && prod.gallery.length) ? prod.gallery : [prod.image];
    dom.pdpGalleryTrack.innerHTML = "";
    dom.pdpGalleryDots.innerHTML = "";
    imgs.forEach(function (src, i) {
      var slide = document.createElement("div");
      slide.className = "pdp-gallery-slide";
      slide.innerHTML = '<img src="' + src + '" alt="' + prod.name + '" />';
      dom.pdpGalleryTrack.appendChild(slide);

      var dot = document.createElement("span");
      dot.className = "pdp-gallery-dot" + (i === 0 ? " is-active" : "");
      dom.pdpGalleryDots.appendChild(dot);
    });
    dom.pdpGalleryTrack.scrollLeft = 0;

    // Variants
    if (prod.variants && prod.variants.length) {
      dom.pdpVariantsSection.hidden = false;
      dom.pdpVariantsRow.innerHTML = "";
      prod.variants.forEach(function (v, idx) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "pdp-var-btn" + (idx === 0 ? " is-active" : "");
        b.textContent = v.label;
        b.addEventListener("click", function () {
          state.pdpVariantIdx = idx;
          dom.pdpVariantsRow.querySelectorAll(".pdp-var-btn").forEach(function (el, k) {
            el.classList.toggle("is-active", k === idx);
          });
          syncPdpPriceAndCta();
        });
        dom.pdpVariantsRow.appendChild(b);
      });
    } else {
      dom.pdpVariantsSection.hidden = true;
    }

    // Herbs
    dom.pdpHerbsRow.innerHTML = "";
    (prod.herbs || []).forEach(function (h) {
      var s = document.createElement("span");
      s.className = "pdp-herb-tag";
      s.textContent = h;
      dom.pdpHerbsRow.appendChild(s);
    });

    // Meta grid
    dom.pdpMetaGrid.innerHTML = "";
    Object.keys(prod.meta || {}).forEach(function (k) {
      var c = document.createElement("div");
      c.className = "pdp-meta-cell";
      c.innerHTML = "<small>" + k + "</small><strong>" + prod.meta[k] + "</strong>";
      dom.pdpMetaGrid.appendChild(c);
    });

    // Reviews
    dom.pdpReviewsList.innerHTML = "";
    (prod.reviews || []).forEach(function (r) {
      var rc = document.createElement("div");
      rc.className = "pdp-review-card";
      rc.innerHTML =
        '<div class="pdp-review-head"><strong>' + r.author + ' · ' + r.city + '</strong><span>' + "★".repeat(r.rating || 5) + ' · ' + r.date + '</span></div>' +
        '<p>' + r.text + '</p>';
      dom.pdpReviewsList.appendChild(rc);
    });

    // FAQs
    dom.pdpFaqsList.innerHTML = "";
    (prod.faqs || []).forEach(function (f) {
      var d = document.createElement("details");
      d.className = "faq-item";
      d.innerHTML = "<summary>" + f.q + "</summary><p>" + f.a + "</p>";
      dom.pdpFaqsList.appendChild(d);
    });

    dom.pdpScrollBody.scrollTop = 0;
    syncPdpPriceAndCta();
  }

  function getActivePdpPrice() {
    var p = state.pdpProduct;
    if (!p) return { price: 0, mrp: 0, size: "" };
    if (p.variants && p.variants.length && p.variants[state.pdpVariantIdx]) {
      var v = p.variants[state.pdpVariantIdx];
      return { price: v.price, mrp: v.mrp, size: v.label };
    }
    return { price: p.price, mrp: p.mrp, size: p.sizeLabel || "" };
  }

  function syncPdpPriceAndCta() {
    var info = getActivePdpPrice();
    dom.pdpPrice.textContent = fmtPrice(info.price);
    dom.pdpMrp.textContent = fmtPrice(info.mrp);
    dom.pdpSizeText.textContent = info.size;
    var pct = info.mrp > info.price ? Math.round(((info.mrp - info.price) / info.mrp) * 100) : 0;
    dom.pdpSaveBadge.hidden = pct <= 0;
    dom.pdpSaveBadge.textContent = "Save " + pct + "%";
    dom.pdpQtyVal.textContent = String(state.pdpQty);
    dom.pdpAddCartBtn.textContent = "Add to Bag · " + fmtPrice(info.price * state.pdpQty);
  }

  function openProductDrawer(prod, sourceRect) {
    if (loaderActive || !prod) return;
    clearListTimers(pdpCloseTimers);
    closeCatPopup(); closeMenu(false, true); closeUserMenu(false, true); closeCartSheet(); closeInfoSheet();

    // Pause list video cleanly while product drawer is open
    if (state.view === "list" && reelState.status === "playing") {
      pauseListMediaToFrontImage();
    }

    populateProductDrawer(prod);
    state.pdpOpen = true;
    state.pdpClosing = false;
    pdpOpenedAt = performance.now();
    try { if (navigator.vibrate) navigator.vibrate(10); } catch (e) {}

    var anchorRect = dom.productDrawerAnchor.getBoundingClientRect();
    var gap = 8; // Exact equal 8px margin on top, bottom, left, right!
    var targetW = Math.round(anchorRect.width - gap * 2);
    var targetH = Math.round(anchorRect.height - gap * 2);

    // Start morph right from the tapped card's exact screen coordinates!
    var startTop = Math.round(anchorRect.height * 0.35);
    var startLeft = Math.round(anchorRect.width * 0.32);
    var startW = Math.round(metrics.cardW);
    var startH = Math.round(metrics.cardH);
    if (sourceRect && sourceRect.width > 10) {
      startTop = Math.round(sourceRect.top - anchorRect.top);
      startLeft = Math.round(sourceRect.left - anchorRect.left);
      startW = Math.round(sourceRect.width);
      startH = Math.round(sourceRect.height);
    }
    state.pdpOriginRect = { top: startTop, left: startLeft, width: startW, height: startH };

    var el = dom.productDrawer;
    el.classList.remove("is-closing");
    el.style.top = startTop + "px";
    el.style.left = startLeft + "px";
    el.style.width = startW + "px";
    el.style.height = startH + "px";
    void el.offsetWidth;

    dom.productDrawerScrim.classList.add("is-open");
    el.classList.add("is-open");
    el.setAttribute("aria-hidden", "false");

    requestAnimationFrame(function () {
      el.style.top = gap + "px";
      el.style.left = gap + "px";
      el.style.width = targetW + "px";
      el.style.height = targetH + "px";
    });
  }

  function closeProductDrawer(fromScrim, immediate) {
    if (!state.pdpOpen && !state.pdpClosing) return;
    if (fromScrim === true && performance.now() - pdpOpenedAt < 280) return;

    clearListTimers(pdpCloseTimers);
    state.pdpOpen = false;
    var el = dom.productDrawer;
    var orig = state.pdpOriginRect || { top: 240, left: 120, width: 120, height: 160 };

    if (immediate) {
      state.pdpClosing = false;
      dom.productDrawerScrim.classList.remove("is-open");
      el.classList.remove("is-open", "is-closing");
      el.setAttribute("aria-hidden", "true");
      return;
    }

    // Identical two-step elastic pull-back close as top-left menu!
    state.pdpClosing = true;
    el.classList.add("is-closing");
    dom.productDrawerScrim.classList.remove("is-open");

    pdpCloseTimers.push(setTimeout(function () {
      el.classList.remove("is-open");
      el.style.top = orig.top + "px";
      el.style.left = orig.left + "px";
      el.style.width = orig.width + "px";
      el.style.height = orig.height + "px";
      el.setAttribute("aria-hidden", "true");
    }, 115));

    pdpCloseTimers.push(setTimeout(function () {
      el.classList.remove("is-closing");
      state.pdpClosing = false;
    }, 510));
  }

  /* ==================== 7. ACCOUNT, CART & INFO SHEETS ==================== */
  function syncAccountUI() {
    if (state.userPhone) {
      dom.accountNameLabel.textContent = "+91 " + state.userPhone;
      dom.accountSubLabel.textContent = "Signed in · Demo preview profile";
      dom.accountPhoneInput.value = state.userPhone;
    } else {
      dom.accountNameLabel.textContent = "Guest Member";
      dom.accountSubLabel.textContent = "Sign in with mobile to save orders & refills";
    }
  }

  function addToCart(prod, customSize, customPrice, qtyToAdd) {
    if (!prod) return;
    var size = customSize || prod.sizeLabel || "";
    var price = customPrice || prod.price;
    var qty = qtyToAdd || 1;
    var key = prod.id + "::" + size;

    var existing = state.cart.find(function (c) { return c.key === key; });
    if (existing) existing.qty += qty;
    else {
      state.cart.push({
        key: key,
        id: prod.id,
        name: prod.name,
        size: size,
        price: price,
        image: prod.image,
        qty: qty
      });
    }
    saveCart();
    try { if (navigator.vibrate) navigator.vibrate(10); } catch (e) {}
    showToast(prod.name + " added to bag");
  }

  function updateCartBadge() {
    var total = state.cart.reduce(function (s, c) { return s + (c.qty || 0); }, 0);
    dom.cartCountBadge.hidden = total <= 0;
    dom.cartCountBadge.textContent = String(total);
    if (dom.pdpBagCount) {
      dom.pdpBagCount.hidden = total <= 0;
      dom.pdpBagCount.textContent = String(total);
    }
  }

  function renderCartSheet() {
    var wrap = dom.cartItemsList;
    wrap.innerHTML = "";
    if (!state.cart.length) {
      wrap.innerHTML = '<div class="cart-empty-msg">Abhi aapke bag mein koi product nahi hai.</div>';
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
        '<div class="cart-row-info"><strong>' + item.name + '</strong><small>' + item.size + ' · ' + fmtPrice(item.price) + '</small></div>' +
        '<div class="cart-row-qty">' +
          '<button type="button" data-dec="' + idx + '">−</button>' +
          '<span>' + item.qty + '</span>' +
          '<button type="button" data-inc="' + idx + '">+</button>' +
        '</div>';
      wrap.appendChild(row);
    });
    wrap.querySelectorAll("[data-dec]").forEach(function (b) {
      b.addEventListener("click", function () {
        var i = Number(b.getAttribute("data-dec"));
        state.cart[i].qty -= 1;
        if (state.cart[i].qty <= 0) state.cart.splice(i, 1);
        saveCart();
        renderCartSheet();
      });
    });
    wrap.querySelectorAll("[data-inc]").forEach(function (b) {
      b.addEventListener("click", function () {
        var i = Number(b.getAttribute("data-inc"));
        state.cart[i].qty += 1;
        saveCart();
        renderCartSheet();
      });
    });
    dom.cartSubtotalVal.textContent = fmtPrice(sub);
    dom.cartFooter.hidden = false;
  }

  function openCartSheet() {
    if (loaderActive) return;
    closeAllPopups();
    state.cartOpen = true;
    renderCartSheet();
    dom.cartScrim.classList.add("is-open");
    dom.cartSheet.classList.add("is-open");
    dom.cartSheet.setAttribute("aria-hidden", "false");
  }

  function closeCartSheet() {
    state.cartOpen = false;
    dom.cartScrim.classList.remove("is-open");
    dom.cartSheet.classList.remove("is-open");
    dom.cartSheet.setAttribute("aria-hidden", "true");
  }

  function openInfoSheet(type) {
    closeAllPopups();
    state.infoOpen = true;
    var body = dom.infoSheetBody;
    body.innerHTML = "";
    if (type === "story") {
      dom.infoSheetTitle.textContent = t("menuStory");
      var h = "<h4>Rooted in Earth, Crafted Slowly</h4>";
      STORY_PARAGRAPHS.forEach(function (p) { h += "<p>" + p + "</p>"; });
      body.innerHTML = h;
    } else if (type === "faq") {
      dom.infoSheetTitle.textContent = t("menuFaq");
      GLOBAL_FAQS.forEach(function (f) {
        var d = document.createElement("details");
        d.className = "faq-item";
        d.innerHTML = "<summary>" + f.q + "</summary><p>" + f.a + "</p>";
        body.appendChild(d);
      });
    } else if (type === "track") {
      dom.infoSheetTitle.textContent = t("menuTrack");
      body.innerHTML =
        "<p>Apna Order ID ya registered 10-digit mobile number daalein (demo preview):</p>" +
        '<input type="text" id="trackInput" class="sheet-input" placeholder="e.g. DT-1042 or 9876543210" />' +
        '<button type="button" id="trackCheckBtn" class="sheet-btn-primary">Check Status</button>' +
        '<div id="trackOut" class="track-result" hidden></div>';
      setTimeout(function () {
        var tb = $("trackCheckBtn");
        if (tb) tb.addEventListener("click", function () {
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
    dom.infoSheet.classList.add("is-open");
    dom.infoSheet.setAttribute("aria-hidden", "false");
  }

  function closeInfoSheet() {
    state.infoOpen = false;
    dom.infoScrim.classList.remove("is-open");
    dom.infoSheet.classList.remove("is-open");
    dom.infoSheet.setAttribute("aria-hidden", "true");
  }

  function applyTranslations() {
    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      el.textContent = t(el.getAttribute("data-i18n"));
    });
    document.querySelectorAll(".lang-opt").forEach(function (b) {
      b.classList.toggle("is-active", b.getAttribute("data-lang") === state.lang);
    });
    dom.catPillLabel.textContent = state.view === "grid"
      ? catLabel(activeCatId || "men")
      : catLabel(state.listCategory);
    renderCatPopup();
  }

  /* ==================== 8. TOUCH / WHEEL CONTROLS & MAIN RAF LOOP ==================== */
  function attachControls() {
    var lastY = 0, lastT = 0, movedPx = 0;

    function onStart(y) {
      if (loaderActive || riseActive || state.view !== "grid" || anyOverlayOpen()) return;
      lastY = y;
      lastT = performance.now();
      movedPx = 0;
      wasDragged = false;
      dragging = true;
      targetPos = null;
      velocity = 0;
    }

    function onMove(y) {
      if (!dragging || loaderActive || state.view !== "grid") return;
      var dy = y - lastY;
      movedPx += Math.abs(dy);
      if (movedPx > 8) wasDragged = true;
      var now = performance.now();
      var dt = Math.max(8, now - lastT) / 1000;
      var dNodes = -dy / (metrics.stepY * 0.94);
      scrollPos = normalizePos(scrollPos + dNodes);
      velocity = dNodes / dt;
      lastY = y;
      lastT = now;
      renderRibbon(null);
    }

    function onEnd() {
      if (!dragging) return;
      dragging = false;
      pauseUntil = performance.now() + TIMING.idleResumeMs;
      setTimeout(function () { wasDragged = false; }, 90);
    }

    dom.ribbonViewport.addEventListener("touchstart", function (e) {
      if (!e.touches.length) return;
      if (e.target && e.target.closest && e.target.closest("#gridProductCaption")) return;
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
      if (e.target && e.target.closest && e.target.closest("#gridProductCaption")) return;
      onStart(e.clientY);
    });
    window.addEventListener("mousemove", function (e) { if (dragging) onMove(e.clientY); });
    window.addEventListener("mouseup", onEnd);

    dom.ribbonViewport.addEventListener("wheel", function (e) {
      if (loaderActive || riseActive || state.view !== "grid" || anyOverlayOpen()) return;
      e.preventDefault();
      targetPos = null;
      var dNodes = (e.deltaY || 0) / (metrics.stepY * 2.1);
      scrollPos = normalizePos(scrollPos + dNodes);
      velocity = dNodes * 5.0;
      pauseUntil = performance.now() + TIMING.idleResumeMs;
      renderRibbon(null);
    }, { passive: false });

    // List View horizontal swipe + tap hero photo to open full-page Product Detail Drawer
    var lx = 0, ly = 0, lSwiped = false;
    dom.listHeroStage.addEventListener("touchstart", function (e) {
      if (!e.touches.length) return;
      lx = e.touches[0].clientX;
      ly = e.touches[0].clientY;
      lSwiped = false;
    }, { passive: true });
    dom.listHeroStage.addEventListener("touchend", function (e) {
      if (!e.changedTouches.length) return;
      var dx = e.changedTouches[0].clientX - lx;
      var dy = e.changedTouches[0].clientY - ly;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        lSwiped = true;
        var list = getListProducts();
        state.listIndex = (state.listIndex + (dx < 0 ? 1 : -1) + list.length) % list.length;
        renderListView();
      }
    }, { passive: true });
    dom.listHeroStage.addEventListener("click", function () {
      if (lSwiped || anyOverlayOpen()) return;
      var list = getListProducts();
      var prod = list[state.listIndex];
      if (prod) {
        var r = dom.listHeroStage.getBoundingClientRect();
        openProductDrawer(prod, { top: r.top + r.height * 0.25, left: r.left + r.width * 0.2, width: r.width * 0.6, height: r.height * 0.45 });
      }
    });

    // PDP Gallery scroll dots sync
    dom.pdpGalleryTrack.addEventListener("scroll", function () {
      var w = dom.pdpGalleryTrack.clientWidth || 1;
      var idx = Math.round(dom.pdpGalleryTrack.scrollLeft / w);
      dom.pdpGalleryDots.querySelectorAll(".pdp-gallery-dot").forEach(function (d, k) {
        d.classList.toggle("is-active", k === idx);
      });
    }, { passive: true });
  }

  function anyOverlayOpen() {
    return state.menuOpen || state.menuClosing || state.userOpen || state.userClosing ||
           state.pdpOpen || state.pdpClosing || state.catPopupOpen || state.cartOpen || state.infoOpen;
  }

  function startMainLoop() {
    if (mainRafId) return;
    lastTs = performance.now();

    function tick(now) {
      var dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      if (state.view === "grid") {
        if (riseActive) {
          var elapsed = now - riseStartTs;
          renderRibbon(elapsed);
          if (elapsed >= TIMING.ribbonRiseMs + 420) {
            riseActive = false;
            renderRibbon(null);
            timers.push(setTimeout(function () {
              document.body.classList.remove("is-rising");
              document.body.classList.add("is-chrome-ready");
              pauseUntil = performance.now() + 900;
            }, TIMING.chromeRevealAfterRiseMs));
          }
        } else if (!loaderActive && !dragging && !anyOverlayOpen()) {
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
          } else if (TIMING.autoDrift && now > pauseUntil) {
            velocity = 0;
            scrollPos = normalizePos(scrollPos + TIMING.autoDriftItemsPerSec * dt);
            renderRibbon(null);
          }
        }
      } else if (state.view === "list") {
        tickListMedia(dt);
      }

      mainRafId = requestAnimationFrame(tick);
    }

    mainRafId = requestAnimationFrame(tick);
  }

  /* ==================== 9. STRICT CHOREOGRAPHED LOADER ==================== */
  function finishLoaderImmediately() {
    clearTimers();
    loaderActive = false;
    riseActive = false;
    document.body.classList.remove("is-loading", "is-rising");
    document.body.classList.add("is-header-ready", "is-chrome-ready");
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
    closeAllPopups();
    if (state.view !== "grid") switchView("grid");

    loaderActive = true;
    riseActive = false;
    dragging = false;
    targetPos = null;
    velocity = 0;
    scrollPos = 0;
    prevScrollPos = 0;
    scrollDir = 1;
    activeProdIdx = -1;
    activeCatId = "";

    document.body.classList.add("is-loading");
    document.body.classList.remove("is-rising", "is-header-ready", "is-chrome-ready");

    renderRibbon(0);
    startMainLoop();

    dom.loaderOverlay.style.display = "flex";
    dom.loaderOverlay.classList.remove("is-ready", "is-full", "is-clearing", "is-revealing", "is-done");
    dom.emblemWrap.style.transition = "none";
    dom.emblemWrap.style.transform = "translate3d(0,0,0) scale(1)";
    dom.counterText.textContent = "000%";
    dom.progressFill.style.transform = "scaleX(0)";

    var settle = isReplay ? 60 : TIMING.splashSettleMs;
    timers.push(setTimeout(function () {
      dom.loaderOverlay.classList.add("is-ready");
      var c0 = performance.now();
      function tickCounter(now) {
        var p = Math.min(1, (now - c0) / TIMING.counterMs);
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
        timers.push(setTimeout(launchPortalAndHeadStartGlide, TIMING.textFadeMs));
      }, TIMING.fullHoldShineMs));
    }

    function launchPortalAndHeadStartGlide() {
      document.body.classList.remove("is-loading");
      dom.loaderOverlay.classList.add("is-revealing");

      var fromRect = dom.emblemWrap.getBoundingClientRect();
      var toRect = dom.headerLogoImg.getBoundingClientRect();
      var dx = (toRect.left + toRect.width / 2) - (fromRect.left + fromRect.width / 2);
      var dy = (toRect.top + toRect.height / 2) - (fromRect.top + fromRect.height / 2);
      var sc = toRect.width / Math.max(1, fromRect.width);

      dom.emblemWrap.style.transition =
        "transform " + TIMING.logoGlideMs + "ms cubic-bezier(0.45, 0, 0.20, 1)";
      requestAnimationFrame(function () {
        dom.emblemWrap.style.transform =
          "translate3d(" + dx.toFixed(1) + "px," + dy.toFixed(1) + "px,0) scale(" + sc.toFixed(4) + ")";
      });

      timers.push(setTimeout(function () {
        document.body.classList.add("is-rising");
        riseActive = true;
        riseStartTs = performance.now();
      }, TIMING.ribbonDelayAfterGlideMs));

      timers.push(setTimeout(function () {
        document.body.classList.add("is-header-ready");
        dom.loaderOverlay.classList.add("is-done");
        loaderActive = false;

        timers.push(setTimeout(function () {
          dom.loaderOverlay.style.display = "none";
          dom.emblemWrap.style.transition = "";
          dom.emblemWrap.style.transform = "";
        }, 260));
      }, TIMING.logoGlideMs - 25));
    }
  }

  /* ==================== 10. INIT & EVENT BINDING ==================== */
  function init() {
    [
      "ribbonViewport", "paperTintLayer", "ribbonRopeSvg", "ropePathGlow", "ropePathCore",
      "bgCategoryStage", "bgWordA", "bgWordB", "ribbonLayer",
      "gridProductCaption", "gridCaptionTitleBtn", "gridProdTitle", "gridProdPrice", "gridProdMrp", "gridQuickAddBtn",
      "listViewport", "listStoryBar", "listStoryFill", "listHeroStage", "listHeroImg", "listHeroVideo",
      "listReelLayer", "listReelImgA", "listReelImgB",
      "listCirclesTrack", "listProductCaption", "listCaptionTitleBtn", "listHeroName", "listHeroPrice", "listHeroMrp", "listAddBagBtn",
      "siteHeader", "menuToggleBtn", "headerLockup", "headerLogoImg", "headerWordmark",
      "userToggleBtn", "cartToggleBtn", "cartCountBadge",
      "cornerMenuScrim", "cornerMenuAnchor", "cornerMenuPanel", "cornerMenuInner", "menuCloseBtn",
      "userMenuScrim", "userMenuAnchor", "userMenuPanel", "userMenuInner", "userCloseBtn",
      "accountNameLabel", "accountSubLabel", "accountPhoneInput", "accountLoginBtn", "accountTrackBtn", "accountBagBtn", "accountFaqBtn",
      "productDrawerScrim", "productDrawerAnchor", "productDrawer", "pdpInner", "pdpCloseBtn", "pdpCatKicker", "pdpBagBtn", "pdpBagCount",
      "pdpScrollBody", "pdpGalleryTrack", "pdpGalleryDots", "pdpTitle", "pdpRating", "pdpReviewCount", "pdpSizeText",
      "pdpPrice", "pdpMrp", "pdpSaveBadge", "pdpVariantsSection", "pdpVariantsRow",
      "pdpStory", "pdpHerbsRow", "pdpMetaGrid", "pdpReviewsList", "pdpFaqsList",
      "pdpQtyDec", "pdpQtyVal", "pdpQtyInc", "pdpAddCartBtn",
      "catPopupScrim", "bottomDock", "btnViewGrid", "btnViewList", "catPopup", "catPillBtn", "catPillLabel", "soundToggleBtn",
      "cartScrim", "cartSheet", "cartCloseBtn", "cartItemsList", "cartFooter", "cartSubtotalVal", "cartClearBtn", "cartCheckoutBtn",
      "infoScrim", "infoSheet", "infoSheetTitle", "infoSheetBody", "infoCloseBtn",
      "dtToast",
      "loaderOverlay", "loaderWash", "loaderPortalOuter", "loaderPortalInner", "skipBtn",
      "loaderCenter", "emblemWrap", "progressFill", "counterText"
    ].forEach(function (id) { dom[id] = $(id); });

    buildRibbon();
    attachControls();
    renderCatPopup();
    updateCartBadge();
    applyTranslations();

    // Auto-play ambient sound on load + instant first-touch unlock!
    if (window.DT_AUDIO && typeof window.DT_AUDIO.enableAutoPlay === "function") {
      window.DT_AUDIO.enableAutoPlay();
    }

    dom.skipBtn.addEventListener("click", finishLoaderImmediately);

    // Top Header
    dom.menuToggleBtn.addEventListener("click", openMenu);
    dom.menuCloseBtn.addEventListener("click", function () { closeMenu(false, false); });
    dom.cornerMenuScrim.addEventListener("click", function () { closeMenu(true, false); });

    dom.userToggleBtn.addEventListener("click", openUserMenu);
    dom.userCloseBtn.addEventListener("click", function () { closeUserMenu(false, false); });
    dom.userMenuScrim.addEventListener("click", function () { closeUserMenu(true, false); });

    dom.headerLockup.addEventListener("click", function () {
      closeAllPopups();
      if (state.view === "list") switchView("grid");
      else jumpToIndex(0);
    });
    dom.cartToggleBtn.addEventListener("click", openCartSheet);

    // Menu actions
    document.querySelectorAll("[data-menu-action]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var act = btn.getAttribute("data-menu-action");
        if (act === "story" || act === "track" || act === "faq") openInfoSheet(act);
        else if (act === "support") {
          closeMenu(false, false);
          window.open("https://wa.me/919800000000?text=" + encodeURIComponent("Namaste! Mujhe Dharatatva products ke baare mein jaankari chahiye."), "_blank", "noopener");
        } else if (act === "replay") {
          runSequence(true);
        }
      });
    });

    document.querySelectorAll(".lang-opt").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.lang = btn.getAttribute("data-lang");
        applyTranslations();
      });
    });

    // User morph drawer actions
    dom.accountLoginBtn.addEventListener("click", function () {
      var digits = (dom.accountPhoneInput.value || "").replace(/\D/g, "");
      if (digits.length !== 10) {
        showToast("Please enter a 10-digit mobile number");
        return;
      }
      state.userPhone = digits;
      try { localStorage.setItem("dt_v6_phone", digits); } catch (e) {}
      syncAccountUI();
      closeUserMenu(false, false);
      showToast("Signed in as +91 " + digits);
    });
    dom.accountTrackBtn.addEventListener("click", function () { openInfoSheet("track"); });
    dom.accountBagBtn.addEventListener("click", openCartSheet);
    dom.accountFaqBtn.addEventListener("click", function () { openInfoSheet("faq"); });

    // Editorial Caption title tap -> open Product Detail Drawer | "+ Add to Bag" -> add directly!
    dom.gridCaptionTitleBtn.addEventListener("click", function () {
      var n = nodes[activeProdIdx];
      if (n && n.prod) openProductDrawer(n.prod, n.el.getBoundingClientRect());
    });
    dom.gridQuickAddBtn.addEventListener("click", function (ev) {
      ev.stopPropagation();
      var n = nodes[activeProdIdx];
      if (n && n.prod) addToCart(n.prod);
    });

    dom.listCaptionTitleBtn.addEventListener("click", function () {
      var list = getListProducts();
      var prod = list[state.listIndex];
      if (prod) {
        var r = dom.listHeroStage.getBoundingClientRect();
        openProductDrawer(prod, { top: r.top + r.height * 0.25, left: r.left + r.width * 0.2, width: r.width * 0.6, height: r.height * 0.45 });
      }
    });
    dom.listAddBagBtn.addEventListener("click", function (ev) {
      ev.stopPropagation();
      var list = getListProducts();
      var prod = list[state.listIndex];
      if (prod) addToCart(prod);
    });

    // Full-Page Product Detail Drawer actions
    dom.pdpCloseBtn.addEventListener("click", function () { closeProductDrawer(false, false); });
    dom.productDrawerScrim.addEventListener("click", function () { closeProductDrawer(true, false); });
    dom.pdpBagBtn.addEventListener("click", openCartSheet);
    dom.pdpQtyDec.addEventListener("click", function () {
      if (state.pdpQty > 1) { state.pdpQty -= 1; syncPdpPriceAndCta(); }
    });
    dom.pdpQtyInc.addEventListener("click", function () {
      if (state.pdpQty < 10) { state.pdpQty += 1; syncPdpPriceAndCta(); }
    });
    dom.pdpAddCartBtn.addEventListener("click", function () {
      if (!state.pdpProduct) return;
      var info = getActivePdpPrice();
      addToCart(state.pdpProduct, info.size, info.price, state.pdpQty);
    });

    // Bottom Dock
    dom.btnViewGrid.addEventListener("click", function () { switchView("grid"); });
    dom.btnViewList.addEventListener("click", function () { switchView("list"); });
    dom.catPillBtn.addEventListener("click", toggleCatPopup);
    dom.catPopupScrim.addEventListener("click", closeCatPopup);

    dom.soundToggleBtn.addEventListener("click", function () {
      if (!window.DT_AUDIO) return;
      var playing = window.DT_AUDIO.toggle();
      showToast(playing ? "Ambient sound on" : "Sound muted");
    });
    window.addEventListener("dt-audio-state", function (ev) {
      var playing = !!(ev.detail && ev.detail.playing);
      dom.soundToggleBtn.classList.toggle("is-playing", playing);
      dom.soundToggleBtn.setAttribute("aria-pressed", String(playing));
    });

    // Cart & Info Sheets
    dom.cartScrim.addEventListener("click", closeCartSheet);
    dom.cartCloseBtn.addEventListener("click", closeCartSheet);
    dom.cartClearBtn.addEventListener("click", function () {
      state.cart = [];
      saveCart();
      renderCartSheet();
    });
    dom.cartCheckoutBtn.addEventListener("click", function () {
      closeCartSheet();
      showToast("Checkout flow next step mein connect hoga");
    });

    dom.infoScrim.addEventListener("click", closeInfoSheet);
    dom.infoCloseBtn.addEventListener("click", closeInfoSheet);

    window.addEventListener("resize", function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        calcMetrics();
        if (!riseActive && !loaderActive && state.view === "grid") renderRibbon(null);
      }, 120);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeAllPopups();
    });

    runSequence(false);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
