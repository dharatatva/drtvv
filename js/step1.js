/**
 * Dharatatva — Production Storefront Controller (v13 · Live Cloudflare D1 + R2 + PWA)
 * - Live /api/catalog sync (with instant cached/offline fallback & Out-of-Stock lock)
 * - Live /api/orders Checkout (Address, Pincode, Coupon, COD/UPI + Razorpay SDK + WhatsApp confirm)
 * - Live Order Tracking (GET /api/orders?order_id=...&phone=...) + device order history
 * - History API (pushState/popstate) -> Android hardware Back button closes PDP/Cart/Search/Menu cleanly + shareable #product/<id> deep links
 * - Battery-safe visibilitychange -> pauses rAF loop & reels on tab hide / phone lock
 * - Stable localStorage keys (dt_cart, dt_customer_profile, dt_my_orders, dt_lang) with auto-migration
 * - Strict XSS HTML escaping (esc()) on every dynamic render
 * - Full En/Hi localization + Search & Quick Filter + PDP Share + Related/Combo Rituals + Legal/D2C Policies
 * - Open-drawer resize recalculation + PWA Service Worker registration & Install App prompt
 */
(function () {
  "use strict";

  var TIMING = {
    splashSettleMs: 180,
    counterMs: 1650,
    fullHoldShineMs: 380,
    textFadeMs: 200,
    logoGlideMs: 920,
    ribbonDelayAfterGlideMs: 260,
    ribbonRiseMs: 1380,
    chromeRevealAfterRiseMs: 120,
    autoDrift: true,
    autoDriftItemsPerSec: 0.14,
    idleResumeMs: 2600,
    listVideoDelayMs: 3500,
    listReelDurationMs: 9000,
    pdpGridZoomMs: 520,
    pdpTitleDelayMs: 140,
    pdpDockDelayMs: 340,
    pdpVideoDelayMs: 3600,
    pdpReelDurationMs: 9000
  };

  var LABELS = {
    en: {
      brandKicker: "ELEMENTS OF EARTH",
      menuStory: "Our Story",
      menuTrack: "Track Order",
      menuFaq: "FAQ",
      menuSupport: "WhatsApp Support",
      menuReplay: "Replay Intro",
      menuInstall: "Install App",
      menuSeal: "100% Natural · Zero Preservatives",
      polPrivacy: "Privacy",
      polShipping: "Shipping",
      polRefund: "Refunds",
      polTerms: "Terms",
      searchKicker: "SEARCH APOTHECARY",
      searchPlaceholder: "Search neem, hair oil, churna, glow...",
      catAll: "ALL",
      accountKicker: "YOUR ACCOUNT",
      accountGuestHint: "Save your mobile & address on this device for 1-tap checkout",
      saveProfile: "Save Profile",
      recentDeviceOrders: "YOUR ORDERS ON THIS DEVICE",
      trackMyOrder: "Track My Order",
      openMyCart: "Open My Cart",
      helpFaq: "Help & FAQ",
      backBtn: "Back",
      addBtn: "ADD",
      outOfStock: "OUT OF STOCK",
      inStock: "IN STOCK",
      lowStock: "FEW LEFT",
      trustNatural: "100% Natural",
      trustPreservative: "Zero Preservatives",
      trustBatch: "Small-Batch India",
      secGallery: "GALLERY",
      secSelectSize: "SELECT SIZE",
      secKeyHerbs: "KEY HERBS",
      secSpecs: "APOTHECARY SPECS",
      secReviews: "REVIEWS",
      secFaq: "FAQ",
      secRelated: "COMPLETE YOUR RITUAL",
      comboHint: "Pairs well with",
      addBagBtn: "ADD TO BAG",
      navDetails: "Details",
      navIngredients: "Ingredients",
      navReviews: "Reviews",
      navFaq: "FAQ",
      ingPromiseHead: "Zero Synthetic Fillers",
      ingPromiseBody: "Prepared in small seasonal batches using whole roots, cold-pressed oils, and natural botanicals — free from parabens, sulphates, mineral oils, and artificial fragrance.",
      cartKicker: "YOUR CART",
      checkoutKicker: "CHECKOUT",
      confirmedKicker: "ORDER CONFIRMED",
      addToRitual: "PAIR WITH YOUR ORDER",
      promiseTitle: "DHARATATVA PROMISE",
      promiseLine1: "Small-batch Ayurvedic formulations crafted with whole roots, cold-pressed oils, and zero synthetic preservatives.",
      promiseLine2: "Free pan-India shipping above ₹499. Dispatched fresh within 1–2 working days.",
      chkDelivery: "DELIVERY DETAILS",
      chkCoupon: "COUPON CODE",
      applyBtn: "Apply",
      chkPayment: "PAYMENT MODE",
      subtotal: "Subtotal",
      shippingLabel: "Shipping & Handling",
      totalPayable: "Total Payable",
      placeOrder: "Place Order",
      placingOrder: "Verifying & Placing...",
      orderSuccessTitle: "Order Received!",
      confirmWaBtn: "Confirm on WhatsApp",
      trackOrderBtn: "Track Order",
      continueShop: "Continue Shopping",
      clearBag: "Clear",
      checkout: "Checkout",
      skipBtn: "Skip",
      emptyCart: "Your apothecary cart is currently empty.",
      addedToast: "added to cart",
      copiedToast: "Product link copied!",
      categories: { men: "MEN", women: "WOMEN", kids: "KIDS", health: "HEALTH" }
    },
    hi: {
      brandKicker: "DHARTI KE TATVA",
      menuStory: "Hamari Kahani",
      menuTrack: "Order Track Karein",
      menuFaq: "Sawaal-Jawaab",
      menuSupport: "WhatsApp Madad",
      menuReplay: "Intro Dobara Dekhein",
      menuInstall: "App Install Karein",
      menuSeal: "100% Shuddh · Bina Preservative",
      polPrivacy: "Privacy",
      polShipping: "Shipping",
      polRefund: "Refund",
      polTerms: "Niyam",
      searchKicker: "PRODUCT KHOJEIN",
      searchPlaceholder: "Neem, tel, churna, glow khojein...",
      catAll: "SABHI",
      accountKicker: "AAPKA ACCOUNT",
      accountGuestHint: "1-tap checkout ke liye apna naam aur mobile isi phone par save karein",
      saveProfile: "Profile Save Karein",
      recentDeviceOrders: "IS PHONE SE KIYE GAYE ORDERS",
      trackMyOrder: "Mera Order Track Karein",
      openMyCart: "Mera Cart Kholein",
      helpFaq: "Madad aur FAQ",
      backBtn: "Wapas",
      addBtn: "JODEIN",
      outOfStock: "STOCK KHATAM",
      inStock: "STOCK MEIN HAI",
      lowStock: "KAM STOCK",
      trustNatural: "100% Natural",
      trustPreservative: "Zero Preservative",
      trustBatch: "Small-Batch Bharat",
      secGallery: "GALLERY",
      secSelectSize: "SIZE CHUNEIN",
      secKeyHerbs: "MUKHYA JADI-BOOTI",
      secSpecs: "PRODUCT JAANKARI",
      secReviews: "GRAHAK REVIEWS",
      secFaq: "SAWAAL-JAWAAB",
      secRelated: "APNA RITUAL POORA KAREIN",
      comboHint: "Saath mein best",
      addBagBtn: "BAG MEIN JODEIN",
      navDetails: "Jaankari",
      navIngredients: "Jadi-Booti",
      navReviews: "Reviews",
      navFaq: "FAQ",
      ingPromiseHead: "Zero Synthetic Fillers",
      ingPromiseBody: "Asli jad, pattiyon aur cold-pressed tel se chhote batch mein tayyar — bina paraben, sulphate, mineral oil ya artificial perfume ke.",
      cartKicker: "AAPKA CART",
      checkoutKicker: "CHECKOUT",
      confirmedKicker: "ORDER CONFIRM",
      addToRitual: "SAATH MEIN JODEIN",
      promiseTitle: "DHARATATVA KA VAADA",
      promiseLine1: "Asli jad, pattiyon aur cold-pressed tel se chhote batch mein bana, bina kisi chemical ya preservative ke.",
      promiseLine2: "₹499 se upar poori India mein free shipping. 1–2 working days mein taaza dispatch.",
      chkDelivery: "DELIVERY PATA",
      chkCoupon: "COUPON CODE",
      applyBtn: "Lagayein",
      chkPayment: "PAYMENT TARIKA",
      subtotal: "Kul Rashi",
      shippingLabel: "Shipping aur Handling",
      totalPayable: "Kul Deya Rashi",
      placeOrder: "Order Confirm Karein",
      placingOrder: "Verify ho raha hai...",
      orderSuccessTitle: "Order Mil Gaya!",
      confirmWaBtn: "WhatsApp par Confirm Karein",
      trackOrderBtn: "Order Track Karein",
      continueShop: "Aur Shopping Karein",
      clearBag: "Khaali Karein",
      checkout: "Checkout",
      skipBtn: "Skip",
      emptyCart: "Abhi aapke cart mein koi product nahi hai.",
      addedToast: "cart mein jud gaya",
      copiedToast: "Product link copy ho gaya!",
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
    { q: "How long does delivery take across India?", a: "Orders usually dispatch within 1–2 working days from Indore and arrive in 3–6 working days across India." },
    { q: "What is the shelf life of herbal churnas and oils?", a: "Unopened bottles and granular jars stay fresh for 12–18 months when stored in a cool, dry place away from direct moisture." },
    { q: "Is Cash on Delivery (COD) available?", a: "Yes, both Prepaid UPI (zero COD fee, faster dispatch) and Cash on Delivery are available across serviceable Indian pincodes." }
  ];

  var POLICIES = {
    privacy: {
      title: "Privacy Policy (DPDP Act India)",
      paragraphs: [
        "Dharatatva collects only the minimum details needed to deliver your order: your name, 10-digit mobile number, delivery address, pincode, and optional email address.",
        "Your browsing cart and saved address stay locally on your own device (localStorage) for speed. Confirmed orders are stored securely over HTTPS solely for fulfillment, tracking, and optional refill reminders.",
        "We never sell or rent customer data to third-party advertisers. To request deletion of your order contact details, message us anytime on WhatsApp Support."
      ]
    },
    shipping: {
      title: "Shipping & Delivery Policy",
      paragraphs: [
        "All small-batch orders are freshly packed and dispatched within 1–2 working days from our facility in Indore, Madhya Pradesh.",
        "Prepaid orders above ₹499 qualify for FREE pan-India shipping. Orders below ₹499 carry a flat ₹50 shipping charge, and COD orders carry a small handling fee shown clearly before checkout.",
        "Delivery typically takes 3–6 working days depending on your pincode. Tracking AWB details are shared directly via WhatsApp and live Order Tracking."
      ]
    },
    refund: {
      title: "Refund & Cancellation Policy",
      paragraphs: [
        "Orders can be cancelled before dispatch by contacting us on WhatsApp with your Order ID. Full refunds for cancelled prepaid orders are processed back to your original UPI/card within 5–7 working days.",
        "Due to the hygienic and preservative-free nature of personal care and wellness churnas, opened jars cannot be returned. However, if you receive a damaged, leaked, or wrong item, share an unboxing photo/video within 48 hours of delivery for a free replacement or 100% refund."
      ]
    },
    terms: {
      title: "Terms & Conditions · Trust & Purity",
      paragraphs: [
        "All Dharatatva formulations are traditional Ayurvedic and botanical personal care / wellness preparations crafted without synthetic preservatives. Individual skin and wellness results may vary; perform a small patch test before using new topical products.",
        "Prices displayed on the storefront are inclusive of applicable GST and are verified in real time against our server at checkout to ensure 100% accuracy.",
        "Registered Brand & Dispatch Address: Dharatatva Apothecary, Bicholi Mardana, Indore, Madhya Pradesh - 452016, India."
      ]
    }
  };

  var STORE_SETTINGS = {
    brand_name: "Dharatatva",
    whatsapp_phone: "919800000000",
    cod_fee: 40,
    free_shipping_min: 499,
    shipping_fee: 50
  };

  var LIVE_COUPONS = [
    { code: "EARTH10", type: "percent", value: 10, minOrder: 499, maxDiscount: 200 },
    { code: "UPI50", type: "flat", value: 50, minOrder: 399, maxDiscount: 50 }
  ];

  var CATS = [];
  var PRODUCTS = [];

  var $ = function (id) { return document.getElementById(id); };
  var dom = {};

  function esc(str) {
    return String(str === null || str === undefined ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  /* ==================== STABLE LOCALSTORAGE WITH AUTO-MIGRATION ==================== */
  function loadStableJson(key, legacyKeys, fallback) {
    try {
      var raw = localStorage.getItem(key);
      if (raw) return JSON.parse(raw);
      for (var i = 0; i < (legacyKeys || []).length; i++) {
        var old = localStorage.getItem(legacyKeys[i]);
        if (old) {
          var parsed = JSON.parse(old);
          localStorage.setItem(key, JSON.stringify(parsed));
          return parsed;
        }
      }
    } catch (e) {}
    return fallback;
  }

  function loadInitialProfile() {
    var prof = loadStableJson("dt_customer_profile", [], null);
    if (prof && typeof prof === "object") return prof;
    var oldPhone = "";
    try { oldPhone = localStorage.getItem("dt_v11_phone") || localStorage.getItem("dt_v10_phone") || ""; } catch (e) {}
    return { name: "", phone: oldPhone, email: "", address: "", city: "", state: "", pincode: "" };
  }

  function bootstrapCatalogFromCache() {
    var cached = loadStableJson("dt_catalog_cache", [], null);
    if (cached && Array.isArray(cached.products) && cached.products.length) {
      CATS = Array.isArray(cached.categories) && cached.categories.length ? cached.categories : (window.DT_CATEGORIES || []);
      PRODUCTS = cached.products;
      if (cached.settings) applyServerSettings(cached.settings);
      if (Array.isArray(cached.coupons) && cached.coupons.length) LIVE_COUPONS = cached.coupons;
    } else {
      CATS = window.DT_CATEGORIES || [];
      PRODUCTS = window.DT_PRODUCTS || [];
    }
  }

  function applyServerSettings(s) {
    if (!s || typeof s !== "object") return;
    if (s.brand_name) STORE_SETTINGS.brand_name = String(s.brand_name);
    if (s.whatsapp_phone) STORE_SETTINGS.whatsapp_phone = String(s.whatsapp_phone).replace(/\D/g, "");
    if (s.cod_fee !== undefined) STORE_SETTINGS.cod_fee = Number(s.cod_fee) || 0;
    if (s.free_shipping_min !== undefined) STORE_SETTINGS.free_shipping_min = Number(s.free_shipping_min) || 0;
    if (s.shipping_fee !== undefined) STORE_SETTINGS.shipping_fee = Number(s.shipping_fee) || 0;
  }

  var state = {
    lang: (function () { try { return localStorage.getItem("dt_lang") === "hi" ? "hi" : "en"; } catch (e) { return "en"; } })(),
    view: "grid",
    listIndex: 0,
    menuOpen: false,
    menuClosing: false,
    userOpen: false,
    userClosing: false,
    cartOpen: false,
    cartClosing: false,
    cartStep: "bag", // bag | checkout | success
    appliedCoupon: null,
    paymentMode: "UPI",
    lastOrder: null,
    pdpOpen: false,
    pdpOriginView: "grid",
    pdpProduct: null,
    pdpVariantIdx: 0,
    pdpQty: 1,
    pdpSlideIdx: 0,
    pdpSlides: [],
    pdpActiveTab: null,
    pdpSourceRect: null,
    catPopupOpen: false,
    infoOpen: false,
    cart: loadStableJson("dt_cart", ["dt_v11_cart", "dt_v10_cart", "dt_v9_cart"], []),
    profile: loadInitialProfile(),
    myOrders: loadStableJson("dt_my_orders", [], [])
  };

  var reelState = { status: "idle", mode: "reel", progress: 0, delayTimer: null, activeSceneIdx: -1, usingSlotA: true, scenes: [] };
  var pdpMedia = { status: "idle", mode: "reel", progress: 0, delayTimer: null, activeSceneIdx: -1, usingSlotA: true, scenes: [] };

  var writeObservers = {};
  var pdpUnfoldObs = null;
  var pdpUnfoldTimers = [];
  var PDP_RING_CIRC = 116.24;
  var deferredInstallPrompt = null;
  var pendingDeepLinkId = "";
  var isPoppingHistory = false;
  var baseDocTitle = document.title;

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

  function isProductOutOfStock(prod) {
    if (!prod) return true;
    if (prod.variants && prod.variants.length) {
      return prod.variants.every(function (v) { return v.stockQty !== undefined && Number(v.stockQty) <= 0; });
    }
    return prod.stockQty !== undefined && Number(prod.stockQty) <= 0;
  }

  function saveCart() {
    try { localStorage.setItem("dt_cart", JSON.stringify(state.cart)); } catch (e) {}
    updateCartBadge();
  }

  function saveProfile() {
    try { localStorage.setItem("dt_customer_profile", JSON.stringify(state.profile)); } catch (e) {}
  }

  function saveMyOrders() {
    try { localStorage.setItem("dt_my_orders", JSON.stringify(state.myOrders.slice(0, 15))); } catch (e) {}
  }

  function showToast(msg) {
    if (!dom.dtToast) return;
    dom.dtToast.textContent = msg;
    dom.dtToast.classList.add("is-show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { dom.dtToast.classList.remove("is-show"); }, 2200);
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

  /* ==================== HISTORY API (ANDROID HARDWARE BACK BUTTON + SHAREABLE DEEP LINKS) ==================== */
  function pushOverlayHistory(tag, hash) {
    if (isPoppingHistory) return;
    try {
      var targetHash = hash || ("#" + tag);
      if (window.location.hash !== targetHash) {
        window.history.pushState({ dtOverlay: tag }, "", targetHash);
      }
    } catch (e) {}
  }

  function clearOverlayHashIfMatches(prefix) {
    if (isPoppingHistory) return;
    try {
      if (window.location.hash && window.location.hash.indexOf(prefix) === 0) {
        window.history.replaceState(null, "", window.location.pathname + window.location.search);
      }
    } catch (e) {}
  }

  function handlePopState() {
    isPoppingHistory = true;
    try {
      if (state.cartOpen) {
        if (state.cartStep === "checkout") setCartStep("bag");
        else closeCartDrawer(false, false);
      } else if (state.infoOpen) {
        closeInfoSheet();
      } else if (state.menuOpen) {
        closeMenu(false, false);
      } else if (state.userOpen) {
        closeUserMenu(false, false);
      } else if (state.catPopupOpen) {
        closeCatPopup();
      } else if (state.pdpOpen) {
        closeProductPage();
      } else {
        // Check if browser went forward into a #product/<id> URL
        var h = window.location.hash || "";
        if (h.indexOf("#product/") === 0) {
          var pid = decodeURIComponent(h.slice(9));
          var prod = PRODUCTS.find(function (p) { return p.id === pid; });
          if (prod) openProductPage(prod, null, state.view);
        }
      }
    } finally {
      setTimeout(function () { isPoppingHistory = false; }, 60);
    }
  }

  function checkInitialDeepLink() {
    var h = window.location.hash || "";
    if (h.indexOf("#product/") === 0) {
      pendingDeepLinkId = decodeURIComponent(h.slice(9));
    }
  }

  function tryOpenPendingDeepLink() {
    if (!pendingDeepLinkId || state.pdpOpen) return;
    var prod = PRODUCTS.find(function (p) { return p.id === pendingDeepLinkId; });
    if (prod) {
      pendingDeepLinkId = "";
      isPoppingHistory = true;
      openProductPage(prod, null, state.view);
      setTimeout(function () { isPoppingHistory = false; }, 80);
    }
  }

  /* ==================== LIVE CLOUDFLARE D1 CATALOG SYNC ==================== */
  function fetchLiveCatalog() {
    if (typeof fetch !== "function") return;
    fetch("/api/catalog", { cache: "no-cache" })
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (data) {
        if (!data || !data.ok || !Array.isArray(data.products) || !data.products.length) return;
        CATS = Array.isArray(data.categories) && data.categories.length ? data.categories : CATS;
        PRODUCTS = data.products;
        if (data.settings) applyServerSettings(data.settings);
        if (Array.isArray(data.coupons)) LIVE_COUPONS = data.coupons;

        try {
          localStorage.setItem("dt_catalog_cache", JSON.stringify({
            categories: CATS,
            products: PRODUCTS,
            settings: STORE_SETTINGS,
            coupons: LIVE_COUPONS,
            ts: Date.now()
          }));
        } catch (e) {}

        var keepIdx = activeProdIdx >= 0 ? activeProdIdx : 0;
        buildRibbon();
        scrollPos = normalizePos(keepIdx);
        prevScrollPos = scrollPos;
        activeProdIdx = -1;
        renderCatPopup();
        if (state.view === "grid" && !riseActive) renderRibbon(null);
        else if (state.view === "list") renderListView();

        if (state.pdpOpen && state.pdpProduct) {
          var freshProd = PRODUCTS.find(function (p) { return p.id === state.pdpProduct.id; });
          if (freshProd) {
            state.pdpProduct = freshProd;
            syncPdpCardValues();
          }
        }
        tryOpenPendingDeepLink();
      })
      .catch(function () {
        // Offline or static GitHub preview -> fallback catalog stays active smoothly
      });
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

  /* ==================== METRICS & OPEN-DRAWER RESIZE FIX ==================== */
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

    // Dynamically resize ALL anchors AND currently-open corner-morph drawers (fixes orientation freeze!)
    if (dom.cornerMenuAnchor && dom.cornerMenuInner) {
      var mw = Math.round(dom.cornerMenuAnchor.getBoundingClientRect().width || (sw - 16));
      dom.cornerMenuInner.style.width = mw + "px";
      if (state.menuOpen) {
        dom.cornerMenuPanel.style.width = mw + "px";
        dom.cornerMenuPanel.style.height = (Math.ceil(dom.cornerMenuInner.scrollHeight) + 2) + "px";
      }
    }
    if (dom.userMenuAnchor && dom.userMenuInner) {
      var uw = Math.round(dom.userMenuAnchor.getBoundingClientRect().width || (sw - 16));
      dom.userMenuInner.style.width = uw + "px";
      if (state.userOpen) {
        dom.userMenuPanel.style.width = uw + "px";
        dom.userMenuPanel.style.height = (Math.ceil(dom.userMenuInner.scrollHeight) + 2) + "px";
      }
    }
    if (dom.cartDrawerAnchor && dom.cartDrawerInner) {
      var cRect = dom.cartDrawerAnchor.getBoundingClientRect();
      if (cRect.width > 10) {
        dom.cartDrawerInner.style.width = Math.round(cRect.width) + "px";
        dom.cartDrawerInner.style.height = Math.round(cRect.height) + "px";
        if (state.cartOpen) {
          dom.cartDrawerPanel.style.width = Math.round(cRect.width) + "px";
          dom.cartDrawerPanel.style.height = Math.round(cRect.height) + "px";
        }
      }
    }
  }

  /* ==================== 1. BUILD CONTINUOUS RIBBON ==================== */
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

  function syncQuickAddState(btn, txtEl, prod) {
    var oos = isProductOutOfStock(prod);
    btn.disabled = oos;
    btn.classList.toggle("is-oos", oos);
    if (txtEl) txtEl.textContent = oos ? t("outOfStock") : t("addBtn");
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
    syncQuickAddState(dom.gridQuickAddBtn, dom.gridAddTxt, node.prod);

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

  /* ==================== 4. LIST VIEW — SINGLE-PLAY REEL & REAL MP4/WEBM SUPPORT ==================== */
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
      dom.listHeroVideo.load();
    }

    reelState.delayTimer = setTimeout(function () {
      if (state.view !== "list" || anyOverlayOpen() || document.hidden) return;
      startOrResumeListMedia();
    }, TIMING.listVideoDelayMs);
  }

  function startOrResumeListMedia() {
    if (state.view !== "list" || document.hidden) return;
    clearTimeout(reelState.delayTimer);
    reelState.delayTimer = null;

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
      var p = dom.listHeroVideo.play();
      if (p && typeof p.catch === "function") {
        p.catch(function () {
          // Graceful fallback to photo reel if video stream fails
          reelState.mode = "reel";
          dom.listHeroVideo.hidden = true;
          dom.listReelLayer.classList.add("is-active");
          updateReelScene(reelState, dom.listReelImgA, dom.listReelImgB, reelState.progress, true);
        });
      }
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
    syncQuickAddState(dom.listAddBagBtn, dom.listAddTxt, prod);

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
      btn.className = "circle-thumb-item" + (isCenter ? " is-active" : Math.abs(off) === 1 ? " is-near" : " is-far");
      btn.setAttribute("aria-label", isCenter ? (item.name + " play or pause preview") : item.name);
      btn.innerHTML =
        '<span class="circle-thumb-inner"><img src="' + esc(item.image) + '" alt="" /></span>' +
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
        '<span class="cat-popup-thumb"><img src="' + esc(c.thumb) + '" alt="" /></span>' +
        '<span class="cat-popup-meta"><strong>' + esc(catLabel(c.id)) + '</strong><small>' + esc(c.subtitle) + '</small></span>';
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

  /* ==================== 5. ZERO-SCROLL FLOATING GLASS-CARD PDP (SLIDER · PLAY/PAUSE · 4-TAB OVERLAY · WHITE PILL) ==================== */
  var PDP_TAB_ORDER = ["details", "ingredients", "reviews", "faq"];

  function setPdpRingProgress(p01) {
    if (!dom.pdpPlayRingProg) return;
    var clamped = Math.max(0, Math.min(1, Number(p01) || 0));
    dom.pdpPlayRingProg.style.strokeDashoffset = (PDP_RING_CIRC * (1 - clamped)).toFixed(2);
  }

  function syncPdpPlayButtonUI() {
    var playing = pdpMedia.status === "playing";
    var showMediaLayer = playing || pdpMedia.status === "paused";
    if (dom.pdpMediaFrame) dom.pdpMediaFrame.classList.toggle("is-playing-media", showMediaLayer);
    if (dom.pdpPlayToggleBtn) {
      dom.pdpPlayToggleBtn.classList.toggle("is-playing", playing);
      dom.pdpPlayToggleBtn.setAttribute("aria-pressed", String(playing));
      dom.pdpPlayToggleBtn.setAttribute("aria-label", playing ? "Pause product video" : "Play product video");
    }
    setPdpRingProgress(pdpMedia.progress);
  }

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
    syncPdpPlayButtonUI();
  }

  function preparePdpMedia(prod) {
    stopPdpMediaCompletely();
    if (!prod) return;
    var gal = (prod.gallery && prod.gallery.length) ? prod.gallery.slice() : [prod.image];
    pdpMedia.scenes = gal.length >= 2 ? gal.slice(1).concat([gal[0]]) : gal;
    pdpMedia.mode = prod.videoUrl ? "video" : "reel";
    if (prod.videoUrl && dom.pdpHeroVideo) {
      dom.pdpHeroVideo.loop = true;
      dom.pdpHeroVideo.src = prod.videoUrl;
      dom.pdpHeroVideo.load();
    }
  }

  function startOrResumePdpMedia() {
    if (!state.pdpOpen || document.hidden || state.pdpActiveTab) return;
    clearTimeout(pdpMedia.delayTimer);
    pdpMedia.delayTimer = null;

    // Resumes smoothly from the EXACT paused progress/currentTime (never resets unless stopped!)
    if (pdpMedia.progress >= 0.999) {
      pdpMedia.progress = 0;
      pdpMedia.activeSceneIdx = -1;
      if (dom.pdpHeroVideo) { try { dom.pdpHeroVideo.currentTime = 0; } catch (e) {} }
    }

    pdpMedia.status = "playing";

    if (pdpMedia.mode === "video" && dom.pdpHeroVideo) {
      dom.pdpHeroVideo.loop = true;
      dom.pdpHeroVideo.hidden = false;
      var p = dom.pdpHeroVideo.play();
      if (p && typeof p.catch === "function") {
        p.catch(function () {
          pdpMedia.mode = "reel";
          dom.pdpHeroVideo.hidden = true;
          dom.pdpReelLayer.classList.add("is-active");
          updateReelScene(pdpMedia, dom.pdpReelImgA, dom.pdpReelImgB, pdpMedia.progress, true);
        });
      }
    } else {
      dom.pdpReelLayer.classList.add("is-active");
      updateReelScene(pdpMedia, dom.pdpReelImgA, dom.pdpReelImgB, pdpMedia.progress, true);
    }
    syncPdpPlayButtonUI();
  }

  function pausePdpMediaToFrontImage(hideBackToPhoto) {
    clearTimeout(pdpMedia.delayTimer);
    pdpMedia.delayTimer = null;
    if (pdpMedia.status === "idle") return;

    if (hideBackToPhoto) {
      // Used when user explicitly slides to another photo or opens an overlay
      pdpMedia.status = "idle";
      if (pdpMedia.mode === "video" && dom.pdpHeroVideo) {
        try { dom.pdpHeroVideo.pause(); } catch (e) {}
        dom.pdpHeroVideo.hidden = true;
      }
      dom.pdpReelLayer.classList.remove("is-active");
      dom.pdpReelImgA.classList.remove("is-visible");
      dom.pdpReelImgB.classList.remove("is-visible");
    } else {
      // Freeze EXACTLY on current frame & progress ring so next Play tap resumes right here!
      pdpMedia.status = "paused";
      if (pdpMedia.mode === "video" && dom.pdpHeroVideo) {
        try { dom.pdpHeroVideo.pause(); } catch (e) {}
      }
    }
    syncPdpPlayButtonUI();
  }

  function togglePdpHeroMedia() {
    if (!state.pdpOpen || state.pdpActiveTab) return;
    try { if (navigator.vibrate) navigator.vibrate(8); } catch (e) {}
    if (pdpMedia.status === "playing" || pdpMedia.status === "paused") pausePdpMediaToFrontImage(true);
    else startOrResumePdpMedia();
  }

  function tickPdpMedia(dt) {
    if (!state.pdpOpen || pdpMedia.status !== "playing" || state.cartOpen || state.cartClosing || state.pdpActiveTab) return;
    if (pdpMedia.mode === "video" && dom.pdpHeroVideo && dom.pdpHeroVideo.duration) {
      pdpMedia.progress = Math.max(0, Math.min(1, dom.pdpHeroVideo.currentTime / dom.pdpHeroVideo.duration));
      setPdpRingProgress(pdpMedia.progress);
    } else {
      // Continuous looping flow: auto-replays seamlessly at 100% until user clicks Pause!
      pdpMedia.progress += (dt * 1000) / TIMING.pdpReelDurationMs;
      if (pdpMedia.progress >= 1) {
        pdpMedia.progress = pdpMedia.progress % 1;
        pdpMedia.activeSceneIdx = -1;
      }
      updateReelScene(pdpMedia, dom.pdpReelImgA, dom.pdpReelImgB, pdpMedia.progress, false);
      setPdpRingProgress(pdpMedia.progress);
    }
  }

  /* Horizontal Card-Slide Image Carousel */
  function setPdpSlide(idx, immediate) {
    var count = state.pdpSlides.length;
    if (!count) return;
    state.pdpSlideIdx = Math.max(0, Math.min(count - 1, idx));
    if (pdpMedia.status === "playing") pausePdpMediaToFrontImage(false);

    if (immediate) dom.pdpSliderTrack.classList.add("is-dragging");
    dom.pdpSliderTrack.style.transform = "translate3d(" + (-state.pdpSlideIdx * 100) + "%,0,0)";
    if (immediate) {
      void dom.pdpSliderTrack.offsetWidth;
      dom.pdpSliderTrack.classList.remove("is-dragging");
    }

    dom.pdpSlideDots.querySelectorAll(".pdp-slide-dot").forEach(function (dot, i) {
      var active = i === state.pdpSlideIdx;
      dot.classList.toggle("is-active", active);
      dot.setAttribute("aria-selected", String(active));
    });
  }

  /* Slow Progressive Top-to-Bottom Lazy Unfold (video_1.mp4 curtain reveal!) */
  function clearPdpUnfold() {
    clearListTimers(pdpUnfoldTimers);
    if (pdpUnfoldObs) {
      pdpUnfoldObs.disconnect();
      pdpUnfoldObs = null;
    }
  }

  function runProgressiveUnfold(panelEl, scrollRoot) {
    clearPdpUnfold();
    if (!panelEl || !scrollRoot) return;

    // Collect direct structural units & cards inside the active panel
    var items = [];
    Array.prototype.forEach.call(panelEl.children, function (child) {
      if (child.hidden) return;
      if (
        child.classList.contains("pdp-reviews-list") ||
        child.classList.contains("pdp-faqs-list") ||
        child.classList.contains("pdp-meta-grid")
      ) {
        Array.prototype.forEach.call(child.children, function (sub) { items.push(sub); });
      } else {
        items.push(child);
      }
    });
    if (dom.pdpSwipeHint) items.push(dom.pdpSwipeHint);

    items.forEach(function (el) {
      el.classList.add("dt-unfold-item");
      el.classList.remove("is-unfolded");
    });

    // Force style flush so curtain sweep always plays cleanly from 0%
    void panelEl.offsetWidth;

    var revealQueue = [];
    var draining = false;

    function drainQueue() {
      if (draining || !revealQueue.length) return;
      draining = true;
      var nextEl = revealQueue.shift();
      nextEl.classList.add("is-unfolded");
      pdpUnfoldTimers.push(setTimeout(function () {
        draining = false;
        drainQueue();
      }, 210));
    }

    if (typeof IntersectionObserver === "function") {
      pdpUnfoldObs = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting && !entry.target.classList.contains("is-unfolded")) {
            pdpUnfoldObs.unobserve(entry.target);
            revealQueue.push(entry.target);
            drainQueue();
          }
        });
      }, { root: scrollRoot, threshold: 0.04, rootMargin: "0px 0px -10px 0px" });

      items.forEach(function (el) { pdpUnfoldObs.observe(el); });
    } else {
      items.forEach(function (el, idx) {
        pdpUnfoldTimers.push(setTimeout(function () { el.classList.add("is-unfolded"); }, idx * 200));
      });
    }
  }

  /* 4-Tab Frosted Overlay + White Pill Morph */
  function setPdpTab(tabName) {
    var prev = state.pdpActiveTab;
    // Tapping the already-open tab closes overlay back to clean photo
    if (tabName && tabName === prev) tabName = null;
    if (tabName && PDP_TAB_ORDER.indexOf(tabName) === -1) tabName = null;

    state.pdpActiveTab = tabName;
    var isOpen = Boolean(tabName);

    if (!isOpen) clearPdpUnfold();
    if (isOpen && (pdpMedia.status === "playing" || pdpMedia.status === "paused")) {
      pausePdpMediaToFrontImage(true);
    }

    dom.pdpPage.classList.toggle("is-tab-open", isOpen);
    dom.pdpTabOverlay.setAttribute("aria-hidden", String(!isOpen));
    dom.pdpWhitePill.setAttribute("aria-hidden", String(!isOpen));

    document.querySelectorAll("[data-pdp-tab]").forEach(function (btn) {
      var active = btn.getAttribute("data-pdp-tab") === tabName;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", String(active));
    });

    if (isOpen) {
      var panels = [
        ["details", dom.pdpPanelDetails],
        ["ingredients", dom.pdpPanelIngredients],
        ["reviews", dom.pdpPanelReviews],
        ["faq", dom.pdpPanelFaq]
      ];
      var activePanelEl = null;
      panels.forEach(function (pair) {
        var show = pair[0] === tabName;
        pair[1].hidden = !show;
        if (show) activePanelEl = pair[1];
      });
      dom.pdpOverlayScroll.scrollTop = 0;
      if (activePanelEl) runProgressiveUnfold(activePanelEl, dom.pdpOverlayScroll);

      var curIdx = PDP_TAB_ORDER.indexOf(tabName);
      var nextTab = curIdx < PDP_TAB_ORDER.length - 1 ? PDP_TAB_ORDER[curIdx + 1] : null;
      var prevTab = curIdx > 0 ? PDP_TAB_ORDER[curIdx - 1] : "photo";
      if (dom.pdpSwipeHint) {
        dom.pdpSwipeHint.textContent = nextTab
          ? ("Swipe up for " + nextTab.toUpperCase() + " · Swipe down for " + prevTab.toUpperCase())
          : ("Swipe down for " + prevTab.toUpperCase() + " · Tap × for photo");
      }
      try { if (navigator.vibrate) navigator.vibrate(6); } catch (e) {}
    }
  }

  function stepPdpTab(dir) {
    // dir = +1 (swipe up / scroll down -> next tab), dir = -1 (swipe down / scroll up -> prev tab / photo)
    var cur = state.pdpActiveTab;
    if (!cur) {
      if (dir > 0) setPdpTab(PDP_TAB_ORDER[0]);
      return;
    }
    var idx = PDP_TAB_ORDER.indexOf(cur);
    if (dir > 0) {
      if (idx < PDP_TAB_ORDER.length - 1) setPdpTab(PDP_TAB_ORDER[idx + 1]);
    } else {
      if (idx > 0) setPdpTab(PDP_TAB_ORDER[idx - 1]);
      else setPdpTab(null);
    }
  }

  function getRelatedProducts(prod) {
    if (!prod) return [];
    var sameCat = PRODUCTS.filter(function (p) { return p.id !== prod.id && p.category === prod.category && !isProductOutOfStock(p); });
    var crossHealth = PRODUCTS.filter(function (p) { return p.id !== prod.id && p.category !== prod.category && p.featured && !isProductOutOfStock(p); });
    return sameCat.slice(0, 3).concat(crossHealth.slice(0, 2));
  }

  function renderPdpRelated(prod) {
    var strip = dom.pdpRelatedStrip;
    if (!strip) return;
    var items = getRelatedProducts(prod);
    dom.pdpRelatedBlock.hidden = !items.length;
    strip.innerHTML = "";

    items.forEach(function (rp) {
      var card = document.createElement("div");
      card.className = "related-card";
      card.innerHTML =
        '<button type="button" class="related-card-img-btn" aria-label="' + esc(rp.name) + '"><img src="' + esc(rp.image) + '" alt="' + esc(rp.name) + '" loading="lazy" /></button>' +
        '<span class="related-card-title">' + esc(rp.name) + '</span>' +
        '<div class="related-card-foot">' +
          '<span class="related-card-price">' + esc(fmtPrice(rp.price)) + '</span>' +
          '<button type="button" class="related-add-mini">' + esc(t("addBtn")) + '</button>' +
        '</div>';

      card.querySelector(".related-card-img-btn").addEventListener("click", function () {
        populatePdpContent(rp);
        pushOverlayHistory("pdp", "#product/" + encodeURIComponent(rp.id));
        document.title = rp.name + " — Dharatatva";
        preparePdpMedia(rp);
      });
      card.querySelector(".related-add-mini").addEventListener("click", function (ev) {
        ev.stopPropagation();
        addToCart(rp);
      });
      strip.appendChild(card);
    });
  }

  function buildProductShareUrl(prod) {
    var host = window.location.hostname || "";
    var isCloudflareOrCustom = host.indexOf("github.io") === -1 && window.location.protocol.indexOf("http") === 0;
    if (isCloudflareOrCustom) {
      return window.location.origin + "/p/" + encodeURIComponent(prod.id);
    }
    return window.location.origin + window.location.pathname + "#product/" + encodeURIComponent(prod.id);
  }

  function makeShareJpegFile(imgUrl, slug) {
    return new Promise(function (resolve) {
      var img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = function () {
        try {
          var w = Math.min(900, img.naturalWidth || 540);
          var h = Math.round(w * ((img.naturalHeight || 720) / Math.max(1, img.naturalWidth || 540)));
          var canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          var ctx = canvas.getContext("2d");
          ctx.fillStyle = "#F4EDDF";
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          canvas.toBlob(function (blob) {
            if (!blob) { resolve(null); return; }
            try {
              resolve(new File([blob], (slug || "dharatatva") + ".jpg", { type: "image/jpeg" }));
            } catch (e) { resolve(null); }
          }, "image/jpeg", 0.90);
        } catch (e) { resolve(null); }
      };
      img.onerror = function () { resolve(null); };
      img.src = imgUrl;
    });
  }

  function shareActiveProduct() {
    var p = state.pdpProduct;
    if (!p) return;
    var info = getActivePdpPrice();
    var shareUrl = buildProductShareUrl(p);
    var shareCaption =
      p.name + " · " + fmtPrice(info.price || p.price) + "\n" +
      "Pure Ayurvedic Apothecary · Dharatatva\n" +
      shareUrl;

    if (navigator.share) {
      makeShareJpegFile(p.image, p.id).then(function (photoFile) {
        if (photoFile && navigator.canShare && navigator.canShare({ files: [photoFile] })) {
          return navigator.share({
            files: [photoFile],
            title: p.name + " — Dharatatva",
            text: shareCaption
          });
        }
        return navigator.share({
          title: p.name + " — Dharatatva",
          text: p.name + " · " + fmtPrice(info.price || p.price) + " — Dharatatva",
          url: shareUrl
        });
      }).catch(function () {});
    } else if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(shareCaption).then(function () {
        showToast(t("copiedToast"));
      }).catch(function () { showToast(shareUrl); });
    } else {
      showToast(shareUrl);
    }
  }

  function populatePdpContent(prod) {
    state.pdpProduct = prod;
    state.pdpVariantIdx = 0;
    state.pdpQty = 1;
    state.pdpSlideIdx = 0;
    state.pdpActiveTab = null;

    var catObj = CATS.find(function (c) { return c.id === prod.category; });
    if (dom.pdpAmbientImg) dom.pdpAmbientImg.src = prod.image;

    // 1. Build Swipeable Image Slides + Line/Dot Indicators
    var imgs = (prod.gallery && prod.gallery.length) ? prod.gallery.slice() : [prod.image];
    state.pdpSlides = imgs;
    dom.pdpSliderTrack.innerHTML = "";
    dom.pdpSlideDots.innerHTML = "";

    imgs.forEach(function (src, i) {
      var slide = document.createElement("div");
      slide.className = "pdp-slide-item" + (isEditorialSlide(src) ? " is-editorial-slide" : "");
      var im = document.createElement("img");
      im.src = src;
      im.alt = prod.name + " photo " + (i + 1);
      im.loading = i === 0 ? "eager" : "lazy";
      slide.appendChild(im);
      dom.pdpSliderTrack.appendChild(slide);

      var dot = document.createElement("button");
      dot.type = "button";
      dot.className = "pdp-slide-dot" + (i === 0 ? " is-active" : "");
      dot.setAttribute("role", "tab");
      dot.setAttribute("aria-selected", String(i === 0));
      dot.setAttribute("aria-label", "Photo " + (i + 1));
      dot.addEventListener("click", function (ev) {
        ev.stopPropagation();
        setPdpSlide(i, false);
      });
      dom.pdpSlideDots.appendChild(dot);
    });
    dom.pdpSlideDots.hidden = imgs.length <= 1;
    setPdpSlide(0, true);

    // 2. Bottom Info Card Header + Variants
    dom.pdpInfoName.textContent = prod.name;
    dom.pdpRatingNum.textContent = String(prod.rating || 4.9);
    dom.pdpReviewCountTxt.textContent = "(" + (prod.reviewCount || 18) + ")";

    dom.pdpVariantsRow.innerHTML = "";
    if (prod.variants && prod.variants.length) {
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
    } else if (prod.sizeLabel) {
      var st = document.createElement("span");
      st.className = "pdp-size-static";
      st.textContent = prod.sizeLabel;
      dom.pdpVariantsRow.appendChild(st);
    }

    // 3. Populate All 4 Overlay Tab Panels
    dom.pdpCatKicker.textContent = (catObj ? (catObj.label + " · " + catObj.subtitle) : prod.category).toUpperCase();
    dom.pdpStoryText.textContent = prod.story || "";

    dom.pdpHerbsRow.innerHTML = "";
    (prod.herbs || []).forEach(function (h) {
      var s = document.createElement("span");
      s.className = "pdp-herb-tag";
      s.textContent = h;
      dom.pdpHerbsRow.appendChild(s);
    });

    dom.pdpMetaGrid.innerHTML = "";
    var metaObj = Object.assign({}, prod.meta || {});
    if (prod.batchNo && !metaObj.Batch) metaObj.Batch = prod.batchNo;
    Object.keys(metaObj).forEach(function (k) {
      var c = document.createElement("div");
      c.className = "pdp-meta-cell";
      c.innerHTML = "<small>" + esc(k) + "</small><strong>" + esc(metaObj[k]) + "</strong>";
      dom.pdpMetaGrid.appendChild(c);
    });

    dom.pdpRatingPill.textContent = "★ " + (prod.rating || 4.9) + " · " + (prod.reviewCount || 18) + " reviews";
    dom.pdpReviewsList.innerHTML = "";
    (prod.reviews || []).forEach(function (r) {
      var rc = document.createElement("div");
      rc.className = "pdp-review-card";
      rc.innerHTML =
        '<div class="pdp-review-head"><strong>' + esc(r.author) + ' · ' + esc(r.city) + '</strong><span>' + "★".repeat(Math.min(5, Math.max(1, Number(r.rating) || 5))) + ' · ' + esc(r.date) + '</span></div>' +
        '<p>' + esc(r.text) + '</p>';
      dom.pdpReviewsList.appendChild(rc);
    });

    dom.pdpFaqsList.innerHTML = "";
    (prod.faqs || []).forEach(function (f) {
      var d = document.createElement("details");
      d.className = "faq-item";
      d.innerHTML = "<summary>" + esc(f.q) + "</summary><p>" + esc(f.a) + "</p>";
      dom.pdpFaqsList.appendChild(d);
    });

    renderPdpRelated(prod);
    setPdpTab(null);
    syncPdpCardValues();
  }

  function getActivePdpPrice() {
    var p = state.pdpProduct;
    if (!p) return { price: 0, mrp: 0, size: "", stockQty: 0 };
    if (p.variants && p.variants.length && p.variants[state.pdpVariantIdx]) {
      var v = p.variants[state.pdpVariantIdx];
      return { price: v.price, mrp: v.mrp, size: v.label, stockQty: v.stockQty !== undefined ? Number(v.stockQty) : (p.stockQty !== undefined ? Number(p.stockQty) : 50) };
    }
    return { price: p.price, mrp: p.mrp, size: p.sizeLabel || "", stockQty: p.stockQty !== undefined ? Number(p.stockQty) : 50 };
  }

  function syncPdpCardValues() {
    var p = state.pdpProduct;
    if (!p) return;
    var info = getActivePdpPrice();
    var unitPrice = Number(info.price) || 0;
    var unitMrp = Number(info.mrp) || 0;
    var totalSale = unitPrice * state.pdpQty;
    var totalMrp = unitMrp * state.pdpQty;
    var discPct = unitMrp > unitPrice ? Math.round(((unitMrp - unitPrice) / unitMrp) * 100) : 0;

    dom.pdpPriceVal.textContent = fmtPrice(totalSale);
    dom.pdpMrpVal.textContent = fmtPrice(totalMrp);
    dom.pdpMrpVal.hidden = unitMrp <= unitPrice;
    dom.pdpDiscountBadge.textContent = discPct + "% OFF";
    dom.pdpDiscountBadge.hidden = discPct <= 0;
    dom.pdpQtyVal.textContent = String(state.pdpQty);

    // Sync Compact White Pill (visible when any Tab Overlay is open)
    dom.pdpPillThumb.src = p.image;
    dom.pdpPillName.textContent = p.name;
    dom.pdpPillPrice.textContent = fmtPrice(totalSale) + (info.size ? (" · " + info.size) : "");

    var oos = info.stockQty <= 0;
    var low = !oos && info.stockQty <= 10;
    dom.pdpStockTag.className = "pdp-stock-tag" + (oos ? " is-out" : low ? " is-low" : "");
    dom.pdpStockTag.textContent = oos ? t("outOfStock") : low ? (t("lowStock") + " (" + info.stockQty + ")") : t("inStock");

    dom.pdpAddCartBtn.disabled = oos;
    dom.pdpAddCartBtn.classList.toggle("is-oos", oos);
    dom.pdpAddCartLabel.textContent = oos ? t("outOfStock") : t("addBagBtn");

    dom.pdpPillAddBtn.disabled = oos;
    dom.pdpPillAddBtn.classList.toggle("is-oos", oos);
  }

  /* 60fps PURE-GPU OPEN INTO THE 4-CORNER ROUNDED MEDIA FRAME */
  function openProductPage(prod, sourceRect, originView) {
    if (loaderActive || !prod || state.pdpOpen) return;
    clearListTimers(pdpAnimTimers);
    closeCatPopup(); closeMenu(false, true); closeUserMenu(false, true); closeCartDrawer(false, true); closeInfoSheet();

    if (state.view === "list") {
      if (reelState.delayTimer) { clearTimeout(reelState.delayTimer); reelState.delayTimer = null; }
      if (reelState.status === "playing") pauseListMediaToFrontImage(false);
    }

    populatePdpContent(prod);
    preparePdpMedia(prod);
    state.pdpOpen = true;
    state.pdpOriginView = originView || state.view;
    document.title = prod.name + " — Dharatatva";
    pushOverlayHistory("pdp", "#product/" + encodeURIComponent(prod.id));
    try { if (navigator.vibrate) navigator.vibrate(10); } catch (e) {}

    var vpEl = (state.pdpOriginView === "list" && dom.listViewport && !dom.listViewport.hidden)
      ? dom.listViewport
      : dom.ribbonViewport;
    var vpRect = vpEl.getBoundingClientRect();
    var targetLeft = Math.round(vpRect.left || 0);
    var targetW = Math.round(vpRect.width || window.innerWidth);
    var vpH = Math.round(vpRect.height || window.innerHeight);
    var targetTop = 0;
    var targetH = Math.round(vpH * 0.72);

    var sr;
    if (sourceRect && sourceRect.width > 12) {
      sr = { top: Math.round(sourceRect.top), left: Math.round(sourceRect.left), width: Math.round(sourceRect.width), height: Math.round(sourceRect.height) };
    } else if (state.pdpOriginView === "list") {
      var lw = Math.round(Math.min(220, targetW * 0.56));
      var lh = Math.round(lw * 1.333);
      sr = { top: Math.round((vpRect.top || 0) + vpH * 0.14), left: Math.round(targetLeft + (targetW - lw) * 0.5), width: lw, height: lh };
    } else {
      sr = { top: Math.round(targetH * 0.32), left: Math.round(targetLeft + targetW * 0.25), width: Math.round(metrics.cardW), height: Math.round(metrics.cardH) };
    }
    state.pdpSourceRect = sr;

    var sx = sr.width / Math.max(1, targetW);
    var sy = sr.height / Math.max(1, targetH);
    var dx = sr.left - targetLeft;
    var dy = sr.top - targetTop;

    dom.pdpPage.classList.remove("is-closing-slide", "is-dock-in", "is-open", "is-tab-open");
    dom.pdpZoomBackdrop.classList.add("is-open");

    var ghost = dom.pdpZoomGhost;
    dom.pdpZoomGhostImg.src = prod.image;
    ghost.style.transition = "none";
    ghost.style.left = targetLeft + "px";
    ghost.style.top = targetTop + "px";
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
      ghost.style.borderRadius = "0px 0px 24px 24px";
    });

    pdpAnimTimers.push(setTimeout(function () {
      if (!state.pdpOpen) return;
      document.body.classList.add("is-pdp-open");
      dom.pdpPage.classList.add("is-instant", "is-open");
      dom.pdpPage.setAttribute("aria-hidden", "false");
      void dom.pdpPage.offsetWidth;
      dom.pdpPage.classList.remove("is-instant");

      ghost.style.opacity = "0";
      ghost.style.visibility = "hidden";
      dom.pdpZoomBackdrop.classList.remove("is-open");
    }, TIMING.pdpGridZoomMs));

    pdpAnimTimers.push(setTimeout(function () {
      if (state.pdpOpen) dom.pdpPage.classList.add("is-dock-in");
    }, TIMING.pdpGridZoomMs + 70));
  }

  function closeProductPage() {
    if (!state.pdpOpen) return;
    clearListTimers(pdpAnimTimers);
    stopPdpMediaCompletely();
    var wasCleanPhoto = !state.pdpActiveTab;
    state.pdpActiveTab = null;
    state.pdpOpen = false;
    document.title = baseDocTitle;
    clearOverlayHashIfMatches("#product/");
    dom.pdpZoomBackdrop.classList.remove("is-open");
    dom.pdpPage.classList.remove("is-tab-open");

    var orig = state.pdpSourceRect;

    if (wasCleanPhoto && orig && state.pdpProduct) {
      var mRect = dom.pdpMediaFrame.getBoundingClientRect();
      var targetLeft = Math.round(mRect.left || 0);
      var targetTop = Math.round(mRect.top || 0);
      var targetW = Math.round(mRect.width || window.innerWidth);
      var targetH = Math.round(mRect.height || (window.innerHeight * 0.72));

      var sx = orig.width / Math.max(1, targetW);
      var sy = orig.height / Math.max(1, targetH);
      var dx = orig.left - targetLeft;
      var dy = orig.top - targetTop;

      var ghost = dom.pdpZoomGhost;
      dom.pdpZoomGhostImg.src = state.pdpProduct.image;
      ghost.style.transition = "none";
      ghost.style.left = targetLeft + "px";
      ghost.style.top = targetTop + "px";
      ghost.style.width = targetW + "px";
      ghost.style.height = targetH + "px";
      ghost.style.borderRadius = "0px 0px 24px 24px";
      ghost.style.transform = "translate3d(0,0,0) scale(1,1)";
      ghost.style.opacity = "1";
      ghost.style.visibility = "visible";
      void ghost.offsetWidth;

      dom.pdpPage.classList.add("is-instant");
      dom.pdpPage.classList.remove("is-dock-in", "is-open");
      dom.pdpPage.setAttribute("aria-hidden", "true");
      document.body.classList.remove("is-pdp-open");
      void dom.pdpPage.offsetWidth;
      dom.pdpPage.classList.remove("is-instant");

      ghost.style.transition =
        "transform 0.40s cubic-bezier(0.32, 0, 0.2, 1), " +
        "border-radius 0.34s cubic-bezier(0.32, 0, 0.2, 1), " +
        "opacity 0.18s ease 0.22s";

      requestAnimationFrame(function () {
        ghost.style.transform = "translate3d(" + dx.toFixed(1) + "px," + dy.toFixed(1) + "px,0) scale(" + sx.toFixed(4) + "," + sy.toFixed(4) + ")";
        ghost.style.borderRadius = "18px";
        ghost.style.opacity = "0";
      });

      pdpAnimTimers.push(setTimeout(function () { ghost.style.visibility = "hidden"; }, 420));
    } else {
      dom.pdpPage.classList.remove("is-dock-in");
      dom.pdpPage.classList.add("is-closing-slide");
      document.body.classList.remove("is-pdp-open");
      pdpAnimTimers.push(setTimeout(function () {
        dom.pdpPage.classList.remove("is-open", "is-closing-slide");
        dom.pdpPage.setAttribute("aria-hidden", "true");
      }, 300));
    }
  }

  /* ==================== 6. CORNER-MORPH DRAWERS (MENU, SEARCH, USER, CART) ==================== */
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
    pushOverlayHistory("menu", "#menu");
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
    clearOverlayHashIfMatches("#menu");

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
    pushOverlayHistory("account", "#account");
    syncAccountUI();
    try { if (navigator.vibrate) navigator.vibrate(8); } catch (e) {}

    var fullW = Math.round(dom.userMenuAnchor.getBoundingClientRect().width || (metrics.shellW - 16));
    dom.userMenuInner.style.width = fullW + "px";
    var fullH = Math.min(metrics.vh - 24, Math.ceil(dom.userMenuInner.scrollHeight) + 2);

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
    clearOverlayHashIfMatches("#account");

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

  /* ==================== 7. FULL-SCREEN CART + LIVE CHECKOUT FLOW (/api/orders + RAZORPAY) ==================== */
  function setCartStep(step) {
    state.cartStep = step;
    dom.cartScrollBody.hidden = step !== "bag";
    dom.cartCheckoutBody.hidden = step !== "checkout";
    dom.cartSuccessBody.hidden = step !== "success";
    dom.cartFooter.hidden = step !== "bag" || !state.cart.length;
    dom.cartBackToBagBtn.hidden = step !== "checkout";

    if (step === "bag") {
      dom.cartDrawerKicker.textContent = t("cartKicker");
      renderCartDrawer();
    } else if (step === "checkout") {
      dom.cartDrawerKicker.textContent = t("checkoutKicker");
      prefillCheckoutForm();
      updateCheckoutTotals();
      dom.cartCheckoutBody.scrollTop = 0;
    } else if (step === "success") {
      dom.cartDrawerKicker.textContent = t("confirmedKicker");
      dom.cartSuccessBody.scrollTop = 0;
    }
  }

  function openCartDrawer() {
    if (loaderActive || state.cartOpen) return;
    clearListTimers(cartCloseTimers);
    closeCatPopup(); closeMenu(false, true); closeUserMenu(false, true); closeInfoSheet();

    if (state.pdpOpen && pdpMedia.status === "playing") pausePdpMediaToFrontImage(false);

    state.cartOpen = true;
    state.cartClosing = false;
    cartOpenedAt = performance.now();
    pushOverlayHistory("cart", "#cart");
    setCartStep("bag");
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
      if (state.cartOpen && state.cartStep === "bag") observeWriteReveals("cart", dom.cartScrollBody);
    }, 240);
  }

  function closeCartDrawer(fromScrim, immediate) {
    if (!state.cartOpen && !state.cartClosing) return;
    if (fromScrim === true && performance.now() - cartOpenedAt < 280) return;

    clearListTimers(cartCloseTimers);
    state.cartOpen = false;
    dom.cartToggleBtn.setAttribute("aria-expanded", "false");
    clearOverlayHashIfMatches("#cart");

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

  function getCartSubtotal() {
    return state.cart.reduce(function (s, c) { return s + (Number(c.price) || 0) * (Number(c.qty) || 0); }, 0);
  }

  function calcCheckoutPricing() {
    var sub = getCartSubtotal();
    var disc = 0;
    var cp = state.appliedCoupon;
    if (cp && sub >= (cp.minOrder || 0)) {
      if (cp.type === "percent") {
        disc = Math.round((sub * cp.value) / 100);
        if (cp.maxDiscount > 0) disc = Math.min(disc, cp.maxDiscount);
      } else {
        disc = Math.min(sub, cp.value);
      }
    }
    var net = Math.max(0, sub - disc);
    var ship = net >= STORE_SETTINGS.free_shipping_min ? 0 : STORE_SETTINGS.shipping_fee;
    if (state.paymentMode === "COD") ship += STORE_SETTINGS.cod_fee;
    return { subtotal: sub, discount: disc, shipping: ship, total: net + ship };
  }

  function prefillCheckoutForm() {
    dom.chkName.value = state.profile.name || "";
    dom.chkPhone.value = state.profile.phone || "";
    dom.chkEmail.value = state.profile.email || "";
    dom.chkAddress.value = state.profile.address || "";
    dom.chkCity.value = state.profile.city || "";
    dom.chkState.value = state.profile.state || "";
    dom.chkPincode.value = state.profile.pincode || "";
    dom.payCodHint.textContent = STORE_SETTINGS.cod_fee > 0 ? ("+" + fmtPrice(STORE_SETTINGS.cod_fee) + " COD handling") : "Pay on delivery";
    dom.chkErrorMsg.hidden = true;
  }

  function updateCheckoutTotals() {
    var pr = calcCheckoutPricing();
    dom.chkSubVal.textContent = fmtPrice(pr.subtotal);
    dom.chkDiscRow.hidden = pr.discount <= 0;
    dom.chkDiscVal.textContent = "-" + fmtPrice(pr.discount);
    dom.chkShipVal.textContent = pr.shipping <= 0 ? "FREE" : fmtPrice(pr.shipping);
    dom.chkTotalVal.textContent = fmtPrice(pr.total);
    dom.payCardUpi.classList.toggle("is-selected", state.paymentMode === "UPI");
    dom.payCardCod.classList.toggle("is-selected", state.paymentMode === "COD");
  }

  function applyCouponInput() {
    var code = (dom.chkCouponInput.value || "").trim().toUpperCase();
    dom.chkCouponMsg.hidden = false;
    if (!code) {
      state.appliedCoupon = null;
      dom.chkCouponMsg.hidden = true;
      updateCheckoutTotals();
      return;
    }
    var sub = getCartSubtotal();
    var found = LIVE_COUPONS.find(function (c) { return c.code === code; });
    if (!found) {
      state.appliedCoupon = null;
      dom.chkCouponMsg.className = "chk-hint-msg is-err";
      dom.chkCouponMsg.textContent = "Invalid coupon code. Try EARTH10 or UPI50.";
    } else if (sub < (found.minOrder || 0)) {
      state.appliedCoupon = null;
      dom.chkCouponMsg.className = "chk-hint-msg is-err";
      dom.chkCouponMsg.textContent = "Minimum order " + fmtPrice(found.minOrder) + " required for " + code + ".";
    } else {
      state.appliedCoupon = found;
      dom.chkCouponMsg.className = "chk-hint-msg";
      dom.chkCouponMsg.textContent = "Coupon " + found.code + " applied!";
    }
    updateCheckoutTotals();
  }

  function loadRazorpaySdk(cb) {
    if (window.Razorpay) { cb(true); return; }
    var s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = function () { cb(true); };
    s.onerror = function () { cb(false); };
    document.head.appendChild(s);
  }

  function showOrderSuccess(orderRecord) {
    state.lastOrder = orderRecord;
    state.myOrders.unshift(orderRecord);
    saveMyOrders();

    state.cart = [];
    state.appliedCoupon = null;
    saveCart();

    dom.successOrderIdLine.textContent = "Order ID: " + orderRecord.id;
    dom.successSummaryBox.innerHTML =
      "<div><strong>" + esc(orderRecord.name) + "</strong> · +91 " + esc(orderRecord.phone) + "</div>" +
      "<div>" + esc(orderRecord.address) + ", " + esc(orderRecord.city) + " - " + esc(orderRecord.pincode) + "</div>" +
      "<div style='margin-top:6px;'><strong>Payment:</strong> " + esc(orderRecord.paymentMode) + " · <strong>Total: " + esc(fmtPrice(orderRecord.total)) + "</strong></div>";

    setCartStep("success");
    syncAccountUI();
  }

  function handleCheckoutSubmit(ev) {
    ev.preventDefault();
    dom.chkErrorMsg.hidden = true;

    var name = (dom.chkName.value || "").trim();
    var phone = (dom.chkPhone.value || "").replace(/\D/g, "").slice(-10);
    var email = (dom.chkEmail.value || "").trim();
    var address = (dom.chkAddress.value || "").trim();
    var city = (dom.chkCity.value || "").trim();
    var stateName = (dom.chkState.value || "").trim();
    var pincode = (dom.chkPincode.value || "").replace(/\D/g, "");

    if (!name || phone.length !== 10 || !address || !city || pincode.length !== 6) {
      dom.chkErrorMsg.textContent = "Naam, 10-digit mobile, address, city aur 6-digit pincode sahi daalein.";
      dom.chkErrorMsg.hidden = false;
      return;
    }

    // Save customer profile locally on phone for zero-friction future orders
    state.profile = { name: name, phone: phone, email: email, address: address, city: city, state: stateName, pincode: pincode };
    saveProfile();

    var payload = {
      customer_name: name,
      customer_phone: phone,
      customer_email: email,
      address_line: address,
      city: city,
      state: stateName,
      pincode: pincode,
      payment_mode: state.paymentMode,
      coupon_code: state.appliedCoupon ? state.appliedCoupon.code : "",
      items: state.cart.map(function (c) {
        return { product_id: c.id, variant_label: c.size, qty: c.qty };
      })
    };

    dom.chkPlaceOrderBtn.disabled = true;
    dom.chkPlaceOrderBtn.textContent = t("placingOrder");

    fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    })
      .then(function (res) {
        return res.json().then(function (data) { return { ok: res.ok, data: data }; });
      })
      .then(function (result) {
        if (!result.ok || !result.data || !result.data.ok) {
          throw new Error((result.data && result.data.error) || "Order submit nahi ho paya. Dobara try karein.");
        }
        var d = result.data;
        var summaryItems = state.cart.map(function (c) { return c.name + " (" + c.size + ") x" + c.qty; }).join(", ");
        var record = {
          id: d.order_id,
          name: name,
          phone: phone,
          address: address,
          city: city,
          pincode: pincode,
          paymentMode: d.payment_mode,
          total: d.total_amount,
          itemsText: summaryItems,
          date: new Date().toLocaleDateString("en-IN")
        };

        // If UPI + Razorpay keys configured on Cloudflare, launch Razorpay modal!
        if (d.payment_mode === "UPI" && d.razorpay_order_id && d.razorpay_key_id) {
          loadRazorpaySdk(function (loaded) {
            if (!loaded) {
              showOrderSuccess(record);
              return;
            }
            var rzp = new window.Razorpay({
              key: d.razorpay_key_id,
              amount: d.total_amount * 100,
              currency: "INR",
              name: STORE_SETTINGS.brand_name || "Dharatatva",
              description: "Order " + d.order_id,
              order_id: d.razorpay_order_id,
              prefill: { name: name, email: email, contact: "+91" + phone },
              theme: { color: "#2D4030" },
              handler: function () {
                record.paymentMode = "UPI (Paid)";
                showOrderSuccess(record);
              },
              modal: {
                ondismiss: function () {
                  showToast("Payment incomplete. Order ID " + d.order_id + " saved.");
                  showOrderSuccess(record);
                }
              }
            });
            rzp.open();
          });
        } else {
          showOrderSuccess(record);
        }
      })
      .catch(function (err) {
        dom.chkErrorMsg.textContent = err.message || "Network error. Please retry.";
        dom.chkErrorMsg.hidden = false;
      })
      .finally(function () {
        dom.chkPlaceOrderBtn.disabled = false;
        dom.chkPlaceOrderBtn.textContent = t("placeOrder");
      });
  }

  /* ==================== ACCOUNT, CART ITEMS, UPSELL & LIVE TRACKING ==================== */
  function syncAccountUI() {
    if (state.profile.phone) {
      dom.accountNameLabel.textContent = state.profile.name || ("+91 " + state.profile.phone);
      dom.accountSubLabel.textContent = "+91 " + state.profile.phone + " · Saved on this device";
      dom.accountNameInput.value = state.profile.name || "";
      dom.accountPhoneInput.value = state.profile.phone || "";
    } else {
      dom.accountNameLabel.textContent = "Guest Member";
      dom.accountSubLabel.textContent = t("accountGuestHint");
    }

    if (state.myOrders.length) {
      dom.accountRecentOrders.hidden = false;
      dom.accountOrdersList.innerHTML = "";
      state.myOrders.slice(0, 4).forEach(function (o) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "acc-order-pill";
        b.innerHTML = "<strong>" + esc(o.id) + "</strong><span>" + esc(fmtPrice(o.total)) + " · Track →</span>";
        b.addEventListener("click", function () { openInfoSheet("track", o.id, o.phone); });
        dom.accountOrdersList.appendChild(b);
      });
    } else {
      dom.accountRecentOrders.hidden = true;
    }
  }

  function addToCart(prod, customSize, customPrice, qtyToAdd) {
    if (!prod || isProductOutOfStock(prod)) {
      showToast(t("outOfStock"));
      return;
    }
    var size = customSize || prod.sizeLabel || "";
    var price = customPrice || prod.price;
    var qty = qtyToAdd || 1;
    var key = prod.id + "::" + size;

    var existing = state.cart.find(function (c) { return c.key === key; });
    if (existing) existing.qty = Math.min(20, existing.qty + qty);
    else {
      state.cart.push({ key: key, id: prod.id, name: prod.name, size: size, price: price, image: prod.image, qty: qty });
    }
    saveCart();
    try { if (navigator.vibrate) navigator.vibrate(10); } catch (e) {}
    showToast(prod.name + " " + t("addedToast"));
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

  function renderCartUpsell() {
    var inCartIds = {};
    state.cart.forEach(function (c) { inCartIds[c.id] = true; });
    var picks = PRODUCTS.filter(function (p) { return !inCartIds[p.id] && p.featured && !isProductOutOfStock(p); }).slice(0, 4);
    if (!picks.length || !state.cart.length) {
      dom.cartUpsellBlock.hidden = true;
      return;
    }
    dom.cartUpsellBlock.hidden = false;
    dom.cartUpsellStrip.innerHTML = "";
    picks.forEach(function (p) {
      var card = document.createElement("div");
      card.className = "upsell-mini-card";
      card.innerHTML =
        '<img src="' + esc(p.image) + '" alt="" loading="lazy" />' +
        '<div class="upsell-mini-info"><strong>' + esc(p.name) + '</strong><small>' + esc(fmtPrice(p.price)) + '</small></div>' +
        '<button type="button" class="related-add-mini">+</button>';
      card.querySelector(".related-add-mini").addEventListener("click", function () {
        addToCart(p);
        renderCartDrawer();
      });
      dom.cartUpsellStrip.appendChild(card);
    });
  }

  function renderCartDrawer() {
    var wrap = dom.cartItemsList;
    wrap.innerHTML = "";
    updateCartBadge();

    if (!state.cart.length) {
      wrap.innerHTML = '<div class="cart-empty-msg dt-write-line">' + esc(t("emptyCart")) + '</div>';
      dom.cartFooter.hidden = true;
      dom.cartUpsellBlock.hidden = true;
      dom.cartPromiseNotes.querySelectorAll(".cart-promise-line").forEach(function (el) { el.classList.add("dt-write-line"); });
      return;
    }
    var sub = 0;
    state.cart.forEach(function (item, idx) {
      sub += item.price * item.qty;
      var row = document.createElement("div");
      row.className = "cart-row dt-write-block";
      row.innerHTML =
        '<img src="' + esc(item.image) + '" alt="" />' +
        '<div class="cart-row-info"><strong>' + esc(item.name) + '</strong><small>' + esc(item.size) + ' · ' + esc(fmtPrice(item.price)) + '</small></div>' +
        '<div class="cart-row-qty">' +
          '<button type="button" data-dec="' + idx + '" aria-label="Decrease">−</button>' +
          '<span>' + esc(item.qty) + '</span>' +
          '<button type="button" data-inc="' + idx + '" aria-label="Increase">+</button>' +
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
        state.cart[i].qty = Math.min(20, state.cart[i].qty + 1);
        saveCart();
        renderCartDrawer();
        observeWriteReveals("cart", dom.cartScrollBody);
      });
    });

    dom.cartSubtotalVal.textContent = fmtPrice(sub);
    var remFree = STORE_SETTINGS.free_shipping_min - sub;
    dom.cartShipHint.textContent = remFree <= 0 ? "FREE" : ("Add " + fmtPrice(remFree) + " for FREE");
    dom.cartFooter.hidden = state.cartStep !== "bag";
    renderCartUpsell();
    dom.cartPromiseNotes.querySelectorAll(".cart-promise-line").forEach(function (el) { el.classList.add("dt-write-line"); });
  }

  /* ==================== INFO SHEET: STORY, FAQ, LIVE TRACKING & LEGAL POLICIES ==================== */
  function runLiveOrderTrack(orderId, phone, outEl) {
    outEl.hidden = false;
    outEl.textContent = "Checking live order status...";
    fetch("/api/orders?order_id=" + encodeURIComponent(orderId) + "&phone=" + encodeURIComponent(phone))
      .then(function (res) { return res.json().then(function (d) { return { ok: res.ok, d: d }; }); })
      .then(function (r) {
        if (!r.ok || !r.d || !r.d.ok) {
          outEl.innerHTML = "<strong>Not found:</strong> " + esc((r.d && r.d.error) || "Check Order ID and 10-digit phone.");
          return;
        }
        var o = r.d.order;
        var steps = ["pending", "confirmed", "packed", "dispatched", "delivered"];
        var curIdx = steps.indexOf(o.order_status);
        var stepperHtml = '<div class="track-stepper">' + steps.map(function (s, idx) {
          return '<span class="track-step' + (idx <= curIdx ? ' is-done' : '') + '">' + esc(s.slice(0, 4).toUpperCase()) + '</span>';
        }).join("") + '</div>';

        var itemsHtml = (r.d.items || []).map(function (it) {
          return "<div>• " + esc(it.product_name) + " (" + esc(it.variant_label) + ") × " + esc(it.qty) + " — " + esc(fmtPrice(it.line_total)) + "</div>";
        }).join("");

        outEl.innerHTML =
          "<div><strong>" + esc(o.id) + "</strong> · Status: <strong>" + esc((o.order_status || "").toUpperCase()) + "</strong></div>" +
          stepperHtml +
          "<div>Payment: " + esc(o.payment_mode) + " (" + esc(o.payment_status) + ") · Total: <strong>" + esc(fmtPrice(o.total_amount)) + "</strong></div>" +
          (o.awb_number ? ("<div>Courier: " + esc(o.courier_name || "Partner") + " · AWB: <strong>" + esc(o.awb_number) + "</strong></div>") : "") +
          (itemsHtml ? ("<div style='margin-top:6px;'>" + itemsHtml + "</div>") : "");
      })
      .catch(function () {
        outEl.textContent = "Live tracking server unreachable. Please check internet or message WhatsApp Support.";
      });
  }

  function openInfoSheet(type, preOrderId, prePhone) {
    closeAllPopups();
    state.infoOpen = true;
    pushOverlayHistory("info", "#info-" + type);
    var body = dom.infoSheetBody;
    body.innerHTML = "";

    if (POLICIES[type]) {
      var pol = POLICIES[type];
      dom.infoSheetTitle.textContent = pol.title;
      pol.paragraphs.forEach(function (para) {
        var pEl = document.createElement("p");
        pEl.className = "dt-write-line";
        pEl.textContent = para;
        body.appendChild(pEl);
      });
    } else if (type === "story") {
      dom.infoSheetTitle.textContent = t("menuStory");
      var h = '<h4 class="dt-write-block">Rooted in Earth, Crafted Slowly</h4>';
      STORY_PARAGRAPHS.forEach(function (p) { h += '<p class="dt-write-line">' + esc(p) + "</p>"; });
      body.innerHTML = h;
    } else if (type === "faq") {
      dom.infoSheetTitle.textContent = t("menuFaq");
      GLOBAL_FAQS.forEach(function (f) {
        var d = document.createElement("details");
        d.className = "faq-item dt-write-block";
        d.innerHTML = "<summary>" + esc(f.q) + "</summary><p>" + esc(f.a) + "</p>";
        body.appendChild(d);
      });
    } else if (type === "track") {
      dom.infoSheetTitle.textContent = t("menuTrack");
      var savedPhone = prePhone || state.profile.phone || "";
      var savedOid = preOrderId || (state.myOrders[0] ? state.myOrders[0].id : "");
      body.innerHTML =
        '<p class="dt-write-line">Enter your Order ID and 10-digit mobile number for live status:</p>' +
        '<input type="text" id="trackOrderIdInput" class="sheet-input" placeholder="Order ID (e.g. DT-261219-4821)" value="' + esc(savedOid) + '" />' +
        '<input type="tel" id="trackPhoneInput" class="sheet-input" maxlength="10" placeholder="10-digit mobile number" value="' + esc(savedPhone) + '" />' +
        '<button type="button" id="trackCheckBtn" class="sheet-btn-primary">Check Live Status</button>' +
        '<div id="trackOut" class="track-result" hidden></div>';

      if (state.myOrders.length) {
        var qWrap = document.createElement("div");
        qWrap.className = "track-quick-list";
        state.myOrders.slice(0, 3).forEach(function (o) {
          var qb = document.createElement("button");
          qb.type = "button";
          qb.className = "acc-order-pill";
          qb.innerHTML = "<strong>" + esc(o.id) + "</strong><span>" + esc(o.date || "") + " · " + esc(fmtPrice(o.total)) + "</span>";
          qb.addEventListener("click", function () {
            $("trackOrderIdInput").value = o.id;
            $("trackPhoneInput").value = o.phone;
            runLiveOrderTrack(o.id, o.phone, $("trackOut"));
          });
          qWrap.appendChild(qb);
        });
        body.appendChild(qWrap);
      }

      setTimeout(function () {
        var tb = $("trackCheckBtn");
        if (tb) {
          tb.addEventListener("click", function () {
            var oid = ($("trackOrderIdInput").value || "").trim().toUpperCase();
            var ph = ($("trackPhoneInput").value || "").replace(/\D/g, "").slice(-10);
            var out = $("trackOut");
            if (!oid || ph.length !== 10) {
              out.hidden = false;
              out.textContent = "Order ID aur 10-digit mobile number dono daalein.";
              return;
            }
            runLiveOrderTrack(oid, ph, out);
          });
        }
        if (preOrderId && prePhone && $("trackOut")) {
          runLiveOrderTrack(preOrderId, prePhone, $("trackOut"));
        }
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
    clearOverlayHashIfMatches("#info-");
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
    if (state.pdpOpen) syncPdpCardValues();
  }

  function syncAudioButtons(playing) {
    [dom.soundToggleBtn, dom.pdpSoundBtn].forEach(function (btn) {
      if (!btn) return;
      btn.classList.toggle("is-playing", !!playing);
      btn.setAttribute("aria-pressed", String(!!playing));
    });
  }

  /* ==================== 8. TOUCH / WHEEL CONTROLS & BATTERY-SAFE MAIN LOOP ==================== */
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

    if (dom.listHeroVideo) {
      dom.listHeroVideo.addEventListener("ended", function () { pauseListMediaToFrontImage(true); });
    }
    if (dom.pdpHeroVideo) {
      dom.pdpHeroVideo.addEventListener("ended", function () {
        if (state.pdpOpen && pdpMedia.status === "playing") {
          dom.pdpHeroVideo.currentTime = 0;
          dom.pdpHeroVideo.play().catch(function () {});
        }
      });
    }

    // Block 2-finger pinch-zoom on List View hero/video cleanly (matches Grid & PDP behavior)
    dom.listViewport.addEventListener("touchstart", function (e) {
      if (e.touches && e.touches.length > 1 && e.cancelable) e.preventDefault();
    }, { passive: false });
    dom.listViewport.addEventListener("touchmove", function (e) {
      if (e.touches && e.touches.length > 1 && e.cancelable) e.preventDefault();
    }, { passive: false });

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

    // 1. PDP Media Frame: Horizontal Card-Slide Swipe + Vertical Swipe-Up to Details + Pinch Block
    var pmStartX = 0, pmStartY = 0, pmAxis = "", pmDragging = false, pmDragDx = 0;
    dom.pdpMediaFrame.addEventListener("touchstart", function (e) {
      if (!state.pdpOpen || state.pdpActiveTab) return;
      if (e.touches.length > 1) {
        if (e.cancelable) e.preventDefault();
        pmDragging = false;
        return;
      }
      if (e.target && e.target.closest && (e.target.closest("#pdpPlayToggleBtn") || e.target.closest("#pdpSlideDots"))) return;
      pmStartX = e.touches[0].clientX;
      pmStartY = e.touches[0].clientY;
      pmAxis = "";
      pmDragDx = 0;
      pmDragging = true;
    }, { passive: false });

    dom.pdpMediaFrame.addEventListener("touchmove", function (e) {
      if (!pmDragging || !e.touches.length) return;
      if (e.touches.length > 1) {
        if (e.cancelable) e.preventDefault();
        return;
      }
      var dx = e.touches[0].clientX - pmStartX;
      var dy = e.touches[0].clientY - pmStartY;
      if (!pmAxis && (Math.abs(dx) > 7 || Math.abs(dy) > 7)) {
        pmAxis = Math.abs(dx) >= Math.abs(dy) ? "x" : "y";
      }
      if (pmAxis === "x" && state.pdpSlides.length > 1 && pdpMedia.status !== "playing") {
        if (e.cancelable) e.preventDefault();
        var atStart = state.pdpSlideIdx === 0 && dx > 0;
        var atEnd = state.pdpSlideIdx === state.pdpSlides.length - 1 && dx < 0;
        pmDragDx = (atStart || atEnd) ? dx * 0.28 : dx;
        dom.pdpSliderTrack.classList.add("is-dragging");
        dom.pdpSliderTrack.style.transform = "translate3d(calc(" + (-state.pdpSlideIdx * 100) + "% + " + pmDragDx.toFixed(1) + "px),0,0)";
      } else if (pmAxis === "y") {
        if (e.cancelable) e.preventDefault();
      }
    }, { passive: false });

    dom.pdpMediaFrame.addEventListener("touchend", function (e) {
      if (!pmDragging) return;
      pmDragging = false;
      dom.pdpSliderTrack.classList.remove("is-dragging");
      var touch = e.changedTouches && e.changedTouches[0];
      if (!touch) return;
      var dx = touch.clientX - pmStartX;
      var dy = touch.clientY - pmStartY;

      if (pmAxis === "x" && state.pdpSlides.length > 1) {
        if (dx < -38 && state.pdpSlideIdx < state.pdpSlides.length - 1) setPdpSlide(state.pdpSlideIdx + 1, false);
        else if (dx > 38 && state.pdpSlideIdx > 0) setPdpSlide(state.pdpSlideIdx - 1, false);
        else setPdpSlide(state.pdpSlideIdx, false);
      } else if (pmAxis === "y" && dy < -42) {
        stepPdpTab(1);
      }
    }, { passive: true });

    // 2. Bottom Info Card: Swiping UP anywhere opens Details overlay cleanly!
    var dockY0 = 0, dockX0 = 0;
    dom.pdpInfoDock.addEventListener("touchstart", function (e) {
      if (!state.pdpOpen || state.pdpActiveTab || !e.touches.length) return;
      dockX0 = e.touches[0].clientX;
      dockY0 = e.touches[0].clientY;
    }, { passive: true });
    dom.pdpInfoDock.addEventListener("touchend", function (e) {
      if (!state.pdpOpen || state.pdpActiveTab || !e.changedTouches.length) return;
      var dx = e.changedTouches[0].clientX - dockX0;
      var dy = e.changedTouches[0].clientY - dockY0;
      if (dy < -40 && Math.abs(dy) > Math.abs(dx) * 1.2) {
        stepPdpTab(1);
      }
    }, { passive: true });

    // 3. Inside Tab Overlay: Smart internal scroll + edge swipe-up/down steps smoothly to Next/Prev Tab (or back to Photo!)
    var ovX0 = 0, ovY0 = 0, ovTopAtStart = true, ovBotAtStart = true, ovOnHeader = false;
    dom.pdpTabOverlay.addEventListener("touchstart", function (e) {
      if (!state.pdpOpen || !state.pdpActiveTab || !e.touches.length) return;
      ovX0 = e.touches[0].clientX;
      ovY0 = e.touches[0].clientY;
      ovOnHeader = Boolean(e.target && e.target.closest && e.target.closest("#pdpOverlayHeader"));
      var sc = dom.pdpOverlayScroll;
      ovTopAtStart = sc.scrollTop <= 4;
      ovBotAtStart = (sc.scrollTop + sc.clientHeight) >= (sc.scrollHeight - 6);
    }, { passive: true });

    dom.pdpTabOverlay.addEventListener("touchend", function (e) {
      if (!state.pdpOpen || !state.pdpActiveTab || !e.changedTouches.length) return;
      var dx = e.changedTouches[0].clientX - ovX0;
      var dy = e.changedTouches[0].clientY - ovY0;
      if (Math.abs(dy) < 46 || Math.abs(dy) < Math.abs(dx) * 1.25) return;

      var sc = dom.pdpOverlayScroll;
      var nowTop = sc.scrollTop <= 4;
      var nowBot = (sc.scrollTop + sc.clientHeight) >= (sc.scrollHeight - 6);

      if (dy < -46 && (ovOnHeader || ovBotAtStart || nowBot)) {
        stepPdpTab(1);
      } else if (dy > 46 && (ovOnHeader || ovTopAtStart || nowTop)) {
        stepPdpTab(-1);
      }
    }, { passive: true });

    // 4. Desktop Mouse Wheel on PDP -> Steps smoothly through Photo <-> Details <-> Ingredients <-> Reviews <-> FAQ!
    var pdpWheelLockUntil = 0;
    dom.pdpPage.addEventListener("wheel", function (e) {
      if (!state.pdpOpen || state.cartOpen) return;
      var now = performance.now();
      var dy = e.deltaY || 0;
      if (Math.abs(dy) < 12) return;

      if (state.pdpActiveTab) {
        var sc = dom.pdpOverlayScroll;
        var canScrollDown = (sc.scrollTop + sc.clientHeight) < (sc.scrollHeight - 4);
        var canScrollUp = sc.scrollTop > 4;
        if ((dy > 0 && canScrollDown) || (dy < 0 && canScrollUp)) return;
      }

      e.preventDefault();
      if (now < pdpWheelLockUntil) return;
      pdpWheelLockUntil = now + 380;
      stepPdpTab(dy > 0 ? 1 : -1);
    }, { passive: false });
  }

  function anyOverlayOpen() {
    return state.menuOpen || state.menuClosing ||
           state.userOpen || state.userClosing || state.cartOpen || state.cartClosing ||
           state.pdpOpen || state.catPopupOpen || state.infoOpen;
  }

  function stopMainLoop() {
    if (mainRafId) {
      cancelAnimationFrame(mainRafId);
      mainRafId = null;
    }
  }

  function startMainLoop() {
    if (mainRafId || document.hidden) return;
    lastTs = performance.now();

    function tick(now) {
      if (document.hidden) {
        mainRafId = null;
        return;
      }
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
              tryOpenPendingDeepLink();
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
    tryOpenPendingDeepLink();
  }

  function runSequence(isReplay) {
    clearTimers();
    if (state.pdpOpen) closeProductPage();
    closeAllPopups();
    if (state.view !== "grid") switchView("grid");

    // Fast-skip intro if user arrived via direct shareable #product/<id> deep link!
    if (!isReplay && pendingDeepLinkId) {
      finishLoaderImmediately();
      return;
    }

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

  /* ==================== 10. PWA SERVICE WORKER + INSTALL PROMPT ==================== */
  function initPwa() {
    if ("serviceWorker" in navigator && window.location.protocol.indexOf("http") === 0) {
      window.addEventListener("load", function () {
        navigator.serviceWorker.register("./sw.js").catch(function () {});
      });
    }
    window.addEventListener("beforeinstallprompt", function (e) {
      e.preventDefault();
      deferredInstallPrompt = e;
      if (dom.pwaInstallRow) dom.pwaInstallRow.hidden = false;
    });
    if (dom.pwaInstallBtn) {
      dom.pwaInstallBtn.addEventListener("click", function () {
        if (!deferredInstallPrompt) return;
        deferredInstallPrompt.prompt();
        deferredInstallPrompt.userChoice.then(function () {
          deferredInstallPrompt = null;
          dom.pwaInstallRow.hidden = true;
          closeMenu(false, false);
        });
      });
    }
  }

  /* ==================== 11. INIT & EVENT BINDING ==================== */
  function init() {
    [
      "ribbonViewport", "paperTintLayer", "ribbonRopeSvg", "ropePathGlow", "ropePathCore",
      "bgCategoryStage", "bgWordA", "bgWordB", "ribbonLayer",
      "gridProductCaption", "gridCaptionTitleBtn", "gridProdTitle", "gridProdPrice", "gridProdMrp", "gridQuickAddBtn", "gridAddTxt",
      "listViewport", "listStoryBar", "listStoryFill", "listHeroStage", "listHeroImg", "listHeroVideo",
      "listReelLayer", "listReelImgA", "listReelImgB",
      "listCirclesTrack", "listProductCaption", "listCaptionTitleBtn", "listHeroName", "listHeroPrice", "listHeroMrp", "listAddBagBtn", "listAddTxt",
      "siteHeader", "menuToggleBtn", "headerLockup", "headerLogoImg", "headerWordmark",
      "userToggleBtn", "cartToggleBtn", "cartCountBadge",
      "cornerMenuScrim", "cornerMenuAnchor", "cornerMenuPanel", "cornerMenuInner", "menuCloseBtn", "pwaInstallRow", "pwaInstallBtn",
      "userMenuScrim", "userMenuAnchor", "userMenuPanel", "userMenuInner", "userCloseBtn",
      "accountNameLabel", "accountSubLabel", "accountNameInput", "accountPhoneInput", "accountLoginBtn", "accountRecentOrders", "accountOrdersList", "accountTrackBtn", "accountBagBtn", "accountFaqBtn",
      "pdpZoomBackdrop", "pdpZoomGhost", "pdpZoomGhostImg", "pdpPage", "pdpAmbientImg", "pdpBackBtn", "pdpShareBtn", "pdpCartBtn", "pdpBagCount",
      "pdpStageShell", "pdpMediaFrame", "pdpSliderTrack", "pdpHeroVideo", "pdpReelLayer", "pdpReelImgA", "pdpReelImgB",
      "pdpSlideDots", "pdpPlayToggleBtn", "pdpPlayRingProg", "pdpPlayIcon", "pdpPauseIcon",
      "pdpInfoDock", "pdpInfoName", "pdpReviewTriggerBtn", "pdpRatingNum", "pdpReviewCountTxt",
      "pdpPriceVal", "pdpMrpVal", "pdpDiscountBadge", "pdpVariantsRow", "pdpQtyDec", "pdpQtyVal", "pdpQtyInc", "pdpAddCartBtn", "pdpAddCartLabel",
      "pdpTabOverlay", "pdpOverlayHeader", "pdpOverlayCloseBtn", "pdpOverlayScroll",
      "pdpPanelDetails", "pdpPanelIngredients", "pdpPanelReviews", "pdpPanelFaq",
      "pdpCatKicker", "pdpStockTag", "pdpStoryText", "pdpMetaGrid", "pdpRelatedBlock", "pdpRelatedStrip",
      "pdpHerbsRow", "pdpRatingPill", "pdpReviewsList", "pdpFaqsList", "pdpSwipeHint",
      "pdpWhitePill", "pdpPillRestoreBtn", "pdpPillThumb", "pdpPillName", "pdpPillPrice", "pdpPillAddBtn", "pdpSoundBtn",
      "catPopupScrim", "bottomDock", "btnViewGrid", "btnViewList", "catPopup", "catPillBtn", "catPillLabel", "soundToggleBtn",
      "cartScrim", "cartDrawerAnchor", "cartDrawerPanel", "cartDrawerInner", "cartBackToBagBtn", "cartDrawerKicker", "cartHeaderMeta", "cartCloseBtn",
      "cartScrollBody", "cartItemsList", "cartUpsellBlock", "cartUpsellStrip", "cartPromiseNotes",
      "cartCheckoutBody", "checkoutForm", "chkName", "chkPhone", "chkEmail", "chkAddress", "chkCity", "chkPincode", "chkState",
      "chkCouponInput", "chkApplyCouponBtn", "chkCouponMsg", "payCardUpi", "payCardCod", "payCodHint",
      "chkSubVal", "chkDiscRow", "chkDiscVal", "chkShipVal", "chkTotalVal", "chkErrorMsg", "chkPlaceOrderBtn",
      "cartSuccessBody", "successOrderIdLine", "successSummaryBox", "successWaBtn", "successTrackBtn", "successContinueBtn",
      "cartFooter", "cartSubtotalVal", "cartShipHint", "cartClearBtn", "cartCheckoutBtn",
      "infoScrim", "infoSheet", "infoSheetTitle", "infoSheetBody", "infoCloseBtn",
      "dtToast",
      "loaderOverlay", "loaderWash", "loaderPortalOuter", "loaderPortalInner", "skipBtn",
      "loaderCenter", "emblemWrap", "progressFill", "counterText"
    ].forEach(function (id) { dom[id] = $(id); });

    bootstrapCatalogFromCache();
    checkInitialDeepLink();
    initPwa();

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

    // Battery-safe Visibility Lifecycle (pause rAF & reels on tab hide / phone lock!)
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        stopMainLoop();
        if (reelState.status === "playing") pauseListMediaToFrontImage(false);
        if (pdpMedia.status === "playing") pausePdpMediaToFrontImage(false);
      } else {
        startMainLoop();
      }
    });

    // Android Hardware Back Button + Deep Links
    window.addEventListener("popstate", handlePopState);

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

    // Header Drawers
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
          window.open("https://wa.me/" + STORE_SETTINGS.whatsapp_phone + "?text=" + encodeURIComponent("Namaste! Mujhe Dharatatva products ke baare mein jaankari chahiye."), "_blank", "noopener,noreferrer");
        } else if (act === "replay") runSequence(true);
      });
    });

    document.querySelectorAll("[data-policy]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        openInfoSheet(btn.getAttribute("data-policy"));
      });
    });

    document.querySelectorAll(".lang-opt").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.lang = btn.getAttribute("data-lang");
        try { localStorage.setItem("dt_lang", state.lang); } catch (e) {}
        applyTranslations();
      });
    });

    dom.accountLoginBtn.addEventListener("click", function () {
      var digits = (dom.accountPhoneInput.value || "").replace(/\D/g, "").slice(-10);
      var nm = (dom.accountNameInput.value || "").trim();
      if (digits.length !== 10) { showToast("Please enter a 10-digit mobile number"); return; }
      state.profile.phone = digits;
      if (nm) state.profile.name = nm;
      saveProfile();
      syncAccountUI();
      closeUserMenu(false, false);
      showToast("Saved profile for +91 " + digits);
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

    // PDP Chrome, Play/Pause, 4-Tab Overlay & Compact White Pill
    dom.pdpBackBtn.addEventListener("click", closeProductPage);
    dom.pdpShareBtn.addEventListener("click", shareActiveProduct);
    dom.pdpCartBtn.addEventListener("click", openCartDrawer);
    dom.pdpPlayToggleBtn.addEventListener("click", function (ev) {
      ev.stopPropagation();
      togglePdpHeroMedia();
    });
    dom.pdpReviewTriggerBtn.addEventListener("click", function () {
      setPdpTab("reviews");
    });
    dom.pdpOverlayCloseBtn.addEventListener("click", function () {
      setPdpTab(null);
    });
    dom.pdpPillRestoreBtn.addEventListener("click", function () {
      setPdpTab(null);
    });

    document.querySelectorAll("[data-pdp-tab]").forEach(function (tabBtn) {
      tabBtn.addEventListener("click", function () {
        setPdpTab(tabBtn.getAttribute("data-pdp-tab"));
      });
    });

    dom.pdpQtyDec.addEventListener("click", function () {
      if (state.pdpQty > 1) { state.pdpQty -= 1; syncPdpCardValues(); }
    });
    dom.pdpQtyInc.addEventListener("click", function () {
      if (state.pdpQty < 10) { state.pdpQty += 1; syncPdpCardValues(); }
    });
    function handlePdpAddCurrent() {
      if (!state.pdpProduct) return;
      var info = getActivePdpPrice();
      if (info.stockQty <= 0) { showToast(t("outOfStock")); return; }
      addToCart(state.pdpProduct, info.size, info.price, state.pdpQty);
    }
    dom.pdpAddCartBtn.addEventListener("click", handlePdpAddCurrent);
    dom.pdpPillAddBtn.addEventListener("click", handlePdpAddCurrent);
    // Bottom Dock
    dom.btnViewGrid.addEventListener("click", function () { switchView("grid"); });
    dom.btnViewList.addEventListener("click", function () { switchView("list"); });
    dom.catPillBtn.addEventListener("click", toggleCatPopup);
    dom.catPopupScrim.addEventListener("click", closeCatPopup);

    // Cart & Live Checkout
    dom.cartScrim.addEventListener("click", function () { closeCartDrawer(true, false); });
    dom.cartCloseBtn.addEventListener("click", function () { closeCartDrawer(false, false); });
    dom.cartBackToBagBtn.addEventListener("click", function () { setCartStep("bag"); });
    dom.cartClearBtn.addEventListener("click", function () {
      state.cart = [];
      state.appliedCoupon = null;
      saveCart();
      renderCartDrawer();
      observeWriteReveals("cart", dom.cartScrollBody);
    });
    dom.cartCheckoutBtn.addEventListener("click", function () {
      if (!state.cart.length) return;
      setCartStep("checkout");
    });

    dom.chkApplyCouponBtn.addEventListener("click", applyCouponInput);
    document.querySelectorAll('input[name="payMode"]').forEach(function (rad) {
      rad.addEventListener("change", function () {
        state.paymentMode = rad.value === "COD" ? "COD" : "UPI";
        updateCheckoutTotals();
      });
    });
    dom.checkoutForm.addEventListener("submit", handleCheckoutSubmit);

    dom.successWaBtn.addEventListener("click", function () {
      var o = state.lastOrder;
      if (!o) return;
      var msg =
        "Namaste Dharatatva! Maine abhi order place kiya hai:\n" +
        "Order ID: " + o.id + "\n" +
        "Name: " + o.name + " (+91 " + o.phone + ")\n" +
        "Items: " + o.itemsText + "\n" +
        "Total: " + fmtPrice(o.total) + " (" + o.paymentMode + ")\n" +
        "Address: " + o.address + ", " + o.city + " - " + o.pincode;
      window.open("https://wa.me/" + STORE_SETTINGS.whatsapp_phone + "?text=" + encodeURIComponent(msg), "_blank", "noopener,noreferrer");
    });
    dom.successTrackBtn.addEventListener("click", function () {
      var o = state.lastOrder;
      closeCartDrawer(false, true);
      if (o) openInfoSheet("track", o.id, o.phone);
    });
    dom.successContinueBtn.addEventListener("click", function () { closeCartDrawer(false, false); });

    dom.infoScrim.addEventListener("click", closeInfoSheet);
    dom.infoCloseBtn.addEventListener("click", closeInfoSheet);

    // Resize & Orientation Handler (including open drawers!)
    function onViewportChange() {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        calcMetrics();
        if (!riseActive && !loaderActive && state.view === "grid") renderRibbon(null);
      }, 100);
    }
    window.addEventListener("resize", onViewportChange);
    window.addEventListener("orientationchange", onViewportChange);

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        if (state.cartOpen) closeCartDrawer(false, false);
        else if (state.infoOpen) closeInfoSheet();
        else if (state.menuOpen || state.userOpen || state.catPopupOpen) closeAllPopups();
        else if (state.pdpOpen && state.pdpActiveTab) setPdpTab(null);
        else if (state.pdpOpen) closeProductPage();
      }
    });

    runSequence(false);
    // Fetch live D1 catalog, stock, R2 media & settings in parallel!
    fetchLiveCatalog();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
