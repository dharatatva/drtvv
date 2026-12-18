/**
 * Dharatatva — Step 1 v11 Controller
 * - List View & PDP Single-Play Media: plays ONCE cleanly then auto-stops & restores front image;
 *   user can replay anytime via Play/Pause button!
 * - 60fps Pure-GPU PDP Transitions (ZERO layout-property top/left/width/height animation!):
 *   * From List View: seamless zero-jump GPU lift & crossfade (identical elevated 74% hero bottle!)
 *   * From Grid View: pure GPU translate3d+scale card glide & clean 1-frame handoff (zero double-bottle!)
 * - Solid ADD Pill + Circular Shopping Bag (Grid/List) & Circular Shopping Cart (PDP)
 * - Larger PDP Frosted Card Title + Tighter Price/Qty Spacing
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
    listVideoDelayMs: 3500,
    listReelDurationMs: 9000,
    pdpGridZoomMs: 520,           // Pure-GPU 60fps card-to-hero glide from Grid View
    pdpListLiftMs: 320,           // Seamless zero-jump GPU lift from List View
    pdpTitleDelayMs: 140,         // Staggered title glide AFTER landing
    pdpDockDelayMs: 340,          // Staggered frosted dock flow-in AFTER landing
    pdpVideoDelayMs: 3600,
    pdpReelDurationMs: 9000
  };

  var LABELS = {
    en: {
      menuStory: "Our Story",
      menuTrack: "Track Order",
      menuFaq: "FAQ",
      menuSupport: "WhatsApp Support",
      menuReplay: "Replay Intro",
      cartTitle: "Your Cart",
      subtotal: "Subtotal",
      clearBag: "Clear",
      checkout: "Checkout",
      categories: { men: "MEN", women: "WOMEN", kids: "KIDS", health: "HEALTH" }
    },
    hi: {
      menuStory: "Hamari Kahani",
      menuTrack: "Order Track Karein",
      menuFaq: "Sawaal-Jawaab",
      menuSupport: "WhatsApp Madad",
      menuReplay: "Intro Dobara Dekhein",
      cartTitle: "Aapka Cart",
      subtotal: "Kul Rashi",
      clearBag: "Khaali Karein",
      checkout: "Order Karein",
      categories: { men: "MEN", women: "WOMEN", kids: "KIDS", health: "HEALTH" }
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
    listIndex: 0,
    menuOpen: false,
    menuClosing: false,
    userOpen: false,
    userClosing: false,
    cartOpen: false,
    cartClosing: false,
    pdpOpen: false,
    pdpOriginView: "grid",
    pdpProduct: null,
    pdpVariantIdx: 0,
    pdpQty: 1,
    pdpSourceRect: null,
    catPopupOpen: false,
    infoOpen: false,
    cart: loadCart(),
    userPhone: loadUserPhone()
  };

  var reelState = { status: "idle", mode: "reel", progress: 0, delayTimer: null, activeSceneIdx: -1, usingSlotA: true, scenes: [] };
  var pdpMedia = { status: "idle", mode: "reel", progress: 0, delayTimer: null, activeSceneIdx: -1, usingSlotA: true, scenes: [] };

  var pdpRevealWords = [];
  var pdpScrollRaf = false;
  var writeObservers = {};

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

  var metrics = { shellW: 390, vh: 844, yLogo: 24, cardW: 119, cardH: 159, ampX: 126, stepY: 176, omega: 2.28 * Math.PI };

  var timers = [];
  var menuCloseTimers = [];
  var userCloseTimers = [];
  var cartCloseTimers = [];
  var pdpAnimTimers = [];
  var counterRafId = null;
  var mainRafId = null;
  var lastTs = 0;
  var loaderActive = false;
  var riseActive = false;
  var riseStartTs = 0;
  var menuOpenedAt = 0;
  var userOpenedAt = 0;
  var cartOpenedAt = 0;
  var toastTimer = null;
  var resizeTimer = null;

  function t(key) {
    var d = LABELS[state.lang] || LABELS.en;
    return d[key] !== undefined ? d[key] : (LABELS.en[key] || key);
  }

  function catLabel(cid) {
    var d = LABELS[state.lang] || LABELS.en;
    return ((d.categories && d.categories[cid]) || cid || "MEN").toUpperCase();
  }

  function fmtPrice(val) { return "₹" + Number(val || 0).toLocaleString("en-IN"); }

  function isEditorialSlide(src) {
    return typeof src === "string" && (src.indexOf("detail-") !== -1 || src.indexOf("ritual-") !== -1);
  }

  function loadCart() {
    try {
      var raw = localStorage.getItem("dt_v11_cart");
      var parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) { return []; }
  }

  function saveCart() {
    try { localStorage.setItem("dt_v11_cart", JSON.stringify(state.cart)); } catch (e) {}
    updateCartBadge();
  }

  function loadUserPhone() {
    try { return localStorage.getItem("dt_v11_phone") || ""; } catch (e) { return ""; }
  }

  function showToast(msg) {
    if (!dom.dtToast) return;
    dom.dtToast.textContent = msg;
    dom.dtToast.classList.add("is-show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { dom.dtToast.classList.remove("is-show"); }, 2000);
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

  /* ==================== GLOBAL BIDIRECTIONAL WRITE-IN SCROLL REVEAL ==================== */
  function prepareWriteLines(container) {
    if (!container) return;
    container.querySelectorAll(".dt-write-line").forEach(function (el) {
      if (el.getAttribute("data-wr-ready") === "1") return;
      var txt = (el.textContent || "").trim();
      if (!txt) return;
      el.setAttribute("data-wr-ready", "1");
      el.textContent = "";
      var words = txt.split(/\s+/);
      var step = Math.min(24, Math.max(10, Math.floor(480 / Math.max(1, words.length))));
      words.forEach(function (w, idx) {
        var sp = document.createElement("span");
        sp.className = "wr-word";
        sp.style.setProperty("--wr-d", (idx * step) + "ms");
        sp.textContent = w + (idx < words.length - 1 ? " " : "");
        el.appendChild(sp);
      });
    });
  }

  function observeWriteReveals(key, scrollRoot) {
    if (!scrollRoot) return;
    prepareWriteLines(scrollRoot);

    if (writeObservers[key]) {
      writeObservers[key].disconnect();
      writeObservers[key] = null;
    }

    var targets = scrollRoot.querySelectorAll(".dt-write-block, .dt-write-line");
    if (!targets.length) return;

    if (typeof IntersectionObserver !== "function") {
      targets.forEach(function (el) { el.classList.add("is-written"); });
      return;
    }

    targets.forEach(function (el) { el.classList.remove("is-written"); });

    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) entry.target.classList.add("is-written");
        else entry.target.classList.remove("is-written");
      });
    }, { root: scrollRoot, threshold: 0.06, rootMargin: "0px 0px -18px 0px" });

    targets.forEach(function (el) { obs.observe(el); });
    writeObservers[key] = obs;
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
    if (dom.cartDrawerAnchor && dom.cartDrawerInner) {
      var cRect = dom.cartDrawerAnchor.getBoundingClientRect();
      if (cRect.width > 10) {
        dom.cartDrawerInner.style.width = Math.round(cRect.width) + "px";
        dom.cartDrawerInner.style.height = Math.round(cRect.height) + "px";
      }
    }
  }

  /* ==================== 1. BUILD CONTINUOUS 30-PRODUCT RIBBON ==================== */
  function buildRibbon() {
    dom.ribbonLayer.innerHTML = "";
    nodes = [];
    catMeta = {};

    CATS.forEach(function (cat) {
      var items = PRODUCTS.filter(function (p) { return p.category === cat.id; });
      if (!items.length) return;

      catMeta[cat.id] = { id: cat.id, label: cat.label, subtitle: cat.subtitle, thumb: cat.thumb, firstIdx: nodes.length };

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

        cardEl.addEventListener("click", function () {
          if (wasDragged) return;
          openProductPage(prod, cardEl.getBoundingClientRect(), "grid");
        });

        dom.ribbonLayer.appendChild(cardEl);
        nodes.push({ idx: idx, catId: cat.id, catLabel: cat.label, prod: prod, el: cardEl, lastVis: "", lastOpac: "", lastZ: "" });
      });
    });

    totalCount = nodes.length;
    scrollPos = 0;
    prevScrollPos = 0;
    calcMetrics();
  }

  /* ==================== 2. ANCHORED CURVE MATH ==================== */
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
    var cy = vh * 0.44;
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

  /* ==================== 4. LIST VIEW — SINGLE-PLAY MEDIA ENGINE (STOPS AFTER 1 PLAY!) ==================== */
  function stopListMediaCompletely() {
    clearTimeout(reelState.delayTimer);
    reelState.delayTimer = null;
    reelState.status = "idle";
    reelState.progress = 0;
    reelState.activeSceneIdx = -1;
    dom.listViewport.classList.remove("is-video-playing");
    dom.listStoryFill.style.transform = "scaleX(0)";
    dom.listReelLayer.classList.remove("is-active");
    dom.listReelImgA.classList.remove("is-visible");
    dom.listReelImgB.classList.remove("is-visible");
    if (dom.listHeroVideo) {
      try { dom.listHeroVideo.pause(); dom.listHeroVideo.currentTime = 0; } catch (e) {}
      dom.listHeroVideo.hidden = true;
    }
    dom.listHeroImg.style.opacity = "1";
    syncActiveCircleBadge();
  }

  function scheduleListVideoAutoPlay(prod) {
    stopListMediaCompletely();
    if (!prod || state.view !== "list") return;

    var gal = (prod.gallery && prod.gallery.length) ? prod.gallery.slice() : [prod.image];
    reelState.scenes = gal.length >= 2 ? gal.slice(1).concat([gal[0]]) : gal;
    reelState.mode = prod.videoUrl ? "video" : "reel";
    if (prod.videoUrl && dom.listHeroVideo) {
      dom.listHeroVideo.src = prod.videoUrl;
      dom.listHeroVideo.currentTime = 0;
    }

    reelState.delayTimer = setTimeout(function () {
      if (state.view !== "list" || anyOverlayOpen()) return;
      startOrResumeListMedia();
    }, TIMING.listVideoDelayMs);
  }

  function startOrResumeListMedia() {
    if (state.view !== "list") return;
    clearTimeout(reelState.delayTimer);
    reelState.delayTimer = null;

    // If previous single-play finished, start fresh from beginning!
    if (reelState.status === "ended" || reelState.progress >= 0.99) {
      reelState.progress = 0;
      reelState.activeSceneIdx = -1;
      dom.listStoryFill.style.transform = "scaleX(0)";
      if (dom.listHeroVideo) { try { dom.listHeroVideo.currentTime = 0; } catch (e) {} }
    }

    reelState.status = "playing";
    dom.listViewport.classList.add("is-video-playing");

    if (reelState.mode === "video" && dom.listHeroVideo) {
      dom.listHeroVideo.hidden = false;
      dom.listHeroVideo.play().catch(function () {});
    } else {
      dom.listReelLayer.classList.add("is-active");
      updateReelScene(reelState, dom.listReelImgA, dom.listReelImgB, reelState.progress, true);
    }
    syncActiveCircleBadge();
  }

  function pauseListMediaToFrontImage(markEnded) {
    clearTimeout(reelState.delayTimer);
    reelState.delayTimer = null;
    reelState.status = markEnded ? "ended" : "paused";
    if (markEnded) {
      reelState.progress = 0;
      reelState.activeSceneIdx = -1;
      dom.listStoryFill.style.transform = "scaleX(0)";
    }
    dom.listViewport.classList.remove("is-video-playing");

    if (reelState.mode === "video" && dom.listHeroVideo) {
      try {
        dom.listHeroVideo.pause();
        if (markEnded) dom.listHeroVideo.currentTime = 0;
      } catch (e) {}
      dom.listHeroVideo.hidden = true;
    }
    dom.listReelLayer.classList.remove("is-active");
    dom.listReelImgA.classList.remove("is-visible");
    dom.listReelImgB.classList.remove("is-visible");
    dom.listHeroImg.style.opacity = "1";
    syncActiveCircleBadge();
  }

  function toggleCenterCircleMedia() {
    try { if (navigator.vibrate) navigator.vibrate(8); } catch (e) {}
    if (reelState.status === "playing") pauseListMediaToFrontImage(false);
    else startOrResumeListMedia();
  }

  function updateReelScene(stObj, imgA, imgB, progress01, forceScene) {
    var scenes = stObj.scenes;
    if (!scenes.length) return;
    var count = scenes.length;
    var scaled = Math.min(count - 0.0001, Math.max(0, progress01 * count));
    var sIdx = Math.floor(scaled);
    var localP = scaled - sIdx;
    var curSrc = scenes[sIdx];
    var editorial = isEditorialSlide(curSrc);

    if (sIdx !== stObj.activeSceneIdx || forceScene) {
      stObj.activeSceneIdx = sIdx;
      var inEl = stObj.usingSlotA ? imgA : imgB;
      var outEl = stObj.usingSlotA ? imgB : imgA;
      inEl.src = curSrc;
      inEl.classList.toggle("is-editorial-slide", editorial);
      inEl.classList.add("is-visible");
      outEl.classList.remove("is-visible");
      stObj.usingSlotA = !stObj.usingSlotA;
    }

    var curEl = stObj.usingSlotA ? imgB : imgA;
    if (editorial) {
      var edZoom = 1.00 + localP * 0.036;
      var edPanY = (localP - 0.5) * -6;
      curEl.style.transform = "translate3d(0," + edPanY.toFixed(1) + "px,0) scale(" + edZoom.toFixed(4) + ")";
    } else {
      var zoom = 1.02 + localP * 0.065;
      var panX = (sIdx % 2 === 0 ? 1 : -1) * (localP - 0.5) * 10;
      var panY = (localP - 0.5) * -8;
      curEl.style.transform = "translate3d(" + panX.toFixed(1) + "px," + panY.toFixed(1) + "px,0) scale(" + zoom.toFixed(4) + ")";
    }
  }

  function tickListMedia(dt) {
    if (state.view !== "list" || reelState.status !== "playing" || anyOverlayOpen()) return;
    if (reelState.mode === "video" && dom.listHeroVideo && dom.listHeroVideo.duration) {
      reelState.progress = Math.max(0, Math.min(1, dom.listHeroVideo.currentTime / dom.listHeroVideo.duration));
      dom.listStoryFill.style.transform = "scaleX(" + reelState.progress.toFixed(4) + ")";
      if (dom.listHeroVideo.ended) pauseListMediaToFrontImage(true);
    } else {
      reelState.progress += (dt * 1000) / TIMING.listReelDurationMs;
      if (reelState.progress >= 1) {
        // SINGLE-PLAY COMPLETE: Stop cleanly, hide progress bar, restore bottle, caption & normal circles!
        pauseListMediaToFrontImage(true);
        return;
      }
      updateReelScene(reelState, dom.listReelImgA, dom.listReelImgB, reelState.progress, false);
      dom.listStoryFill.style.transform = "scaleX(" + reelState.progress.toFixed(4) + ")";
    }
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
      scrollPos = normalizePos(state.listIndex);
      prevScrollPos = scrollPos;
      activeProdIdx = -1;
      renderRibbon(null);
      swapBackgroundCategory(catLabel(activeCatId || "men"), true);
      dom.catPillLabel.textContent = catLabel(activeCatId || "men");
      renderCatPopup();
    } else {
      dom.ribbonViewport.hidden = true;
      dom.listViewport.hidden = false;
      state.listIndex = activeProdIdx >= 0 ? activeProdIdx : 0;
      renderListView();
    }
  }

  function renderListView() {
    var total = nodes.length;
    if (!total) return;
    state.listIndex = ((state.listIndex % total) + total) % total;

    var node = nodes[state.listIndex];
    var prod = node.prod;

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

    activeCatId = prod.category;
    document.body.setAttribute("data-active-cat", prod.category);
    dom.catPillLabel.textContent = catLabel(prod.category);
    renderCatPopup();

    var track = dom.listCirclesTrack;
    track.innerHTML = "";
    [-2, -1, 0, 1, 2].forEach(function (off) {
      var idx = (state.listIndex + off + total) % total;
      var item = nodes[idx].prod;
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
        if (isCenter) toggleCenterCircleMedia();
        else {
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

    var currentSelected = activeCatId || "men";

    CATS.forEach(function (c) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "cat-popup-opt" + (currentSelected === c.id ? " is-active" : "");
      btn.setAttribute("role", "menuitemradio");
      btn.setAttribute("aria-checked", String(currentSelected === c.id));
      btn.innerHTML =
        '<span class="cat-popup-thumb"><img src="' + c.thumb + '" alt="" /></span>' +
        '<span class="cat-popup-meta"><strong>' + catLabel(c.id) + '</strong><small>' + c.subtitle + '</small></span>';
      btn.addEventListener("click", function () {
        closeCatPopup();
        if (!catMeta[c.id]) return;
        if (state.view === "grid") jumpToIndex(catMeta[c.id].firstIdx);
        else {
          state.listIndex = catMeta[c.id].firstIdx;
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

  /* ==================== 5. 60FPS GPU PRODUCT DETAIL PAGE (SINGLE-PLAY + ZERO-LAG!) ==================== */
  function stopPdpMediaCompletely() {
    clearTimeout(pdpMedia.delayTimer);
    pdpMedia.delayTimer = null;
    pdpMedia.status = "idle";
    pdpMedia.progress = 0;
    pdpMedia.activeSceneIdx = -1;
    dom.pdpReelLayer.classList.remove("is-active");
    dom.pdpReelImgA.classList.remove("is-visible");
    dom.pdpReelImgB.classList.remove("is-visible");
    if (dom.pdpHeroVideo) {
      try { dom.pdpHeroVideo.pause(); dom.pdpHeroVideo.currentTime = 0; } catch (e) {}
      dom.pdpHeroVideo.hidden = true;
    }
    dom.pdpHeroImg.style.opacity = "1";
    updatePdpMediaBadge();
  }

  function schedulePdpAutoVideo(prod) {
    stopPdpMediaCompletely();
    if (!prod || !state.pdpOpen) return;

    var gal = (prod.gallery && prod.gallery.length) ? prod.gallery.slice() : [prod.image];
    pdpMedia.scenes = gal.length >= 2 ? gal.slice(1).concat([gal[0]]) : gal;
    pdpMedia.mode = prod.videoUrl ? "video" : "reel";
    if (prod.videoUrl && dom.pdpHeroVideo) {
      dom.pdpHeroVideo.src = prod.videoUrl;
      dom.pdpHeroVideo.currentTime = 0;
    }

    pdpMedia.delayTimer = setTimeout(function () {
      if (!state.pdpOpen || dom.pdpScrollBody.scrollTop > 14 || state.cartOpen) return;
      startOrResumePdpMedia();
    }, TIMING.pdpVideoDelayMs);
  }

  function startOrResumePdpMedia() {
    if (!state.pdpOpen) return;
    clearTimeout(pdpMedia.delayTimer);
    pdpMedia.delayTimer = null;

    if (pdpMedia.status === "ended" || pdpMedia.progress >= 0.99) {
      pdpMedia.progress = 0;
      pdpMedia.activeSceneIdx = -1;
      if (dom.pdpHeroVideo) { try { dom.pdpHeroVideo.currentTime = 0; } catch (e) {} }
    }

    pdpMedia.status = "playing";

    if (pdpMedia.mode === "video" && dom.pdpHeroVideo) {
      dom.pdpHeroVideo.hidden = false;
      dom.pdpHeroVideo.play().catch(function () {});
    } else {
      dom.pdpHeroImg.style.opacity = "0";
      dom.pdpReelLayer.classList.add("is-active");
      updateReelScene(pdpMedia, dom.pdpReelImgA, dom.pdpReelImgB, pdpMedia.progress, true);
    }
    updatePdpMediaBadge();
  }

  function pausePdpMediaToFrontImage(markEnded) {
    clearTimeout(pdpMedia.delayTimer);
    pdpMedia.delayTimer = null;
    if (pdpMedia.status === "idle") return;
    pdpMedia.status = markEnded ? "ended" : "paused";
    if (markEnded) {
      pdpMedia.progress = 0;
      pdpMedia.activeSceneIdx = -1;
    }

    if (pdpMedia.mode === "video" && dom.pdpHeroVideo) {
      try {
        dom.pdpHeroVideo.pause();
        if (markEnded) dom.pdpHeroVideo.currentTime = 0;
      } catch (e) {}
      dom.pdpHeroVideo.hidden = true;
    }
    dom.pdpReelLayer.classList.remove("is-active");
    dom.pdpReelImgA.classList.remove("is-visible");
    dom.pdpReelImgB.classList.remove("is-visible");
    dom.pdpHeroImg.style.opacity = "1";
    updatePdpMediaBadge();
  }

  function togglePdpHeroMedia() {
    if (!state.pdpOpen) return;
    try { if (navigator.vibrate) navigator.vibrate(8); } catch (e) {}
    if (pdpMedia.status === "playing") pausePdpMediaToFrontImage(false);
    else startOrResumePdpMedia();
  }

  function updatePdpMediaBadge() {
    if (!dom.pdpMediaBadge) return;
    if (pdpMedia.status === "playing") {
      dom.pdpMediaBadge.textContent = "❚❚ Tap to pause";
      dom.pdpMediaBadge.classList.add("is-show");
    } else if (pdpMedia.status === "paused") {
      dom.pdpMediaBadge.textContent = "▶ Tap to resume";
      dom.pdpMediaBadge.classList.add("is-show");
    } else if (pdpMedia.status === "ended") {
      dom.pdpMediaBadge.textContent = "▶ Tap to replay";
      dom.pdpMediaBadge.classList.add("is-show");
    } else {
      dom.pdpMediaBadge.classList.remove("is-show");
    }
  }

  function tickPdpMedia(dt) {
    if (!state.pdpOpen || pdpMedia.status !== "playing" || state.cartOpen || state.cartClosing) return;
    if (pdpMedia.mode === "reel") {
      pdpMedia.progress += (dt * 1000) / TIMING.pdpReelDurationMs;
      if (pdpMedia.progress >= 1) {
        pausePdpMediaToFrontImage(true);
        return;
      }
      updateReelScene(pdpMedia, dom.pdpReelImgA, dom.pdpReelImgB, pdpMedia.progress, false);
    }
  }

  function populatePdpContent(prod) {
    state.pdpProduct = prod;
    state.pdpVariantIdx = 0;
    state.pdpQty = 1;

    var catObj = CATS.find(function (c) { return c.id === prod.category; });
    dom.pdpTitleLine1.textContent = prod.titlePart1 || prod.name.split(" ")[0];
    dom.pdpTitleLine2.textContent = prod.titlePart2 || prod.name.split(" ").slice(1).join(" ");
    dom.pdpHeroImg.src = prod.image;
    dom.pdpHeroImg.alt = prod.name;
    dom.pdpCatKicker.textContent = (catObj ? (catObj.label + " · " + catObj.subtitle) : prod.category).toUpperCase();

    dom.pdpStoryReveal.innerHTML = "";
    pdpRevealWords = [];
    var words = (prod.story || "").trim().split(/\s+/);
    words.forEach(function (w, idx) {
      var sp = document.createElement("span");
      sp.className = "reveal-word";
      sp.textContent = w + (idx < words.length - 1 ? " " : "");
      dom.pdpStoryReveal.appendChild(sp);
      pdpRevealWords.push(sp);
    });

    var imgs = (prod.gallery && prod.gallery.length) ? prod.gallery : [prod.image];
    dom.pdpGalleryStrip.innerHTML = "";
    imgs.forEach(function (src, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "pdp-gal-thumb" + (i === 0 ? " is-active" : "");
      b.innerHTML = '<img src="' + src + '" alt="" />';
      b.addEventListener("click", function () {
        pausePdpMediaToFrontImage(false);
        dom.pdpHeroImg.src = src;
        dom.pdpGalleryStrip.querySelectorAll(".pdp-gal-thumb").forEach(function (el, k) {
          el.classList.toggle("is-active", k === i);
        });
      });
      dom.pdpGalleryStrip.appendChild(b);
    });

    if (prod.variants && prod.variants.length) {
      dom.pdpVariantsBlock.hidden = false;
      dom.pdpVariantsRow.innerHTML = "";
      prod.variants.forEach(function (v, idx) {
        var vb = document.createElement("button");
        vb.type = "button";
        vb.className = "pdp-var-btn" + (idx === 0 ? " is-active" : "");
        vb.textContent = v.label;
        vb.addEventListener("click", function () {
          state.pdpVariantIdx = idx;
          dom.pdpVariantsRow.querySelectorAll(".pdp-var-btn").forEach(function (el, k) {
            el.classList.toggle("is-active", k === idx);
          });
          syncPdpCardValues();
        });
        dom.pdpVariantsRow.appendChild(vb);
      });
    } else {
      dom.pdpVariantsBlock.hidden = true;
    }

    dom.pdpHerbsRow.innerHTML = "";
    (prod.herbs || []).forEach(function (h) {
      var s = document.createElement("span");
      s.className = "pdp-herb-tag";
      s.textContent = h;
      dom.pdpHerbsRow.appendChild(s);
    });

    dom.pdpMetaGrid.innerHTML = "";
    Object.keys(prod.meta || {}).forEach(function (k) {
      var c = document.createElement("div");
      c.className = "pdp-meta-cell dt-write-block";
      c.innerHTML = "<small>" + k + "</small><strong>" + prod.meta[k] + "</strong>";
      dom.pdpMetaGrid.appendChild(c);
    });

    dom.pdpRatingPill.textContent = "★ " + (prod.rating || 4.9) + " · " + (prod.reviewCount || 18) + " reviews";
    dom.pdpReviewsList.innerHTML = "";
    (prod.reviews || []).forEach(function (r) {
      var rc = document.createElement("div");
      rc.className = "pdp-review-card dt-write-block";
      rc.innerHTML =
        '<div class="pdp-review-head"><strong>' + r.author + ' · ' + r.city + '</strong><span>' + "★".repeat(r.rating || 5) + ' · ' + r.date + '</span></div>' +
        '<p class="dt-write-line">' + r.text + '</p>';
      dom.pdpReviewsList.appendChild(rc);
    });

    dom.pdpFaqsList.innerHTML = "";
    (prod.faqs || []).forEach(function (f) {
      var d = document.createElement("details");
      d.className = "faq-item dt-write-block";
      d.innerHTML = "<summary>" + f.q + "</summary><p>" + f.a + "</p>";
      dom.pdpFaqsList.appendChild(d);
    });

    dom.pdpScrollBody.scrollTop = 0;
    dom.pdpHeroTitleWrap.style.transform = "translate3d(0,0,0)";
    dom.pdpHeroTitleWrap.style.opacity = "1";
    dom.pdpMediaBox.style.transform = "scale(1)";
    dom.pdpMediaBox.style.opacity = "1";
    dom.pdpActionCard.classList.remove("is-compact");
    setActivePdpChip("pdpSecDetails");
    syncPdpCardValues();
    observeWriteReveals("pdp", dom.pdpScrollBody);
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

  function syncPdpCardValues() {
    var p = state.pdpProduct;
    if (!p) return;
    var info = getActivePdpPrice();
    dom.pdpCardThumb.src = p.image;
    dom.pdpCardName.textContent = p.name;
    dom.pdpCardSale.textContent = fmtPrice(info.price * state.pdpQty);
    dom.pdpCardMrp.textContent = fmtPrice(info.mrp * state.pdpQty);
    dom.pdpCardSize.textContent = info.size ? ("· " + info.size) : "";
    dom.pdpQtyVal.textContent = String(state.pdpQty);
    dom.pdpAddCartLabel.textContent = "ADD";
  }

  function setActivePdpChip(secId) {
    document.querySelectorAll("[data-pdp-jump]").forEach(function (b) {
      b.classList.toggle("is-active", b.getAttribute("data-pdp-jump") === secId);
    });
  }

  function updatePdpScrollEffects() {
    if (!state.pdpOpen) return;
    var st = dom.pdpScrollBody.scrollTop;
    var vh = dom.pdpPage.clientHeight || window.innerHeight || 800;

    if (st > 10) {
      if (pdpMedia.delayTimer) { clearTimeout(pdpMedia.delayTimer); pdpMedia.delayTimer = null; }
      if (pdpMedia.status === "playing") pausePdpMediaToFrontImage(false);
    }

    var titleOp = Math.max(0, 1 - st / 150);
    var titleY = Math.min(22, st * 0.15);
    dom.pdpHeroTitleWrap.style.opacity = titleOp.toFixed(3);
    dom.pdpHeroTitleWrap.style.transform = "translate3d(0," + (-titleY).toFixed(1) + "px,0)";

    var recess = Math.min(1, st / (vh * 0.72));
    var boxScale = 1 + recess * 0.04;
    var boxOp = 1 - recess * 0.56;
    dom.pdpMediaBox.style.transform = "scale(" + boxScale.toFixed(3) + ")";
    dom.pdpMediaBox.style.opacity = boxOp.toFixed(3);

    dom.pdpActionCard.classList.toggle("is-compact", st > 84);

    if (pdpRevealWords.length && dom.pdpStoryReveal) {
      var sRect = dom.pdpStoryReveal.getBoundingClientRect();
      var p = Math.max(0, Math.min(1, (vh * 0.80 - sRect.top) / Math.max(120, sRect.height + vh * 0.14)));
      var totalW = pdpRevealWords.length;
      for (var i = 0; i < totalW; i++) {
        var wp = Math.max(0, Math.min(1, (p * (totalW + 2.4) - i) / 2.4));
        pdpRevealWords[i].style.opacity = (0.20 + wp * 0.80).toFixed(2);
      }
    }

    var faqTop = dom.pdpSecFaq.getBoundingClientRect().top;
    var revTop = dom.pdpSecReviews.getBoundingClientRect().top;
    if (faqTop < vh * 0.55) setActivePdpChip("pdpSecFaq");
    else if (revTop < vh * 0.55) setActivePdpChip("pdpSecReviews");
    else setActivePdpChip("pdpSecDetails");
  }

  /* 60fps PURE-GPU OPEN:
     - From List View: seamless zero-jump GPU lift (bottle already matches exact 74% hero framing!)
     - From Grid View: pure GPU translate3d+scale card glide (ZERO top/left/width/height reflow!) */
  function openProductPage(prod, sourceRect, originView) {
    if (loaderActive || !prod || state.pdpOpen) return;
    clearListTimers(pdpAnimTimers);
    closeCatPopup(); closeMenu(false, true); closeUserMenu(false, true); closeCartDrawer(false, true); closeInfoSheet();

    if (state.view === "list") {
      if (reelState.delayTimer) { clearTimeout(reelState.delayTimer); reelState.delayTimer = null; }
      if (reelState.status === "playing") pauseListMediaToFrontImage(false);
    }

    populatePdpContent(prod);
    state.pdpOpen = true;
    state.pdpOriginView = originView || state.view;
    try { if (navigator.vibrate) navigator.vibrate(10); } catch (e) {}

    if (state.pdpOriginView === "list") {
      // SEAMLESS LIST -> PDP: Zero shrinking box, zero double-bottle, pure 60fps GPU lift!
      state.pdpSourceRect = null;
      dom.pdpZoomGhost.style.visibility = "hidden";
      dom.pdpZoomGhost.style.opacity = "0";
      dom.pdpZoomBackdrop.classList.remove("is-open");

      dom.pdpPage.classList.remove("is-closing-slide", "is-title-in", "is-dock-in", "is-open");
      dom.pdpPage.classList.add("is-instant", "is-list-enter");
      void dom.pdpPage.offsetWidth;
      dom.pdpPage.classList.remove("is-instant");

      requestAnimationFrame(function () {
        document.body.classList.add("is-pdp-open");
        dom.pdpPage.classList.remove("is-list-enter");
        dom.pdpPage.classList.add("is-open");
        dom.pdpPage.setAttribute("aria-hidden", "false");
        updatePdpScrollEffects();
      });

      pdpAnimTimers.push(setTimeout(function () {
        if (state.pdpOpen) dom.pdpPage.classList.add("is-title-in");
      }, TIMING.pdpListLiftMs + TIMING.pdpTitleDelayMs));

      pdpAnimTimers.push(setTimeout(function () {
        if (state.pdpOpen) dom.pdpPage.classList.add("is-dock-in");
        schedulePdpAutoVideo(prod);
      }, TIMING.pdpListLiftMs + TIMING.pdpDockDelayMs));
      return;
    }

    // PURE-GPU GRID CARD -> PDP HERO GLIDE (ZERO layout thrashing!)
    var vpRect = dom.ribbonViewport.getBoundingClientRect();
    var targetLeft = Math.round(vpRect.left || 0);
    var targetW = Math.round(vpRect.width || window.innerWidth);
    var targetH = Math.round((vpRect.height || window.innerHeight) * 0.74);

    var sr = (sourceRect && sourceRect.width > 12) ? {
      top: Math.round(sourceRect.top),
      left: Math.round(sourceRect.left),
      width: Math.round(sourceRect.width),
      height: Math.round(sourceRect.height)
    } : {
      top: Math.round(targetH * 0.32),
      left: Math.round(targetLeft + targetW * 0.25),
      width: Math.round(metrics.cardW),
      height: Math.round(metrics.cardH)
    };
    state.pdpSourceRect = sr;

    var sx = sr.width / Math.max(1, targetW);
    var sy = sr.height / Math.max(1, targetH);
    var dx = sr.left - targetLeft;
    var dy = sr.top;

    dom.pdpPage.classList.remove("is-closing-slide", "is-list-enter", "is-title-in", "is-dock-in", "is-open");
    dom.pdpZoomBackdrop.classList.add("is-open");

    var ghost = dom.pdpZoomGhost;
    dom.pdpZoomGhostImg.src = prod.image;
    ghost.style.transition = "none";
    ghost.style.left = targetLeft + "px";
    ghost.style.top = "0px";
    ghost.style.width = targetW + "px";
    ghost.style.height = targetH + "px";
    ghost.style.borderRadius = "18px";
    ghost.style.transform = "translate3d(" + dx.toFixed(1) + "px," + dy.toFixed(1) + "px,0) scale(" + sx.toFixed(4) + "," + sy.toFixed(4) + ")";
    ghost.style.opacity = "1";
    ghost.style.visibility = "visible";
    void ghost.offsetWidth;

    ghost.style.transition =
      "transform " + TIMING.pdpGridZoomMs + "ms cubic-bezier(0.22, 1, 0.36, 1), " +
      "border-radius " + Math.round(TIMING.pdpGridZoomMs * 0.85) + "ms cubic-bezier(0.22, 1, 0.36, 1)";

    requestAnimationFrame(function () {
      ghost.style.transform = "translate3d(0,0,0) scale(1,1)";
      ghost.style.borderRadius = "0px";
    });

    // Clean 1-frame zero-flicker handoff right as ghost lands (NO overlapping mid-flight double bottle!)
    pdpAnimTimers.push(setTimeout(function () {
      if (!state.pdpOpen) return;
      document.body.classList.add("is-pdp-open");
      dom.pdpPage.classList.add("is-instant", "is-open");
      dom.pdpPage.setAttribute("aria-hidden", "false");
      updatePdpScrollEffects();
      void dom.pdpPage.offsetWidth;
      dom.pdpPage.classList.remove("is-instant");

      ghost.style.opacity = "0";
      ghost.style.visibility = "hidden";
      dom.pdpZoomBackdrop.classList.remove("is-open");
      schedulePdpAutoVideo(prod);
    }, TIMING.pdpGridZoomMs));

    pdpAnimTimers.push(setTimeout(function () {
      if (state.pdpOpen) dom.pdpPage.classList.add("is-title-in");
    }, TIMING.pdpGridZoomMs + TIMING.pdpTitleDelayMs));

    pdpAnimTimers.push(setTimeout(function () {
      if (state.pdpOpen) dom.pdpPage.classList.add("is-dock-in");
    }, TIMING.pdpGridZoomMs + TIMING.pdpDockDelayMs));
  }

  /* 60fps PURE-GPU CLOSE (Matches Origin View Cleanly!) */
  function closeProductPage() {
    if (!state.pdpOpen) return;
    clearListTimers(pdpAnimTimers);
    stopPdpMediaCompletely();
    state.pdpOpen = false;
    dom.pdpZoomBackdrop.classList.remove("is-open");

    var nearTop = dom.pdpScrollBody.scrollTop < 120;
    var orig = state.pdpSourceRect;

    if (state.pdpOriginView === "grid" && nearTop && orig && state.pdpProduct) {
      var vpRect = dom.ribbonViewport.getBoundingClientRect();
      var targetLeft = Math.round(vpRect.left || 0);
      var targetW = Math.round(vpRect.width || window.innerWidth);
      var targetH = Math.round((vpRect.height || window.innerHeight) * 0.74);

      var sx = orig.width / Math.max(1, targetW);
      var sy = orig.height / Math.max(1, targetH);
      var dx = orig.left - targetLeft;
      var dy = orig.top;

      var ghost = dom.pdpZoomGhost;
      dom.pdpZoomGhostImg.src = state.pdpProduct.image;
      ghost.style.transition = "none";
      ghost.style.left = targetLeft + "px";
      ghost.style.top = "0px";
      ghost.style.width = targetW + "px";
      ghost.style.height = targetH + "px";
      ghost.style.borderRadius = "0px";
      ghost.style.transform = "translate3d(0,0,0) scale(1,1)";
      ghost.style.opacity = "1";
      ghost.style.visibility = "visible";
      void ghost.offsetWidth;

      dom.pdpPage.classList.add("is-instant");
      dom.pdpPage.classList.remove("is-dock-in", "is-title-in", "is-open");
      dom.pdpPage.setAttribute("aria-hidden", "true");
      document.body.classList.remove("is-pdp-open");
      void dom.pdpPage.offsetWidth;
      dom.pdpPage.classList.remove("is-instant");

      ghost.style.transition =
        "transform 0.42s cubic-bezier(0.32, 0, 0.2, 1), " +
        "border-radius 0.36s cubic-bezier(0.32, 0, 0.2, 1), " +
        "opacity 0.18s ease 0.24s";

      requestAnimationFrame(function () {
        ghost.style.transform = "translate3d(" + dx.toFixed(1) + "px," + dy.toFixed(1) + "px,0) scale(" + sx.toFixed(4) + "," + sy.toFixed(4) + ")";
        ghost.style.borderRadius = "18px";
        ghost.style.opacity = "0";
      });

      pdpAnimTimers.push(setTimeout(function () { ghost.style.visibility = "hidden"; }, 440));
    } else {
      // Silky 60fps reverse fade/glide back to List View (or scrolled PDP close)
      dom.pdpPage.classList.remove("is-dock-in", "is-title-in");
      dom.pdpPage.classList.add(state.pdpOriginView === "list" && nearTop ? "is-list-enter" : "is-closing-slide");
      document.body.classList.remove("is-pdp-open");
      pdpAnimTimers.push(setTimeout(function () {
        dom.pdpPage.classList.remove("is-open", "is-list-enter", "is-closing-slide");
        dom.pdpPage.setAttribute("aria-hidden", "true");
      }, 300));
    }
  }

  /* ==================== 6. CORNER-MORPH DRAWERS ==================== */
  function closeAllPopups() {
    closeCatPopup();
    closeMenu(false, true);
    closeUserMenu(false, true);
    closeCartDrawer(false, true);
    closeInfoSheet();
  }

  function openMenu() {
    if (loaderActive || state.menuOpen) return;
    clearListTimers(menuCloseTimers);
    closeCatPopup(); closeUserMenu(false, true); closeCartDrawer(false, true); closeInfoSheet();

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
    closeCatPopup(); closeMenu(false, true); closeCartDrawer(false, true); closeInfoSheet();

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

  function openCartDrawer() {
    if (loaderActive || state.cartOpen) return;
    clearListTimers(cartCloseTimers);
    closeCatPopup(); closeMenu(false, true); closeUserMenu(false, true); closeInfoSheet();

    if (state.pdpOpen && pdpMedia.status === "playing") pausePdpMediaToFrontImage(false);

    state.cartOpen = true;
    state.cartClosing = false;
    cartOpenedAt = performance.now();
    renderCartDrawer();
    try { if (navigator.vibrate) navigator.vibrate(8); } catch (e) {}

    var aRect = dom.cartDrawerAnchor.getBoundingClientRect();
    var fullW = Math.round(aRect.width || (metrics.shellW - 16));
    var fullH = Math.round(aRect.height || (metrics.vh - 16));
    dom.cartDrawerInner.style.width = fullW + "px";
    dom.cartDrawerInner.style.height = fullH + "px";

    dom.cartDrawerPanel.classList.remove("is-closing");
    dom.cartDrawerPanel.style.width = "38px";
    dom.cartDrawerPanel.style.height = "38px";
    void dom.cartDrawerPanel.offsetWidth;

    document.body.classList.add("is-cart-open");
    dom.cartScrim.classList.add("is-open");
    dom.cartDrawerPanel.classList.add("is-open");
    dom.cartDrawerPanel.setAttribute("aria-hidden", "false");
    dom.cartToggleBtn.setAttribute("aria-expanded", "true");

    requestAnimationFrame(function () {
      dom.cartDrawerPanel.style.width = fullW + "px";
      dom.cartDrawerPanel.style.height = fullH + "px";
    });

    setTimeout(function () {
      if (state.cartOpen) observeWriteReveals("cart", dom.cartScrollBody);
    }, 240);
  }

  function closeCartDrawer(fromScrim, immediate) {
    if (!state.cartOpen && !state.cartClosing) return;
    if (fromScrim === true && performance.now() - cartOpenedAt < 280) return;

    clearListTimers(cartCloseTimers);
    state.cartOpen = false;
    dom.cartToggleBtn.setAttribute("aria-expanded", "false");

    if (immediate) {
      state.cartClosing = false;
      document.body.classList.remove("is-cart-open");
      dom.cartScrim.classList.remove("is-open");
      dom.cartDrawerPanel.classList.remove("is-open", "is-closing");
      dom.cartDrawerPanel.style.width = "38px";
      dom.cartDrawerPanel.style.height = "38px";
      dom.cartDrawerPanel.setAttribute("aria-hidden", "true");
      return;
    }

    state.cartClosing = true;
    dom.cartDrawerPanel.classList.add("is-closing");
    dom.cartScrim.classList.remove("is-open");

    cartCloseTimers.push(setTimeout(function () {
      dom.cartDrawerPanel.classList.remove("is-open");
      dom.cartDrawerPanel.style.width = "38px";
      dom.cartDrawerPanel.style.height = "38px";
      dom.cartDrawerPanel.setAttribute("aria-hidden", "true");
      document.body.classList.remove("is-cart-open");
    }, 115));

    cartCloseTimers.push(setTimeout(function () {
      dom.cartDrawerPanel.classList.remove("is-closing");
      state.cartClosing = false;
    }, 510));
  }

  /* ==================== 7. ACCOUNT, CART CONTENT & INFO SHEETS ==================== */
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
      state.cart.push({ key: key, id: prod.id, name: prod.name, size: size, price: price, image: prod.image, qty: qty });
    }
    saveCart();
    try { if (navigator.vibrate) navigator.vibrate(10); } catch (e) {}
    showToast(prod.name + " added to cart");
  }

  function updateCartBadge() {
    var total = state.cart.reduce(function (s, c) { return s + (c.qty || 0); }, 0);
    dom.cartCountBadge.hidden = total <= 0;
    dom.cartCountBadge.textContent = String(total);
    if (dom.pdpBagCount) {
      dom.pdpBagCount.hidden = total <= 0;
      dom.pdpBagCount.textContent = String(total);
    }
    if (dom.cartHeaderMeta) {
      dom.cartHeaderMeta.textContent = total + (total === 1 ? " ITEM" : " ITEMS");
    }
  }

  function renderCartDrawer() {
    var wrap = dom.cartItemsList;
    wrap.innerHTML = "";
    updateCartBadge();

    if (!state.cart.length) {
      wrap.innerHTML = '<div class="cart-empty-msg dt-write-line">Abhi aapke cart mein koi product nahi hai.</div>';
      dom.cartFooter.hidden = true;
      dom.cartPromiseNotes.querySelectorAll(".cart-promise-line").forEach(function (el) { el.classList.add("dt-write-line"); });
      return;
    }
    var sub = 0;
    state.cart.forEach(function (item, idx) {
      sub += item.price * item.qty;
      var row = document.createElement("div");
      row.className = "cart-row dt-write-block";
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
        renderCartDrawer();
        observeWriteReveals("cart", dom.cartScrollBody);
      });
    });
    wrap.querySelectorAll("[data-inc]").forEach(function (b) {
      b.addEventListener("click", function () {
        var i = Number(b.getAttribute("data-inc"));
        state.cart[i].qty += 1;
        saveCart();
        renderCartDrawer();
        observeWriteReveals("cart", dom.cartScrollBody);
      });
    });
    dom.cartSubtotalVal.textContent = fmtPrice(sub);
    dom.cartFooter.hidden = false;
    dom.cartPromiseNotes.querySelectorAll(".cart-promise-line").forEach(function (el) { el.classList.add("dt-write-line"); });
  }

  function openInfoSheet(type) {
    closeAllPopups();
    state.infoOpen = true;
    var body = dom.infoSheetBody;
    body.innerHTML = "";
    if (type === "story") {
      dom.infoSheetTitle.textContent = t("menuStory");
      var h = '<h4 class="dt-write-block">Rooted in Earth, Crafted Slowly</h4>';
      STORY_PARAGRAPHS.forEach(function (p) { h += '<p class="dt-write-line">' + p + "</p>"; });
      body.innerHTML = h;
    } else if (type === "faq") {
      dom.infoSheetTitle.textContent = t("menuFaq");
      GLOBAL_FAQS.forEach(function (f) {
        var d = document.createElement("details");
        d.className = "faq-item dt-write-block";
        d.innerHTML = "<summary>" + f.q + "</summary><p>" + f.a + "</p>";
        body.appendChild(d);
      });
    } else if (type === "track") {
      dom.infoSheetTitle.textContent = t("menuTrack");
      body.innerHTML =
        '<p class="dt-write-line">Apna Order ID ya registered 10-digit mobile number daalein (demo preview):</p>' +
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
    body.scrollTop = 0;
    dom.infoScrim.classList.add("is-open");
    dom.infoSheet.classList.add("is-open");
    dom.infoSheet.setAttribute("aria-hidden", "false");
    setTimeout(function () {
      if (state.infoOpen) observeWriteReveals("info", body);
    }, 180);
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
    dom.catPillLabel.textContent = catLabel(activeCatId || "men");
    renderCatPopup();
  }

  function syncAudioButtons(playing) {
    [dom.soundToggleBtn, dom.pdpSoundBtn].forEach(function (btn) {
      if (!btn) return;
      btn.classList.toggle("is-playing", !!playing);
      btn.setAttribute("aria-pressed", String(!!playing));
    });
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

    // Single-play ended events for real MP4 videos
    if (dom.listHeroVideo) {
      dom.listHeroVideo.addEventListener("ended", function () { pauseListMediaToFrontImage(true); });
    }
    if (dom.pdpHeroVideo) {
      dom.pdpHeroVideo.addEventListener("ended", function () { pausePdpMediaToFrontImage(true); });
    }

    // List View horizontal swipe + seamless tap hero photo -> PDP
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
        state.listIndex = (state.listIndex + (dx < 0 ? 1 : -1) + nodes.length) % nodes.length;
        renderListView();
      }
    }, { passive: true });
    dom.listHeroStage.addEventListener("click", function () {
      if (lSwiped || anyOverlayOpen()) return;
      var node = nodes[state.listIndex];
      if (node && node.prod) openProductPage(node.prod, null, "list");
    });

    dom.pdpScrollBody.addEventListener("scroll", function () {
      if (pdpScrollRaf) return;
      pdpScrollRaf = true;
      requestAnimationFrame(function () {
        pdpScrollRaf = false;
        updatePdpScrollEffects();
      });
    }, { passive: true });

    var tapX = 0, tapY = 0, tapAt = 0, heroDragged = false;
    dom.pdpHeroSpacer.addEventListener("touchstart", function (e) {
      if (!e.touches.length) return;
      tapX = e.touches[0].clientX;
      tapY = e.touches[0].clientY;
      tapAt = performance.now();
      heroDragged = false;
    }, { passive: true });
    dom.pdpHeroSpacer.addEventListener("touchmove", function (e) {
      if (!e.touches.length) return;
      var dy = Math.abs(e.touches[0].clientY - tapY);
      if (dy > 6) {
        heroDragged = true;
        if (pdpMedia.delayTimer) { clearTimeout(pdpMedia.delayTimer); pdpMedia.delayTimer = null; }
        if (pdpMedia.status === "playing") pausePdpMediaToFrontImage(false);
      }
    }, { passive: true });
    dom.pdpHeroSpacer.addEventListener("touchend", function (e) {
      if (!state.pdpOpen || heroDragged || dom.pdpScrollBody.scrollTop > 20) return;
      if (!e.changedTouches.length) return;
      var dist = Math.hypot(e.changedTouches[0].clientX - tapX, e.changedTouches[0].clientY - tapY);
      var dur = performance.now() - tapAt;
      if (dist < 10 && dur < 320) togglePdpHeroMedia();
    }, { passive: true });

    dom.pdpHeroSpacer.addEventListener("click", function () {
      if (("ontouchstart" in window) || !state.pdpOpen || dom.pdpScrollBody.scrollTop > 20) return;
      togglePdpHeroMedia();
    });
  }

  function anyOverlayOpen() {
    return state.menuOpen || state.menuClosing || state.userOpen || state.userClosing ||
           state.cartOpen || state.cartClosing || state.pdpOpen || state.catPopupOpen || state.infoOpen;
  }

  function startMainLoop() {
    if (mainRafId) return;
    lastTs = performance.now();

    function tick(now) {
      var dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      if (state.pdpOpen) {
        tickPdpMedia(dt);
      } else if (state.view === "grid") {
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
    if (state.pdpOpen) closeProductPage();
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

      dom.emblemWrap.style.transition = "transform " + TIMING.logoGlideMs + "ms cubic-bezier(0.45, 0, 0.20, 1)";
      requestAnimationFrame(function () {
        dom.emblemWrap.style.transform = "translate3d(" + dx.toFixed(1) + "px," + dy.toFixed(1) + "px,0) scale(" + sc.toFixed(4) + ")";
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
      "pdpZoomBackdrop", "pdpZoomGhost", "pdpZoomGhostImg", "pdpPage", "pdpBackBtn", "pdpCartBtn", "pdpBagCount",
      "pdpPinnedStage", "pdpHeroTitleWrap", "pdpTitleLine1", "pdpTitleLine2",
      "pdpMediaBox", "pdpHeroImg", "pdpHeroVideo", "pdpReelLayer", "pdpReelImgA", "pdpReelImgB", "pdpMediaBadge",
      "pdpScrollBody", "pdpHeroSpacer", "pdpSecDetails", "pdpCatKicker", "pdpStoryReveal",
      "pdpGalleryStrip", "pdpVariantsBlock", "pdpVariantsRow", "pdpHerbsRow", "pdpMetaGrid",
      "pdpSecReviews", "pdpRatingPill", "pdpReviewsList", "pdpSecFaq", "pdpFaqsList",
      "pdpFloatDock", "pdpActionCard", "pdpCardThumb", "pdpCardName", "pdpCardSale", "pdpCardMrp", "pdpCardSize",
      "pdpAddCartBtn", "pdpAddCartLabel", "pdpQtyDec", "pdpQtyVal", "pdpQtyInc", "pdpSoundBtn",
      "catPopupScrim", "bottomDock", "btnViewGrid", "btnViewList", "catPopup", "catPillBtn", "catPillLabel", "soundToggleBtn",
      "cartScrim", "cartDrawerAnchor", "cartDrawerPanel", "cartDrawerInner", "cartHeaderMeta", "cartCloseBtn",
      "cartScrollBody", "cartItemsList", "cartPromiseNotes", "cartFooter", "cartSubtotalVal", "cartClearBtn", "cartCheckoutBtn",
      "infoScrim", "infoSheet", "infoSheetTitle", "infoSheetBody", "infoCloseBtn",
      "dtToast",
      "loaderOverlay", "loaderWash", "loaderPortalOuter", "loaderPortalInner", "skipBtn",
      "loaderCenter", "emblemWrap", "progressFill", "counterText"
    ].forEach(function (id) { dom[id] = $(id); });

    window.addEventListener("dt-audio-state", function (ev) {
      syncAudioButtons(!!(ev.detail && ev.detail.playing));
    });
    function handleSoundToggle() {
      if (!window.DT_AUDIO) return;
      var playing = window.DT_AUDIO.toggle();
      syncAudioButtons(playing);
      showToast(playing ? "Ambient sound on" : "Sound muted");
    }
    dom.soundToggleBtn.addEventListener("click", handleSoundToggle);
    dom.pdpSoundBtn.addEventListener("click", handleSoundToggle);

    buildRibbon();
    attachControls();
    renderCatPopup();
    updateCartBadge();
    applyTranslations();

    if (window.DT_AUDIO && typeof window.DT_AUDIO.enableAutoPlay === "function") {
      window.DT_AUDIO.enableAutoPlay();
      syncAudioButtons(window.DT_AUDIO.isPlaying());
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
    dom.cartToggleBtn.addEventListener("click", openCartDrawer);

    document.querySelectorAll("[data-menu-action]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var act = btn.getAttribute("data-menu-action");
        if (act === "story" || act === "track" || act === "faq") openInfoSheet(act);
        else if (act === "support") {
          closeMenu(false, false);
          window.open("https://wa.me/919800000000?text=" + encodeURIComponent("Namaste! Mujhe Dharatatva products ke baare mein jaankari chahiye."), "_blank", "noopener");
        } else if (act === "replay") runSequence(true);
      });
    });

    document.querySelectorAll(".lang-opt").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.lang = btn.getAttribute("data-lang");
        applyTranslations();
      });
    });

    dom.accountLoginBtn.addEventListener("click", function () {
      var digits = (dom.accountPhoneInput.value || "").replace(/\D/g, "");
      if (digits.length !== 10) { showToast("Please enter a 10-digit mobile number"); return; }
      state.userPhone = digits;
      try { localStorage.setItem("dt_v11_phone", digits); } catch (e) {}
      syncAccountUI();
      closeUserMenu(false, false);
      showToast("Signed in as +91 " + digits);
    });
    dom.accountTrackBtn.addEventListener("click", function () { openInfoSheet("track"); });
    dom.accountBagBtn.addEventListener("click", openCartDrawer);
    dom.accountFaqBtn.addEventListener("click", function () { openInfoSheet("faq"); });

    // Grid & List Captions
    dom.gridCaptionTitleBtn.addEventListener("click", function () {
      var n = nodes[activeProdIdx];
      if (n && n.prod) openProductPage(n.prod, n.el.getBoundingClientRect(), "grid");
    });
    dom.gridQuickAddBtn.addEventListener("click", function (ev) {
      ev.stopPropagation();
      var n = nodes[activeProdIdx];
      if (n && n.prod) addToCart(n.prod);
    });

    dom.listCaptionTitleBtn.addEventListener("click", function () {
      var node = nodes[state.listIndex];
      if (node && node.prod) openProductPage(node.prod, null, "list");
    });
    dom.listAddBagBtn.addEventListener("click", function (ev) {
      ev.stopPropagation();
      var node = nodes[state.listIndex];
      if (node && node.prod) addToCart(node.prod);
    });

    // PDP Chrome & Frosted Floating Dock
    dom.pdpBackBtn.addEventListener("click", closeProductPage);
    dom.pdpCartBtn.addEventListener("click", openCartDrawer);

    document.querySelectorAll("[data-pdp-jump]").forEach(function (chip) {
      chip.addEventListener("click", function () {
        var targetId = chip.getAttribute("data-pdp-jump");
        var sec = $(targetId);
        if (!sec) return;
        pausePdpMediaToFrontImage(false);
        setActivePdpChip(targetId);
        sec.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });

    dom.pdpQtyDec.addEventListener("click", function () {
      if (state.pdpQty > 1) { state.pdpQty -= 1; syncPdpCardValues(); }
    });
    dom.pdpQtyInc.addEventListener("click", function () {
      if (state.pdpQty < 10) { state.pdpQty += 1; syncPdpCardValues(); }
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

    // Cart Drawer
    dom.cartScrim.addEventListener("click", function () { closeCartDrawer(true, false); });
    dom.cartCloseBtn.addEventListener("click", function () { closeCartDrawer(false, false); });
    dom.cartClearBtn.addEventListener("click", function () {
      state.cart = [];
      saveCart();
      renderCartDrawer();
      observeWriteReveals("cart", dom.cartScrollBody);
    });
    dom.cartCheckoutBtn.addEventListener("click", function () {
      closeCartDrawer(false, false);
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
      if (e.key === "Escape") {
        if (state.cartOpen) closeCartDrawer(false, false);
        else if (state.infoOpen || state.menuOpen || state.userOpen || state.catPopupOpen) closeAllPopups();
        else if (state.pdpOpen) closeProductPage();
      }
    });

    runSequence(false);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
