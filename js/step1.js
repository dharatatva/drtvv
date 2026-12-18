/**
 * Dharatatva — Step 1 v5 Controller
 * 1. Exact Reveal Order (ZERO double-bounce!):
 *    Loader 000%->100% + shine -> Emblem glides to header -> Rope & cards rise slowly
 *    -> ONLY AFTER cards settle stably, Top Header icons & Bottom Dock softly appear!
 * 2. Anchored Rope & Card Curve:
 *    Passes through x=0 right inside the header logo center (fades invisibly into it)
 *    and exits clearly toward the bottom-left edge!
 * 3. Instant 1-Tap Menu with klmtwine.com Corner-Morph Expand & Elastic Pull-Back Close!
 * 4. Grid -> List View syncs directly to the currently focused product!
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
    chromeRevealAfterRiseMs: 120, // Top & bottom chrome softly enter right after rope settles!
    autoDrift: true,
    autoDriftItemsPerSec: 0.14,
    idleResumeMs: 2600
  };

  var LABELS = {
    en: {
      menuStory: "Our Story",
      menuTrack: "Track Order",
      menuFaq: "FAQ",
      menuSupport: "WhatsApp Support",
      menuReplay: "Replay Intro",
      accountTitle: "Account",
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
      accountTitle: "Account",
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
    catPopupOpen: false,
    accountOpen: false,
    cartOpen: false,
    infoOpen: false,
    cart: loadCart(),
    userPhone: loadUserPhone()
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

  // Anchored curve metrics: top hits x=0 right at yLogo, bottom exits cleanly left!
  var metrics = {
    shellW: 390,
    vh: 844,
    yLogo: 26,
    cardW: 119,
    cardH: 159,
    ampX: 126,
    stepY: 176,
    omega: 2.28 * Math.PI
  };

  var timers = [];
  var menuCloseTimers = [];
  var counterRafId = null;
  var mainRafId = null;
  var lastTs = 0;
  var loaderActive = false;
  var riseActive = false;
  var riseStartTs = 0;
  var menuOpenedAt = 0;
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
      var raw = localStorage.getItem("dt_v5_cart");
      var parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) { return []; }
  }

  function saveCart() {
    try { localStorage.setItem("dt_v5_cart", JSON.stringify(state.cart)); } catch (e) {}
    updateCartBadge();
  }

  function loadUserPhone() {
    try { return localStorage.getItem("dt_v5_phone") || ""; } catch (e) { return ""; }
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
    if (counterRafId) {
      cancelAnimationFrame(counterRafId);
      counterRafId = null;
    }
  }

  function clearMenuTimers() {
    menuCloseTimers.forEach(function (id) { clearTimeout(id); });
    menuCloseTimers = [];
  }

  function gentleCounterEase(p) {
    var cubic = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
    return p * 0.55 + cubic * 0.45;
  }

  function easeOutQuint(p) {
    return 1 - Math.pow(1 - p, 5);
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
    var cw = Math.round(Math.min(130, Math.max(108, sw * 0.305)));
    var ch = Math.round(cw * 1.333);

    // Measure exact vertical center of header logo emblem so rope enters DEAD CENTER of logo!
    var yLogo = 24;
    if (dom.headerLogoImg && rect) {
      var lRect = dom.headerLogoImg.getBoundingClientRect();
      if (lRect.height > 0) {
        yLogo = (lRect.top - rect.top) + lRect.height * 0.5;
      }
    }

    metrics.shellW = sw;
    metrics.vh = vh;
    metrics.yLogo = yLogo;
    metrics.cardW = cw;
    metrics.cardH = ch;
    metrics.ampX = Math.min(144, sw * 0.325);
    metrics.stepY = Math.max(ch * 1.12, vh * 0.195);
    metrics.omega = 2.28 * Math.PI; // Guarantees x(yLogo)=0 AND clean bottom-left exit!

    nodes.forEach(function (n) {
      n.el.style.width = cw + "px";
      n.el.style.height = ch + "px";
      n.el.style.marginLeft = (-cw / 2) + "px";
      n.el.style.marginTop = (-ch / 2) + "px";
    });

    // Lock corner-menu-inner width to anchor's full width so morph never squashes text!
    if (dom.cornerMenuAnchor && dom.cornerMenuInner) {
      var aw = dom.cornerMenuAnchor.getBoundingClientRect().width || Math.min(460, sw - 20);
      dom.cornerMenuInner.style.width = Math.round(aw) + "px";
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

        cardEl.addEventListener("click", function () {
          if (wasDragged) return;
          if (idx === activeProdIdx) addToCart(prod);
          else jumpToIndex(idx);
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

    // At u=0 (exact logo center): sin(0)=0 -> x = 0!
    // At u=1 (bottom edge): sin(2.28*pi) ≈ +0.77 -> x ≈ -0.77*ampX (clean BOTTOM-LEFT exit!)
    var x = -sinT * metrics.ampX;
    var cosFront = -cosT; // +1 through center body, softer toward edges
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
    if (Math.abs(stepDelta) > 0.0005) {
      scrollDir = stepDelta >= 0 ? 1 : -1;
    }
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

      if (absD < bestDist) {
        bestDist = absD;
        bestIdx = i;
      }

      var absY = cy + d * metrics.stepY;
      var pt = curveAtY(absY);
      var cardX = pt.x;
      var cardY = pt.yOffset;
      var cardRotY = pt.rotY;
      var cardRotZ = pt.rotZ;
      var cardScale = pt.scale;
      var cardOp = pt.opac;

      // Softly dissolve card right before it enters the header logo at top (u < 0.14)
      if (pt.u < 0.14) {
        var topFade = Math.max(0, (pt.u - 0.01) / 0.13);
        cardOp *= topFade;
        cardScale *= (0.76 + 0.24 * topFade);
      }
      // Softly fade near extreme bottom exit
      if (pt.u > 0.96) {
        cardOp *= Math.max(0, 1 - (pt.u - 0.96) / 0.22);
      }

      if (typeof riseElapsed === "number") {
        var stagger = Math.max(0, (d + 2.6) * 65);
        var localP = Math.max(0, Math.min(1, (riseElapsed - stagger) / TIMING.ribbonRiseMs));
        var ep = easeOutQuint(localP);
        var inv = 1 - ep;
        cardY += inv * (vh * 0.96);
        cardX = cardX * (0.58 + 0.42 * ep) - inv * 24; // Rises gently from bottom-left!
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

    dom.pillName.textContent = node.prod.name;
    dom.pillPrice.textContent = fmtPrice(node.prod.price);
    if (!immediate) {
      dom.activeProductPill.classList.remove("is-pop");
      void dom.activeProductPill.offsetWidth;
      dom.activeProductPill.classList.add("is-pop");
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

  /* ==================== 4. VIEW SWITCHING (SYNCED TO ACTIVE PRODUCT!) ==================== */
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
      dom.listViewport.hidden = true;
      dom.ribbonViewport.hidden = false;
      dom.catPillLabel.textContent = catLabel(activeCatId || "men");
      renderCatPopup();
      renderRibbon(null);
    } else {
      dom.ribbonViewport.hidden = true;
      dom.listViewport.hidden = false;
      // Open directly on the EXACT product currently focused in Grid View!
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
    }, 65);

    dom.listHeroCat.textContent = catLabel(prod.category).toUpperCase();
    dom.listHeroName.textContent = prod.name;
    dom.listHeroPrice.textContent = fmtPrice(prod.price);
    dom.listHeroSize.textContent = "· " + (prod.sizeLabel || "");
    document.body.setAttribute("data-active-cat", prod.category);

    var track = dom.listCirclesTrack;
    track.innerHTML = "";
    var offsets = list.length >= 5 ? [-2, -1, 0, 1, 2] : list.map(function (_, i) { return i - state.listIndex; });
    offsets.forEach(function (off) {
      var idx = (state.listIndex + off + list.length) % list.length;
      var item = list[idx];
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "circle-thumb-item" + (off === 0 ? " is-active" : Math.abs(off) === 1 ? " is-near" : "");
      btn.setAttribute("aria-label", item.name);
      btn.innerHTML = '<span class="circle-thumb-inner"><img src="' + item.image + '" alt="" /></span>';
      btn.addEventListener("click", function () {
        state.listIndex = idx;
        renderListView();
      });
      track.appendChild(btn);
    });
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

  /* ==================== 5. KLMTWINE CORNER-MORPH MENU + SHEETS ==================== */
  function closeAllPopups() {
    closeCatPopup();
    closeMenu(false, true);
    closeAccountSheet();
    closeCartSheet();
    closeInfoSheet();
  }

  function openMenu() {
    if (loaderActive || state.menuOpen) return;
    clearMenuTimers();
    closeCatPopup();
    closeAccountSheet();
    closeCartSheet();
    closeInfoSheet();

    state.menuOpen = true;
    state.menuClosing = false;
    menuOpenedAt = performance.now();
    try { if (navigator.vibrate) navigator.vibrate(8); } catch (e) {}

    // Measure full natural width & height of inner content for exact unsquashed morph!
    var fullW = Math.round(dom.cornerMenuAnchor.getBoundingClientRect().width || Math.min(460, metrics.shellW - 20));
    dom.cornerMenuInner.style.width = fullW + "px";
    var fullH = Math.ceil(dom.cornerMenuInner.scrollHeight) + 2;

    dom.cornerMenuPanel.classList.remove("is-closing");
    dom.cornerMenuPanel.style.width = "40px";
    dom.cornerMenuPanel.style.height = "40px";
    void dom.cornerMenuPanel.offsetWidth; // Commit 40x40 circle start state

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
    if (fromScrim === true && performance.now() - menuOpenedAt < 300) return;

    clearMenuTimers();
    state.menuOpen = false;
    dom.menuToggleBtn.setAttribute("aria-expanded", "false");

    if (immediate) {
      state.menuClosing = false;
      document.body.classList.remove("is-menu-open");
      dom.cornerMenuScrim.classList.remove("is-open");
      dom.cornerMenuPanel.classList.remove("is-open", "is-closing");
      dom.cornerMenuPanel.style.width = "40px";
      dom.cornerMenuPanel.style.height = "40px";
      dom.cornerMenuPanel.setAttribute("aria-hidden", "true");
      return;
    }

    // Step 1: Fade links out cleanly (~120ms) while card holds shape (klmtwine.com feel!)
    state.menuClosing = true;
    dom.cornerMenuPanel.classList.add("is-closing");
    dom.cornerMenuScrim.classList.remove("is-open");

    // Step 2: Elastic snap-pull straight back into top-left 40x40 circle!
    menuCloseTimers.push(setTimeout(function () {
      dom.cornerMenuPanel.classList.remove("is-open");
      dom.cornerMenuPanel.style.width = "40px";
      dom.cornerMenuPanel.style.height = "40px";
      dom.cornerMenuPanel.setAttribute("aria-hidden", "true");
      document.body.classList.remove("is-menu-open");
    }, 115));

    // Step 3: Clean up closing flag once pull-back finishes
    menuCloseTimers.push(setTimeout(function () {
      dom.cornerMenuPanel.classList.remove("is-closing");
      state.menuClosing = false;
    }, 520));
  }

  function openAccountSheet() {
    if (loaderActive) return;
    closeAllPopups();
    state.accountOpen = true;
    syncAccountUI();
    dom.accountScrim.classList.add("is-open");
    dom.accountSheet.classList.add("is-open");
    dom.accountSheet.setAttribute("aria-hidden", "false");
  }

  function closeAccountSheet() {
    state.accountOpen = false;
    dom.accountScrim.classList.remove("is-open");
    dom.accountSheet.classList.remove("is-open");
    dom.accountSheet.setAttribute("aria-hidden", "true");
  }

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

  function addToCart(prod) {
    if (!prod) return;
    var existing = state.cart.find(function (c) { return c.id === prod.id; });
    if (existing) existing.qty += 1;
    else {
      state.cart.push({
        id: prod.id,
        name: prod.name,
        size: prod.sizeLabel || "",
        price: prod.price,
        image: prod.image,
        qty: 1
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

  /* ==================== 6. TOUCH / WHEEL CONTROLS & ANIMATION LOOP ==================== */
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
      if (e.target && e.target.closest && e.target.closest("#activeProductPill")) return;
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
      if (e.target && e.target.closest && e.target.closest("#activeProductPill")) return;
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

    // List view horizontal swipe
    var lx = 0, ly = 0;
    dom.listHeroStage.addEventListener("touchstart", function (e) {
      if (!e.touches.length) return;
      lx = e.touches[0].clientX;
      ly = e.touches[0].clientY;
    }, { passive: true });
    dom.listHeroStage.addEventListener("touchend", function (e) {
      if (!e.changedTouches.length) return;
      var dx = e.changedTouches[0].clientX - lx;
      var dy = e.changedTouches[0].clientY - ly;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        var list = getListProducts();
        state.listIndex = (state.listIndex + (dx < 0 ? 1 : -1) + list.length) % list.length;
        renderListView();
      }
    }, { passive: true });
  }

  function anyOverlayOpen() {
    return state.menuOpen || state.menuClosing || state.catPopupOpen || state.accountOpen || state.cartOpen || state.infoOpen;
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
            // ONLY NOW that rope & cards have stably settled: gently reveal top & bottom chrome!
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
      }

      mainRafId = requestAnimationFrame(tick);
    }

    mainRafId = requestAnimationFrame(tick);
  }

  /* ==================== 7. STRICT CHOREOGRAPHED LOADER (ZERO DOUBLE-BOUNCE!) ==================== */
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

    // Strictly hide ALL chrome (top icons, bottom dock, active pill) until final settle!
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
      // Note: body still does NOT have .is-chrome-ready, so top/bottom menus STAY HIDDEN!
      document.body.classList.remove("is-loading");
      dom.loaderOverlay.classList.add("is-revealing");

      // Step 1: Emblem glides straight vertically up into centered header slot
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

      // Step 2: After 280ms head start, begin slow-motion rope & product cards rise
      timers.push(setTimeout(function () {
        document.body.classList.add("is-rising");
        riseActive = true;
        riseStartTs = performance.now();
      }, TIMING.ribbonDelayAfterGlideMs));

      // Step 3: Emblem lands cleanly into header lockup & loader overlay disappears (chrome STILL waits for cards to settle!)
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

  /* ==================== 8. INIT & CLEAN NATIVE CLICK BINDING ==================== */
  function init() {
    [
      "ribbonViewport", "paperTintLayer", "ribbonRopeSvg", "ropePathGlow", "ropePathCore",
      "bgCategoryStage", "bgWordA", "bgWordB", "ribbonLayer",
      "activeProductPill", "pillName", "pillPrice", "pillQuickAdd",
      "listViewport", "listHeroStage", "listHeroImg", "listHeroCat", "listHeroName",
      "listHeroPrice", "listHeroSize", "listAddBagBtn", "listCirclesTrack",
      "siteHeader", "menuToggleBtn", "headerLockup", "headerLogoImg", "headerWordmark",
      "userToggleBtn", "cartToggleBtn", "cartCountBadge",
      "cornerMenuScrim", "cornerMenuAnchor", "cornerMenuPanel", "cornerMenuInner", "menuCloseBtn",
      "catPopupScrim", "bottomDock", "btnViewGrid", "btnViewList", "catPopup", "catPillBtn", "catPillLabel", "soundToggleBtn",
      "accountScrim", "accountSheet", "accountCloseBtn", "accountNameLabel", "accountSubLabel",
      "accountPhoneInput", "accountLoginBtn", "accountTrackBtn", "accountFaqBtn",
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

    dom.skipBtn.addEventListener("click", finishLoaderImmediately);

    // Header buttons (guaranteed 1-tap instant response!)
    dom.menuToggleBtn.addEventListener("click", openMenu);
    dom.menuCloseBtn.addEventListener("click", function () { closeMenu(false, false); });
    dom.cornerMenuScrim.addEventListener("click", function () { closeMenu(true, false); });
    dom.headerLockup.addEventListener("click", function () {
      closeAllPopups();
      if (state.view === "list") switchView("grid");
      else jumpToIndex(0);
    });
    dom.userToggleBtn.addEventListener("click", openAccountSheet);
    dom.cartToggleBtn.addEventListener("click", openCartSheet);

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

    dom.btnViewGrid.addEventListener("click", function () { switchView("grid"); });
    dom.btnViewList.addEventListener("click", function () { switchView("list"); });
    dom.catPillBtn.addEventListener("click", toggleCatPopup);
    dom.catPopupScrim.addEventListener("click", closeCatPopup);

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

    dom.pillQuickAdd.addEventListener("click", function (ev) {
      ev.stopPropagation();
      var node = nodes[activeProdIdx];
      if (node && node.prod) addToCart(node.prod);
    });
    dom.listAddBagBtn.addEventListener("click", function () {
      var list = getListProducts();
      var prod = list[state.listIndex];
      if (prod) addToCart(prod);
    });

    dom.accountScrim.addEventListener("click", closeAccountSheet);
    dom.accountCloseBtn.addEventListener("click", closeAccountSheet);
    dom.accountLoginBtn.addEventListener("click", function () {
      var digits = (dom.accountPhoneInput.value || "").replace(/\D/g, "");
      if (digits.length !== 10) {
        showToast("Please enter a 10-digit mobile number");
        return;
      }
      state.userPhone = digits;
      try { localStorage.setItem("dt_v5_phone", digits); } catch (e) {}
      syncAccountUI();
      closeAccountSheet();
      showToast("Signed in as +91 " + digits);
    });
    dom.accountTrackBtn.addEventListener("click", function () { openInfoSheet("track"); });
    dom.accountFaqBtn.addEventListener("click", function () { openInfoSheet("faq"); });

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
