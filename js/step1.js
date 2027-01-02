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
  // V82: Lock app viewport against two-finger pinch-zoom & double-tap zoom
  (function lockAppPinchZoom() {
    document.addEventListener("touchstart", function (e) {
      if (e.touches && e.touches.length > 1) e.preventDefault();
    }, { passive: false });
    document.addEventListener("touchmove", function (e) {
      if (e.touches && e.touches.length > 1) e.preventDefault();
    }, { passive: false });
    ["gesturestart", "gesturechange", "gestureend"].forEach(function (ev) {
      document.addEventListener(ev, function (e) { e.preventDefault(); }, { passive: false });
    });
    document.addEventListener("wheel", function (e) {
      if (e.ctrlKey) e.preventDefault();
    }, { passive: false });
  })();


  var TIMING = {
    splashSettleMs: 180,
    counterMs: 1650,
    fullHoldShineMs: 380,
    textFadeMs: 200,
    logoGlideMs: 920,
    ribbonDelayAfterGlideMs: 120,
    ribbonRiseMs: 1180,
    ribbonSwitchRiseMs: 920,
    chromeRevealAfterRiseMs: 40,
    autoDrift: true,
    autoDriftItemsPerSec: 0.14,
    idleResumeMs: 2600,
    listVideoDelayMs: 5500,
    listVideoSettleMs: 500,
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
      menuSecExplore: "EXPLORE",
      menuSecGov: "ORDERS, FULFILLMENT & GOVERNANCE",
      menuHome: "Home / Products",
      menuAbout: "About Dharatatva",
      menuStory: "About Dharatatva",
      menuTrack: "Track Order",
      menuFaq: "Help & FAQ",
      menuSupport: "WhatsApp Support",
      menuCareTitle: "Customer Service",
      menuLiveBadge: "LIVE",
      menuChatWa: "Chat on WhatsApp",
      menuPaperTheme: "DAILY PAPER",
      menuReplay: "Replay Intro",
      menuInstall: "Install App",
      menuSeal: "100% Natural · Zero Preservatives",
      polPrivacy: "Privacy",
      polShipping: "Shipping",
      polRefund: "Refunds",
      polTerms: "Terms",
      polShippingFull: "Shipping Policy",
      polRefundFull: "Returns and Refunds",
      polCancelFull: "Cancellation Policy",
      polPrivacyFull: "Privacy Policy",
      polTermsFull: "Terms and Conditions",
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
      pdpExploreCue: "Explore more about this product",
      navDetails: "Details",
      navIngredients: "Ingredients",
      navReviews: "Reviews",
      navFaq: "FAQ",
      detWeHave: "WE HAVE THE",
      detWhatItDoes: "WHAT IT DOES FOR YOU",
      detDoThis: "Do this",
      detJourneyKicker: "AYURVEDIC RHYTHM",
      ingTapHint: "Tap herb to inspect",
      ingBenefitsKicker: "BENEFITS:",
      ingCautionKicker: "AVOID / FREE FROM:",
      ingPairsKicker: "SYNERGIZES BEST WITH:",
      ingBestUsedKicker: "BEST USED:",
      revTopLoved: "Top Loved",
      faqAskTitle: "Still have a question?",
      faqAskSub: "Chat directly with our Ayurvedic team on WhatsApp",
      ingPromiseHead: "Zero Synthetic Fillers",
      ingPromiseBody: "Prepared in small seasonal batches using whole roots, cold-pressed oils, and natural botanicals — free from parabens, sulphates, mineral oils, and artificial fragrance.",
      cartKicker: "YOUR CART",
      checkoutKicker: "CHECKOUT",
      confirmedKicker: "ORDER CONFIRMED",
      addToRitual: "ADD SOMETHING EXTRA?",
      promiseTitle: "DHARATATVA PROMISE",
      promiseLine1: "Small-batch Ayurvedic formulations crafted with whole roots, cold-pressed oils, and zero synthetic preservatives.",
      promiseLine2: "Free pan-India shipping above ₹499. Dispatched fresh within 1–2 working days.",
      chkDelivery: "QUICK DELIVERY",
      chkCoupon: "COUPON CODE",
      haveCoupon: "Have a coupon code?",
      onlineDiscLabel: "Online Payment Savings",
      applyBtn: "Apply",
      chkPayment: "PAYMENT MODE",
      subtotal: "Subtotal",
      shippingLabel: "Shipping & Handling",
      totalPayable: "Total Payable",
      placeOrder: "PLACE ORDER",
      placingOrder: "Verifying & Placing...",
      orderSuccessTitle: "Order Received!",
      confirmWaBtn: "Confirm on WhatsApp",
      trackOrderBtn: "Track Order",
      continueShop: "Continue Shopping",
      shopMore: "SHOP MORE",
      checkout: "CHECKOUT",
      skipBtn: "Skip",
      emptyCart: "Your apothecary cart is currently empty.",
      addedToast: "added to cart",
      copiedToast: "Product link copied!",
      categories: { men: "MEN", women: "WOMEN", kids: "KIDS", health: "HEALTH" }
    },
    hi: {
      brandKicker: "DHARTI KE TATVA",
      menuSecExplore: "EXPLORE",
      menuSecGov: "ORDERS AUR POLICIES",
      menuHome: "Home / Products",
      menuAbout: "Dharatatva Ke Baare Mein",
      menuStory: "Dharatatva Ke Baare Mein",
      menuTrack: "Order Track Karein",
      menuFaq: "Sawaal-Jawaab (FAQ)",
      menuSupport: "WhatsApp Madad",
      menuCareTitle: "Customer Service",
      menuLiveBadge: "LIVE",
      menuChatWa: "WhatsApp par Baat Karein",
      menuPaperTheme: "AAJ KA PAPER",
      menuReplay: "Intro Dobara Dekhein",
      menuInstall: "App Install Karein",
      menuSeal: "100% Shuddh · Bina Preservative",
      polPrivacy: "Privacy",
      polShipping: "Shipping",
      polRefund: "Refund",
      polTerms: "Niyam",
      polShippingFull: "Shipping Policy",
      polRefundFull: "Returns aur Refunds",
      polCancelFull: "Cancellation Policy",
      polPrivacyFull: "Privacy Policy",
      polTermsFull: "Terms and Conditions",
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
      pdpExploreCue: "Is product ke baare mein aur jaanein",
      navDetails: "Jaankari",
      navIngredients: "Jadi-Booti",
      navReviews: "Reviews",
      navFaq: "FAQ",
      detWeHave: "HAMARA SHUDDH",
      detWhatItDoes: "YEH AAPKE LIYE KYA KARTA HAI",
      detDoThis: "Aise Use Karein",
      detJourneyKicker: "AYURVEDIC SAFAR",
      ingTapHint: "Jadi-booti par tap karein",
      ingBenefitsKicker: "FAAYDE:",
      ingCautionKicker: "SAVDHANI / FREE FROM:",
      ingPairsKicker: "BEST SYNERGY:",
      ingBestUsedKicker: "KAB USE KAREIN:",
      revTopLoved: "Sabse Pasandida",
      faqAskTitle: "Koi aur sawaal hai?",
      faqAskSub: "Hamari Ayurvedic team se seedha WhatsApp par poochein",
      ingPromiseHead: "Zero Synthetic Fillers",
      ingPromiseBody: "Asli jad, pattiyon aur cold-pressed tel se chhote batch mein tayyar — bina paraben, sulphate, mineral oil ya artificial perfume ke.",
      cartKicker: "AAPKA CART",
      checkoutKicker: "CHECKOUT",
      confirmedKicker: "ORDER CONFIRM",
      addToRitual: "KUCH AUR JODEIN?",
      promiseTitle: "DHARATATVA KA VAADA",
      promiseLine1: "Asli jad, pattiyon aur cold-pressed tel se chhote batch mein bana, bina kisi chemical ya preservative ke.",
      promiseLine2: "₹499 se upar poori India mein free shipping. 1–2 working days mein taaza dispatch.",
      chkDelivery: "DELIVERY PATA",
      chkCoupon: "COUPON CODE",
      haveCoupon: "Coupon code hai?",
      onlineDiscLabel: "Online Payment Bachat",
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
      shopMore: "SHOP MORE",
      checkout: "CHECKOUT",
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

  /* ============================================================================
     EDITABLE PAGE CONTENT (ABOUT + ALL GOVERNANCE PAGES)
     Aap yahan kisi bhi page ka text, heading, ya bullets aasaani se replace kar sakte hain.
     ============================================================================ */
  var SITE_PAGES = {
    about: {
      kicker: "OUR PHILOSOPHY · ELEMENTS OF EARTH",
      title: "About Dharatatva",
      heroTitle: "Rooted in Earth, Crafted Slowly in Small Batches",
      heroBody: "Dharatatva was born from a quiet belief: everyday personal care and wellness should come directly from whole roots, leaves, barks, and cold-pressed seed oils — never synthetic fillers, silicones, or harsh foaming agents.",
      chips: ["100% Natural Botanicals", "Zero Synthetic Preservatives", "Small-Batch Indore Craft"],
      sections: [
        {
          heading: "Our Ayurvedic Foundation",
          body: "Inspired by classical Indian apothecary wisdom, every Men, Women, Kids, and Health formulation is steeped, filtered, and prepared in food-grade stainless-steel vessels without shortcuts.",
          bullets: [
            "Whole-herb botanical infusions instead of diluted artificial extracts.",
            "Dark granular herbal churnas that preserve volatile aroma longer than fine powders.",
            "Multi-action all-in-one rituals designed for real Indian climates and busy routines."
          ]
        },
        {
          heading: "Modern Science Meets Pure Craft",
          body: "We combine traditional Taila Pak and slow-extraction methods with clean hygiene, batch traceability, and honest ingredient transparency — so every bottle carries the integrity of earth.",
          bullets: [
            "Zero parabens, zero SLS/SLES, zero mineral oil, and zero synthetic perfume.",
            "Fresh seasonal batches dispatched directly from our Indore apothecary."
          ]
        }
      ],
      calloutTitle: "Our Promise to You",
      calloutText: "Slight natural variations in colour or earthy aroma between batches are a mark of real, unbleached botanicals — never synthetic dyes or stabilizers."
    },
    shipping: {
      kicker: "ORDERS & FULFILLMENT",
      title: "Shipping Policy",
      heroTitle: "Fresh Small-Batch Dispatch Across India",
      heroBody: "Every Dharatatva order is freshly packed at our Indore facility and handed over to trusted pan-India courier partners with live tracking updates.",
      chips: ["1–2 Days Dispatch", "Free Shipping Above ₹499", "Pan-India Delivery"],
      sections: [
        {
          heading: "Processing & Dispatch Timeline",
          body: "Orders placed on working days (Monday to Saturday) are carefully packed and dispatched within 1–2 business days.",
          bullets: [
            "Prepaid UPI / Online orders receive priority verification and faster dispatch.",
            "Orders placed on Sundays or public holidays are processed on the next working day."
          ]
        },
        {
          heading: "Shipping Charges & Delivery Estimates",
          body: "We keep shipping transparent with zero hidden surprises at checkout.",
          bullets: [
            "FREE pan-India shipping on orders above ₹499.",
            "Flat ₹50 standard shipping on orders below ₹499 (COD handling fee shown clearly before confirmation).",
            "Estimated delivery: 3–5 working days for metro & tier-1 cities; 4–7 working days for remote pincodes."
          ]
        },
        {
          heading: "Live Order Tracking",
          body: "Once dispatched, your courier partner name and AWB tracking number are shared via WhatsApp and stay live inside the Track Order page on this website."
        }
      ],
      calloutTitle: "Need Urgent Delivery Help?",
      calloutText: "Share your Order ID on WhatsApp Support (Mon–Sat, 9:30 AM – 6:30 PM) and our dispatch desk will assist you immediately."
    },
    refund: {
      kicker: "ORDERS & FULFILLMENT",
      title: "Returns and Refunds",
      heroTitle: "Fair, Transparent Care for Damaged or Wrong Deliveries",
      heroBody: "Because Dharatatva formulations are 100% preservative-free personal care and wellness preparations, opened or used jars cannot be restocked for hygiene reasons. However, you are always protected against transit damage or fulfillment errors.",
      chips: ["48-Hour Claim Window", "100% Replacement / Refund", "5–7 Working Days Payout"],
      sections: [
        {
          heading: "When You Are Eligible for a Replacement or Refund",
          body: "We offer a free replacement or 100% refund in the following cases:",
          bullets: [
            "Product arrived leaked, broken, or physically damaged during transit.",
            "Wrong product, size, or quantity delivered compared to your order.",
            "Missing item from a multi-product shipment."
          ]
        },
        {
          heading: "How to Raise a Request (Within 48 Hours)",
          body: "Simply message our Care Desk on WhatsApp or email care@dharatatva.com within 48 hours of delivery with:",
          bullets: [
            "Your Order ID (e.g. DT-XXXXXX-XXXX).",
            "A clear unboxing photo or short video showing the outer shipping label and product condition."
          ]
        },
        {
          heading: "Refund Processing Timeline",
          body: "Once verified (usually within 24 working hours), prepaid refunds are initiated back to your original UPI / bank / card within 5–7 working days. For COD orders, refunds are sent via UPI or bank transfer."
        }
      ],
      calloutTitle: "Care Desk Assurance",
      calloutText: "Write to care@dharatatva.com or tap Chat on WhatsApp below — every genuine transit issue is resolved promptly without lengthy forms."
    },
    cancellation: {
      kicker: "ORDERS & FULFILLMENT",
      title: "Cancellation Policy",
      heroTitle: "Easy Cancellation Before Dispatch",
      heroBody: "Plans change — you can cancel your Dharatatva order quickly as long as it has not yet been handed over to our courier partner.",
      chips: ["Pre-Dispatch Free Cancel", "Instant Confirmation", "Full Prepaid Refund"],
      sections: [
        {
          heading: "Cancellation Window",
          body: "Orders can be cancelled anytime before status changes to Dispatched (typically within 6–12 hours of placing the order).",
          bullets: [
            "Message us on WhatsApp with your Order ID and registered mobile number to cancel immediately.",
            "Once a parcel has been picked up by the courier partner, cancellation cannot be processed mid-transit."
          ]
        },
        {
          heading: "Refunds for Cancelled Prepaid Orders",
          body: "For cancelled UPI / Online orders, 100% of the paid amount is refunded back to your original payment source within 5–7 working days without any deduction."
        },
        {
          heading: "Brand-Initiated Cancellations",
          body: "In rare cases of non-serviceable pincodes, extreme stock-out, or incomplete address verification, Dharatatva may cancel an order and issue a full instant refund with a WhatsApp update."
        }
      ],
      calloutTitle: "Quick Tip",
      calloutText: "Need to change your phone number or delivery address instead of cancelling? Just message us before dispatch and we will update it for you."
    },
    privacy: {
      kicker: "GOVERNANCE & TRUST",
      title: "Privacy Policy",
      heroTitle: "Respecting Your Data Under India's DPDP Framework",
      heroBody: "Dharatatva collects only the essential information required to prepare, ship, and support your order — nothing extra, and never sold to third-party advertisers.",
      chips: ["Minimal Data Collection", "HTTPS Encrypted", "Zero Data Selling"],
      sections: [
        {
          heading: "Information We Collect",
          body: "When you place an order or save your profile on your device, we only use:",
          bullets: [
            "Name and 10-digit mobile number for order confirmation & courier delivery.",
            "Delivery address, city, state, pincode, and optional email for receipts.",
            "Order items and payment mode (we never store your UPI PIN, CVV, or card credentials)."
          ]
        },
        {
          heading: "On-Device Convenience Storage",
          body: "Your shopping cart, language preference, and saved delivery profile stay locally in your own browser storage so repeat checkouts take one tap."
        },
        {
          heading: "Your Rights & Deletion Requests",
          body: "You may request correction or deletion of your order contact records anytime by emailing care@dharatatva.com or messaging our WhatsApp Care Desk."
        }
      ],
      calloutTitle: "Safe Payments",
      calloutText: "All online UPI and card payments are processed through PCI-DSS compliant payment gateways over encrypted HTTPS connections."
    },
    terms: {
      kicker: "GOVERNANCE & TRUST",
      title: "Terms and Conditions",
      heroTitle: "Honest Ayurvedic Care & Transparent Storefront Terms",
      heroBody: "By browsing or placing an order on Dharatatva, you agree to the clear terms below designed to protect both customers and our small-batch apothecary.",
      chips: ["GST-Inclusive Pricing", "Ayurvedic Guidance", "Indore Jurisdiction"],
      sections: [
        {
          heading: "Ayurvedic Formulation & Patch Test Note",
          body: "All Dharatatva products are traditional Ayurvedic and natural botanical personal care / wellness preparations free from synthetic preservatives.",
          bullets: [
            "Individual skin, hair, and wellness experiences may vary naturally.",
            "We recommend a small inner-wrist patch test before trying any new topical botanical product.",
            "For internal wellness churnas, consult a qualified practitioner if pregnant, nursing, or on prescription medication."
          ]
        },
        {
          heading: "Pricing, Offers & Server Verification",
          body: "All storefront prices are listed in Indian Rupees (₹/INR) inclusive of applicable GST. Cart totals, discounts, and stock availability are verified in real time at checkout."
        },
        {
          heading: "Registered Entity & Contact",
          body: "Dharatatva Apothecary · Bicholi Mardana, Indore, Madhya Pradesh – 452016, India. Care Desk: care@dharatatva.com. Any legal disputes are subject to Indore, MP jurisdiction."
        }
      ],
      calloutTitle: "Questions Before Ordering?",
      calloutText: "Reach out to our team on WhatsApp anytime during Sanctum Hours (Mon – Sat, 9:30 AM – 6:30 PM) for product guidance."
    }
  };
  var POLICIES = SITE_PAGES;

  var STORE_SETTINGS = {
    brand_name: "Dharatatva",
    whatsapp_phone: "919800000000",
    cod_fee: 40,
    online_discount: 0,
    cod_enabled: true,
    cod_unavail_msg: "",
    show_coupon_on_checkout: true,
    free_shipping_min: 499,
    shipping_fee: 50,
    ambient_audio_url: "",
    sanctum_hours: "Mon–Sat · 9:30 AM – 6:30 PM",
    care_email: "care@dharatatva.com",
    pages_json: "",
    paper_theme_mode: "auto",
    google_client_id: "",
    whatsapp_auth_number: "",
    loyalty_spend_unit: 100,
    loyalty_pts_per_unit: 1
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

  function titleCaseText(str) {
    return String(str || "").trim().replace(/\w\S*/g, function (w) {
      return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
    });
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

  function parseBoolSetting(val, fallback) {
    if (val === undefined || val === null || val === "") return fallback;
    var s = String(val).trim().toLowerCase();
    return !(s === "0" || s === "false" || s === "no" || s === "off");
  }

  function syncLiveCareAndCmsUI() {
    if (dom.menuCareHours && STORE_SETTINGS.sanctum_hours) {
      dom.menuCareHours.textContent = STORE_SETTINGS.sanctum_hours;
    }
    if (dom.menuCareEmail && STORE_SETTINGS.care_email) {
      dom.menuCareEmail.textContent = STORE_SETTINGS.care_email;
    }
    if (window.DT_AUDIO && typeof window.DT_AUDIO.setAmbientUrl === "function") {
      window.DT_AUDIO.setAmbientUrl(STORE_SETTINGS.ambient_audio_url || "");
    }
    if (typeof applyServerPaperTheme === "function") applyServerPaperTheme(STORE_SETTINGS.paper_theme_mode || "auto");
  }

  function applyServerSettings(s) {
    if (!s || typeof s !== "object") return;
    if (s.brand_name) STORE_SETTINGS.brand_name = String(s.brand_name);
    if (s.whatsapp_phone) STORE_SETTINGS.whatsapp_phone = String(s.whatsapp_phone).replace(/\D/g, "");
    if (s.cod_fee !== undefined) STORE_SETTINGS.cod_fee = Math.max(0, Number(s.cod_fee) || 0);
    if (s.online_discount !== undefined) STORE_SETTINGS.online_discount = Math.max(0, Number(s.online_discount) || 0);
    if (s.cod_enabled !== undefined) STORE_SETTINGS.cod_enabled = parseBoolSetting(s.cod_enabled, true);
    if (s.cod_unavail_msg !== undefined) STORE_SETTINGS.cod_unavail_msg = String(s.cod_unavail_msg || "").trim();
    if (s.show_coupon_on_checkout !== undefined) STORE_SETTINGS.show_coupon_on_checkout = parseBoolSetting(s.show_coupon_on_checkout, true);
    if (s.free_shipping_min !== undefined) STORE_SETTINGS.free_shipping_min = Math.max(0, Number(s.free_shipping_min) || 0);
    if (s.shipping_fee !== undefined) STORE_SETTINGS.shipping_fee = Math.max(0, Number(s.shipping_fee) || 0);
    if (s.loyalty_spend_unit !== undefined) STORE_SETTINGS.loyalty_spend_unit = Math.max(10, Number(s.loyalty_spend_unit) || 100);
    if (s.loyalty_pts_per_unit !== undefined) STORE_SETTINGS.loyalty_pts_per_unit = Math.max(0, Number(s.loyalty_pts_per_unit) || 0);
    if (s.ambient_audio_url !== undefined) STORE_SETTINGS.ambient_audio_url = String(s.ambient_audio_url || "").trim();
    if (s.sanctum_hours) STORE_SETTINGS.sanctum_hours = String(s.sanctum_hours);
    if (s.care_email) STORE_SETTINGS.care_email = String(s.care_email);
    if (s.pages_json !== undefined) STORE_SETTINGS.pages_json = s.pages_json;
    if (s.paper_theme_mode !== undefined) STORE_SETTINGS.paper_theme_mode = String(s.paper_theme_mode || "auto").trim().toLowerCase();
    if (s.google_client_id !== undefined) STORE_SETTINGS.google_client_id = String(s.google_client_id || "").trim();
    if (s.whatsapp_auth_number !== undefined) STORE_SETTINGS.whatsapp_auth_number = String(s.whatsapp_auth_number || "").replace(/\D/g, "");
    syncLiveCareAndCmsUI();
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
    cartActiveIdx: 0,
    cartChkItemsExpanded: false,
    cartUpsellOpen: false,
    chkBillOpen: false,
    lastAddedCartKey: "",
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
    pdpSelectedHerbIdx: 0,
    pdpRevSort: "recent",
    pdpRevPhotos: [],
    pdpRevLightboxOpen: false,
    pdpSourceRect: null,
    catPopupOpen: false,
    infoOpen: false,
    cart: loadStableJson("dt_cart", ["dt_v11_cart", "dt_v10_cart", "dt_v9_cart"], []),
    profile: loadInitialProfile(),
    myOrders: loadStableJson("dt_my_orders", [], [])
  };

  var reelState = { status: "idle", mode: "reel", progress: 0, delayTimer: null, sunsetTimer: null, videoHideTimer: null, riseHoldUntil: 0, activeSceneIdx: -1, usingSlotA: true, scenes: [] };
  var pdpMedia = { status: "idle", mode: "reel", progress: 0, delayTimer: null, activeSceneIdx: -1, usingSlotA: true, scenes: [] };

  var writeObservers = {};
  var pdpUnfoldObs = null;
  var pdpUnfoldTimers = [];
  var pdpUnfoldScrollCleanup = null;
  var pdpPreloadedSrcs = {};
  var pdpLastScrollTouchTs = 0;
  var PDP_RING_CIRC = 116.24;
  var deferredInstallPrompt = null;
  var pendingDeepLinkId = "";
  var pendingDeepPage = "";
  var openedFromDirectLink = false;
  var deepLinkGlideWaitingCatalog = false;
  var deepLinkGlideStarted = false;
  var deepLinkFallbackTimer = null;
  var isPoppingHistory = false;
  var baseDocTitle = document.title;

  var nodes = [];
  var listWheelNodes = [];
  var listWheelPos = 0;
  var listWheelTarget = null;
  var listWheelVel = 0;
  var listWheelDragging = false;
  var listWheelWasDragged = false;
  var listWheelLastIdx = -1;
  var listWheelCountdownStart = 0;
  var listWheelRiseActive = false;
  var listWheelRiseStartTs = 0;
  var viewSwitchTimer = null;
  var listWheelSunLayoutKey = "";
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
  var riseDurationMs = 1180;
  var menuOpenedAt = 0;
  var userOpenedAt = 0;
  var cartOpenedAt = 0;
  var cartNatureBgLoaded = false;
  var userScrollAssetsLoaded = false;
  var cartStageScrollRaf = false;
  var toastTimer = null;
  var cartFlyOpenTimer = null;
  var cartCheckoutExitTimer = null;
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

  function hapticClose() {
    try { if (navigator.vibrate) navigator.vibrate(12); } catch (e) {}
  }

  function sfx(name) {
    if (window.DT_SFX && typeof window.DT_SFX.play === "function") {
      window.DT_SFX.play(name);
    }
  }

  function showToast(msg) {
    if (!dom.dtToast) return;
    dom.dtToast.textContent = msg;
    dom.dtToast.classList.add("is-show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { dom.dtToast.classList.remove("is-show"); }, 2200);
  }

  function hideToast() {
    clearTimeout(toastTimer);
    if (dom.dtToast) dom.dtToast.classList.remove("is-show");
  }

  function flashAddButtonTick(btn) {
    if (!btn || !btn.classList) return;
    if (btn._dtTickTimer) {
      clearTimeout(btn._dtTickTimer);
      btn._dtTickTimer = null;
    }
    btn.classList.remove("is-added-tick");
    void btn.offsetWidth;
    btn.classList.add("is-added-tick");

    var isMini = btn.classList.contains("related-add-mini");
    if (isMini) {
      if (!btn.getAttribute("data-orig-txt")) btn.setAttribute("data-orig-txt", btn.textContent || "+");
      btn.textContent = "✓";
    }

    btn._dtTickTimer = setTimeout(function () {
      btn.classList.remove("is-added-tick");
      if (isMini && btn.getAttribute("data-orig-txt")) {
        btn.textContent = btn.getAttribute("data-orig-txt");
      }
      btn._dtTickTimer = null;
    }, 1050);
  }

  function burstBotanicalSparks(anchorEl, count) {
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var rect = anchorEl && anchorEl.getBoundingClientRect ? anchorEl.getBoundingClientRect() : null;
    var cx = rect && rect.width ? (rect.left + rect.width * 0.5) : (window.innerWidth * 0.5);
    var cy = rect && rect.height ? (rect.top + rect.height * 0.5) : (window.innerHeight * 0.35);
    var total = count || 10;

    for (var i = 0; i < total; i++) {
      var mote = document.createElement("span");
      var isLeaf = i % 3 === 0;
      mote.className = "dt-spark-mote" + (isLeaf ? " is-leaf" : "");
      var angle = (Math.PI * 2 * i) / total + (Math.random() - 0.5) * 0.45;
      var dist = 34 + Math.random() * 42;
      var tx = Math.cos(angle) * dist;
      var ty = Math.sin(angle) * dist - (10 + Math.random() * 14);
      var rot = Math.round((Math.random() - 0.5) * 260);
      mote.style.left = cx.toFixed(1) + "px";
      mote.style.top = cy.toFixed(1) + "px";
      mote.style.setProperty("--sx", tx.toFixed(1) + "px");
      mote.style.setProperty("--sy", ty.toFixed(1) + "px");
      mote.style.setProperty("--sr", rot + "deg");
      mote.style.animationDelay = (i * 18) + "ms";
      document.body.appendChild(mote);
      (function (el) {
        setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 950);
      })(mote);
    }
  }

  function triggerBagBounce(targetBtn, badgeEl) {
    if (targetBtn) {
      targetBtn.classList.remove("is-bag-bounce");
      void targetBtn.offsetWidth;
      targetBtn.classList.add("is-bag-bounce");
      setTimeout(function () { targetBtn.classList.remove("is-bag-bounce"); }, 540);
    }
    if (badgeEl) {
      badgeEl.classList.remove("is-badge-pop");
      void badgeEl.offsetWidth;
      badgeEl.classList.add("is-badge-pop");
      setTimeout(function () { badgeEl.classList.remove("is-badge-pop"); }, 460);
    }
  }

  // Realistic Macro-Shaded Natural Ayurvedic Leaves & Herbs (Unique Gradients · Dual-Half Blade Depth · Zero Cartoon!)
  var leafGradSeq = 0;

  function buildRealLeafSvg(kind, uid) {
    var gA = "dtLfA" + uid;
    var gB = "dtLfB" + uid;

    if (kind === "neem") {
      // 1. Fresh Serrated Neem Leaf (Rich Chlorophyll Sunlit Half vs Deep Forest Shadow Half + Veins)
      return (
        '<svg viewBox="0 0 28 28" width="21" height="21" aria-hidden="true">' +
          '<defs>' +
            '<linearGradient id="' + gA + '" x1="18%" y1="8%" x2="80%" y2="92%">' +
              '<stop offset="0%" stop-color="#6A9B43"/>' +
              '<stop offset="52%" stop-color="#3E6E2B"/>' +
              '<stop offset="100%" stop-color="#24471A"/>' +
            '</linearGradient>' +
            '<linearGradient id="' + gB + '" x1="25%" y1="10%" x2="88%" y2="95%">' +
              '<stop offset="0%" stop-color="#3B6829"/>' +
              '<stop offset="55%" stop-color="#224518"/>' +
              '<stop offset="100%" stop-color="#13290E"/>' +
            '</linearGradient>' +
          '</defs>' +
          '<path d="M14.2 2.2 C12.4 5.0 10.6 7.0 10.1 8.4 C10.8 8.7 9.3 10.6 8.9 12.1 C9.6 12.6 8.6 14.8 8.7 16.5 C9.3 17.0 9.4 19.3 10.7 21.1 C11.9 22.7 13.3 23.6 14.0 24.0 L14.2 2.2 Z" fill="url(#' + gA + ')"/>' +
          '<path d="M14.2 2.2 C16.0 5.0 17.8 7.0 18.3 8.4 C17.6 8.7 19.1 10.6 19.5 12.1 C18.8 12.6 19.8 14.8 19.7 16.5 C19.1 17.0 19.0 19.3 17.7 21.1 C16.5 22.7 15.1 23.6 14.0 24.0 L14.2 2.2 Z" fill="url(#' + gB + ')"/>' +
          '<path d="M14.1 3.4 L14.0 26.2" stroke="#A7C97E" stroke-width="0.95" stroke-linecap="round"/>' +
          '<path d="M14.1 8.8 L11.1 7.2 M14.1 12.6 L10.3 10.9 M14.1 16.5 L10.4 14.8 M14.1 20.0 L11.5 18.7" stroke="#8FB867" stroke-width="0.62" stroke-linecap="round" opacity="0.72"/>' +
          '<path d="M14.1 9.6 L17.1 8.0 M14.1 13.4 L17.8 11.7 M14.1 17.2 L17.6 15.5 M14.1 20.5 L16.6 19.2" stroke="#537D3B" stroke-width="0.58" stroke-linecap="round" opacity="0.65"/>' +
        '</svg>'
      );
    }

    if (kind === "tulsi") {
      // 2. Sacred Tulsi Ovate Leaf (Lush Folded Herbal Blade + Dewy Sunlit Specular Sheen)
      return (
        '<svg viewBox="0 0 28 28" width="19" height="19" aria-hidden="true">' +
          '<defs>' +
            '<linearGradient id="' + gA + '" x1="15%" y1="6%" x2="82%" y2="90%">' +
              '<stop offset="0%" stop-color="#76A64E"/>' +
              '<stop offset="50%" stop-color="#487B32"/>' +
              '<stop offset="100%" stop-color="#28501E"/>' +
            '</linearGradient>' +
            '<linearGradient id="' + gB + '" x1="20%" y1="12%" x2="85%" y2="92%">' +
              '<stop offset="0%" stop-color="#467630"/>' +
              '<stop offset="58%" stop-color="#274E1C"/>' +
              '<stop offset="100%" stop-color="#173110"/>' +
            '</linearGradient>' +
          '</defs>' +
          '<path d="M14 2.6 C9.6 5.8 6.4 10.8 7.4 16.4 C8.2 20.4 11.2 22.8 14 23.8 L14 2.6 Z" fill="url(#' + gA + ')"/>' +
          '<path d="M14 2.6 C18.4 5.8 21.6 10.8 20.6 16.4 C19.8 20.4 16.8 22.8 14 23.8 L14 2.6 Z" fill="url(#' + gB + ')"/>' +
          '<path d="M10.4 8.2 C9.0 11.4 9.0 15.2 10.6 18.2 C10.0 14.8 10.3 11.4 11.8 8.8 Z" fill="rgba(218, 240, 178, 0.24)"/>' +
          '<path d="M14 4.0 L14 26.0" stroke="#B6D68B" stroke-width="0.92" stroke-linecap="round"/>' +
          '<path d="M14 10.4 L9.6 8.4 M14 14.6 L8.9 12.6 M14 18.6 L10.2 17.0 M14 11.2 L18.4 9.2 M14 15.4 L18.9 13.4 M14 19.2 L17.6 17.6" stroke="#97BE6E" stroke-width="0.58" stroke-linecap="round" opacity="0.65"/>' +
        '</svg>'
      );
    }

    if (kind === "amla") {
      // 3. Natural Amla Feather-Leaflet Sprig (Delicate Twig with Paired Shaded Leaflets)
      return (
        '<svg viewBox="0 0 28 28" width="20" height="20" aria-hidden="true">' +
          '<defs>' +
            '<linearGradient id="' + gA + '" x1="0%" y1="0%" x2="100%" y2="100%">' +
              '<stop offset="0%" stop-color="#6E9E47"/>' +
              '<stop offset="100%" stop-color="#29521E"/>' +
            '</linearGradient>' +
            '<linearGradient id="' + gB + '" x1="0%" y1="0%" x2="100%" y2="100%">' +
              '<stop offset="0%" stop-color="#4A7A33"/>' +
              '<stop offset="100%" stop-color="#1D3E16"/>' +
            '</linearGradient>' +
          '</defs>' +
          '<path d="M5.4 23.6 Q13.2 14.8 22.0 5.4" stroke="#566935" stroke-width="1.05" stroke-linecap="round" fill="none"/>' +
          '<path d="M10.4 17.8 C6.4 17.0 4.4 14.8 4.8 12.2 C8.0 12.4 10.0 14.6 10.4 17.8 Z" fill="url(#' + gA + ')"/>' +
          '<path d="M11.8 16.4 C15.6 16.0 17.8 18.0 17.6 20.6 C14.4 20.4 12.2 18.6 11.8 16.4 Z" fill="url(#' + gB + ')"/>' +
          '<path d="M15.4 12.6 C11.8 11.8 10.0 9.8 10.4 7.4 C13.2 7.6 15.0 9.6 15.4 12.6 Z" fill="url(#' + gA + ')"/>' +
          '<path d="M16.8 11.2 C20.2 10.8 22.2 12.6 22.0 15.0 C19.2 14.8 17.2 13.2 16.8 11.2 Z" fill="url(#' + gB + ')"/>' +
          '<path d="M20.2 7.4 C19.2 4.6 21.0 2.6 23.4 2.4 C23.6 4.8 22.4 6.8 20.2 7.4 Z" fill="url(#' + gA + ')"/>' +
        '</svg>'
      );
    }

    if (kind === "kesar") {
      // 4. Real Kashmiri Kesar (Saffron) Crimson-Amber Stigma Filaments
      return (
        '<svg viewBox="0 0 28 28" width="17" height="17" aria-hidden="true">' +
          '<defs>' +
            '<linearGradient id="' + gA + '" x1="0%" y1="100%" x2="100%" y2="0%">' +
              '<stop offset="0%" stop-color="#D9982A"/>' +
              '<stop offset="38%" stop-color="#BD3215"/>' +
              '<stop offset="100%" stop-color="#7A1308"/>' +
            '</linearGradient>' +
          '</defs>' +
          '<path d="M7.2 22.4 C9.4 16.6 13.4 11.4 20.8 5.2" stroke="url(#' + gA + ')" stroke-width="1.65" stroke-linecap="round" fill="none"/>' +
          '<path d="M9.6 23.4 C13.0 18.4 17.6 14.4 23.4 10.8" stroke="url(#' + gA + ')" stroke-width="1.35" stroke-linecap="round" fill="none"/>' +
          '<path d="M6.4 19.6 C7.6 13.8 10.2 8.8 14.8 4.4" stroke="url(#' + gA + ')" stroke-width="1.25" stroke-linecap="round" fill="none"/>' +
          '<circle cx="21.0" cy="5.0" r="1.25" fill="#8C180B"/>' +
          '<circle cx="23.5" cy="10.7" r="1.05" fill="#9E1E0F"/>' +
          '<circle cx="14.9" cy="4.3" r="0.95" fill="#9E1E0F"/>' +
        '</svg>'
      );
    }

    if (kind === "bhringraj") {
      // 5. Curved Fresh Bhringraj / Mint Blade (Deep Emerald Fold + Highlighted Rib)
      return (
        '<svg viewBox="0 0 28 28" width="19" height="19" aria-hidden="true">' +
          '<defs>' +
            '<linearGradient id="' + gA + '" x1="80%" y1="8%" x2="18%" y2="92%">' +
              '<stop offset="0%" stop-color="#608F3F"/>' +
              '<stop offset="55%" stop-color="#356125"/>' +
              '<stop offset="100%" stop-color="#1E3D16"/>' +
            '</linearGradient>' +
            '<linearGradient id="' + gB + '" x1="85%" y1="15%" x2="25%" y2="95%">' +
              '<stop offset="0%" stop-color="#315B22"/>' +
              '<stop offset="100%" stop-color="#142C0F"/>' +
            '</linearGradient>' +
          '</defs>' +
          '<path d="M21.4 3.4 C13.6 5.6 8.0 11.4 6.8 19.2 C6.6 21.0 7.0 22.4 7.6 23.4 C11.4 16.0 15.8 10.2 21.4 3.4 Z" fill="url(#' + gA + ')"/>' +
          '<path d="M21.4 3.4 C22.4 11.2 18.8 18.0 11.8 21.8 C10.0 22.8 8.4 23.3 7.6 23.4 C11.4 16.0 15.8 10.2 21.4 3.4 Z" fill="url(#' + gB + ')"/>' +
          '<path d="M6.4 24.6 Q12.8 14.6 20.4 4.8" stroke="#A4C97A" stroke-width="0.9" stroke-linecap="round" fill="none"/>' +
        '</svg>'
      );
    }

    // 6. Sun-Cured Apothecary Olive-Gold Herb Leaf
    return (
      '<svg viewBox="0 0 28 28" width="17" height="17" aria-hidden="true">' +
        '<defs>' +
          '<linearGradient id="' + gA + '" x1="15%" y1="10%" x2="82%" y2="90%">' +
            '<stop offset="0%" stop-color="#9EB154"/>' +
            '<stop offset="58%" stop-color="#677A30"/>' +
            '<stop offset="100%" stop-color="#3E4D1B"/>' +
          '</linearGradient>' +
          '<linearGradient id="' + gB + '" x1="20%" y1="12%" x2="88%" y2="92%">' +
            '<stop offset="0%" stop-color="#62752D"/>' +
            '<stop offset="100%" stop-color="#2D3913"/>' +
          '</linearGradient>' +
        '</defs>' +
        '<path d="M14 3.2 C10.2 6.6 8.2 12.2 9.4 17.8 C10.2 21.0 12.2 22.8 14 23.6 L14 3.2 Z" fill="url(#' + gA + ')"/>' +
        '<path d="M14 3.2 C17.8 6.6 19.8 12.2 18.6 17.8 C17.8 21.0 15.8 22.8 14 23.6 L14 3.2 Z" fill="url(#' + gB + ')"/>' +
        '<path d="M14 4.6 L14 25.4" stroke="#D1DE93" stroke-width="0.82" stroke-linecap="round"/>' +
      '</svg>'
    );
  }

  var AYUR_LEAVES = [
    { kind: "neem", size: 21 },
    { kind: "tulsi", size: 19 },
    { kind: "amla", size: 20 },
    { kind: "kesar", size: 17 },
    { kind: "bhringraj", size: 19 },
    { kind: "olive", size: 17 }
  ];

  var kampanTimers = [];

  function triggerWaveKampan() {
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // Visual-only buoyant wave-lift flow (Single haptic pulse is already fired once on click!)
    kampanTimers.forEach(function (id) { clearTimeout(id); });
    kampanTimers.length = 0;

    var midEl = state.pdpOpen
      ? (!state.pdpActiveTab ? dom.pdpMediaFrame : null)
      : (state.view === "list" ? dom.listHeroStage : dom.ribbonLayer);
    var headEl = state.pdpOpen
      ? (dom.pdpPage ? dom.pdpPage.querySelector(".pdp-top-chrome") : null)
      : dom.siteHeader;

    function pulseClass(el, cls, durMs) {
      if (!el) return;
      el.classList.remove(cls);
      void el.offsetWidth;
      el.classList.add(cls);
      kampanTimers.push(setTimeout(function () {
        el.classList.remove(cls);
      }, durMs));
    }

    // 1. Mid-screen buoyant wave pass (~140ms after tap, synced with serene liquid wave)
    if (midEl) {
      kampanTimers.push(setTimeout(function () {
        pulseClass(midEl, "is-wave-kampan-mid", 540);
      }, 140));
    }
    // 2. Top header arrival pass (~430ms as soft liquid crest flows smoothly across DHARATATVA header)
    if (headEl) {
      kampanTimers.push(setTimeout(function () {
        pulseClass(headEl, "is-wave-kampan-head", 520);
      }, 430));
    }
  }

  function spawnFullWaterRipple(cx, cy) {
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var vw = window.innerWidth || 390;
    var vh = window.innerHeight || 844;
    // Exact distance from tap point to the farthest corner (flows seamlessly all the way past top Header!)
    var maxDist = Math.hypot(Math.max(cx, vw - cx), Math.max(cy, vh - cy));
    var baseRadius = 360; // Matches 720px x 720px smooth liquid-swell element
    var fullScale = Math.max(1.62, (maxDist / baseRadius) * 1.24);

    // 1. Soft sunlit water-droplet bloom at tap point
    var core = document.createElement("span");
    core.className = "dt-water-core";
    core.style.left = cx.toFixed(1) + "px";
    core.style.top = cy.toFixed(1) + "px";
    document.body.appendChild(core);
    setTimeout(function () { if (core.parentNode) core.parentNode.removeChild(core); }, 820);

    // 2. 3 Seamless, Borderless Liquid Water Swells flowing calmly from ADD button past DHARATATVA Header!
    var waveConfigs = [
      { cls: "is-w1", delay: 0,   dur: 1480, mul: 1.06 },
      { cls: "is-w2", delay: 220, dur: 1680, mul: 1.02 },
      { cls: "is-w3", delay: 450, dur: 1880, mul: 0.98 }
    ];

    for (var i = 0; i < waveConfigs.length; i++) {
      var cfg = waveConfigs[i];
      var wave = document.createElement("span");
      wave.className = "dt-water-wave " + cfg.cls;
      wave.style.left = cx.toFixed(1) + "px";
      wave.style.top = cy.toFixed(1) + "px";
      wave.style.setProperty("--wscale", (fullScale * cfg.mul).toFixed(3));
      wave.style.animationDuration = cfg.dur + "ms";
      wave.style.animationDelay = cfg.delay + "ms";
      document.body.appendChild(wave);
      (function (el, ttl) {
        setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, ttl);
      })(wave, cfg.dur + cfg.delay + 120);
    }
  }

  function spawnCometMist(x, y, angleDeg, isSpark) {
    var mist = document.createElement("span");
    mist.className = "dt-comet-mist";
    mist.style.left = x.toFixed(1) + "px";
    mist.style.top = y.toFixed(1) + "px";
    mist.style.setProperty("--ca", angleDeg.toFixed(1) + "deg");
    document.body.appendChild(mist);
    setTimeout(function () { if (mist.parentNode) mist.parentNode.removeChild(mist); }, 540);

    if (isSpark) {
      var sp = document.createElement("span");
      sp.className = "dt-comet-spark";
      var ox = (Math.random() - 0.5) * 14;
      var oy = (Math.random() - 0.5) * 14;
      sp.style.left = (x + ox).toFixed(1) + "px";
      sp.style.top = (y + oy).toFixed(1) + "px";
      document.body.appendChild(sp);
      setTimeout(function () { if (sp.parentNode) sp.parentNode.removeChild(sp); }, 560);
    }
  }

  function clearActiveBlooms() {
    document.querySelectorAll(".dt-herb-leaf, .dt-cart-dust, .dt-cart-halo").forEach(function (el) {
      if (el.parentNode) el.parentNode.removeChild(el);
    });
  }

  function burstHerbalLeafBloom(anchorEl) {
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var rect = anchorEl && anchorEl.getBoundingClientRect ? anchorEl.getBoundingClientRect() : null;
    var vw = window.innerWidth || 390;
    var cx = rect && rect.width ? (rect.left + rect.width * 0.5) : (vw - 28);
    var cy = rect && rect.height ? (rect.top + rect.height * 0.5) : 34;

    // 1. Crisp tight warm-gold landing halo right around Cart icon (dissolves in 460ms)
    var halo = document.createElement("span");
    halo.className = "dt-cart-halo";
    halo.style.left = cx.toFixed(1) + "px";
    halo.style.top = cy.toFixed(1) + "px";
    document.body.appendChild(halo);
    setTimeout(function () { if (halo.parentNode) halo.parentNode.removeChild(halo); }, 520);

    // 2. 6 Realistic Shaded Natural Ayurvedic Leaves & Saffron — Exact Tight In-Place Bloom & Dissolve (ZERO Falling!)
    var nearRight = cx > vw * 0.65;
    var nearTop = cy < 110;
    var angles = (nearRight && nearTop)
      ? [112, 134, 156, 178, 200, 92]
      : [15, 75, 135, 195, 255, 315];

    for (var i = 0; i < AYUR_LEAVES.length; i++) {
      var item = AYUR_LEAVES[i];
      leafGradSeq += 1;
      var leaf = document.createElement("span");
      leaf.className = "dt-herb-leaf";
      leaf.style.width = item.size + "px";
      leaf.style.height = item.size + "px";
      leaf.style.marginLeft = (-item.size * 0.5) + "px";
      leaf.style.marginTop = (-item.size * 0.5) + "px";
      leaf.innerHTML = buildRealLeafSvg(item.kind, leafGradSeq);

      var deg = angles[i] + (Math.random() - 0.5) * 8;
      var rad = (deg * Math.PI) / 180;
      var dist = 26 + (i % 2) * 8 + Math.random() * 5;
      var tx = Math.cos(rad) * dist;
      var ty = Math.sin(rad) * dist;

      // Keep every leaf cleanly inside viewport edges
      if (cx + tx > vw - 12) tx = (vw - 12) - cx;
      if (cy + ty < 12) ty = 12 - cy;

      var baseRot = Math.round(deg + 90 + (Math.random() - 0.5) * 18);
      var endRot = baseRot + (i % 2 === 0 ? 12 : -12);

      leaf.style.left = cx.toFixed(1) + "px";
      leaf.style.top = cy.toFixed(1) + "px";
      leaf.style.setProperty("--lx", tx.toFixed(1) + "px");
      leaf.style.setProperty("--ly", ty.toFixed(1) + "px");
      leaf.style.setProperty("--lr0", (baseRot - 14) + "deg");
      leaf.style.setProperty("--lr1", endRot + "deg");
      leaf.style.animationDelay = (i * 22) + "ms";
      document.body.appendChild(leaf);
      (function (el) {
        setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 660);
      })(leaf);
    }

    // 3. 5 Micro Golden-Pollen Dust Motes blooming tightly & vanishing in place
    for (var m = 0; m < 5; m++) {
      var dust = document.createElement("span");
      dust.className = "dt-cart-dust";
      var dDeg = (nearRight && nearTop ? (100 + m * 24) : (36 + m * 72)) + (Math.random() - 0.5) * 10;
      var dRad = (dDeg * Math.PI) / 180;
      var dDist = 20 + Math.random() * 16;
      var dx = Math.cos(dRad) * dDist;
      var dy = Math.sin(dRad) * dDist;
      if (cx + dx > vw - 10) dx = (vw - 10) - cx;
      if (cy + dy < 10) dy = 10 - cy;
      dust.style.left = cx.toFixed(1) + "px";
      dust.style.top = cy.toFixed(1) + "px";
      dust.style.setProperty("--dx", dx.toFixed(1) + "px");
      dust.style.setProperty("--dy", dy.toFixed(1) + "px");
      dust.style.animationDelay = (m * 24 + 15) + "ms";
      document.body.appendChild(dust);
      (function (el) {
        setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 560);
      })(dust);
    }
  }

  function animateFlyToCart(prod, sourceEl, onLand) {
    var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var targetBtn = state.cartOpen
      ? dom.cartHeaderMeta
      : (state.pdpOpen ? dom.pdpCartBtn : dom.cartToggleBtn);
    var targetBadge = state.pdpOpen ? dom.pdpBagCount : dom.cartCountBadge;

    if (reduced || !targetBtn || !prod || !prod.image) {
      sfx("cartAdd");
      updateCartBadge();
      triggerBagBounce(targetBtn, targetBadge);
      if (typeof onLand === "function") onLand();
      return;
    }

    var tRect = targetBtn.getBoundingClientRect();
    if (!tRect || tRect.width < 4) {
      sfx("cartAdd");
      updateCartBadge();
      if (typeof onLand === "function") onLand();
      return;
    }

    var sRect = sourceEl && sourceEl.getBoundingClientRect ? sourceEl.getBoundingClientRect() : null;
    var x0 = (sRect && sRect.width > 4) ? (sRect.left + sRect.width * 0.5) : (window.innerWidth * 0.5);
    var y0 = (sRect && sRect.height > 4) ? (sRect.top + sRect.height * 0.5) : (window.innerHeight * 0.72);
    var x2 = tRect.left + tRect.width * 0.5;
    var y2 = tRect.top + tRect.height * 0.5;

    // 1. High-Contrast Full-Viewport Water-Wave Ripple (Button -> Past Header) + Subtle Buoyant Wave-Lift!
    spawnFullWaterRipple(x0, y0);
    if (!state.cartOpen) triggerWaveKampan();
    sfx("tarangLaunch");

    // 2. Two-Stage Calm Float (150ms gentle lift + serene curved arc) + Golden Comet-Mist Ribbon
    var liftY = y0 - 20;
    var x1 = (x0 + x2) * 0.5 + (x0 > x2 ? 52 : -70);
    var y1 = Math.min(liftY, y2) - Math.min(144, Math.max(70, Math.abs(liftY - y2) * 0.29));

    var orb = document.createElement("div");
    orb.className = "dt-fly-orb";
    orb.innerHTML = '<img src="' + esc(prod.image) + '" alt="" />';
    document.body.appendChild(orb);

    var durMs = state.cartOpen ? 680 : 1480;
    var liftFrac = state.cartOpen ? 0.12 : 0.14;
    var tStart = performance.now();
    var prevX = x0;
    var prevY = y0;
    var lastMistTs = tStart + 140;
    var mistCount = 0;
    var landedFired = false;

    function fireCartArrival() {
      if (landedFired) return;
      landedFired = true;
      sfx("cartAdd");
      updateCartBadge();
      triggerBagBounce(targetBtn, targetBadge);
      burstHerbalLeafBloom(targetBtn);
      if (typeof onLand === "function") onLand();
    }

    function step(now) {
      var p = Math.min(1, (now - tStart) / durMs);
      var cx, cy, sc, rot, op;

      if (p < liftFrac) {
        var lp = p / liftFrac;
        var le = 1 - Math.pow(1 - lp, 3);
        cx = x0;
        cy = y0 + (liftY - y0) * le;
        sc = 0.56 + le * 0.52;
        rot = -7 * (1 - le);
        op = Math.min(1, lp * 1.9);
      } else {
        var gp = (p - liftFrac) / (1 - liftFrac);
        // Steady, serene floating deceleration curve (ZERO mid-screen speed spike!)
        var smooth = gp * gp * (3 - 2 * gp);
        var softOut = 1 - Math.pow(1 - gp, 1.9);
        var e = 0.42 * gp + 0.34 * smooth + 0.24 * softOut;
        var inv = 1 - e;
        cx = inv * inv * x0 + 2 * inv * e * x1 + e * e * x2;
        cy = inv * inv * liftY + 2 * inv * e * y1 + e * e * y2;
        sc = 1.08 - Math.pow(gp, 1.45) * 0.72;
        rot = e * 16;
        // Seamless morph into real leaves right at cart arrival (eliminates the ~140ms blank gap!)
        op = gp > 0.92 ? Math.max(0, 1 - (gp - 0.92) / 0.08) : 1;
        if (gp >= 0.94 && !landedFired) {
          fireCartArrival();
        }
      }

      orb.style.transform =
        "translate3d(" + (cx - 24).toFixed(1) + "px," + (cy - 24).toFixed(1) + "px,0) " +
        "scale(" + sc.toFixed(3) + ") rotate(" + rot.toFixed(1) + "deg)";
      orb.style.opacity = op.toFixed(2);

      // Silky fading golden comet-mist ribbon aligned along tangent vector
      if (p >= liftFrac && p < 0.93 && (now - lastMistTs) >= 42) {
        var vx = cx - prevX;
        var vy = cy - prevY;
        var ang = (Math.abs(vx) + Math.abs(vy) > 0.2) ? (Math.atan2(vy, vx) * 180 / Math.PI) : -65;
        mistCount += 1;
        spawnCometMist(cx, cy, ang, mistCount % 3 === 1);
        lastMistTs = now;
      }

      prevX = cx;
      prevY = cy;

      if (p < 1) {
        requestAnimationFrame(step);
      } else {
        if (orb.parentNode) orb.parentNode.removeChild(orb);
        fireCartArrival();
      }
    }

    requestAnimationFrame(step);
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
      if (window.DT_PHASE2 && window.DT_PHASE2.isPassportOpen()) {
        window.DT_PHASE2.closeBatchPassport();
      } else if (state.cartOpen) {
        closeCartDrawer(false, false);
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

  function extractProductIdFromLocation() {
    try {
      var sp = new URLSearchParams(window.location.search || "");
      var qp = (sp.get("product") || sp.get("p") || "").trim();
      if (qp) return qp;
    } catch (e) {}
    var h = (window.location.hash || "").trim();
    if (h.indexOf("#product/") === 0) {
      return decodeURIComponent(h.slice(9)).trim();
    }
    return "";
  }

  function checkInitialDeepLink() {
    var pid = extractProductIdFromLocation();
    if (pid) {
      pendingDeepLinkId = pid;
      openedFromDirectLink = true;
      return;
    }
    var h = (window.location.hash || "").trim();
    var pageAlias = {
      "about": "about", "about-dharatatva": "about", "story": "about",
      "shipping": "shipping", "shipping-policy": "shipping",
      "refund": "refund", "returns": "refund", "refund-policy": "refund",
      "cancellation": "cancellation", "cancellation-policy": "cancellation",
      "privacy": "privacy", "privacy-policy": "privacy",
      "terms": "terms", "terms-and-conditions": "terms",
      "track": "track", "faq": "faq"
    };
    if (h.indexOf("#page/") === 0 || h.indexOf("#info-") === 0) {
      var slug = decodeURIComponent(h.slice(6)).toLowerCase();
      if (pageAlias[slug]) pendingDeepPage = pageAlias[slug];
      return;
    }
    var pathSlug = (window.location.pathname || "").replace(/^\/+|\/+$/g, "").toLowerCase();
    if (pageAlias[pathSlug]) pendingDeepPage = pageAlias[pathSlug];
  }

  function tryOpenPendingDeepLink() {
    if (pendingDeepLinkId && !state.pdpOpen) {
      var prod = PRODUCTS.find(function (p) { return p.id === pendingDeepLinkId; });
      if (prod) {
        if (deepLinkGlideWaitingCatalog && !deepLinkGlideStarted) {
          executePdpLogoGlide(prod);
          return;
        }
        pendingDeepLinkId = "";
        isPoppingHistory = true;
        openProductPage(prod, null, state.view, { isDirect: openedFromDirectLink });
        setTimeout(function () { isPoppingHistory = false; }, 80);
        return;
      }
    }
    if (pendingDeepPage && !state.infoOpen) {
      var pg = pendingDeepPage;
      pendingDeepPage = "";
      isPoppingHistory = true;
      openInfoSheet(pg);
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
        if (state.view === "grid" && !riseActive && !loaderActive) renderRibbon(null);
        else if (state.view === "grid" && loaderActive && !riseActive) renderRibbon(0);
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
    var cw = Math.round(Math.min(130, Math.max(102, sw * 0.282)));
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
    metrics.ampX = Math.min(152, sw * 0.318);
    metrics.stepY = Math.max(ch * 0.94, vh * 0.158);
    metrics.omega = 2.52 * Math.PI;

    nodes.forEach(function (n) {
      n.el.style.width = cw + "px";
      n.el.style.height = ch + "px";
      n.el.style.marginLeft = (-cw / 2) + "px";
      n.el.style.marginTop = (-ch / 2) + "px";
    });

    // Keep GPU-scaled corner drawers sized cleanly on resize/orientation (zero layout animation!)
    if (dom.cornerMenuAnchor && dom.cornerMenuInner) {
      var mr = dom.cornerMenuAnchor.getBoundingClientRect();
      var mw = Math.round(mr.width || sw);
      dom.cornerMenuInner.style.width = mw + "px";
      dom.cornerMenuInner.style.height = "auto";
      dom.cornerMenuPanel.style.width = mw + "px";
      dom.cornerMenuPanel.style.height = measureCornerMenuHeight() + "px";
    }
    if (dom.userMenuAnchor && dom.userMenuInner) {
      var uw = Math.round(dom.userMenuAnchor.getBoundingClientRect().width || (sw - 12));
      dom.userMenuInner.style.width = uw + "px";
      dom.userMenuPanel.style.width = uw + "px";
      dom.userMenuPanel.style.height = "";
      syncFarmaanScrollMetrics();
    }
    if (dom.cartDrawerAnchor && dom.cartDrawerInner) {
      var cRect = dom.cartDrawerAnchor.getBoundingClientRect();
      if (cRect.width > 10) {
        dom.cartDrawerInner.style.width = Math.round(cRect.width) + "px";
        dom.cartDrawerInner.style.height = Math.round(cRect.height) + "px";
        dom.cartDrawerPanel.style.width = Math.round(cRect.width) + "px";
        dom.cartDrawerPanel.style.height = Math.round(cRect.height) + "px";
      }
    }
    if (state.view === "list" && listWheelNodes.length) {
      renderListWheel(true);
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
        nodes.push({ idx: idx, catId: cat.id, catLabel: cat.label, prod: prod, el: cardEl, lastVis: "", lastOpac: "", lastVeil: "", lastZ: "" });
      });
    });

    totalCount = nodes.length;
    buildListWheelCards();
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
    return { x: x, yOffset: absY - metrics.vh * 0.5, u: u, scale: scale, rotY: rotY, rotZ: rotZ, opac: opac, depth01: depth01, zIdx: zIdx };
  }

  var vineLeaves = [];
  var VINE_SVG_NS = "http://www.w3.org/2000/svg";

  function bindAyurvedaArtImg(imgEl, layerEl) {
    if (!imgEl || !layerEl) return;
    var candidates = [
      "assets/images/ayurveda-roots-bg.webp",
      "assets/images/ayurveda-roots-bg.png",
      "assets/images/ayurveda-roots-bg.jpg"
    ];
    var tryIdx = 0;

    function markLoaded() {
      layerEl.classList.add("has-art");
    }

    imgEl.addEventListener("load", function () {
      if (imgEl.naturalWidth > 0) markLoaded();
    });
    imgEl.addEventListener("error", function () {
      tryIdx++;
      if (tryIdx < candidates.length) {
        imgEl.src = candidates[tryIdx];
      }
    });

    if (imgEl.complete && imgEl.naturalWidth > 0) {
      markLoaded();
    }
  }

  function initAyurvedaSceneArt() {
    bindAyurvedaArtImg(dom.ayurvedaSceneImg, dom.ayurvedaSceneLayer);
    bindAyurvedaArtImg(dom.listAyurvedaSceneImg, dom.listAyurvedaSceneLayer);
  }

  function initVineFoliage() {
    if (!dom.vineFoliageGroup || vineLeaves.length) return;
    var count = 18;
    var frag = document.createDocumentFragment();

    for (var i = 0; i < count; i++) {
      var g = document.createElementNS(VINE_SVG_NS, "g");
      var side = (i % 2 === 0) ? 1 : -1;
      var kind = i % 3;

      var leafA = document.createElementNS(VINE_SVG_NS, "path");
      leafA.setAttribute("class", "vine-leaf-main");
      leafA.setAttribute("d", "M 0 0 C 5.5 -5.8 14.2 -5.2 19.5 -0.8 C 14.0 4.6 5.8 4.4 0 0 Z");
      g.appendChild(leafA);

      var vein = document.createElementNS(VINE_SVG_NS, "path");
      vein.setAttribute("class", "vine-leaf-vein");
      vein.setAttribute("d", "M 1.4 0 C 7.2 -0.6 12.2 -0.8 16.4 -0.7");
      g.appendChild(vein);

      if (kind === 0) {
        var leafB = document.createElementNS(VINE_SVG_NS, "path");
        leafB.setAttribute("class", "vine-leaf-sec");
        leafB.setAttribute("d", "M 0 0 C 3.4 4.2 9.4 6.2 13.4 4.2 C 10.6 0.4 5.2 -0.4 0 0 Z");
        g.appendChild(leafB);
      } else if (kind === 1) {
        var curl = document.createElementNS(VINE_SVG_NS, "path");
        curl.setAttribute("class", "vine-leaf-curl");
        curl.setAttribute("d", "M 1 1 C 6 6.5 13 8.5 14.5 4.6 C 15.6 1.8 11.4 0.8 10.8 3.6 C 10.3 5.4 12.6 6.0 13.4 4.8");
        g.appendChild(curl);
      } else {
        var stalk = document.createElementNS(VINE_SVG_NS, "path");
        stalk.setAttribute("class", "vine-leaf-curl");
        stalk.setAttribute("d", "M 0 0 C 3.2 3.8 7.5 6.2 10.5 6.8");
        g.appendChild(stalk);

        var bud = document.createElementNS(VINE_SVG_NS, "path");
        bud.setAttribute("class", "vine-bud");
        bud.setAttribute("d", "M 10.2 6.6 C 12.8 4.2 16.4 5.4 16.8 8.0 C 14.2 9.6 11.2 9.0 10.2 6.6 Z");
        g.appendChild(bud);
      }

      frag.appendChild(g);
      vineLeaves.push({
        el: g,
        basePhase: i / count,
        side: side,
        sizeMul: 1.02 + ((i * 7) % 5) * 0.09
      });
    }

    dom.vineFoliageGroup.appendChild(frag);
  }

  function renderRopeSvg(riseFactor) {
    if (!dom.ropePathCore || !dom.ropePathGlow) return;
    if (!vineLeaves.length) initVineFoliage();

    var cx = metrics.shellW * 0.5;
    var yStart = metrics.yLogo + 4;
    var yEnd = Math.max(yStart + 260, metrics.vh - 118);
    var totalSpan = Math.max(180, yEnd - yStart);
    var rf = Math.max(0.001, Math.min(1, riseFactor));

    var yCurTop = yEnd - totalSpan * rf;
    var steps = 58;
    var phaseScroll = scrollPos * 0.42;

    var centerPts = [];
    var leftEdge = [];
    var rightEdge = [];
    var tendrilPts = [];

    for (var s = 0; s <= steps; s++) {
      var frac = s / steps;
      var absY = yCurTop + frac * (yEnd - yCurTop);
      var pt = curveAtY(absY);
      var uGlob = Math.max(0, Math.min(1.08, (absY - yStart) / totalSpan));

      var sway = Math.sin(uGlob * 13.5 - phaseScroll * 1.4) * (1.2 + uGlob * 1.4);
      var px = cx + pt.x + sway;
      var py = absY;
      centerPts.push({ x: px, y: py, u: uGlob });
    }

    for (var k = 0; k <= steps; k++) {
      var cur = centerPts[k];
      var prev = centerPts[Math.max(0, k - 1)];
      var next = centerPts[Math.min(steps, k + 1)];
      var tx = next.x - prev.x;
      var ty = next.y - prev.y;
      var len = Math.sqrt(tx * tx + ty * ty) || 1;
      var nx = -ty / len;
      var ny = tx / len;

      var u = cur.u;
      var rootFlare = u > 0.68 ? Math.pow((u - 0.68) / 0.40, 1.75) * 3.6 : 0;
      var organicPulse = 1 + Math.sin(u * 22 + 0.8) * 0.14;
      var tipPinch = k === 0 ? 0.35 : (k === 1 ? 0.72 : 1);
      var halfW = (1.15 + u * 1.65 + rootFlare) * organicPulse * tipPinch;

      leftEdge.push((cur.x + nx * halfW).toFixed(1) + "," + (cur.y + ny * halfW).toFixed(1));
      rightEdge.push((cur.x - nx * halfW).toFixed(1) + "," + (cur.y - ny * halfW).toFixed(1));

      var tAmp = (2.7 + u * 4.8) * (k === 0 ? 0.25 : 1);
      var tOff = Math.sin(u * 19.0 - phaseScroll * 2.2) * tAmp;
      tendrilPts.push((cur.x + nx * tOff).toFixed(1) + "," + (cur.y + ny * tOff).toFixed(1));
    }

    var glowPts = [];
    for (var g = 0; g <= steps; g++) {
      glowPts.push(centerPts[g].x.toFixed(1) + "," + centerPts[g].y.toFixed(1));
    }
    dom.ropePathGlow.setAttribute("d", "M " + glowPts.join(" L "));

    rightEdge.reverse();
    dom.ropePathCore.setAttribute("d", "M " + leftEdge.join(" L ") + " L " + rightEdge.join(" L ") + " Z");

    if (dom.vineTwinTendril) {
      dom.vineTwinTendril.setAttribute("d", "M " + tendrilPts.join(" L "));
    }

    var basePt = centerPts[steps];
    var bx = basePt.x;
    var by = metrics.vh + 4;
    var rSpread = Math.min(1, rf * 2.4);
    if (dom.vineRoot1) {
      dom.vineRoot1.setAttribute("d", "M " + bx.toFixed(1) + "," + (by - 22).toFixed(1) + " Q " + (bx - 36 * rSpread).toFixed(1) + "," + (by - 6).toFixed(1) + " " + (bx - 96 * rSpread).toFixed(1) + "," + (by + 8).toFixed(1));
      dom.vineRoot1.setAttribute("stroke-width", "2.4");
    }
    if (dom.vineRoot2) {
      dom.vineRoot2.setAttribute("d", "M " + bx.toFixed(1) + "," + (by - 20).toFixed(1) + " Q " + (bx + 38 * rSpread).toFixed(1) + "," + (by - 4).toFixed(1) + " " + (bx + 102 * rSpread).toFixed(1) + "," + (by + 10).toFixed(1));
      dom.vineRoot2.setAttribute("stroke-width", "2.2");
    }
    if (dom.vineRoot3) {
      dom.vineRoot3.setAttribute("d", "M " + (bx - 8).toFixed(1) + "," + (by - 10).toFixed(1) + " Q " + (bx - 64 * rSpread).toFixed(1) + "," + (by + 2).toFixed(1) + " " + (bx - 138 * rSpread).toFixed(1) + "," + (by + 8).toFixed(1));
      dom.vineRoot3.setAttribute("stroke-width", "1.25");
    }
    if (dom.vineRoot4) {
      dom.vineRoot4.setAttribute("d", "M " + (bx + 8).toFixed(1) + "," + (by - 10).toFixed(1) + " Q " + (bx + 68 * rSpread).toFixed(1) + "," + (by + 2).toFixed(1) + " " + (bx + 142 * rSpread).toFixed(1) + "," + (by + 8).toFixed(1));
      dom.vineRoot4.setAttribute("stroke-width", "1.2");
    }

    if (dom.vineGrowTip) {
      var tip = centerPts[0];
      dom.vineGrowTip.setAttribute("cx", tip.x.toFixed(1));
      dom.vineGrowTip.setAttribute("cy", tip.y.toFixed(1));
      dom.vineGrowTip.style.fillOpacity = (rf > 0.04 && rf < 0.96) ? "0.78" : "0";
    }

    var leafFlow = ((scrollPos * 0.14) % 1 + 1) % 1;
    for (var i = 0; i < vineLeaves.length; i++) {
      var lf = vineLeaves[i];
      var uRaw = (lf.basePhase - leafFlow + 1) % 1;
      var uLeaf = 0.07 + uRaw * 0.91;
      var absYLeaf = yStart + uLeaf * totalSpan;

      var growClearance = (absYLeaf - yCurTop) / 56;
      if (growClearance <= 0.02) {
        lf.el.setAttribute("opacity", "0");
        continue;
      }
      var bloom = Math.min(1, growClearance);
      var bloomEase = 1 - Math.pow(1 - bloom, 3);

      var ptL = curveAtY(absYLeaf);
      var ptL2 = curveAtY(absYLeaf - 8);
      var swayL = Math.sin(uLeaf * 13.5 - phaseScroll * 1.4) * (1.2 + uLeaf * 1.4);
      var lx = cx + ptL.x + swayL;
      var ly = absYLeaf;

      var dxL = ptL2.x - ptL.x;
      var dyL = -8;
      var tangentDeg = Math.atan2(dyL, dxL) * 57.2958;
      var angleDeg = tangentDeg + lf.side * 42;

      var sc = (0.76 + uLeaf * 0.48) * lf.sizeMul * bloomEase;
      var edgeFade = 1;
      if (uLeaf < 0.16) edgeFade = Math.max(0, (uLeaf - 0.06) / 0.10);
      else if (uLeaf > 0.88) edgeFade = Math.max(0, (0.98 - uLeaf) / 0.10);

      var flipY = lf.side < 0 ? -sc : sc;
      lf.el.setAttribute(
        "transform",
        "translate(" + lx.toFixed(1) + "," + ly.toFixed(1) + ") rotate(" + angleDeg.toFixed(1) + ") scale(" + sc.toFixed(2) + "," + flipY.toFixed(2) + ")"
      );
      lf.el.setAttribute("opacity", (edgeFade * bloomEase * 0.78).toFixed(2));
    }
  }

  function renderRibbon(riseElapsed) {
    var vh = metrics.vh;
    var cy = vh * 0.44;
    var bestIdx = -1;
    var bestDist = 999;

    var stepDelta = wrapDelta(scrollPos - prevScrollPos, totalCount);
    if (Math.abs(stepDelta) > 0.0005) scrollDir = stepDelta >= 0 ? 1 : -1;
    prevScrollPos = scrollPos;

    var activeRiseDur = riseDurationMs || TIMING.ribbonRiseMs;
    var globalRiseP = (typeof riseElapsed === "number")
      ? Math.max(0, Math.min(1, riseElapsed / activeRiseDur))
      : 1;
    renderRopeSvg(easeOutQuint(globalRiseP));

    if (dom.bgCategoryStage) {
      var bgParallaxY = (Math.sin(scrollPos * 0.7) * 7).toFixed(1);
      dom.bgCategoryStage.style.transform = "translate3d(0," + bgParallaxY + "px,0)";
    }
    if (dom.ayurvedaSceneLayer && globalRiseP >= 0.99) {
      var scPy = (Math.cos(scrollPos * 0.45) * 2.4).toFixed(1);
      dom.ayurvedaSceneLayer.style.transform = "translate3d(0," + scPy + "px,0)";
    }
    if (dom.ayurvedaScriptLayer) {
      var lipiPy = (Math.sin(scrollPos * 0.35) * -6.0).toFixed(1);
      dom.ayurvedaScriptLayer.style.transform = "translate3d(0," + lipiPy + "px,0)";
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
      /* Keep cards 100% solid opaque across the active ribbon so the vine behind NEVER bleeds through! */
      var cardOp = 1;
      var depthVeil = (1 - pt.depth01) * 0.34;

      if (pt.u < 0.12) {
        var topFade = Math.max(0, (pt.u - 0.02) / 0.10);
        cardOp *= topFade;
        cardScale *= (0.78 + 0.22 * topFade);
      }
      /* Rise cleanly above Rishi Muni artwork & product title with zero overlap */
      if (pt.u > 0.76) {
        var botFade = Math.max(0, 1 - (pt.u - 0.76) / 0.11);
        cardOp *= botFade;
        cardScale *= (0.88 + 0.12 * botFade);
      }

      if (typeof riseElapsed === "number") {
        var staggerStep = activeRiseDur < 1000 ? 48 : 65;
        var stagger = Math.max(0, (d + 2.6) * staggerStep);
        var localP = Math.max(0, Math.min(1, (riseElapsed - stagger) / activeRiseDur));
        var ep = easeOutQuint(localP);
        var inv = 1 - ep;
        cardY += inv * (vh * 0.96);
        cardX = cardX * (0.58 + 0.42 * ep) - inv * 24;
        cardRotZ += inv * (d >= 0 ? 12 : -10);
        cardScale *= (0.82 + 0.18 * ep);
        cardOp *= Math.min(1, localP * 2.2);
      }

      var visStr = cardOp <= 0.01 ? "hidden" : "visible";
      var opStr = cardOp.toFixed(2);
      var veilStr = depthVeil.toFixed(2);
      var zStr = String(pt.zIdx);
      if (n.lastVis !== visStr) { n.el.style.visibility = visStr; n.lastVis = visStr; }
      if (n.lastOpac !== opStr) { n.el.style.opacity = opStr; n.lastOpac = opStr; }
      if (n.lastVeil !== veilStr) { n.el.style.setProperty("--card-veil", veilStr); n.lastVeil = veilStr; }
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
    if (btn._dtTickTimer) {
      clearTimeout(btn._dtTickTimer);
      btn._dtTickTimer = null;
    }
    btn.classList.remove("is-added-tick");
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

    if (node.prod && node.prod.gallery && node.prod.gallery[0] && !pdpPreloadedSrcs[node.prod.gallery[0]]) {
      pdpPreloadedSrcs[node.prod.gallery[0]] = true;
      var preImg = new Image();
      preImg.src = node.prod.gallery[0];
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

  /* ==================== 4. V88 RADIAL WHEEL LIST VIEW & FULLSCREEN AUTO-VIDEO ==================== */
  var lastListWheelArcVal = -1;
  function setListWheelArcProgress(p01) {
    if (!dom.listWheelArcProg) return;
    var clamped = Math.max(0, Math.min(1, Number(p01) || 0));
    if (clamped !== 0 && clamped !== 1 && Math.abs(clamped - lastListWheelArcVal) < 0.004) return;
    lastListWheelArcVal = clamped;
    dom.listWheelArcProg.style.strokeDashoffset = (100 * (1 - clamped)).toFixed(1);
    if (dom.listWheelHubBtn) {
      dom.listWheelHubBtn.classList.toggle("is-counting", clamped > 0.01 && clamped < 0.999);
    }
  }

  function stopListMediaCompletely() {
    clearTimeout(reelState.delayTimer);
    clearTimeout(reelState.sunsetTimer);
    clearTimeout(reelState.videoHideTimer);
    clearTimeout(reelState.autoNextTimer);
    reelState.delayTimer = null;
    reelState.sunsetTimer = null;
    reelState.videoHideTimer = null;
    reelState.autoNextTimer = null;
    reelState.riseHoldUntil = 0;
    reelState.status = "idle";
    reelState.progress = 0;
    reelState.activeSceneIdx = -1;
    listWheelCountdownStart = 0;
    setListWheelArcProgress(0);
    if (dom.listViewport) {
      dom.listViewport.classList.remove("is-video-playing", "is-sunset-exit");
    }
    if (dom.listStoryFill) dom.listStoryFill.style.transform = "scaleX(0)";
    if (dom.listReelLayer) dom.listReelLayer.classList.remove("is-active");
    if (dom.listReelImgA) dom.listReelImgA.classList.remove("is-visible");
    if (dom.listReelImgB) dom.listReelImgB.classList.remove("is-visible");
    if (dom.listHeroVideo) {
      try { dom.listHeroVideo.pause(); dom.listHeroVideo.currentTime = 0; } catch (e) {}
      dom.listHeroVideo.hidden = true;
    }
    if (dom.listHeroImg) dom.listHeroImg.style.opacity = "0";
  }

  function prepareListMediaForProduct(prod) {
    clearTimeout(reelState.delayTimer);
    clearTimeout(reelState.sunsetTimer);
    clearTimeout(reelState.autoNextTimer);
    reelState.delayTimer = null;
    reelState.sunsetTimer = null;
    reelState.autoNextTimer = null;
    reelState.status = "idle";
    reelState.progress = 0;
    reelState.activeSceneIdx = -1;
    if (!prod || state.view !== "list") return;

    var gal = (prod.gallery && prod.gallery.length) ? prod.gallery.slice() : [prod.image];
    reelState.scenes = gal.length >= 2 ? gal.slice(1).concat([gal[0]]) : gal;
    reelState.mode = prod.videoUrl ? "video" : "reel";
    if (prod.videoUrl && dom.listHeroVideo) {
      if (dom.listHeroVideo.getAttribute("data-src") !== prod.videoUrl) {
        dom.listHeroVideo.setAttribute("data-src", prod.videoUrl);
        dom.listHeroVideo.src = prod.videoUrl;
        dom.listHeroVideo.load();
      }
    }
    if (dom.listHeroImg) {
      dom.listHeroImg.src = prod.image;
      dom.listHeroImg.alt = prod.name;
    }
  }

  function armListWheelCountdown() {
    if (state.view !== "list" || anyOverlayOpen() || document.hidden || listWheelDragging) {
      listWheelCountdownStart = 0;
      setListWheelArcProgress(0);
      return;
    }
    var node = nodes[state.listIndex];
    if (!node || !node.prod) return;
    prepareListMediaForProduct(node.prod);
    listWheelCountdownStart = performance.now();
    setListWheelArcProgress(0);
  }

  function startOrResumeListMedia() {
    if (state.view !== "list" || document.hidden || anyOverlayOpen()) return;
    clearTimeout(reelState.delayTimer);
    clearTimeout(reelState.sunsetTimer);
    clearTimeout(reelState.videoHideTimer);
    reelState.delayTimer = null;
    reelState.sunsetTimer = null;
    reelState.videoHideTimer = null;
    listWheelCountdownStart = 0;
    setListWheelArcProgress(0);

    var node = nodes[state.listIndex];
    if (node && node.prod && !reelState.scenes.length) {
      prepareListMediaForProduct(node.prod);
    }

    if (reelState.status === "ended" || reelState.progress >= 0.99) {
      reelState.progress = 0;
      reelState.activeSceneIdx = -1;
      if (dom.listStoryFill) dom.listStoryFill.style.transform = "scaleX(0)";
      if (dom.listHeroVideo) { try { dom.listHeroVideo.currentTime = 0; } catch (e) {} }
    }

    reelState.status = "playing";
    reelState.riseHoldUntil = performance.now() + 520;

    // Beat 1 (0ms): SURYA AST — Sun, atmospheric rays & radial wheel smoothly glide left into horizon!
    if (dom.listViewport) {
      dom.listViewport.classList.remove("is-video-playing");
      dom.listViewport.classList.add("is-sunset-exit");
    }

    // Pre-mount first frame at collapsed bottom scale(0.14) before blooming up
    if (reelState.mode === "video" && dom.listHeroVideo) {
      dom.listHeroVideo.hidden = false;
      void dom.listHeroVideo.offsetWidth;
    } else if (dom.listReelLayer) {
      updateReelScene(reelState, dom.listReelImgA, dom.listReelImgB, reelState.progress, true);
      void dom.listReelLayer.offsetWidth;
    }

    // Beat 2 (120ms): VIDEO UDAY — Overlaps with Surya Ast left-glide so ZERO blank paper flash occurs!
    reelState.sunsetTimer = setTimeout(function () {
      reelState.sunsetTimer = null;
      if (state.view !== "list" || reelState.status !== "playing" || document.hidden || anyOverlayOpen()) return;

      if (dom.listViewport) dom.listViewport.classList.add("is-video-playing");

      if (reelState.mode === "video" && dom.listHeroVideo) {
        var p = dom.listHeroVideo.play();
        if (p && typeof p.catch === "function") {
          p.catch(function () {
            reelState.mode = "reel";
            dom.listHeroVideo.hidden = true;
            if (dom.listReelLayer) {
              dom.listReelLayer.classList.add("is-active");
              updateReelScene(reelState, dom.listReelImgA, dom.listReelImgB, reelState.progress, true);
            }
          });
        }
      } else if (dom.listReelLayer) {
        dom.listReelLayer.classList.add("is-active");
      }
    }, 120);
  }

  function pauseListMediaToFrontImage(markEnded) {
    clearTimeout(reelState.delayTimer);
    clearTimeout(reelState.sunsetTimer);
    clearTimeout(reelState.videoHideTimer);
    clearTimeout(reelState.autoNextTimer);
    reelState.delayTimer = null;
    reelState.sunsetTimer = null;
    reelState.videoHideTimer = null;
    reelState.autoNextTimer = null;
    reelState.riseHoldUntil = 0;
    listWheelCountdownStart = 0;
    setListWheelArcProgress(0);
    reelState.status = markEnded ? "ended" : "paused";
    if (markEnded) {
      reelState.progress = 0;
      reelState.activeSceneIdx = -1;
      if (dom.listStoryFill) dom.listStoryFill.style.transform = "scaleX(0)";
    }

    // Reverse Choreography: Video shrinks softly downward while Sun, rays & wheel glide back from the left!
    if (dom.listViewport) {
      dom.listViewport.classList.remove("is-video-playing", "is-sunset-exit");
    }

    if (reelState.mode === "video" && dom.listHeroVideo) {
      try {
        dom.listHeroVideo.pause();
        if (markEnded) dom.listHeroVideo.currentTime = 0;
      } catch (e) {}
      reelState.videoHideTimer = setTimeout(function () {
        reelState.videoHideTimer = null;
        if (reelState.status !== "playing" && dom.listHeroVideo) {
          dom.listHeroVideo.hidden = true;
        }
      }, 420);
    }
    if (dom.listReelLayer) dom.listReelLayer.classList.remove("is-active");
    if (dom.listHeroImg) dom.listHeroImg.style.opacity = "0";

    // V117: After auto-played List View video/reel ends & wheel returns smoothly, advance visibly to NEXT product!
    if (markEnded && state.view === "list" && !anyOverlayOpen() && totalCount > 1) {
      var finishedIdx = state.listIndex;
      reelState.autoNextTimer = setTimeout(function () {
        reelState.autoNextTimer = null;
        if (state.view !== "list" || anyOverlayOpen() || listWheelDragging) return;
        if (reelState.status !== "ended" || state.listIndex !== finishedIdx) return;
        spinListWheelTo(finishedIdx + 1, true);
      }, 560);
    }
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
      if (dom.listStoryFill) dom.listStoryFill.style.transform = "scaleX(" + reelState.progress.toFixed(4) + ")";
      if (dom.listHeroVideo.ended) pauseListMediaToFrontImage(true);
    } else {
      if (reelState.riseHoldUntil && performance.now() < reelState.riseHoldUntil) return;
      reelState.progress += (dt * 1000) / TIMING.listReelDurationMs;
      if (reelState.progress >= 1) {
        pauseListMediaToFrontImage(true);
        return;
      }
      updateReelScene(reelState, dom.listReelImgA, dom.listReelImgB, reelState.progress, false);
      if (dom.listStoryFill) dom.listStoryFill.style.transform = "scaleX(" + reelState.progress.toFixed(4) + ")";
    }
  }

  function buildListWheelCards() {
    if (!dom.listWheelCards) return;
    dom.listWheelCards.innerHTML = "";
    listWheelNodes = [];

    nodes.forEach(function (n, idx) {
      var prod = n.prod;
      var card = document.createElement("button");
      card.type = "button";
      card.className = "lw-card";
      card.setAttribute("aria-label", prod.name);

      var img = document.createElement("img");
      img.src = prod.image;
      img.alt = prod.name;
      img.loading = "eager";
      img.decoding = "async";
      card.appendChild(img);

      card.addEventListener("click", function (ev) {
        ev.stopPropagation();
        if (listWheelWasDragged || anyOverlayOpen()) return;
        if (reelState.status === "playing") {
          pauseListMediaToFrontImage(false);
          return;
        }
        if (idx === state.listIndex && Math.abs(wrapDelta(idx - listWheelPos, totalCount)) < 0.25) {
          openProductPage(prod, card.getBoundingClientRect(), "list");
        } else {
          spinListWheelTo(idx, true);
        }
      });

      dom.listWheelCards.appendChild(card);
      listWheelNodes.push({ idx: idx, el: card, lastVis: "", lastOpac: "", lastZ: "" });
    });
  }

  function syncListActiveProduct(idx, silentHaptic) {
    if (!nodes.length) return;
    var safeIdx = ((idx % nodes.length) + nodes.length) % nodes.length;
    var changed = safeIdx !== listWheelLastIdx;
    listWheelLastIdx = safeIdx;
    state.listIndex = safeIdx;

    var node = nodes[safeIdx];
    var prod = node.prod;

    if (changed && !silentHaptic) {
      try { if (navigator.vibrate) navigator.vibrate(5); } catch (e) {}
    }

    dom.listHeroName.textContent = prod.name;
    dom.listHeroPrice.textContent = fmtPrice(prod.price);
    dom.listHeroMrp.textContent = fmtPrice(prod.mrp);
    syncQuickAddState(dom.listAddBagBtn, dom.listAddTxt, prod);

    if (changed) {
      dom.listProductCaption.classList.remove("is-pop");
      void dom.listProductCaption.offsetWidth;
      dom.listProductCaption.classList.add("is-pop");
    }

    var nextCatLbl = catLabel(prod.category);
    if (prod.category !== activeCatId || (dom.listWheelCatName && dom.listWheelCatName.textContent !== nextCatLbl)) {
      activeCatId = prod.category;
      document.body.setAttribute("data-active-cat", prod.category);
      dom.catPillLabel.textContent = nextCatLbl;
      if (dom.listWheelCatName) {
        dom.listWheelCatName.textContent = nextCatLbl;
      }
      if (dom.listWheelCatText) {
        dom.listWheelCatText.classList.remove("is-swap");
        try { void dom.listWheelCatText.getBoundingClientRect(); } catch (e) {}
        dom.listWheelCatText.classList.add("is-swap");
      }
      renderCatPopup();
    }
  }

  function computeListWheelSlot(d, sw, vh, centerX, cy, cw, ch, cxTop, cxBot, y1T, y2TopT, y2BotT) {
    var ad = Math.abs(d);
    var sgn = d < 0 ? -1 : 1;
    var ePos = Math.exp(d * 2.0);
    var eNeg = 1 / ePos;
    var tAsym = 0.5 + 0.5 * ((ePos - eNeg) / (ePos + eNeg));

    var y2T = y2TopT * (1 - tAsym) + y2BotT * tAsym;
    var cx = cxTop * (1 - tAsym) + cxBot * tAsym;
    var rx = Math.max(100, centerX - cx);

    var yOff = ad <= 1.0 ? (y1T * ad) : (y1T + (y2T - y1T) * (ad - 1.0));
    var deg = ad <= 1.0 ? (37.5 * ad) : (37.5 + 37.5 * (ad - 1.0));
    var th = Math.min(104.0, deg) * (Math.PI / 180);

    var x = cx + Math.cos(th) * rx;
    var y = cy + sgn * yOff;

    // V98 Full-Corner Balanced 5-Card Crescent: larger outer cards (0.46 / 0.36) fill top-left & bottom-left smoothly!
    var sc = ad <= 1.0
      ? (1.0 - ad * 0.54)
      : Math.max(0.24, 0.46 - (ad - 1.0) * 0.10);
    var rotDeg = sgn * (19.0 * Math.pow(Math.max(0.0001, ad), 0.88));
    var opac = ad <= 1.0
      ? (1.0 - ad * 0.18)
      : Math.max(0.34, 0.82 - (ad - 1.0) * 0.22);

    return { x: x, y: y, sc: sc, rotDeg: rotDeg, opac: opac };
  }

  function renderListWheel(silentHaptic, riseElapsed) {
    if (!listWheelNodes.length || !totalCount) return;
    var sw = metrics.shellW || window.innerWidth || 390;
    var vh = metrics.vh || window.innerHeight || 844;

    // V94 Larger Intricate Vedic Surya Mandala (Tall vertical dome ~205..245px, protrudes ~78..94px!)
    var sunW = Math.round(Math.min(96, Math.max(80, sw * 0.218)));
    var sunH = Math.round(sunW * 2.50);
    var centerX = Math.round(sw * 0.535);
    var cy = Math.round(vh * 0.462);

    // Commanding Hero Card (~62.8% width) positioned cleanly beside Larger Mandala (+13..16px sunlit gap!)
    var cwByW = sw * 0.628;
    var cwByH = (vh * 0.355) / 1.13;
    var cw = Math.round(Math.min(276, Math.max(218, Math.min(cwByW, cwByH))));
    var ch = Math.round(cw * 1.13);

    // V98 Balanced Top-Left to Bottom-Left Granth Crescent:
    // - Fills top-left cleanly below 62px header & sweeps down into Rishi Muni's Granth at bottom-left
    // - Larger outer cards (0.46 & 0.36) eliminate BOTH inter-card gap AND empty left corners!
    var cxTop = Math.round(sw * 0.075);
    var cxBot = Math.round(sw * 0.115);
    var y1T = ch * (0.5 + 0.46 * 0.5) + 11;
    var step12Y = ch * (0.46 * 0.5 + 0.36 * 0.5) * 0.86 + 10;
    var y2TopT = Math.min(cy - (62 + ch * 0.36 * 0.5), y1T + step12Y);
    var y2BotT = Math.min(vh * 0.825 - cy, y1T + step12Y + 4);

    var sunKey = sw + "x" + vh + ":" + cy + ":" + sunW + ":" + sunH;
    if (sunKey !== listWheelSunLayoutKey) {
      listWheelSunLayoutKey = sunKey;
      if (dom.listWheelHubBtn) {
        dom.listWheelHubBtn.style.top = cy + "px";
        dom.listWheelHubBtn.style.width = sunW + "px";
        dom.listWheelHubBtn.style.height = sunH + "px";
      }
      if (dom.listSunRaysPivot) {
        dom.listSunRaysPivot.style.top = cy + "px";
      }
    }
    if (dom.listSunRaysRotator) {
      // V95 Serene slow sunbeam drift (3.2 deg per product instead of fast 12 deg spin)
      var sunDeg = (listWheelPos * 3.2).toFixed(2);
      dom.listSunRaysRotator.style.transform = "rotate(" + sunDeg + "deg)";
    }

    var isRising = typeof riseElapsed === "number";
    var bestIdx = 0;
    var bestDist = 999;

    for (var i = 0; i < totalCount; i++) {
      var wn = listWheelNodes[i];
      var d = wrapDelta(i - listWheelPos, totalCount);
      var absD = Math.abs(d);

      if (absD < bestDist) { bestDist = absD; bestIdx = i; }

      if (absD > 2.55) {
        if (wn.lastVis !== "hidden") { wn.el.style.visibility = "hidden"; wn.lastVis = "hidden"; }
        if (wn.lastOpac !== "0") { wn.el.style.opacity = "0"; wn.lastOpac = "0"; }
        continue;
      }

      var curD = d;
      var riseAlpha = 1;
      var riseScaleMul = 1;

      if (isRising) {
        // V102 Step 3 (880ms..1860ms): Wait until Sun rises (Step 1) & Sunbeams touch borders/Granth (Step 2),
        // then emerge each card cleanly one-by-one from Rishi Muni's Open Granth along the curved arc!
        var orderRank = d + 2; // d=-2 (top) rises first (0), d=0 (Hero) at 2, d=+2 (Granth) settles last (4)
        var delayMs = 880 + Math.max(0, orderRank) * 112;
        var durMs = Math.max(520, 680 - Math.max(0, orderRank) * 34);
        if (riseElapsed <= delayMs) {
          if (wn.lastVis !== "hidden") { wn.el.style.visibility = "hidden"; wn.lastVis = "hidden"; }
          if (wn.lastOpac !== "0") { wn.el.style.opacity = "0"; wn.lastOpac = "0"; }
          continue;
        }
        var localP = Math.max(0, Math.min(1, (riseElapsed - delayMs) / durMs));
        var ep = easeOutQuint(localP);

        var startD = 2.55;
        curD = startD + (d - startD) * ep;
        riseAlpha = Math.min(1, localP * 2.6);
        riseScaleMul = 0.56 + 0.44 * ep;
      }

      var slot = computeListWheelSlot(curD, sw, vh, centerX, cy, cw, ch, cxTop, cxBot, y1T, y2TopT, y2BotT);
      var finalSc = slot.sc * riseScaleMul;
      var finalOp = slot.opac * riseAlpha;
      var zIdx = isRising ? Math.round(60 - Math.abs(curD) * 14) : Math.round(60 - absD * 14);

      if (wn.el.style.width !== cw + "px") {
        wn.el.style.width = cw + "px";
        wn.el.style.height = ch + "px";
      }

      var visStr = finalOp <= 0.02 ? "hidden" : "visible";
      var opStr = finalOp.toFixed(2);
      var zStr = String(zIdx);
      if (wn.lastVis !== visStr) { wn.el.style.visibility = visStr; wn.lastVis = visStr; }
      if (wn.lastOpac !== opStr) { wn.el.style.opacity = opStr; wn.lastOpac = opStr; }
      if (wn.lastZ !== zStr) { wn.el.style.zIndex = zStr; wn.lastZ = zStr; }

      wn.el.classList.toggle("is-center", !isRising && absD < 0.34);
      wn.el.style.transform =
        "translate3d(" + slot.x.toFixed(1) + "px," + slot.y.toFixed(1) + "px,0) " +
        "translate(-50%,-50%) rotate(" + slot.rotDeg.toFixed(1) + "deg) scale(" + finalSc.toFixed(3) + ")";
    }

    if (bestIdx !== listWheelLastIdx) {
      syncListActiveProduct(bestIdx, Boolean(silentHaptic));
      if (!listWheelDragging && !isRising && reelState.status !== "playing") {
        listWheelCountdownStart = 0;
        setListWheelArcProgress(0);
      }
    }
  }

  function spinListWheelTo(targetIdx, startCountdownAfter) {
    if (!totalCount) return;
    clearTimeout(reelState.autoNextTimer);
    reelState.autoNextTimer = null;
    listWheelRiseActive = false;
    if (reelState.status === "playing") stopListMediaCompletely();
    listWheelTarget = normalizePos(targetIdx);
    listWheelVel = 0;
    listWheelCountdownStart = 0;
    setListWheelArcProgress(0);
    if (startCountdownAfter !== false) {
      reelState.status = "idle";
    }
  }

  function cycleListWheelNextCategory() {
    if (!CATS.length || !totalCount) return;
    var curCatIdx = CATS.findIndex(function (c) { return c.id === activeCatId; });
    for (var step = 1; step <= CATS.length; step++) {
      var nxt = CATS[(curCatIdx + step + CATS.length) % CATS.length];
      if (nxt && catMeta[nxt.id]) {
        try { if (navigator.vibrate) navigator.vibrate(10); } catch (e) {}
        spinListWheelTo(catMeta[nxt.id].firstIdx, true);
        return;
      }
    }
  }

  function tickListWheel(dt, now) {
    if (state.view !== "list" || anyOverlayOpen()) return;

    if (reelState.status === "playing") {
      tickListMedia(dt);
      return;
    }

    // Drive Beat 3: 60fps Slow-Motion Emergence from Rishi Muni's Open Granth!
    if (listWheelRiseActive) {
      var riseElapsed = now - listWheelRiseStartTs;
      if (riseElapsed >= 1860) {
        listWheelRiseActive = false;
        renderListWheel(true, null);
        if (reelState.status === "idle" && listWheelCountdownStart === 0) {
          armListWheelCountdown();
        }
      } else {
        renderListWheel(true, riseElapsed);
      }
      return;
    }

    var moved = false;
    if (!listWheelDragging) {
      if (listWheelTarget !== null) {
        var diff = wrapDelta(listWheelTarget - listWheelPos, totalCount);
        if (Math.abs(diff) < 0.005) {
          listWheelPos = normalizePos(listWheelTarget);
          listWheelTarget = null;
          moved = true;
          if (reelState.status === "idle" && listWheelCountdownStart === 0) {
            armListWheelCountdown();
          }
        } else {
          listWheelPos = normalizePos(listWheelPos + diff * Math.min(1, dt * 10.5));
          moved = true;
        }
      } else if (Math.abs(listWheelVel) > 0.04) {
        listWheelPos = normalizePos(listWheelPos + listWheelVel * dt);
        listWheelVel *= Math.pow(0.032, dt);
        moved = true;
        if (Math.abs(listWheelVel) <= 0.35) {
          listWheelVel = 0;
          listWheelTarget = normalizePos(Math.round(listWheelPos));
        }
      } else {
        var nearest = normalizePos(Math.round(listWheelPos));
        if (Math.abs(wrapDelta(nearest - listWheelPos, totalCount)) > 0.005) {
          listWheelTarget = nearest;
        } else if (reelState.status === "idle" && listWheelCountdownStart === 0) {
          armListWheelCountdown();
        }
      }
    }

    if (moved) {
      renderListWheel(false, null);
    }

    // Drive the Rising Half-Sun Golden Countdown Halo (500ms calm settle -> 5.5s slow fill -> Fullscreen Video!)
    if (!listWheelDragging && listWheelTarget === null && reelState.status === "idle" && listWheelCountdownStart > 0) {
      var elapsedMs = now - listWheelCountdownStart;
      var settleMs = TIMING.listVideoSettleMs || 500;
      if (elapsedMs > settleMs) {
        var p = Math.min(1, (elapsedMs - settleMs) / TIMING.listVideoDelayMs);
        setListWheelArcProgress(p);
        if (p >= 1) {
          startOrResumeListMedia();
        }
      } else {
        setListWheelArcProgress(0);
      }
    }
  }

  function switchView(nextView) {
    if (state.view === nextView) return;
    try { if (navigator.vibrate) navigator.vibrate(8); } catch (e) {}
    clearTimeout(viewSwitchTimer);
    viewSwitchTimer = null;
    closeAllPopups();
    state.view = nextView;
    document.body.setAttribute("data-view", nextView);

    dom.bottomDock.setAttribute("data-mode", nextView);
    dom.btnViewGrid.classList.toggle("is-active", nextView === "grid");
    dom.btnViewGrid.setAttribute("aria-selected", String(nextView === "grid"));
    dom.btnViewList.classList.toggle("is-active", nextView === "list");
    dom.btnViewList.setAttribute("aria-selected", String(nextView === "list"));

    if (nextView === "grid") {
      listWheelRiseActive = false;
      stopListMediaCompletely();

      // V102 Signature List -> Grid Return:
      // List View (Sun + rays) retracts cleanly while Grid View rises from bottom-to-top along the curved rope!
      dom.ribbonViewport.classList.remove("is-view-fading-out");
      dom.ribbonViewport.hidden = false;
      scrollPos = normalizePos(state.listIndex);
      prevScrollPos = scrollPos;
      activeProdIdx = -1;
      velocity = 0;
      targetPos = null;
      dragging = false;

      riseDurationMs = TIMING.ribbonSwitchRiseMs || 920;
      riseActive = true;
      riseStartTs = performance.now() + 90;
      renderRibbon(0);
      swapBackgroundCategory(catLabel(activeCatId || "men"), true);
      dom.catPillLabel.textContent = catLabel(activeCatId || "men");
      renderCatPopup();

      dom.listViewport.classList.remove("is-sunrise-enter");
      dom.listViewport.classList.add("is-view-exiting");
      viewSwitchTimer = setTimeout(function () {
        viewSwitchTimer = null;
        if (state.view === "grid") {
          dom.listViewport.hidden = true;
          dom.listViewport.classList.remove("is-view-exiting");
        }
      }, 280);
    } else {
      riseActive = false;
      riseDurationMs = TIMING.ribbonRiseMs;
      // Zero-Blank-Flash 3-Beat Entrance:
      // Keep Grid softly fading out underneath while List View cross-fades in -> Sun Rises -> Rays Bloom -> Cards Emerge from Granth!
      dom.ribbonViewport.classList.add("is-view-fading-out");
      dom.listViewport.classList.remove("is-view-exiting");
      dom.listViewport.classList.add("is-sunrise-enter");
      dom.listViewport.hidden = false;
      state.listIndex = activeProdIdx >= 0 ? activeProdIdx : 0;
      renderListView(true);

      void dom.listViewport.offsetWidth;
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          if (state.view === "list") {
            dom.listViewport.classList.remove("is-sunrise-enter");
          }
        });
      });

      viewSwitchTimer = setTimeout(function () {
        viewSwitchTimer = null;
        if (state.view === "list") {
          dom.ribbonViewport.hidden = true;
          dom.ribbonViewport.classList.remove("is-view-fading-out");
        }
      }, 340);
    }
  }

  function renderListView(playGranthEmergence) {
    var total = nodes.length;
    if (!total) return;
    if (listWheelNodes.length !== total) buildListWheelCards();
    state.listIndex = ((state.listIndex % total) + total) % total;

    stopListMediaCompletely();
    listWheelPos = state.listIndex;
    listWheelTarget = null;
    listWheelVel = 0;
    listWheelDragging = false;
    listWheelLastIdx = -1;

    syncListActiveProduct(state.listIndex, true);

    if (playGranthEmergence) {
      listWheelRiseActive = true;
      listWheelRiseStartTs = performance.now();
      renderListWheel(true, 0);
    } else {
      listWheelRiseActive = false;
      renderListWheel(true, null);
      armListWheelCountdown();
    }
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
        else spinListWheelTo(catMeta[c.id].firstIdx, true);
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
    closeRevLightbox();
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
    if (dom.pdpMediaFrame) {
      dom.pdpMediaFrame.classList.remove("is-editorial-active");
    }
  }

  /* V53 Reference-Style Slow Top-to-Bottom Feathered Curtain Lazy Reveal Engine */
  function clearPdpUnfold() {
    clearListTimers(pdpUnfoldTimers);
    if (pdpUnfoldObs) {
      pdpUnfoldObs.disconnect();
      pdpUnfoldObs = null;
    }
    if (typeof pdpUnfoldScrollCleanup === "function") {
      pdpUnfoldScrollCleanup();
      pdpUnfoldScrollCleanup = null;
    }
  }

  function collectPdpRevealUnits(panelEl, includeHint) {
    var units = [];
    if (!panelEl) return units;
    function pushUnit(el) {
      if (!el || el.hidden || el.classList.contains("dt-faq-watermark")) return;
      if (units.indexOf(el) === -1) units.push(el);
    }

    Array.prototype.forEach.call(panelEl.children, function (child) {
      if (child.hidden || child.classList.contains("dt-faq-watermark")) return;

      if (child.classList.contains("pdp-faqs-list")) {
        Array.prototype.forEach.call(child.children, function (card) {
          var rows = card.querySelectorAll(".dt-qa-tab, .dt-qa-q-row, .dt-qa-a-row, .dt-qa-ans-icons");
          if (rows.length) rows.forEach(pushUnit);
          else pushUnit(card);
        });
      } else if (child.classList.contains("dt-det-masthead")) {
        Array.prototype.forEach.call(child.children, pushUnit);
      } else if (child.classList.contains("dt-det-section")) {
        Array.prototype.forEach.call(child.children, function (sub) {
          if (sub.classList.contains("dt-hairline-32-grid")) {
            Array.prototype.forEach.call(sub.children, pushUnit);
          } else if (sub.classList.contains("dt-det-notes-block")) {
            var noteParts = sub.querySelectorAll(".dt-det-note-para, .dt-det-pointers li");
            if (noteParts.length) noteParts.forEach(pushUnit);
            else pushUnit(sub);
          } else {
            pushUnit(sub);
          }
        });
      } else if (child.id === "pdpRelatedBlock") {
        Array.prototype.forEach.call(child.children, pushUnit);
      } else if (child.classList.contains("dt-monograph-sheet")) {
        Array.prototype.forEach.call(child.children, function (sub) {
          if (!sub.classList.contains("dt-mono-wave-bg")) pushUnit(sub);
        });
      } else if (child.classList.contains("dt-ing-deep-card")) {
        var ingParts = child.querySelectorAll(".pdp-sec-label, .dt-ing-deep-para, .dt-ing-pointers li");
        if (ingParts.length) ingParts.forEach(pushUnit);
        else pushUnit(child);
      } else {
        pushUnit(child);
      }
    });

    if (includeHint !== false && dom.pdpSwipeHint) pushUnit(dom.pdpSwipeHint);
    return units;
  }

  var PDP_SHELL_SEL = ".dt-det-masthead, .dt-det-section, .dt-hairline-32-grid, .dt-monograph-sheet, .dt-ing-deep-card, .dt-qa-card, .pdp-faq-stage";

  function resetCurtainShells(panelEl) {
    if (!panelEl) return;
    if (panelEl.matches && panelEl.matches(PDP_SHELL_SEL)) {
      panelEl.classList.add("dt-curtain-shell");
      panelEl.classList.remove("is-shell-lit");
    }
    panelEl.querySelectorAll(PDP_SHELL_SEL).forEach(function (sh) {
      sh.classList.add("dt-curtain-shell");
      sh.classList.remove("is-shell-lit");
    });
  }

  function lightAncestorShells(el, panelEl) {
    var cur = el;
    while (cur && cur !== document.body) {
      if (cur.classList && cur.classList.contains("dt-curtain-shell")) {
        cur.classList.add("is-shell-lit");
      }
      if (cur === panelEl) break;
      cur = cur.parentElement;
    }
  }

  function resetCurtainUnits(units, panelEl) {
    if (panelEl) resetCurtainShells(panelEl);
    (units || []).forEach(function (el) {
      el.classList.remove("is-unfolded", "is-curtain-open", "is-curtain-done", "dt-unfold-item", "dt-ink-line", "dt-line-rise", "dt-stagger-row");
      el.classList.add("dt-curtain-item");
    });
  }

  function resetAllPdpCurtains() {
    clearPdpUnfold();
    [dom.pdpPanelDetails, dom.pdpPanelIngredients, dom.pdpPanelReviews, dom.pdpPanelFaq].forEach(function (pEl) {
      if (pEl) resetCurtainUnits(collectPdpRevealUnits(pEl, false), pEl);
    });
    if (dom.pdpSwipeHint) resetCurtainUnits([dom.pdpSwipeHint]);
  }

  function resetPdpScrollTopHard() {
    var sc = dom.pdpOverlayScroll;
    if (!sc) return;
    var switchTs = performance.now();
    sc.style.overflowY = "hidden";
    sc.scrollTop = 0;
    void sc.offsetHeight;
    sc.style.overflowY = "";
    sc.scrollTop = 0;
    requestAnimationFrame(function () {
      if (pdpLastScrollTouchTs < switchTs) sc.scrollTop = 0;
    });
    pdpUnfoldTimers.push(setTimeout(function () {
      if (pdpLastScrollTouchTs < switchTs) sc.scrollTop = 0;
    }, 85));
  }

  function isTopPriorityRevealUnit(el, idx) {
    if (!el) return false;
    if (idx < 14) return true;
    return Boolean(
      el.matches &&
      el.matches(".dt-rev-hero-row, .dt-rev-mid-grid, .dt-rev-deck-wrap, .dt-ing-top-bar, .dt-ing-pill-strip, .dt-herbarium-banner, .dt-det-masthead, .dt-faq-head-row, .pdp-kicker-row, .dt-det-solution-lockup, .dt-det-formula-bar")
    );
  }

  function runProgressiveUnfold(panelEl, scrollRoot, opts) {
    clearPdpUnfold();
    if (!panelEl || !scrollRoot) return;

    var customUnits = opts && Array.isArray(opts.units) ? opts.units : null;
    var units = customUnits || collectPdpRevealUnits(panelEl, true);
    if (!units.length) return;

    resetCurtainUnits(units, customUnits ? null : panelEl);
    void panelEl.offsetWidth;

    // V112: Reveal top hero blocks (Reviews 4.8 + Photos, Ingredients Herbarium + Pills, Details Masthead, FAQ Header) IMMEDIATELY!
    var remaining = [];
    units.forEach(function (el, idx) {
      if (isTopPriorityRevealUnit(el, idx)) {
        lightAncestorShells(el, panelEl);
        el.classList.add("is-curtain-open", "is-curtain-done");
      } else {
        remaining.push(el);
      }
    });
    if (!remaining.length) return;

    var startDelay = (opts && typeof opts.startDelay === "number") ? Math.min(70, opts.startDelay) : 45;
    var stepMs = (opts && typeof opts.stepMs === "number") ? Math.min(60, opts.stepMs) : 55;
    var revealQueue = [];
    var draining = false;
    var queuedSet = [];

    function openSingleUnit(el) {
      if (!el || el.classList.contains("is-curtain-open")) return;
      lightAncestorShells(el, panelEl);
      el.classList.add("is-curtain-open", "is-curtain-done");
    }

    function drainQueue() {
      if (draining || !revealQueue.length) return;
      draining = true;
      var nextEl = revealQueue.shift();
      openSingleUnit(nextEl);
      pdpUnfoldTimers.push(setTimeout(function () {
        draining = false;
        drainQueue();
      }, stepMs));
    }

    function enqueueEl(el) {
      if (!el || el.classList.contains("is-curtain-open") || queuedSet.indexOf(el) !== -1) return;
      queuedSet.push(el);
      revealQueue.push(el);
      drainQueue();
    }

    function enqueueVisibleInViewport() {
      var rRect = scrollRoot.getBoundingClientRect();
      if (rRect.height < 40) return;
      var visTop = rRect.top - 40;
      var visBot = rRect.bottom + 80;
      remaining.forEach(function (el) {
        if (queuedSet.indexOf(el) !== -1) return;
        var er = el.getBoundingClientRect();
        if (er.height <= 0 && er.width <= 0) return;
        if (er.top < visBot && er.bottom > visTop) {
          enqueueEl(el);
        }
      });
    }

    pdpUnfoldTimers.push(setTimeout(function () {
      enqueueVisibleInViewport();

      if (typeof IntersectionObserver === "function") {
        pdpUnfoldObs = new IntersectionObserver(function (obsEntries) {
          var entering = [];
          obsEntries.forEach(function (entry) {
            if (entry.isIntersecting && queuedSet.indexOf(entry.target) === -1) {
              pdpUnfoldObs.unobserve(entry.target);
              entering.push(entry.target);
            }
          });
          entering.sort(function (a, b) {
            return a.getBoundingClientRect().top - b.getBoundingClientRect().top;
          });
          entering.forEach(enqueueEl);
        }, { root: scrollRoot, rootMargin: "40px 0px 80px 0px", threshold: 0.01 });

        remaining.forEach(function (el) {
          if (queuedSet.indexOf(el) === -1) pdpUnfoldObs.observe(el);
        });
      } else {
        remaining.forEach(enqueueEl);
      }
    }, startDelay));

    // V114 Guaranteed-Visible Safety Sweep (220ms) + light all shells upfront so zero blank cards ever appear!
    panelEl.querySelectorAll(".dt-curtain-shell").forEach(function (sh) { sh.classList.add("is-shell-lit"); });
    pdpUnfoldTimers.push(setTimeout(function () {
      remaining.forEach(openSingleUnit);
    }, 220));
  }

  function positionOverlayCurvedNotch(tabName) {
    if (!dom.pdpOverlayTabsPill || !dom.pdpOvCurvedNotch || !tabName) return;
    var activeBtn = dom.pdpOverlayTabsPill.querySelector('.pdp-ov-tab[data-pdp-tab="' + tabName + '"]');
    if (!activeBtn) return;
    var pillRect = dom.pdpOverlayTabsPill.getBoundingClientRect();
    var btnRect = activeBtn.getBoundingClientRect();
    if (pillRect.width < 10 || btnRect.width < 10) return;
    var cx = (btnRect.left - pillRect.left) + (btnRect.width * 0.5);
    dom.pdpOvCurvedNotch.style.transform = "translate3d(" + cx.toFixed(1) + "px, 0, 0)";
  }

  function clearPdpLiveDragStyles() {
    if (dom.pdpTabOverlay) {
      dom.pdpTabOverlay.classList.remove("is-dragging-live");
      dom.pdpTabOverlay.style.transform = "";
      dom.pdpTabOverlay.style.opacity = "";
      dom.pdpTabOverlay.style.visibility = "";
    }
    if (dom.pdpOverlayFrame) {
      dom.pdpOverlayFrame.style.transform = "";
    }
    if (dom.pdpMediaFrame) {
      dom.pdpMediaFrame.style.filter = "";
      dom.pdpMediaFrame.style.transition = "";
    }
    var topChr = dom.pdpPage ? dom.pdpPage.querySelector(".pdp-top-chrome") : null;
    if (topChr) {
      topChr.style.opacity = "";
      topChr.style.filter = "";
    }
    if (dom.pdpPullCueTop) dom.pdpPullCueTop.classList.remove("is-show", "is-armed");
    if (dom.pdpPullCueBot) dom.pdpPullCueBot.classList.remove("is-show", "is-armed");
    if (dom.pdpPullProgBar) dom.pdpPullProgBar.style.transform = "scaleX(0)";
  }

  /* 4-Tab Frosted Elastic-Bounce Drawer + Reference-Style Slow Lazy Curtain + Clean Close/Back Reset */
  function setPdpTab(tabName, opts) {
    var prev = state.pdpActiveTab;
    var fromStepDir = (opts && opts.dir) ? opts.dir : 0; // +1 forward, -1 reverse
    var landAtBottom = Boolean(opts && opts.landAtBottom);

    if (tabName && tabName === prev && !opts) tabName = null;
    if (tabName && PDP_TAB_ORDER.indexOf(tabName) === -1) tabName = null;

    // Reviews is a compact single-screen layout — ALWAYS land at scrollTop=0 so 4.8 TOP LOVED never clips!
    if (tabName === "reviews") landAtBottom = false;

    var wasOpen = Boolean(prev);
    state.pdpActiveTab = tabName;
    var isOpen = Boolean(tabName);

    clearPdpUnfold();
    clearPdpLiveDragStyles();

    if (!isOpen) { closeRevLightbox(); }
    if (isOpen && (pdpMedia.status === "playing" || pdpMedia.status === "paused")) {
      pausePdpMediaToFrontImage(true);
    }

    dom.pdpPage.classList.toggle("is-tab-open", isOpen);
    if (dom.pdpTabScrim) dom.pdpTabScrim.classList.toggle("is-open", isOpen);
    dom.pdpTabOverlay.setAttribute("aria-hidden", String(!isOpen));
    dom.pdpWhitePill.setAttribute("aria-hidden", String(!isOpen));
    if (dom.pdpOverlayScroll) {
      dom.pdpOverlayScroll.classList.toggle("is-rev-tab", tabName === "reviews");
    }

    document.querySelectorAll("[data-pdp-tab]").forEach(function (btn) {
      var active = btn.getAttribute("data-pdp-tab") === tabName;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", String(active));
    });

    var panels = [
      ["details", dom.pdpPanelDetails],
      ["ingredients", dom.pdpPanelIngredients],
      ["reviews", dom.pdpPanelReviews],
      ["faq", dom.pdpPanelFaq]
    ];

    if (isOpen) {
      var activePanelEl = null;
      panels.forEach(function (pair) {
        var show = pair[0] === tabName;
        pair[1].hidden = !show;
        pair[1].classList.remove("is-enter-fwd", "is-enter-rev");
        if (show) activePanelEl = pair[1];
        else resetCurtainUnits(collectPdpRevealUnits(pair[1], false), pair[1]);
      });

      positionOverlayCurvedNotch(tabName);
      if (dom.pdpDrawerProdName && state.pdpProduct) {
        dom.pdpDrawerProdName.textContent = state.pdpProduct.name || "Dharatatva";
      }
      if (dom.pdpDrawerTabTag) {
        var tabTagMap = { details: "DETAILS", ingredients: "INGREDIENTS", reviews: "REVIEWS", faq: "FAQ" };
        dom.pdpDrawerTabTag.textContent = tabTagMap[tabName] || String(tabName || "").toUpperCase();
      }

      var delayMs = wasOpen ? 90 : 220;

      if (activePanelEl) {
        // Light ALL shells immediately so borders/cards NEVER flash white or blank on pull-to-switch!
        activePanelEl.querySelectorAll(".dt-curtain-shell").forEach(function (sh) { sh.classList.add("is-shell-lit"); });
        if (activePanelEl.classList) activePanelEl.classList.add("is-shell-lit");
      }
      if (landAtBottom && activePanelEl) {
        var allBottomUnits = collectPdpRevealUnits(activePanelEl, true);
        allBottomUnits.forEach(function (el) { el.classList.add("is-curtain-open", "is-curtain-done"); });
        requestAnimationFrame(function () {
          dom.pdpOverlayScroll.scrollTop = Math.max(0, dom.pdpOverlayScroll.scrollHeight - dom.pdpOverlayScroll.clientHeight);
        });
      } else {
        resetPdpScrollTopHard();
        if (activePanelEl) {
          runProgressiveUnfold(activePanelEl, dom.pdpOverlayScroll, { startDelay: Math.min(45, delayMs), stepMs: 42 });
        }
      }

      requestAnimationFrame(function () { positionOverlayCurvedNotch(tabName); });
      setTimeout(function () { if (state.pdpActiveTab === tabName) positionOverlayCurvedNotch(tabName); }, 110);
      if (tabName === "reviews") setTimeout(syncCenteredReviewCard, 60);

      var curIdx = PDP_TAB_ORDER.indexOf(tabName);
      var nextTab = curIdx < PDP_TAB_ORDER.length - 1 ? PDP_TAB_ORDER[curIdx + 1] : null;
      var prevTab = curIdx > 0 ? PDP_TAB_ORDER[curIdx - 1] : "Photo";
      if (dom.pdpPullCueTopTxt) {
        dom.pdpPullCueTopTxt.textContent = "↓ Pull down for " + (prevTab === "Photo" ? "Product Photo" : prevTab.toUpperCase());
      }
      if (dom.pdpPullCueBotTxt) {
        dom.pdpPullCueBotTxt.textContent = nextTab ? ("↑ Pull up for " + nextTab.toUpperCase()) : "";
      }
      if (dom.pdpSwipeHint) {
        dom.pdpSwipeHint.textContent = nextTab
          ? ("Pull up for " + nextTab.toUpperCase() + " · Pull down for " + prevTab.toUpperCase())
          : ("Pull down for " + prevTab.toUpperCase() + " · Tap × for photo");
      }
      sfx("paperOpen");
      try { if (navigator.vibrate) navigator.vibrate(10); } catch (e) {}
    } else {
      if (dom.pdpPage) dom.pdpPage.classList.add("is-hero-zoom-settled");
      resetAllPdpCurtains();
      syncPdpNativeScrollState();
      panels.forEach(function (pair) {
        pair[1].hidden = true;
        pair[1].classList.remove("is-enter-fwd", "is-enter-rev");
      });
      if (wasOpen) {
        try { if (navigator.vibrate) navigator.vibrate(8); } catch (e) {}
      }
    }
  }

  function stepPdpTab(dir) {
    var cur = state.pdpActiveTab;
    if (!cur) {
      if (dir > 0) setPdpTab(PDP_TAB_ORDER[0], { dir: 1, landAtBottom: false });
      return;
    }
    var idx = PDP_TAB_ORDER.indexOf(cur);
    if (dir > 0) {
      if (idx < PDP_TAB_ORDER.length - 1) setPdpTab(PDP_TAB_ORDER[idx + 1], { dir: 1, landAtBottom: false });
    } else {
      if (idx > 0) {
        var prevName = PDP_TAB_ORDER[idx - 1];
        setPdpTab(prevName, { dir: -1, landAtBottom: prevName !== "reviews" });
      } else {
        setPdpTab(null, { dir: -1 });
      }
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
        if (window.DT_AUDIO && typeof window.DT_AUDIO.setProductAudio === "function") {
          window.DT_AUDIO.setProductAudio(rp.audioUrl || "");
        }
      });
      card.querySelector(".related-add-mini").addEventListener("click", function (ev) {
        ev.stopPropagation();
        addToCart(rp, null, null, 1, { openDrawer: false, sourceEl: ev.currentTarget });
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
          ctx.fillStyle = "#E8DCC5";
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
    var shareUrl = buildProductShareUrl(p);

    // V83: Share ONLY the clean URL (no photo file & no separate caption text)
    // so WhatsApp / Instagram / Telegram render a single 1-tap Rich Link Card
    // with product photo, title, 🔗 domain & right-side Dharatatva brand icon!
    if (navigator.share) {
      navigator.share({ url: shareUrl }).catch(function () {});
    } else if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(shareUrl).then(function () {
        showToast(t("copiedToast"));
      }).catch(function () { showToast(shareUrl); });
    } else {
      showToast(shareUrl);
    }
  }

  /* ==================== EDITORIAL FAQ ENGINE (FINE-LINE ICONS + FOLDER-TAB Q|A CARDS) ==================== */
  var FAQ_SVGS = {
    leaf: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"></path><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"></path></svg>',
    shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"></path><path d="m9 12 2 2 4-4"></path></svg>',
    drop: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.7 5.6 9.1a8 8 0 1 0 12.8 0L12 2.7Z"></path><path d="M9.5 15.5a3 3 0 0 0 4.5 1.5"></path></svg>',
    sunmoon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="10" cy="12" r="4"></circle><path d="M10 4v2"></path><path d="M10 18v2"></path><path d="M4.3 6.3 5.7 7.7"></path><path d="M4.3 17.7 5.7 16.3"></path><path d="M17.5 6.5a5.5 5.5 0 0 0 0 11 4.5 4.5 0 0 1 0-11Z"></path></svg>',
    sparkle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"></circle><path d="M4.5 13.5c2.2-1 4.8-1 7.5 0s5.3 1 7.5 0"></path><path d="M10 8.5v2"></path><path d="M9 9.5h2"></path><path d="M15.5 9.5v2"></path><path d="M14.5 10.5h2"></path></svg>',
    face: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11.5" r="6.5"></circle><path d="M8.8 10.8h.8"></path><path d="M12.6 10.8h.8"></path><path d="M9.8 14h2.6"></path><path d="M17.5 13.5c1.6 1.8 2.5 3.1 2.5 4.2a2.5 2.5 0 0 1-5 0c0-1.1.9-2.4 2.5-4.2Z"></path></svg>',
    truck: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 17H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h9v12Z"></path><path d="M14 9h4l3 3v4a1 1 0 0 1-1 1h-1"></path><circle cx="7.5" cy="17.5" r="2"></circle><circle cx="16.5" cy="17.5" r="2"></circle></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"></circle><path d="M12 7.5V12l3 2"></path></svg>',
    wallet: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="6" width="18" height="13" rx="3"></rect><path d="M16 12.5h5"></path><circle cx="16.5" cy="12.5" r="1"></circle></svg>',
    jar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="7" width="12" height="13" rx="3"></rect><path d="M8 7V4.8A.8.8 0 0 1 8.8 4h6.4a.8.8 0 0 1 .8.8V7"></path><path d="M9 12.5h6"></path><path d="M9 15.5h4"></path></svg>',
    pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s6.5-5.2 6.5-10.5a6.5 6.5 0 1 0-13 0C5.5 15.8 12 21 12 21Z"></path><circle cx="12" cy="10.5" r="2.2"></circle></svg>'
  };

  function inferFaqMeta(faqObj, idx) {
    var txt = ((faqObj.q || "") + " " + (faqObj.a || "")).toLowerCase();
    if (txt.indexOf("how often") !== -1 || txt.indexOf("routine") !== -1 || txt.indexOf("use ") !== -1) {
      return {
        tag: "Q & A · USAGE",
        tabIcon: "sunmoon",
        badges: [
          { icon: "sunmoon", label: "AM & PM" },
          { icon: "drop", label: "Daily Ritual" },
          { icon: "face", label: "Gentle Care" }
        ]
      };
    }
    if (txt.indexOf("paraben") !== -1 || txt.indexOf("chemical") !== -1 || txt.indexOf("preservative") !== -1 || txt.indexOf("natural") !== -1) {
      return {
        tag: "Q & A · PURITY",
        tabIcon: "leaf",
        badges: [
          { icon: "shield", label: "Zero Parabens" },
          { icon: "leaf", label: "100% Pure" },
          { icon: "jar", label: "Small Batch" }
        ]
      };
    }
    if (txt.indexOf("deliver") !== -1 || txt.indexOf("ship") !== -1 || txt.indexOf("dispatch") !== -1) {
      return {
        tag: "Q & A · DELIVERY",
        tabIcon: "truck",
        badges: [
          { icon: "truck", label: "1–2d Dispatch" },
          { icon: "pin", label: "Pan-India" },
          { icon: "jar", label: "Safe Pack" }
        ]
      };
    }
    if (txt.indexOf("shelf") !== -1 || txt.indexOf("month") !== -1 || txt.indexOf("store") !== -1) {
      return {
        tag: "Q & A · FRESHNESS",
        tabIcon: "clock",
        badges: [
          { icon: "clock", label: "12–18 Months" },
          { icon: "jar", label: "Cool & Dry" },
          { icon: "leaf", label: "Aroma Locked" }
        ]
      };
    }
    if (txt.indexOf("cod") !== -1 || txt.indexOf("upi") !== -1 || txt.indexOf("payment") !== -1 || txt.indexOf("cash") !== -1) {
      return {
        tag: "Q & A · PAYMENT",
        tabIcon: "wallet",
        badges: [
          { icon: "wallet", label: "UPI & COD" },
          { icon: "shield", label: "100% Secure" },
          { icon: "truck", label: "Fast Confirm" }
        ]
      };
    }
    return {
      tag: "Q & A · 0" + (idx + 1),
      tabIcon: "sparkle",
      badges: [
        { icon: "leaf", label: "Botanical" },
        { icon: "sparkle", label: "All Types" },
        { icon: "shield", label: "Lab Safe" }
      ]
    };
  }

  function renderFaqAssuranceBar(targetEl, categoryId) {
    if (!targetEl) return;
    var items;
    if (categoryId === "health") {
      items = [
        { icon: "leaf", label: "Whole Herbs" },
        { icon: "sparkle", label: "Dark Granules" },
        { icon: "sunmoon", label: "Daily Balance" }
      ];
    } else if (categoryId === "global") {
      items = [
        { icon: "shield", label: "Zero Chemicals" },
        { icon: "truck", label: "Pan-India" },
        { icon: "jar", label: "Fresh Batch" }
      ];
    } else {
      items = [
        { icon: "face", label: "Gentle Skin" },
        { icon: "sparkle", label: "Pure Botanicals" },
        { icon: "shield", label: "Zero Parabens" }
      ];
    }
    targetEl.innerHTML = items.map(function (it) {
      return (
        '<div class="dt-faq-bar-item">' +
          '<span class="dt-faq-bar-svg">' + (FAQ_SVGS[it.icon] || FAQ_SVGS.leaf) + '</span>' +
          '<span>' + esc(it.label) + '</span>' +
        '</div>'
      );
    }).join("");
  }

  function getExpandedProductFaqs(prod) {
    var base = (prod && Array.isArray(prod.faqs) && prod.faqs.length) ? prod.faqs.slice() : [];
    var isHealth = prod && prod.category === "health";
    var extraPool = isHealth
      ? [
          { q: "Why is this formulated as dark granules instead of fine powder?", a: "Our slow-dried dark granular format locks natural volatile herbal oils much longer than fine powder and swallows smoothly with lukewarm water without sticking to the throat." },
          { q: "How long does one jar last and how should I store it?", a: "With steady daily use, one jar comfortably lasts 30–40 days. Keep the lid tightly closed in a cool, dry shelf and always use a dry spoon." },
          { q: "Can it be paired with my everyday routine & meals?", a: "Yes — it is a 100% plant-based, non-habit-forming whole-herb blend crafted for consistent everyday digestive and vitality balance across Indian seasons." }
        ]
      : [
          { q: "Is this suitable for daily use in Indian humid & summer weather?", a: "Yes — it is balanced specifically for Indian climate conditions, cleansing or nourishing deeply while staying breathable and non-greasy across all seasons." },
          { q: "How soon can I expect visible results with regular use?", a: "Fresh comfort is noticeable from the very first week, while deeper botanical balance and texture improvement build steadily over 3 to 6 weeks of consistent daily rituals." },
          { q: "How should I store this preservative-free formula for best freshness?", a: "Store tightly closed away from direct afternoon sunlight and bathroom steam. Small seasonal variations in colour or earthy aroma are a natural sign of zero synthetic dyes or stabilizers." }
        ];

    var combined = base.slice();
    for (var i = 0; i < extraPool.length && combined.length < 5; i++) {
      combined.push(extraPool[i]);
    }
    return combined;
  }

  function getVariedFaqBadges(faqObj, idx) {
    // Pattern requested: mix of icon-free cards + 3, 5, and 6 icon cards!
    var pattern = [3, 0, 5, 0, 6];
    var targetCnt = pattern[idx % pattern.length];
    if (targetCnt === 0) return [];

    var meta = inferFaqMeta(faqObj, idx);
    var pool = (meta.badges || []).slice();
    var extras = [
      { icon: "leaf", label: "Whole Herbs" },
      { icon: "shield", label: "Zero Parabens" },
      { icon: "drop", label: "Cold-Infused" },
      { icon: "clock", label: "Fresh Batch" },
      { icon: "jar", label: "Safe Pack" },
      { icon: "sunmoon", label: "AM & PM" },
      { icon: "sparkle", label: "Pure Craft" },
      { icon: "truck", label: "Pan-India" }
    ];
    var seen = {};
    var out = [];
    pool.concat(extras).forEach(function (item) {
      if (out.length >= targetCnt) return;
      if (seen[item.label]) return;
      seen[item.label] = true;
      out.push(item);
    });
    return out;
  }

  function buildEditorialFaqCard(faqObj, idx) {
    var meta = inferFaqMeta(faqObj, idx);
    var toneCls = idx % 2 === 1 ? " is-tone-forest" : "";
    var card = document.createElement("div");
    card.className = "dt-qa-card" + toneCls;

    var tabIconSvg = (FAQ_SVGS[meta.tabIcon] || FAQ_SVGS.leaf).replace("<svg ", '<svg width="13" height="13" ');
    var badges = getVariedFaqBadges(faqObj, idx);
    var iconsSectionHtml = "";
    if (badges.length) {
      var badgesHtml = badges.map(function (b) {
        return (
          '<div class="dt-qa-ans-chip">' +
            (FAQ_SVGS[b.icon] || FAQ_SVGS.leaf) +
            '<span>' + esc(b.label) + '</span>' +
          '</div>'
        );
      }).join("");
      iconsSectionHtml = '<div class="dt-qa-ans-icons is-cnt-' + badges.length + '">' + badgesHtml + '</div>';
    }

    card.innerHTML =
      '<div class="dt-qa-tab">' + tabIconSvg + '<span>' + esc(meta.tag) + '</span></div>' +
      '<div class="dt-qa-body">' +
        '<span class="dt-qa-card-mark" aria-hidden="true">?</span>' +
        '<div class="dt-qa-q-row">' +
          '<span class="dt-qa-letter">Q</span>' +
          '<span class="dt-qa-vline" aria-hidden="true"></span>' +
          '<p class="dt-qa-q-text">' + esc(faqObj.q) + '</p>' +
        '</div>' +
        '<div class="dt-qa-a-row">' +
          '<span class="dt-qa-letter">A</span>' +
          '<span class="dt-qa-vline" aria-hidden="true"></span>' +
          '<p class="dt-qa-a-text">' + esc(faqObj.a) + '</p>' +
        '</div>' +
        iconsSectionHtml +
      '</div>';

    card.addEventListener("click", function () {
      var parent = card.parentNode;
      if (parent) {
        parent.querySelectorAll(".dt-qa-card.is-focused").forEach(function (el) {
          if (el !== card) el.classList.remove("is-focused");
        });
      }
      card.classList.toggle("is-focused");
    });

    return card;
  }

  /* ==================== EDITORIAL REVIEWS ENGINE (30/70 LAUREL · PHOTO STACK · PEEK CAROUSEL · MULTI-IMG TAP) ==================== */
  function parseReviewDateScore(dateStr) {
    if (!dateStr) return 0;
    var months = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
    var parts = String(dateStr).trim().toLowerCase().split(/\s+/);
    var m = months[(parts[0] || "").slice(0, 3)] || 6;
    var y = parseInt(parts[1], 10) || 2026;
    return y * 100 + m;
  }

  function getCategoryReviewParams(prod) {
    var base = Math.min(5.0, Math.max(4.4, Number(prod && prod.rating) || 4.9));
    var p1 = Math.min(5.0, Number((base + 0.1).toFixed(1)));
    var p2 = Number(base.toFixed(1));
    var p3 = Number(Math.max(4.5, base - 0.1).toFixed(1));
    var p4 = Number(Math.min(5.0, base).toFixed(1));
    var p5 = Math.min(5.0, Number((base + 0.05).toFixed(1)));

    if (prod && prod.category === "health") {
      return [
        { label: "Purity", score: p1, icon: "leaf" },
        { label: "Results", score: p2, icon: "sparkle" },
        { label: "Granules", score: p3, icon: "jar" },
        { label: "Value", score: p4, icon: "wallet" },
        { label: "Pack", score: p5, icon: "shield" }
      ];
    }
    return [
      { label: "Purity", score: p1, icon: "leaf" },
      { label: "Results", score: p2, icon: "sparkle" },
      { label: "Aroma", score: p3, icon: "drop" },
      { label: "Value", score: p4, icon: "wallet" },
      { label: "Pack", score: p5, icon: "shield" }
    ];
  }

  function getEnrichedReviews(prod) {
    var raw = (prod && Array.isArray(prod.reviews) && prod.reviews.length) ? prod.reviews.slice() : [];
    var gal = (prod && Array.isArray(prod.gallery) && prod.gallery.length) ? prod.gallery : (prod && prod.image ? [prod.image] : []);
    var isHealth = prod && prod.category === "health";

    var extraReviews = isHealth
      ? [
          { author: "Rakesh M.", city: "Bhopal", rating: 5, date: "Dec 2026", text: "Dark granules hone ki wajah se gale mein bilkul nahi chipakta, gungune paani ke saath aaram se liya jaata hai. 3 hafte mein digestion kaafi halka lag raha hai.", tags: ["Repeat Buyer", "Easy Granules"] },
          { author: "Sunita K.", city: "Indore", rating: 5, date: "Nov 2026", text: "Bilkul ghar ke bane hue shuddh churna jaisi asli herbal khushboo hai, koi artificial meetha ya filler nahi. Ab poora parivaar roz raat ko yahi leta hai.", tags: ["100% Pure", "Family Pack"] },
          { author: "Vivek S.", city: "Ahmedabad", rating: 4, date: "Oct 2026", text: "Packaging aur freshness dono top-class hain. Subah uthne par halka aur active feel hota hai, ab dusra jar order kiya hai.", tags: ["Fresh Batch", "Verified"] },
          { author: "Meenakshi D.", city: "Nagpur", rating: 5, date: "Sep 2026", text: "Pehle fine powder lene mein dikkat hoti thi par ye granular texture game changer hai. Taste bhi natural earthy hai aur results steady milte hain.", tags: ["Zero Fillers", "Steady Results"] }
        ]
      : [
          { author: "Priya R.", city: "Ujjain", rating: 5, date: "Dec 2026", text: "Pehli baar aisa product mila jismein koi synthetic perfume ya chipchipahat nahi hai. Do hafte ke regular use mein hi natural calm aur softness dikhne lagi.", tags: ["Repeat Buyer", "Zero Chemicals"] },
          { author: "Harshvardhan P.", city: "Jaipur", rating: 5, date: "Nov 2026", text: "Packaging bilkul leak-proof aayi thi aur batch date ekdum fresh thi. Natural earthy aroma bahut soothing lagta hai, roz ke routine mein aasaani se fit ho gaya.", tags: ["Fresh Batch", "Daily Ritual"] },
          { author: "Neha G.", city: "Pune", rating: 4, date: "Oct 2026", text: "Sensitive skin par bina kisi irritation ke kaam karta hai. Thodi si quantity hi kaafi hoti hai isliye bottle aaram se mahine bhar se zyada chal jaati hai.", tags: ["Sensitive Safe", "Great Value"] },
          { author: "Karanveer B.", city: "Chandigarh", rating: 5, date: "Sep 2026", text: "Chemical wale brands chhod kar Dharatatva par switch kiya aur honestly farq saaf dikhta hai. Koi artificial foam ya shine nahi, sirf shuddh botanical care.", tags: ["100% Natural", "Verified"] },
          { author: "Devika T.", city: "Surat", rating: 5, date: "Aug 2026", text: "Herbal fragrance ekdum mild aur natural hai, bilkul bhi artificial nahi lagta. Regular use se texture visibly calm aur balanced feel hota hai.", tags: ["Pure Botanicals", "Verified"] }
        ];

    var usedFirstNames = {};
    raw.forEach(function (r) {
      var fn = String((r && r.author) || "").trim().split(/\s+/)[0].toLowerCase();
      if (fn) usedFirstNames[fn] = true;
    });
    for (var ei = 0; ei < extraReviews.length && raw.length < 6; ei++) {
      var candFn = String(extraReviews[ei].author || "").trim().split(/\s+/)[0].toLowerCase();
      if (candFn && usedFirstNames[candFn]) continue;
      if (candFn) usedFirstNames[candFn] = true;
      raw.push(extraReviews[ei]);
    }

    return raw.map(function (r, idx) {
      var imgs = [];
      // V109: Customer-submitted reviews (explicit images array or isCustomerReview) ONLY show photos the customer actually uploaded!
      var isCustRev = Boolean(r.isCustomerReview || Array.isArray(r.images));
      if (Array.isArray(r.images) && r.images.length) imgs = r.images.slice();
      else if (r.image) imgs = [r.image];
      else if (!isCustRev && idx === 0 && gal.length) imgs = gal.slice(0, 3);
      else if (!isCustRev && idx === 2 && gal.length > 1) imgs = gal.slice(1, 3);
      else if (!isCustRev && idx === 4 && gal.length) imgs = [gal[0], gal[gal.length - 1]].filter(function (v, i, a) { return a.indexOf(v) === i; });

      return {
        author: r.author || "Verified Buyer",
        city: r.city || "India",
        rating: Math.min(5, Math.max(1, Number(r.rating) || 5)),
        date: r.date || "Nov 2026",
        dateScore: parseReviewDateScore(r.date) || (202612 - idx),
        origIdx: idx,
        text: r.text || "",
        tags: Array.isArray(r.tags) ? r.tags : (idx % 2 === 1 ? ["Verified Purchase", "100% Natural"] : []),
        images: imgs
      };
    });
  }

  function openRevLightbox(startIdx) {
    var photos = state.pdpRevPhotos || [];
    if (!photos.length || !dom.pdpRevLightbox) return;
    state.pdpRevLightboxOpen = true;
    dom.pdpRevLbTitle.textContent = "CUSTOMER PHOTOS (" + photos.length + ")";
    dom.pdpRevLbGrid.innerHTML = "";

    function selectPhoto(i) {
      var item = photos[i] || photos[0];
      dom.pdpRevLbHero.hidden = false;
      dom.pdpRevLbHeroImg.src = item.src;
      dom.pdpRevLbCaption.textContent = item.author + " · " + item.city + " (" + "★".repeat(item.rating) + ")";
      dom.pdpRevLbGrid.querySelectorAll(".dt-rev-lb-tile").forEach(function (el, k) {
        el.classList.toggle("is-active", k === i);
      });
    }

    photos.forEach(function (ph, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "dt-rev-lb-tile" + (i === startIdx ? " is-active" : "");
      b.innerHTML = '<img src="' + esc(ph.src) + '" alt="" loading="lazy" />';
      b.addEventListener("click", function () { selectPhoto(i); });
      dom.pdpRevLbGrid.appendChild(b);
    });

    selectPhoto(Math.max(0, Math.min(photos.length - 1, startIdx || 0)));
    dom.pdpRevLightbox.classList.add("is-open");
    dom.pdpRevLightbox.setAttribute("aria-hidden", "false");
  }

  function closeRevLightbox() {
    if (!state.pdpRevLightboxOpen || !dom.pdpRevLightbox) return;
    state.pdpRevLightboxOpen = false;
    dom.pdpRevLightbox.classList.remove("is-open");
    dom.pdpRevLightbox.setAttribute("aria-hidden", "true");
  }

  function syncCenteredReviewCard() {
    var car = dom.pdpReviewsList;
    if (!car) return;
    var cards = car.querySelectorAll(".dt-rev-card");
    if (!cards.length) return;
    var cRect = car.getBoundingClientRect();
    var center = cRect.left + cRect.width * 0.5;
    var bestIdx = 0;
    var bestDist = Infinity;

    cards.forEach(function (card, idx) {
      var r = card.getBoundingClientRect();
      var dist = Math.abs((r.left + r.width * 0.5) - center);
      if (dist < bestDist) { bestDist = dist; bestIdx = idx; }
    });

    cards.forEach(function (card, idx) {
      card.classList.toggle("is-centered", idx === bestIdx);
    });
    if (dom.pdpRevIndexPill) {
      dom.pdpRevIndexPill.textContent = (bestIdx + 1) + " / " + cards.length;
    }

  }

  function renderPdpReviewsSection(prod) {
    if (!prod) return;

    // 1. 30/70 Laurel Rating + Parameters Strip
    var avg = Number(prod.rating || 4.9).toFixed(1);
    var totalCnt = prod.reviewCount || (prod.reviews ? prod.reviews.length : 18);
    dom.pdpRevBigScore.textContent = avg;
    dom.pdpRatingPill.textContent = totalCnt + " Reviews";

    var params = getCategoryReviewParams(prod);
    dom.pdpRevParamsTrack.innerHTML = params.map(function (pm) {
      var pct = Math.round((pm.score / 5) * 100);
      return (
        '<div class="dt-rev-param-cell">' +
          '<span class="dt-rev-param-label">' + esc(pm.label) + '</span>' +
          '<strong class="dt-rev-param-val">' + esc(pm.score.toFixed(1)) + '</strong>' +
          '<span class="dt-rev-param-bar"><i style="width:' + pct + '%"></i></span>' +
          '<span class="dt-rev-param-ico">' + (FAQ_SVGS[pm.icon] || FAQ_SVGS.leaf) + '</span>' +
        '</div>'
      );
    }).join("");

    // 2. Collect Photos for Overlapping Stack + View All
    var enriched = getEnrichedReviews(prod);
    var allPhotos = [];
    var seenSrc = {};
    enriched.forEach(function (r) {
      (r.images || []).forEach(function (src) {
        if (!src || seenSrc[src]) return;
        seenSrc[src] = true;
        allPhotos.push({ src: src, author: r.author, city: r.city, rating: r.rating });
      });
    });
    state.pdpRevPhotos = allPhotos;

    if (allPhotos.length) {
      dom.pdpRevPhotoRow.hidden = false;
      dom.pdpRevPhotoStack.innerHTML = "";
      var showMax = Math.min(5, allPhotos.length);
      for (var pi = 0; pi < showMax; pi++) {
        (function (photoIdx) {
          var btn = document.createElement("button");
          btn.type = "button";
          btn.className = "dt-stack-thumb";
          btn.style.zIndex = String(showMax - photoIdx);
          btn.setAttribute("aria-label", "View customer photo " + (photoIdx + 1));
          btn.innerHTML = '<img src="' + esc(allPhotos[photoIdx].src) + '" alt="" loading="lazy" />';
          btn.addEventListener("click", function () { openRevLightbox(photoIdx); });
          dom.pdpRevPhotoStack.appendChild(btn);
        })(pi);
      }

      var viewAllBtn = document.createElement("button");
      viewAllBtn.type = "button";
      viewAllBtn.className = "dt-stack-viewall";
      viewAllBtn.innerHTML = '<strong>View All</strong><small>' + allPhotos.length + ' photos →</small>';
      viewAllBtn.addEventListener("click", function () { openRevLightbox(0); });
      dom.pdpRevPhotoStack.appendChild(viewAllBtn);
    } else {
      dom.pdpRevPhotoRow.hidden = true;
    }

    // 3. Sort Reviews based on Dropdown (recent / highest / oldest)
    var sorted = enriched.slice();
    if (state.pdpRevSort === "highest") {
      sorted.sort(function (a, b) { return (b.rating - a.rating) || (b.dateScore - a.dateScore); });
    } else if (state.pdpRevSort === "oldest") {
      sorted.sort(function (a, b) { return (a.dateScore - b.dateScore) || (b.origIdx - a.origIdx); });
    } else {
      sorted.sort(function (a, b) { return (b.dateScore - a.dateScore) || (a.origIdx - b.origIdx); });
    }

    // 4. Build Center-Focused Peek-Edge Review Cards (with In-Card Tap-to-Slide Multi-Image!)
    dom.pdpReviewsList.innerHTML = "";

    sorted.forEach(function (r, idx) {
      var initials = (r.author || "DT").split(/\s+/).map(function (w) { return w.charAt(0); }).join("").slice(0, 2).toUpperCase();
      var hasImgs = Boolean(r.images && r.images.length);
      var card = document.createElement("article");
      card.className = "dt-rev-card" + (idx === 0 ? " is-centered" : "") + (hasImgs ? "" : " is-text-only");
      if (!hasImgs) {
        var bigMark = document.createElement("span");
        bigMark.className = "dt-rc-big-mark";
        bigMark.setAttribute("aria-hidden", "true");
        bigMark.textContent = "“";
        card.appendChild(bigMark);
      }

      // Optional Multi-Image Top Frame inside the Review Card
      if (r.images && r.images.length) {
        var mediaWrap = document.createElement("div");
        mediaWrap.className = "dt-rc-media";
        mediaWrap.setAttribute("data-slide-idx", "0");

        var slidesHtml = r.images.map(function (src) {
          var cls = isEditorialSlide(src) ? "dt-rc-media-slide is-editorial-slide" : "dt-rc-media-slide";
          return '<div class="' + cls + '"><img src="' + esc(src) + '" alt="" loading="lazy" /></div>';
        }).join("");

        var barsHtml = r.images.length > 1
          ? '<div class="dt-rc-media-bars">' + r.images.map(function (_, bi) { return '<i' + (bi === 0 ? ' class="is-on"' : '') + '></i>'; }).join("") + '</div>'
          : "";

        var pillHtml = r.images.length > 1
          ? '<span class="dt-rc-media-pill">1 / ' + r.images.length + ' · Tap</span>'
          : "";

        mediaWrap.innerHTML = '<div class="dt-rc-media-track">' + slidesHtml + '</div>' + barsHtml + pillHtml;

        if (r.images.length > 1) {
          mediaWrap.addEventListener("click", function (ev) {
            ev.stopPropagation();
            var mRect = mediaWrap.getBoundingClientRect();
            var cur = parseInt(mediaWrap.getAttribute("data-slide-idx"), 10) || 0;
            var goBack = (ev.clientX - mRect.left) < (mRect.width * 0.34);
            var next = goBack
              ? (cur - 1 + r.images.length) % r.images.length
              : (cur + 1) % r.images.length;

            mediaWrap.setAttribute("data-slide-idx", String(next));
            var trk = mediaWrap.querySelector(".dt-rc-media-track");
            if (trk) trk.style.transform = "translate3d(" + (-next * 100) + "%,0,0)";
            mediaWrap.querySelectorAll(".dt-rc-media-bars i").forEach(function (bar, bi) {
              bar.classList.toggle("is-on", bi === next);
            });
            var pl = mediaWrap.querySelector(".dt-rc-media-pill");
            if (pl) pl.textContent = (next + 1) + " / " + r.images.length + " · Tap";
            try { if (navigator.vibrate) navigator.vibrate(5); } catch (e) {}
          });
        }
        card.appendChild(mediaWrap);
      }

      var quoteHead = document.createElement("div");
      quoteHead.className = "dt-rc-quote-head";
      quoteHead.innerHTML =
        '<span class="dt-rc-qbadge" aria-hidden="true">“</span>' +
        '<div class="dt-rc-stars-row">' +
          '<span class="dt-rc-stars" aria-label="' + esc(r.rating) + ' out of 5 stars">' + (function (n) { var out = ""; for (var si = 1; si <= 5; si++) { var f = si <= n; out += '<svg class="dt-rc-star-svg' + (f ? ' is-lit' : '') + '" width="13" height="13" viewBox="0 0 24 24" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" fill="' + (f ? '#C98821' : 'none') + '" stroke="' + (f ? '#C98821' : '#B9A98A') + '" stroke-width="1.8" stroke-linejoin="round"/></svg>'; } return out; })(r.rating) + '</span>' +
          '<span class="dt-rc-rule" aria-hidden="true"></span>' +
        '</div>' +
        '<span class="dt-rc-verified">Verified ✓</span>';
      card.appendChild(quoteHead);

      var textP = document.createElement("p");
      textP.className = "dt-rc-text";
      textP.textContent = r.text;
      card.appendChild(textP);

      if (!hasImgs && r.tags && r.tags.length) {
        var tagsDiv = document.createElement("div");
        tagsDiv.className = "dt-rc-highlights";
        tagsDiv.innerHTML = r.tags.map(function (tg) {
          return '<span class="dt-rc-hi-tag">' + esc(tg) + '</span>';
        }).join("");
        card.appendChild(tagsDiv);
      }

      var authorPill = document.createElement("div");
      authorPill.className = "dt-rc-author-pill";
      authorPill.innerHTML =
        '<span class="dt-rc-avatar" aria-hidden="true">' + esc(initials) + '</span>' +
        '<div class="dt-rc-author-meta">' +
          '<strong>' + esc(r.author) + '</strong>' +
          '<small>' + esc(r.city) + ' · ' + esc(r.date) + '</small>' +
        '</div>';
      card.appendChild(authorPill);

      dom.pdpReviewsList.appendChild(card);


    });

    dom.pdpReviewsList.scrollLeft = 0;
    if (dom.pdpRevIndexPill) dom.pdpRevIndexPill.textContent = sorted.length ? ("1 / " + sorted.length) : "0";
    requestAnimationFrame(syncCenteredReviewCard);
  }

  /* ==================== EDITORIAL DETAILS & BOTANICAL MONOGRAPH ENGINE (v20) ==================== */
  var HERB_MONOGRAPH_DB = {
    "neem": {
      sub: "Azadirachta indica · Clarifying Leaf Extract",
      benefits: [
        { icon: "sparkle", label: "Clarifies Pores" },
        { icon: "shield", label: "Antibacterial Shield" },
        { icon: "drop", label: "Oil Balance" },
        { icon: "leaf", label: "Calms Redness" }
      ],
      caution: "Avoid pairing with harsh synthetic benzoyl peroxide or high-strength chemical exfoliants at the same time.",
      bestUsed: "Day & Night",
      para: "Shade-dried Indian neem leaves gently lift excess sebum, urban dust, and congestion without disturbing your natural lipid barrier.",
      pointers: [
        ["Extraction Craft:", "Slow-steeped whole leaf decoction preserving active nimbin and natural chlorophyll."],
        ["Skin Synergy:", "Works calmly on humid, acne-prone, and combination skin without post-wash tightness."],
        ["Clean Purity:", "Zero SLS/SLES, zero synthetic green dyes, and zero artificial cooling menthol."]
      ]
    },
    "vetiver": {
      sub: "Chrysopogon zizanioides · Cooling Khus Root",
      benefits: [
        { icon: "drop", label: "Deep Cooling" },
        { icon: "shield", label: "Barrier Calm" },
        { icon: "sparkle", label: "Even Tone" },
        { icon: "leaf", label: "Earthy Aroma" }
      ],
      caution: "Free from synthetic perfume fixatives — store away from direct harsh sunlight to preserve earthy khus aroma.",
      bestUsed: "Day & Night",
      para: "Wild-harvested khus roots naturally cool heat-stressed skin, tighten the look of pores, and leave a grounded rain-on-earth finish.",
      pointers: [
        ["Root Distillation:", "Steam-infused whole vetiver root fibres for authentic earthy calm."],
        ["Daily Comfort:", "Ideal after sun exposure, workouts, or long commutes in Indian summers."],
        ["Zero Synthetics:", "No artificial fragrance oils, phthalates, or alcohol drying agents."]
      ]
    },
    "kokum": {
      sub: "Garcinia indica · Raw Cold-Pressed Seed Butter",
      benefits: [
        { icon: "drop", label: "Non-Greasy Moisture" },
        { icon: "shield", label: "Barrier Repair" },
        { icon: "sparkle", label: "Soft Elasticity" },
        { icon: "leaf", label: "Zero Pore Clog" }
      ],
      caution: "Contains zero silicones or petrolatum — melts smoothly on skin warmth; avoid leaving jar open in humid bathrooms.",
      bestUsed: "Day & Night",
      para: "Konkan-sourced Kokum butter is one of Ayurveda's lightest yet richest botanical butters, delivering deep hydration with a velvet matte dry-down.",
      pointers: [
        ["Cold-Pressed Craft:", "Unrefined seed butter rich in stearic and oleic fatty acids."],
        ["All-Season Feel:", "Absorbs swiftly without sticky shine — comfortable even in warm Indian weather."],
        ["Pure Base:", "100% free from mineral oil, paraffin wax, and silicone dimethicone."]
      ]
    },
    "bhringraj": {
      sub: "Eclipta prostrata · King of Hair Botanicals",
      benefits: [
        { icon: "leaf", label: "Root Nourishment" },
        { icon: "shield", label: "Reduces Breakage" },
        { icon: "sparkle", label: "Natural Lustre" },
        { icon: "sunmoon", label: "Calms Scalp" }
      ],
      caution: "Avoid washing with scalding hot water after oiling — rinse with lukewarm or cool water for best shine.",
      bestUsed: "Night Ritual",
      para: "Traditionally revered as Keshraj, slow-infused Bhringraj awakens tired follicles, softens coarse strands, and supports fuller-looking hair.",
      pointers: [
        ["Taila Pak Vidhi:", "Slow-simmered herbal oil infusion so lipid-soluble actives penetrate deeply."],
        ["Scalp Rhythm:", "Gentle 3-minute fingertip massage boosts micro-circulation before sleep."],
        ["Zero Mineral Oil:", "100% pure cold-pressed botanical oil base with zero synthetic fragrance."]
      ]
    },
    "amla": {
      sub: "Phyllanthus emblica · Vitamin-Rich Indian Gooseberry",
      benefits: [
        { icon: "sparkle", label: "Antioxidant Boost" },
        { icon: "shield", label: "Root Strength" },
        { icon: "leaf", label: "Natural Vitality" },
        { icon: "drop", label: "Gloss & Softness" }
      ],
      caution: "Natural botanical colour may deepen slightly over seasonal batches — a sign of zero chemical bleaching.",
      bestUsed: "Day & Night",
      para: "Sun-matured Amla delivers potent plant polyphenols and natural vitamin C synergy that fortify hair roots and brighten dull tone.",
      pointers: [
        ["Whole Fruit Power:", "Uses whole deseeded fruit extract rather than synthetic ascorbic fillers."],
        ["Daily Resilience:", "Defends against oxidative stress from dust, hard water, and sun."],
        ["Pure Craft:", "Preservative-free seasonal batching for peak botanical potency."]
      ]
    },
    "saffron": {
      sub: "Crocus sativus · Kashmiri Kesar Threads",
      benefits: [
        { icon: "sparkle", label: "Luminous Glow" },
        { icon: "drop", label: "Even Radiance" },
        { icon: "shield", label: "Antioxidant Care" },
        { icon: "leaf", label: "Velvet Softness" }
      ],
      caution: "Avoid pairing simultaneously with strong synthetic bleaching creams or harsh AHA/BHA peels.",
      bestUsed: "Day & Night",
      para: "Genuine kesar strands steeped slowly in botanical media help revive dull, fatigued skin into a warm, lit-from-within radiance.",
      pointers: [
        ["Authentic Strands:", "Real crocin-rich saffron threads — never artificial yellow colouring."],
        ["Kumkumadi Wisdom:", "Blended with harmonizing roots for gentle daily brightening."],
        ["Clean Formula:", "Zero hydroquinone, zero parabens, and zero synthetic shimmer."]
      ]
    },
    "ashwagandha": {
      sub: "Withania somnifera · Adaptogenic Rasayana Root",
      benefits: [
        { icon: "shield", label: "Stress Resilience" },
        { icon: "sunmoon", label: "Restorative Calm" },
        { icon: "sparkle", label: "Steady Vitality" },
        { icon: "leaf", label: "Root Renewal" }
      ],
      caution: "If pregnant, nursing, or on prescription thyroid/sedative medication, consult your physician before internal use.",
      bestUsed: "Morning & Night",
      para: "Slow-dried Nagori Ashwagandha root supports deep recovery — helping calm overworked nerves, restore daily stamina, and renew stressed skin.",
      pointers: [
        ["Full-Spectrum Root:", "Pure root material free from leaf fillers or synthetic binders."],
        ["Consistent Rhythm:", "Best experienced with steady daily use over 4–8 weeks."],
        ["Small-Batch Tested:", "Cleanly processed in stainless-steel vessels with zero preservatives."]
      ]
    },
    "triphala": {
      sub: "Amla · Haritaki · Bibhitaki · Classic Rasayana Trio",
      benefits: [
        { icon: "leaf", label: "Gentle Cleanse" },
        { icon: "sparkle", label: "Gut Rhythm" },
        { icon: "shield", label: "Daily Balance" },
        { icon: "clock", label: "Lightness" }
      ],
      caution: "Avoid drinking ice-cold water immediately after intake — always pair with lukewarm water for optimal absorption.",
      bestUsed: "Post-Meal / Night",
      para: "The timeless three-fruit Ayurvedic synergy crafted in dark granular form so volatile aroma and digestive potency stay locked without fine powder mess.",
      pointers: [
        ["Dark Granular Format:", "Easy to swallow with lukewarm water — never sticks to the throat like fine dust."],
        ["Non-Habit Forming:", "Supports natural gut motility gently without harsh synthetic laxatives."],
        ["Zero Fillers:", "100% pure herbal blend with zero added sugar, talc, or preservatives."]
      ]
    },
    "tulsi": {
      sub: "Ocimum tenuiflorum · Sacred Clarifying Leaf",
      benefits: [
        { icon: "shield", label: "Immunity & Calm" },
        { icon: "leaf", label: "Purifying Leaf" },
        { icon: "drop", label: "Fresh Clarity" },
        { icon: "sparkle", label: "Antioxidant Care" }
      ],
      caution: "Store tightly sealed in a cool, dry place to keep Tulsi's natural volatile eugenol oils fresh.",
      bestUsed: "Day & Night",
      para: "Sacred Rama and Krishna Tulsi leaves bring natural purifying protection that soothes reactive skin and strengthens everyday wellness.",
      pointers: [
        ["Whole Leaf Synergy:", "Rich in natural plant adaptogens and clarifying botanical oils."],
        ["Gentle Daily Use:", "Safe for consistent everyday rituals across changing Indian seasons."],
        ["Zero Chemicals:", "Free from synthetic preservatives, parabens, and artificial scents."]
      ]
    },
    "sandalwood": {
      sub: "Santalum album · Cooling Heartwood Botanical",
      benefits: [
        { icon: "drop", label: "Soothing Cool" },
        { icon: "sparkle", label: "Refined Texture" },
        { icon: "shield", label: "Calms Irritation" },
        { icon: "leaf", label: "Calm Fragrance" }
      ],
      caution: "Zero artificial sandalwood perfume oils — natural woody aroma stays subtle and close to the skin.",
      bestUsed: "Day & Night",
      para: "Cooling chandan heartwood calms heat-induced redness, softens rough patches, and lends a serene meditative warmth to daily care.",
      pointers: [
        ["Authentic Heartwood:", "Finely steeped for silky absorption and natural skin-calming comfort."],
        ["Post-Sun Soothe:", "Helps restore calm after outdoor heat, shaving, or dry wind."],
        ["Clean Apothecary:", "Zero synthetic dyes, parabens, or harsh astringents."]
      ]
    }
  };

  function resolveProductArchetype(prod) {
    var nm = ((prod && prod.name) || "").toLowerCase();
    var fmt = ((prod && prod.meta && prod.meta.Format) || "").toLowerCase();
    var cat = (prod && prod.category) || "men";
    if (cat === "health" || nm.indexOf("churna") !== -1 || nm.indexOf("granule") !== -1 || nm.indexOf("rasayana") !== -1 || nm.indexOf("powder") !== -1) {
      return nm.indexOf("drop") !== -1 ? "health-drops" : "health-churna";
    }
    if (nm.indexOf("oil") !== -1 || nm.indexOf("elixir") !== -1 || nm.indexOf("serum") !== -1 || fmt.indexOf("tailam") !== -1) return "hair-oil";
    if (nm.indexOf("shampoo") !== -1 || nm.indexOf("hair cleanser") !== -1) return "shampoo";
    if (nm.indexOf("face wash") !== -1) return "face-wash";
    if (nm.indexOf("body wash") !== -1) return "body-wash";
    if (nm.indexOf("moisturizer") !== -1 || nm.indexOf("cream") !== -1 || nm.indexOf("balm") !== -1) return "moisturizer";
    if (nm.indexOf("scrub") !== -1 || nm.indexOf("mask") !== -1 || nm.indexOf("ubtan") !== -1 || nm.indexOf("depilatory") !== -1) return "ubtan-mask";
    return "face-wash";
  }

  function getProductDetailsBlueprint(prod) {
    var arch = resolveProductArchetype(prod);
    if (arch === "health-churna") {
      return {
        solutionWord: "BALANCE",
        benefits: [
          { icon: "leaf", text: "Supports gentle daily digestion & gut rhythm naturally" },
          { icon: "sparkle", text: "Dark granular texture locks volatile herbal aroma longer" },
          { icon: "clock", text: "Helps ease heaviness & bloating after everyday meals" },
          { icon: "shield", text: "Non-habit forming whole-herb blend — zero synthetic fillers" },
          { icon: "sunmoon", text: "Crafted in small batches for steady, long-term vitality" }
        ],
        archSub: "(for a steady, calm daily wellness ritual)",
        steps: [
          { icon: "jar", label: "Measure 1 tsp" },
          { icon: "drop", label: "Warm water" },
          { icon: "clock", label: "Post-meal" },
          { icon: "sunmoon", label: "Daily rhythm" },
          { icon: "leaf", label: "Stay hydrated" }
        ],
        ritualTip: "Take 1 level teaspoon of dark granules with lukewarm water 20–30 minutes after dinner or as directed.",
        journeyTitle: "CONSISTENT AYURVEDIC PROGRESS",
        milestones: [
          { num: "Day 1", desc: "Lighter post-meal comfort with zero chalky powder stickiness" },
          { num: "Wk 3", desc: "Steadier morning gut rhythm and calmer daily energy" },
          { num: "Wk 8+", desc: "Deep, balanced metabolic harmony backed by whole herbs" }
        ],
        notePara: "Unlike fine dusty churnas that lose essential oils quickly, Dharatatva's dark granular format preserves botanical potency and makes daily intake effortless.",
        pointers: [
          "100% whole roots, fruits & spices — zero added sugar, talc, or preservatives.",
          "Always use a dry spoon and tighten the lid firmly after each serving.",
          "Consistent daily timing delivers noticeably better results than occasional use."
        ]
      };
    }
    if (arch === "health-drops") {
      return {
        solutionWord: "IMMUNITY",
        benefits: [
          { icon: "drop", text: "Concentrated herbal drops absorb rapidly with warm water" },
          { icon: "shield", text: "Strengthens everyday seasonal resilience naturally" },
          { icon: "leaf", text: "Pure whole-leaf extracts — zero alcohol or artificial flavours" },
          { icon: "sunmoon", text: "Fits effortlessly into morning tea, kadha, or warm water" },
          { icon: "sparkle", text: "Small-batch extracted for crisp herbal freshness" }
        ],
        archSub: "(for a clean morning immunity boost)",
        steps: [
          { icon: "jar", label: "Shake gently" },
          { icon: "drop", label: "Add 4–5 drops" },
          { icon: "sunmoon", label: "Warm water" },
          { icon: "clock", label: "Sip slowly" },
          { icon: "shield", label: "Daily shield" }
        ],
        ritualTip: "Add 4–5 drops into a glass of lukewarm water or herbal tea twice daily for seasonal wellness.",
        journeyTitle: "VISIBLE DAILY RESILIENCE",
        milestones: [
          { num: "Day 1", desc: "Instant refreshing herbal warmth and soothing throat comfort" },
          { num: "Wk 3", desc: "Steadier energy across weather shifts and busy schedules" },
          { num: "Wk 8+", desc: "Stronger everyday baseline wellness through pure botanicals" }
        ],
        notePara: "Extracted gently in clean stainless-steel vessels so volatile plant oils remain active without synthetic alcohol carriers.",
        pointers: [
          "Zero added sweeteners, preservatives, or artificial colouring.",
          "Keep dropper clean and store away from direct afternoon heat.",
          "Safe to pair with warm water, ginger tea, or honey."
        ]
      };
    }
    if (arch === "hair-oil") {
      return {
        solutionWord: "NOURISH",
        benefits: [
          { icon: "leaf", text: "Deeply nourishes scalp roots with slow-infused whole herbs" },
          { icon: "shield", text: "Helps reduce dry breakage & strengthens fragile strands" },
          { icon: "sparkle", text: "Restores natural glossy sheen without sticky heavy residue" },
          { icon: "sunmoon", text: "Calms stressed scalp & supports restful evening oiling" },
          { icon: "drop", text: "100% cold-pressed plant oil base — zero mineral oil" }
        ],
        archSub: "(for a calm, restorative oiling ritual)",
        steps: [
          { icon: "drop", label: "Warm in palms" },
          { icon: "face", label: "Part scalp" },
          { icon: "sunmoon", label: "3-min massage" },
          { icon: "clock", label: "Steep 1hr / night" },
          { icon: "leaf", label: "Mild wash" }
        ],
        ritualTip: "Massage gently with fingertip pads (never nails) 2–3 times a week; leave at least 1 hour or overnight.",
        journeyTitle: "VISIBLE HAIR JOURNEY",
        milestones: [
          { num: "Wk 1", desc: "Softer strands, calmer scalp comfort & less post-wash frizz" },
          { num: "Wk 4", desc: "Noticeably smoother texture and reduced breakage while combing" },
          { num: "Wk 8+", desc: "Stronger-feeling roots with healthy, natural apothecary lustre" }
        ],
        notePara: "Infused slowly using classical Taila Pak principles rather than blending synthetic fragrances into cheap mineral oil.",
        pointers: [
          "Zero liquid paraffin, silicones, or synthetic perfumes.",
          "Warm a small portion lightly in winter for deeper scalp absorption.",
          "Pairs seamlessly with our gentle herbal cleansers."
        ]
      };
    }
    if (arch === "shampoo" || arch === "body-wash") {
      return {
        solutionWord: "PURIFY",
        benefits: [
          { icon: "drop", text: "Lifts sweat, oil & urban dust cleanly without stripping" },
          { icon: "shield", text: "Protects natural moisture barrier for soft, calm comfort" },
          { icon: "leaf", text: "Botanical plant saponins replace harsh SLS/SLES foam" },
          { icon: "sparkle", text: "Leaves subtle earthy freshness that calms the senses" },
          { icon: "face", text: "Gentle enough for everyday use across all Indian seasons" }
        ],
        archSub: "(for a clean, calm wash ritual)",
        steps: [
          { icon: "drop", label: "Pre-rinse 30s" },
          { icon: "leaf", label: "Emulsify palms" },
          { icon: "face", label: "Massage gently" },
          { icon: "clock", label: "Let steep 20s" },
          { icon: "sparkle", label: "Cool rinse" }
        ],
        ritualTip: "Emulsify with a splash of water between your palms before applying, then rinse thoroughly with lukewarm or cool water.",
        journeyTitle: "VISIBLE BARRIER CARE",
        milestones: [
          { num: "Day 1", desc: "Clean, breathable freshness without tight, squeaky dryness" },
          { num: "Wk 3", desc: "Balanced oil production and noticeably calmer, softer feel" },
          { num: "Wk 8+", desc: "Resilient, healthy natural barrier with lasting earthy glow" }
        ],
        notePara: "Formulated without sulphates, synthetic pearlizers, or harsh artificial foamers — pure plant cleansers keep your daily wash calm and balanced.",
        pointers: [
          "100% sulphate-free, paraben-free, and biodegradable botanical base.",
          "Because there are no synthetic thickeners, natural colour may vary slightly by batch.",
          "Follow with our Kokum moisturizer or botanical oil to lock hydration."
        ]
      };
    }
    if (arch === "moisturizer") {
      return {
        solutionWord: "HYDRATE",
        benefits: [
          { icon: "drop", text: "Locks deep plant-butter moisture with a clean velvet finish" },
          { icon: "shield", text: "Strengthens dry, stressed skin barrier & soothes tightness" },
          { icon: "sparkle", text: "Improves natural suppleness & healthy lit-from-within glow" },
          { icon: "leaf", text: "Zero mineral oil, silicones, or pore-clogging petroleum wax" },
          { icon: "face", text: "Fast-absorbing comfort tailored for Indian weather" }
        ],
        archSub: "(for lasting, non-greasy hydration)",
        steps: [
          { icon: "drop", label: "Damp skin" },
          { icon: "jar", label: "Pea-size scoop" },
          { icon: "sunmoon", label: "Warm palms" },
          { icon: "face", label: "Press gently" },
          { icon: "shield", label: "AM & PM lock" }
        ],
        ritualTip: "Apply onto slightly damp skin right after bathing or cleansing so botanical butters seal in moisture swiftly.",
        journeyTitle: "VISIBLE SKIN RECOVERY",
        milestones: [
          { num: "Day 1", desc: "Immediate velvety softness with zero heavy, oily shine" },
          { num: "Wk 3", desc: "Visibly calmer dry patches and smoother, bouncier texture" },
          { num: "Wk 8+", desc: "Deeply resilient skin barrier that stays hydrated longer" }
        ],
        notePara: "Whipped in small batches with raw Indian botanical butters and soothing herbal infusions — completely free from synthetic preservatives.",
        pointers: [
          "Store in a cool dry place; natural plant butters soften slightly in peak summer.",
          "Gentle enough for daily morning and bedtime application.",
          "Perform a quick inner-wrist patch test if trying new herbs for the first time."
        ]
      };
    }
    if (arch === "ubtan-mask") {
      return {
        solutionWord: "RENEW",
        benefits: [
          { icon: "sparkle", text: "Gently polishes dull buildup for visibly brighter texture" },
          { icon: "leaf", text: "Traditional whole-herb powder activated fresh before use" },
          { icon: "shield", text: "Zero harsh chemical bleaches, thioglycolates, or microplastics" },
          { icon: "drop", text: "Balances excess oil while keeping skin supple and calm" },
          { icon: "face", text: "Leaves skin remarkably smooth with authentic earthy aroma" }
        ],
        archSub: "(for a fresh, gentle weekly renewal)",
        steps: [
          { icon: "jar", label: "Mix with water" },
          { icon: "leaf", label: "Smooth paste" },
          { icon: "face", label: "Apply evenly" },
          { icon: "clock", label: "Wait 8–10m" },
          { icon: "drop", label: "Gentle rinse" }
        ],
        ritualTip: "Mix with rosewater or plain water into a smooth paste; rinse gently with circular strokes before it dries rock-hard.",
        journeyTitle: "VISIBLE RENEWAL ARC",
        milestones: [
          { num: "Use 1", desc: "Immediately smoother touch and brighter, refreshed skin tone" },
          { num: "Wk 3", desc: "More refined texture and visibly calmer dull patches" },
          { num: "Wk 8+", desc: "Naturally radiant, even-toned skin with zero chemical fatigue" }
        ],
        notePara: "Kept dry and preservative-free until the moment you mix it — delivering peak freshness just like traditional home apothecary blends.",
        pointers: [
          "Use 1–2 times weekly and always follow with light botanical hydration.",
          "Keep jar tightly sealed away from bathroom steam.",
          "Patch test on inner forearm before full application."
        ]
      };
    }
    // Default: Face Wash
    return {
      solutionWord: "SOLUTION",
      benefits: [
        { icon: "drop", text: "Deeply lifts oil & urban dust while protecting moisture" },
        { icon: "sparkle", text: "Enhances natural radiance & visibly clearer, calmer tone" },
        { icon: "leaf", text: "Balances excess sebum & soothes daily heat redness" },
        { icon: "shield", text: "Strengthens skin barrier resilience — zero harsh sulphates" },
        { icon: "face", text: "Gentle enough for AM & PM daily use, even on sensitive skin" }
      ],
      archSub: "(for a clean, calm daily cleanse)",
      steps: [
        { icon: "drop", label: "Splash cool" },
        { icon: "leaf", label: "1–2 pumps" },
        { icon: "face", label: "Massage 30s" },
        { icon: "clock", label: "Focus T-zone" },
        { icon: "sparkle", label: "Pat dry" }
      ],
      ritualTip: "Massage gently across damp face for 30 seconds so botanical actives clarify pores calmly, then pat dry with a soft towel.",
      journeyTitle: "VISIBLE SKIN CLARITY",
      milestones: [
        { num: "Day 1", desc: "Fresh, breathable clean feel with zero post-wash tightness" },
        { num: "Wk 3", desc: "Noticeably balanced oil levels and calmer, brighter tone" },
        { num: "Wk 8+", desc: "Clearer, resilient skin barrier sustained by pure herbs" }
      ],
      notePara: "Crafted in small seasonal batches using whole botanical extracts instead of harsh foaming detergents — honest everyday cleansing for Indian climates.",
      pointers: [
        "100% free from SLS/SLES, parabens, mineral oil, and artificial fragrance.",
        "Follow immediately with a light herbal moisturizer to seal hydration.",
        "Suitable for steady morning and evening cleansing year-round."
      ]
    };
  }

  function mergeAdminProductDetails(prod, bp) {
    var d = prod && prod.details;
    if (!d || typeof d !== "object") return bp;
    var out = Object.assign({}, bp);
    if (d.solutionWord) out.solutionWord = String(d.solutionWord).toUpperCase();
    if (d.archSub) out.archSub = String(d.archSub);
    if (d.ritualTip) out.ritualTip = String(d.ritualTip);
    if (d.journeyTitle) out.journeyTitle = String(d.journeyTitle).toUpperCase();
    if (d.notePara) out.notePara = String(d.notePara);
    if (Array.isArray(d.benefits) && d.benefits.length >= 3) {
      out.benefits = d.benefits.map(function (b, i) {
        return typeof b === "string"
          ? { icon: (bp.benefits[i] && bp.benefits[i].icon) || "leaf", text: b }
          : { icon: b.icon || "leaf", text: b.text || "" };
      }).filter(function (b) { return b.text; });
    }
    if (Array.isArray(d.steps) && d.steps.length >= 3) {
      out.steps = d.steps.map(function (st, i) {
        return typeof st === "string"
          ? { icon: (bp.steps[i] && bp.steps[i].icon) || "leaf", label: st }
          : { icon: st.icon || "leaf", label: st.label || "" };
      }).filter(function (st) { return st.label; });
    }
    if (Array.isArray(d.milestones) && d.milestones.length === 3) {
      out.milestones = d.milestones;
    }
    if (Array.isArray(d.pointers) && d.pointers.length) {
      out.pointers = d.pointers.filter(Boolean);
    }
    return out;
  }

  function renderPdpDetailsSection(prod) {
    if (!prod) return;
    var bp = mergeAdminProductDetails(prod, getProductDetailsBlueprint(prod));
    var herbs = (prod.herbs && prod.herbs.length) ? prod.herbs : ["Pure Botanicals", "Cold-Pressed Base"];

    if (dom.pdpDetSolutionWord) dom.pdpDetSolutionWord.textContent = bp.solutionWord;
    if (dom.pdpDetFormulaBar) dom.pdpDetFormulaBar.textContent = herbs.join(" + ").toUpperCase();

    // 1. Asymmetric 3-Over-2 Hairline Grid ("WHAT IT DOES FOR YOU")
    if (dom.pdpDetBenefitsGrid) {
      var top3 = bp.benefits.slice(0, 3).map(function (b) {
        return '<div class="dt-hl-cell"><span class="dt-hl-ico">' + (FAQ_SVGS[b.icon] || FAQ_SVGS.leaf) + '</span><p class="dt-hl-text">' + esc(b.text) + '</p></div>';
      }).join("");
      var bot2 = bp.benefits.slice(3, 5).map(function (b) {
        return '<div class="dt-hl-cell"><span class="dt-hl-ico">' + (FAQ_SVGS[b.icon] || FAQ_SVGS.shield) + '</span><p class="dt-hl-text">' + esc(b.text) + '</p></div>';
      }).join("");
      dom.pdpDetBenefitsGrid.innerHTML = '<div class="dt-hl-row-3">' + top3 + '</div><div class="dt-hl-row-2">' + bot2 + '</div>';
    }

    // 2. Curved Semi-Circular Arch Ritual Timeline ("Do this")
    if (dom.pdpDetArchSub) dom.pdpDetArchSub.textContent = bp.archSub;
    if (dom.pdpDetRitualArch) {
      var archSvg =
        '<svg class="dt-arch-svg" viewBox="0 0 320 196" preserveAspectRatio="none" aria-hidden="true">' +
          '<path d="M 32 184 A 132 132 0 0 1 288 184" fill="none" stroke="rgba(45, 64, 48, 0.28)" stroke-width="1.3" stroke-dasharray="3 3"></path>' +
          '<path d="M 52 184 A 112 112 0 0 1 268 184" fill="none" stroke="rgba(156, 107, 59, 0.16)" stroke-width="1"></path>' +
        '</svg>';
      var nodesHtml = bp.steps.slice(0, 5).map(function (st, idx) {
        return (
          '<div class="dt-arch-node is-n' + idx + '">' +
            '<span class="dt-arch-circle">' + (FAQ_SVGS[st.icon] || FAQ_SVGS.leaf) + '</span>' +
            '<span class="dt-arch-label">' + esc(st.label) + '</span>' +
          '</div>'
        );
      }).join("");
      var coreHtml = '<div class="dt-arch-core"><img src="' + esc(prod.image) + '" alt="" loading="lazy" /></div>';
      dom.pdpDetRitualArch.innerHTML = archSvg + nodesHtml + coreHtml;
    }
    if (dom.pdpDetRitualTip) dom.pdpDetRitualTip.textContent = bp.ritualTip;

    // 3. Curved 3-Stage Milestone Arc
    if (dom.pdpDetJourneyTitle) dom.pdpDetJourneyTitle.textContent = bp.journeyTitle;
    if (dom.pdpDetMilestoneArc) {
      var msSvg =
        '<svg class="dt-ms-svg" viewBox="0 0 300 44" preserveAspectRatio="none" aria-hidden="true">' +
          '<path d="M 14 40 Q 150 -8 286 40" fill="none" stroke="rgba(56, 42, 26, 0.30)" stroke-width="1.2"></path>' +
        '</svg>';
      var msCols = bp.milestones.map(function (m, idx) {
        var cls = idx === 1 ? " is-peak" : " is-side";
        return (
          '<div class="dt-ms-col' + cls + '">' +
            '<span class="dt-ms-num">' + esc(m.num) + '</span>' +
            '<p class="dt-ms-desc">' + esc(m.desc) + '</p>' +
          '</div>'
        );
      }).join("");
      dom.pdpDetMilestoneArc.innerHTML = msSvg + '<div class="dt-ms-grid">' + msCols + '</div>';
    }

    // 4. Editorial Specs Hairline Ledger + Rich Pointers
    if (dom.pdpMetaGrid) {
      dom.pdpMetaGrid.innerHTML = "";
      var metaObj = Object.assign({}, prod.meta || {});
      if (prod.batchNo && !metaObj.Batch) metaObj.Batch = prod.batchNo;
      Object.keys(metaObj).forEach(function (k) {
        var isBatch = String(k).toLowerCase().indexOf("batch") !== -1;
        var row = document.createElement(isBatch ? "button" : "div");
        if (isBatch) row.type = "button";
        row.className = "dt-spec-row" + (isBatch ? " is-batch-link" : "");
        row.innerHTML =
          "<small>" + esc(k) + (isBatch ? ' <span class="dt-batch-pill">PASSPORT ▸</span>' : "") + "</small>" +
          "<strong>" + esc(metaObj[k]) + "</strong>";
        if (isBatch) {
          row.addEventListener("click", function () {
            if (window.DT_PHASE2 && window.DT_PHASE2.openBatchPassport) {
              window.DT_PHASE2.openBatchPassport(prod);
            }
          });
        }
        dom.pdpMetaGrid.appendChild(row);
      });
    }
    if (dom.pdpPassportTitle && dom.pdpPassportSub) {
      var bCode = prod.batchNo || (prod.meta && prod.meta.Batch) || "DT26-01";
      dom.pdpPassportTitle.textContent = "Batch #" + bCode + " · Craft Passport";
      dom.pdpPassportSub.textContent = "Herb origin, " + (prod.category === "health" ? "dark granular craft" : "small-batch vidhi") + " & 0% preservative seal";
    }
    if (dom.pdpDetNotesBlock) {
      var ptrsHtml = bp.pointers.map(function (pt) {
        return '<li><span class="dt-ptr-dot" aria-hidden="true">✓</span><span>' + esc(pt) + '</span></li>';
      }).join("");
      dom.pdpDetNotesBlock.innerHTML =
        '<p class="dt-det-note-para">' + esc(bp.notePara) + '</p>' +
        '<ul class="dt-det-pointers">' + ptrsHtml + '</ul>';
    }
  }

  function resolveHerbMonograph(herbName, prod) {
    var low = String(herbName || "").toLowerCase();
    var keys = Object.keys(HERB_MONOGRAPH_DB);
    for (var i = 0; i < keys.length; i++) {
      if (low.indexOf(keys[i]) !== -1) return HERB_MONOGRAPH_DB[keys[i]];
    }
    var isHealth = prod && prod.category === "health";
    return {
      sub: isHealth ? "Whole Botanical · Ayurvedic Rasayana Active" : "Pure Plant Extract · Small-Batch Botanical",
      benefits: isHealth
        ? [
            { icon: "leaf", label: "Whole Herb" },
            { icon: "sparkle", label: "Daily Vitality" },
            { icon: "shield", label: "Gut Calm" },
            { icon: "clock", label: "Steady Rhythm" }
          ]
        : [
            { icon: "sparkle", label: "Natural Glow" },
            { icon: "shield", label: "Barrier Care" },
            { icon: "drop", label: "Calm Balance" },
            { icon: "leaf", label: "Pure Botanical" }
          ],
      caution: isHealth
        ? "Zero added sugar, talc, or preservatives — avoid icy cold drinks immediately after taking."
        : "Zero parabens, sulphates, mineral oil, or artificial fragrance — avoid mixing with harsh chemical peels.",
      bestUsed: isHealth ? "Morning & Night" : "Day & Night",
      para: herbName + " is thoughtfully steeped in small seasonal batches to preserve its natural phytonutrients, soothing balance, and authentic earthy character.",
      pointers: [
        ["Small-Batch Craft:", "Slowly processed in food-grade stainless steel to protect delicate plant actives."],
        ["Harmonized Blend:", "Paired with complementary Ayurvedic herbs so one clean ritual replaces multi-step synthetics."],
        ["Zero Preservatives:", "Free from synthetic stabilizers, artificial colours, and harsh chemical fillers."]
      ]
    };
  }

  function renderSelectedHerbMonograph(prod, herbIdx, animateSwap) {
    var herbs = (prod && prod.herbs && prod.herbs.length) ? prod.herbs : ["Pure Botanicals"];
    var safeIdx = Math.max(0, Math.min(herbs.length - 1, herbIdx || 0));
    state.pdpSelectedHerbIdx = safeIdx;
    var activeHerb = herbs[safeIdx];
    var info = resolveHerbMonograph(activeHerb, prod);

    // Highlight active herb pill
    if (dom.pdpHerbsRow) {
      dom.pdpHerbsRow.querySelectorAll(".dt-ing-pill").forEach(function (el, k) {
        var on = k === safeIdx;
        el.classList.toggle("is-active", on);
        el.setAttribute("aria-selected", String(on));
      });
    }

    if (animateSwap && dom.pdpIngMonograph) {
      dom.pdpIngMonograph.classList.remove("is-swapping");
      void dom.pdpIngMonograph.offsetWidth;
      dom.pdpIngMonograph.classList.add("is-swapping");
    }

    if (dom.pdpMonoTitle) dom.pdpMonoTitle.textContent = activeHerb.toUpperCase();
    if (dom.pdpMonoSubtitle) dom.pdpMonoSubtitle.textContent = info.sub;

    if (dom.pdpMonoBenefits) {
      dom.pdpMonoBenefits.innerHTML = info.benefits.map(function (b) {
        return (
          '<div class="dt-mono-ben-cell">' +
            '<span class="dt-mono-ben-ico">' + (FAQ_SVGS[b.icon] || FAQ_SVGS.leaf) + '</span>' +
            '<span class="dt-mono-dots" aria-hidden="true"><i></i><i></i><i></i><i></i></span>' +
            '<span>' + esc(b.label) + '</span>' +
          '</div>'
        );
      }).join("");
    }

    if (dom.pdpMonoCautionRow) {
      dom.pdpMonoCautionRow.innerHTML =
        '<span class="dt-minus-badge" aria-hidden="true">−</span>' +
        '<span>' + esc(info.caution) + '</span>';
    }

    if (dom.pdpMonoSynergyGrid) {
      var companions = herbs.filter(function (_, i) { return i !== safeIdx; });
      var extras = (prod && prod.category === "health")
        ? ["Lukewarm Water", "Whole Spices", "Daily Rhythm", "Mindful Meals"]
        : ["Cold-Pressed Base", "Botanical Extracts", "Soft Hydration", "Daily SPF"];
      while (companions.length < 4 && extras.length) companions.push(extras.shift());
      dom.pdpMonoSynergyGrid.innerHTML = companions.slice(0, 4).map(function (c) {
        return '<div class="dt-syn-item"><span class="dt-check-badge" aria-hidden="true">✓</span><span>' + esc(c) + '</span></div>';
      }).join("");
    }

    if (dom.pdpMonoBestUsed) dom.pdpMonoBestUsed.textContent = info.bestUsed;

    if (dom.pdpIngDeepKicker) dom.pdpIngDeepKicker.textContent = "INSIDE " + activeHerb.toUpperCase();
    if (dom.pdpIngDeepPara) dom.pdpIngDeepPara.textContent = info.para;
    if (dom.pdpIngPointersList) {
      dom.pdpIngPointersList.innerHTML = info.pointers.map(function (pair) {
        return (
          '<li>' +
            '<span class="dt-ptr-dot" aria-hidden="true">✓</span>' +
            '<span><strong>' + esc(pair[0]) + '</strong> ' + esc(pair[1]) + '</span>' +
          '</li>'
        );
      }).join("");
    }

    if (animateSwap && state.pdpActiveTab === "ingredients" && dom.pdpPanelIngredients && dom.pdpOverlayScroll) {
      var swapUnits = [];
      if (dom.pdpIngMonograph) {
        Array.prototype.forEach.call(dom.pdpIngMonograph.children, function (sub) {
          if (!sub.classList.contains("dt-mono-wave-bg")) swapUnits.push(sub);
        });
      }
      var deepCard = dom.pdpPanelIngredients.querySelector(".dt-ing-deep-card");
      if (deepCard) {
        deepCard.querySelectorAll(".pdp-sec-label, .dt-ing-deep-para, .dt-ing-pointers li").forEach(function (el) {
          swapUnits.push(el);
        });
      }
      var noteCard = dom.pdpPanelIngredients.querySelector(".pdp-ing-note-card");
      if (noteCard) swapUnits.push(noteCard);
      if (swapUnits.length) {
        runProgressiveUnfold(dom.pdpPanelIngredients, dom.pdpOverlayScroll, { units: swapUnits, startDelay: 40, stepMs: 145 });
      }
    }
  }

  function renderPdpIngredientsSection(prod) {
    if (!prod || !dom.pdpHerbsRow) return;
    var herbs = (prod.herbs && prod.herbs.length) ? prod.herbs : ["Pure Botanicals"];
    dom.pdpHerbsRow.innerHTML = "";
    herbs.forEach(function (h, idx) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "dt-ing-pill" + (idx === 0 ? " is-active" : "");
      btn.setAttribute("role", "tab");
      btn.setAttribute("aria-selected", String(idx === 0));
      btn.textContent = h;
      btn.addEventListener("click", function () {
        renderSelectedHerbMonograph(prod, idx, true);
        try { if (navigator.vibrate) navigator.vibrate(5); } catch (e) {}
      });
      dom.pdpHerbsRow.appendChild(btn);
    });
    if (dom.pdpHerbBannerImg) dom.pdpHerbBannerImg.src = prod.image || "";
    if (dom.pdpHerbBannerTitle) {
      dom.pdpHerbBannerTitle.textContent = herbs.length >= 3
        ? (herbs.length + " Sacred Botanicals")
        : (prod.name || "Pure Ayurvedic Formulation");
    }
    if (dom.pdpHerbBannerSub) {
      var previewHerbs = herbs.slice(0, 4).join(" · ");
      dom.pdpHerbBannerSub.textContent = previewHerbs
        ? ("Infused with " + previewHerbs + " — 0% preservatives & zero synthetic fillers.")
        : "Slow-infused whole roots, leaves & cold-pressed botanicals — 0% synthetics.";
    }
    renderSelectedHerbMonograph(prod, 0, false);
  }

  function pickUspIconSvg(text) {
    var s = String(text || "").toLowerCase();
    if (/preserv|chem|safe|pure|test|cert|shield|gentle/.test(s)) {
      return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"></path><path d="m9 12 2 2 4-4"></path></svg>';
    }
    if (/hour|hr|day|night|fast|quick|time|fresh|batch/.test(s)) {
      return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"></circle><polyline points="12 7 12 12 15.5 14"></polyline></svg>';
    }
    if (/oil|hydrat|moist|glow|serum|drop|cold|press|elixir/.test(s)) {
      return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"></path></svg>';
    }
    if (/root|herb|ayur|natur|plant|neem|bhring|tulsi|ashwa|organic/.test(s)) {
      return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"></path><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"></path></svg>';
    }
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>';
  }

  function compactUspPhrase(raw) {
    var s = String(raw || "").replace(/[•·|]+/g, " ").replace(/\s+/g, " ").trim();
    if (!s) return "";
    var low = s.toLowerCase();
    if (/preserv/.test(low)) return "0% CHEMICALS";
    if (/paraben|sulph|sulf|toxin|synthetic/.test(low)) return "PURE & SAFE";
    if (/small.?batch/.test(low)) return "SMALL BATCH";
    if (/100%\s*natur/.test(low)) return "100% NATURAL";
    if (/ayurved/.test(low)) return "VEDIC CRAFT";
    if (/cold.?press/.test(low)) return "COLD PRESSED";
    if (/hand.?craft/.test(low)) return "HAND CRAFTED";
    if (/non.?habit/.test(low)) return "NON-HABIT";
    var words = s.split(" ").filter(Boolean).map(function (w) {
      return w.length > 10 ? w.slice(0, 9) : w;
    });
    var chosen = [];
    for (var i = 0; i < words.length && chosen.length < 2; i++) {
      chosen.push(words[i]);
    }
    return chosen.join(" ").toUpperCase();
  }

  function renderPdpHeroUsps(prod) {
    if (!dom.pdpHeroUsps || !prod) return;
    var det = (prod.details && typeof prod.details === "object") ? prod.details : {};
    var pool = [];

    if (Array.isArray(det.heroUsps) && det.heroUsps.length) {
      pool = det.heroUsps.slice(0, 4);
    } else {
      if (Array.isArray(det.benefits) && det.benefits.length) {
        det.benefits.forEach(function (b) {
          var t = typeof b === "string" ? b : (b && (b.title || b.text));
          if (t) pool.push(t);
        });
      }
      if (pool.length < 4 && Array.isArray(prod.keyHerbs) && prod.keyHerbs.length) {
        prod.keyHerbs.forEach(function (h) { if (h) pool.push(h); });
      }
      var defaults = ["100% Natural", "0% Chemicals", "Small Batch", "Vedic Craft"];
      defaults.forEach(function (d) { if (pool.length < 4) pool.push(d); });
    }

    var seen = {};
    var finalUsps = [];
    pool.forEach(function (raw) {
      var lbl = compactUspPhrase(raw);
      if (lbl && !seen[lbl] && finalUsps.length < 4) {
        seen[lbl] = true;
        finalUsps.push(lbl);
      }
    });

    dom.pdpHeroUsps.innerHTML = finalUsps.map(function (lbl, idx) {
      return (
        '<div class="pdp-usp-pill" style="--usp-i:' + idx + ';">' +
          '<span class="pdp-usp-ico" aria-hidden="true">' + pickUspIconSvg(lbl) + '</span>' +
          '<span class="pdp-usp-txt">' + esc(lbl) + '</span>' +
        '</div>'
      );
    }).join("");
  }

  var lastPdpMoved = false;
  var lastPdpDeep = false;
  function syncPdpNativeScrollState() {
    if (!dom.pdpScrollContainer || !dom.pdpPage) return;
    var st = dom.pdpScrollContainer.scrollTop || 0;
    var isMoved = st > 14;
    var isDeep = st > 52;
    if (isMoved !== lastPdpMoved) {
      lastPdpMoved = isMoved;
      dom.pdpPage.classList.toggle("is-pdp-scrolled", isMoved);
      if (isMoved && pdpMedia.status === "playing") {
        pausePdpMediaToFrontImage(false);
      }
    }
    if (isDeep !== lastPdpDeep) {
      lastPdpDeep = isDeep;
      state.pdpSheetExpanded = isDeep;
      dom.pdpPage.classList.toggle("is-sheet-scrolled", isDeep);
    }
  }

  function setPdpSheetExpanded(expanded, silent) {
    state.pdpSheetExpanded = Boolean(expanded);
    if (!state.pdpSheetExpanded) {
      lastPdpMoved = false;
      lastPdpDeep = false;
      if (dom.pdpScrollContainer) dom.pdpScrollContainer.scrollTop = 0;
      if (dom.pdpPage) {
        dom.pdpPage.classList.remove("is-pdp-scrolled", "is-sheet-scrolled");
      }
    } else if (dom.pdpScrollContainer) {
      try {
        dom.pdpScrollContainer.scrollTo({ top: 240, behavior: silent ? "auto" : "smooth" });
      } catch (e) {
        dom.pdpScrollContainer.scrollTop = 240;
      }
      if (dom.pdpPage) {
        dom.pdpPage.style.setProperty("--pdp-scroll-p", "1");
        dom.pdpPage.style.setProperty("--pdp-sheet-veil", "1");
        dom.pdpPage.classList.add("is-pdp-scrolled", "is-sheet-scrolled");
      }
    }
    if (!silent) {
      try { if (navigator.vibrate) navigator.vibrate(7); } catch (e) {}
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
    if (dom.pdpMediaFrame && prod.image) {
      dom.pdpMediaFrame.style.backgroundImage = 'url("' + String(prod.image).replace(/"/g, '\\"') + '")';
      dom.pdpMediaFrame.style.backgroundSize = "cover";
      dom.pdpMediaFrame.style.backgroundPosition = "center 48%";
    }

    // 1. Build Swipeable Image Slides + Line/Dot Indicators
    var imgs = (prod.gallery && prod.gallery.length) ? prod.gallery.slice() : [prod.image];
    state.pdpSlides = imgs;
    dom.pdpSliderTrack.innerHTML = "";
    dom.pdpSlideDots.innerHTML = "";

    imgs.forEach(function (src, i) {
      var isEd = isEditorialSlide(src);
      var slide = document.createElement("div");
      slide.className = "pdp-slide-item" + (isEd ? " is-editorial-slide" : "");
      if (i === 0 && !isEd && prod.image) {
        slide.style.backgroundImage = 'url("' + String(prod.image).replace(/"/g, '\"') + '")';
        slide.style.backgroundSize = "cover";
        slide.style.backgroundPosition = "center 48%";
      }
      var im = document.createElement("img");
      im.alt = prod.name + " photo " + (i + 1);
      im.loading = i === 0 ? "eager" : "lazy";
      if (i === 0) {
        im.decoding = "sync";
        try { im.fetchPriority = "high"; } catch (e) {}
      }
      im.src = src;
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
    dom.pdpReviewCountTxt.textContent = (prod.reviewCount || 18) + " REVIEWS";

    renderPdpHeroUsps(prod);
    if (dom.pdpTitleKicker) {
      var detObj = (prod.details && typeof prod.details === "object") ? prod.details : {};
      var kickerLead = (catObj && catObj.subtitle) ? catObj.subtitle : "Pure Ayurvedic Care";
      var kickerTail = detObj.solutionWord ? (detObj.solutionWord + " Ritual") : "Small-Batch Fresh";
      dom.pdpTitleKicker.textContent = (kickerLead + " · " + kickerTail).toUpperCase();
    }
    if (dom.pdpSheetBenefits) {
      var detB = (prod.details && typeof prod.details === "object" && Array.isArray(prod.details.benefits)) ? prod.details.benefits : [];
      var bItems = [];
      detB.forEach(function (b) {
        var txt = typeof b === "string" ? b : (b && (b.title || b.text));
        if (txt && bItems.length < 4) bItems.push(String(txt).trim());
      });
      if (bItems.length < 4 && Array.isArray(prod.herbs)) {
        prod.herbs.forEach(function (h) {
          if (h && bItems.length < 4) bItems.push("Pure " + h);
        });
      }
      ["100% Pure Herbal", "0% Preservatives", "Small-Batch Fresh", "Gentle Daily Ritual"].forEach(function (fb) {
        if (bItems.length < 4) bItems.push(fb);
      });
      dom.pdpSheetBenefits.innerHTML = bItems.slice(0, 4).map(function (bTxt) {
        var cleanTxt = bTxt.length > 34 ? (bTxt.slice(0, 32).trim() + "…") : bTxt;
        return '<div class="pdp-sb-item"><i>✓</i><span>' + esc(cleanTxt) + '</span></div>';
      }).join("");
    }
    if (dom.pdpCollapsedStory) {
      var rawStory = String(prod.story || "Pure small-batch Ayurvedic care crafted with natural botanicals.").replace(/\s+/g, " ").trim();
      var shortStory = rawStory;
      if (rawStory.length > 118) {
        var cut = rawStory.slice(0, 116);
        var lastSp = cut.lastIndexOf(" ");
        shortStory = (lastSp > 68 ? cut.slice(0, lastSp) : cut).replace(/[.,;:\-\s]+$/, "") + "…";
      }
      dom.pdpCollapsedStory.innerHTML =
        esc(shortStory) + ' <button type="button" class="pdp-read-more-inline" data-pdp-readmore="1">read more</button>';
      var rmBtn = dom.pdpCollapsedStory.querySelector('[data-pdp-readmore="1"]');
      if (rmBtn) {
        rmBtn.addEventListener("click", function (ev) {
          ev.stopPropagation();
          sfx("paperOpen");
          setPdpTab("details");
        });
      }
    }
    if (dom.pdpSheetLead) {
      dom.pdpSheetLead.textContent = prod.story || "";
      dom.pdpSheetLead.hidden = !prod.story;
    }
    setPdpSheetExpanded(false, true);

    dom.pdpVariantsRow.innerHTML = "";
    var varList = (prod.variants && prod.variants.length)
      ? prod.variants
      : [{ label: prod.sizeLabel || "Standard Pack", price: prod.price, mrp: prod.mrp, stockQty: prod.stockQty }];
    var isSingleVar = varList.length === 1;
    dom.pdpVariantsRow.classList.toggle("is-single-var", isSingleVar);
    dom.pdpVariantsRow.classList.toggle("is-two-var", varList.length === 2);
    dom.pdpVariantsRow.classList.toggle("is-multi-var", varList.length >= 3);

    // Pick BEST VALUE / MOST POPULAR badge index
    var bestValIdx = -1;
    if (varList.length >= 2) {
      var maxSave = 0;
      varList.forEach(function (v, i) {
        var sv = Math.max(0, (Number(v.mrp) || 0) - (Number(v.price) || 0));
        if (sv > maxSave) { maxSave = sv; bestValIdx = i; }
      });
      if (bestValIdx < 0) bestValIdx = 1;
    }

    var packSubtitles = ["Trial Pack", "Complete Care", "Family Ritual", "Bulk Value"];
    var prodThumbSrc = prod.image || "";
    var baseUsageDays = (prod.details && Number(prod.details.usageDays)) || 30;
    function parseQtyMeasure(lbl) {
      var m = String(lbl || "").match(/(\d+(?:\.\d+)?)\s*(ml|gm|g|kg|l|pack|jar|bottle|caps|tabs)/i);
      if (!m) return null;
      var val = parseFloat(m[1]);
      var unit = m[2].toLowerCase();
      if (unit === "kg") { val *= 1000; unit = "g"; }
      else if (unit === "l") { val *= 1000; unit = "ml"; }
      else if (unit === "gm") { unit = "g"; }
      return { val: val, unit: unit };
    }
    var baseMeasure = parseQtyMeasure(varList[0] && varList[0].label);

    varList.forEach(function (v, idx) {
      var vPrice = Number(v.price) || Number(prod.price) || 0;
      var vMrp = Number(v.mrp) || 0;
      var vSave = vMrp > vPrice ? Math.round(vMrp - vPrice) : 0;
      var isBest = idx === bestValIdx;
      var badgeTxt = (varList.length >= 3 && idx === 1) ? "MOST POPULAR" : (isBest ? "BEST VALUE" : "");
      var curMeasure = parseQtyMeasure(v.label);
      var ratio = (curMeasure && baseMeasure && curMeasure.unit === baseMeasure.unit && baseMeasure.val > 0)
        ? Math.max(1, curMeasure.val / baseMeasure.val)
        : (idx + 1);
      var supplyDays = Math.min(365, Math.round(baseUsageDays * ratio));
      var supplyTag = "~" + supplyDays + " Day Supply";
      var unitRateTxt = "";
      if (curMeasure && (curMeasure.unit === "g" || curMeasure.unit === "ml") && curMeasure.val > 0) {
        var per100 = Math.round((vPrice / curMeasure.val) * 100);
        unitRateTxt = "₹" + per100 + " / 100" + curMeasure.unit;
      } else if (ratio > 1) {
        unitRateTxt = "₹" + Math.round(vPrice / ratio) + " / pack";
      }
      var subLbl = isSingleVar ? supplyTag : (supplyTag || packSubtitles[idx] || "Fresh Batch");
      var isOos = (typeof v.stockQty === "number" && v.stockQty <= 0) || (typeof v.stock_qty === "number" && v.stock_qty <= 0);

      var vb = document.createElement("button");
      vb.type = "button";
      vb.className = "pdp-var-btn pdp-var-card" + (idx === 0 ? " is-active" : "") + (badgeTxt ? " is-best-val" : "") + (isOos ? " is-oos" : "") + (isSingleVar ? " is-single-card" : "");
      vb.setAttribute("role", "radio");
      vb.setAttribute("aria-checked", String(idx === 0));

      var thumbHtml = prodThumbSrc
        ? '<span class="pdp-vc-thumb"><img src="' + esc(prodThumbSrc) + '" alt="" loading="eager" /></span>'
        : '';

      if (isSingleVar) {
        vb.innerHTML =
          thumbHtml +
          '<div class="pdp-vc-single-info">' +
            '<span class="pdp-vc-size">' + esc(v.label || "Standard Pack") + '</span>' +
            '<span class="pdp-vc-sub">' + esc(isOos ? "Out of Stock" : subLbl) + '</span>' +
          '</div>' +
          '<div class="pdp-vc-single-price">' +
            '<span class="pdp-vc-prices"><strong>' + esc(fmtPrice(vPrice)) + '</strong>' + (vMrp > vPrice ? '<del>' + esc(fmtPrice(vMrp)) + '</del>' : '') + '</span>' +
            (vSave > 0 ? '<span class="pdp-vc-save-bar">SAVE ₹' + esc(vSave) + '</span>' : '') +
          '</div>';
      } else {
        vb.innerHTML =
          (badgeTxt ? '<span class="pdp-vc-badge">' + badgeTxt + '</span>' : '') +
          '<span class="pdp-vc-size">' + esc(v.label || "Standard") + '</span>' +
          '<span class="pdp-vc-sub">' + esc(isOos ? "Out of Stock" : subLbl) + '</span>' +
          thumbHtml +
          '<span class="pdp-vc-prices">' +
            '<strong>' + esc(fmtPrice(vPrice)) + '</strong>' +
            (vMrp > vPrice ? '<del>' + esc(fmtPrice(vMrp)) + '</del>' : '') +
          '</span>' +
          (unitRateTxt ? '<span class="pdp-vc-rate">' + esc(unitRateTxt) + '</span>' : '') +
          (vSave > 0
            ? '<span class="pdp-vc-save-bar">SAVE ₹' + esc(vSave) + '</span>'
            : '<span class="pdp-vc-save-bar is-neutral">' + (isOos ? 'OUT OF STOCK' : 'FRESH BATCH') + '</span>');
      }

      vb.addEventListener("click", function () {
        sfx("cartStep");
        try { if (navigator.vibrate) navigator.vibrate(12); } catch (e) {}
        state.pdpVariantIdx = idx;
        dom.pdpVariantsRow.querySelectorAll(".pdp-var-btn").forEach(function (el, k) {
          var on = k === idx;
          el.classList.toggle("is-active", on);
          el.setAttribute("aria-checked", String(on));
        });
        syncPdpCardValues(true);
      });
      dom.pdpVariantsRow.appendChild(vb);
    });

    // 3. Populate All 4 Overlay Tab Panels
    dom.pdpCatKicker.textContent = (catObj ? (catObj.label + " · " + catObj.subtitle) : prod.category).toUpperCase();
    dom.pdpStoryText.textContent = prod.story || "";

    renderPdpDetailsSection(prod);
    renderPdpIngredientsSection(prod);

    state.pdpRevSort = "recent";
    if (dom.pdpRevSortSelect) dom.pdpRevSortSelect.value = "recent";
    closeRevLightbox();
    renderPdpReviewsSection(prod);

    dom.pdpFaqsList.innerHTML = "";
    var pFaqs = getExpandedProductFaqs(prod);
    if (dom.pdpFaqCountPill) dom.pdpFaqCountPill.textContent = pFaqs.length + " Q & A";
    pFaqs.forEach(function (f, fIdx) {
      dom.pdpFaqsList.appendChild(buildEditorialFaqCard(f, fIdx));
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

  function syncPdpCardValues(popPrice) {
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
    if (dom.pdpVarActiveHint) {
      dom.pdpVarActiveHint.textContent = (info.size ? (info.size + " · ") : "") + (discPct > 0 ? ("Save " + discPct + "%") : "Pure Small-Batch");
    }
    if (dom.pdpTopPriceHint) {
      dom.pdpTopPriceHint.textContent = fmtPrice(unitPrice) + (info.size ? (" · " + info.size) : "");
    }
    if (popPrice && dom.pdpPriceVal) {
      dom.pdpPriceVal.classList.remove("is-price-pop");
      void dom.pdpPriceVal.offsetWidth;
      dom.pdpPriceVal.classList.add("is-price-pop");
    }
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

  /* OPTION A: SINGLE-MOTION 60FPS EDITORIAL DEPTH-LIFT PDP OPEN & CLOSE (ZERO JUMP, ZERO GHOST!) */
  function syncPdpBackCue(isDirect) {
    if (dom.pdpBackLabel) {
      dom.pdpBackLabel.textContent = isDirect ? "Store" : t("backBtn");
    }
    if (dom.pdpBackBtn) {
      dom.pdpBackBtn.setAttribute("aria-label", isDirect ? "Explore Store" : "Back to catalog");
    }
  }

  function resolveFallbackHeroRect(originView, prodId) {
    var vw = metrics.shellW || window.innerWidth || 390;
    var vh = metrics.vh || window.innerHeight || 844;
    if (originView === "list" && listWheelNodes.length) {
      var lIdx = prodId ? nodes.findIndex(function (n) { return n && n.prod && n.prod.id === prodId; }) : state.listIndex;
      if (lIdx < 0) lIdx = state.listIndex;
      var wn = listWheelNodes[lIdx];
      if (wn && wn.el && wn.el.style.visibility !== "hidden") {
        var lr = wn.el.getBoundingClientRect();
        if (lr && lr.width > 30 && lr.height > 30) return lr;
      }
    } else if (originView === "grid" && nodes.length) {
      var gIdx = prodId ? nodes.findIndex(function (n) { return n && n.prod && n.prod.id === prodId; }) : activeProdIdx;
      if (gIdx < 0) gIdx = activeProdIdx;
      var gn = nodes[gIdx];
      if (gn && gn.el && gn.el.style.visibility !== "hidden") {
        var gr = gn.el.getBoundingClientRect();
        if (gr && gr.width > 30 && gr.height > 30) return gr;
      }
    }
    var fw = Math.round(Math.min(250, Math.max(180, vw * 0.54)));
    var fh = Math.round(fw * 1.14);
    return {
      left: Math.round((vw - fw) * 0.5),
      top: Math.round(vh * 0.44 - fh * 0.5),
      width: fw,
      height: fh
    };
  }

  function applyPdpHeroZoomVars(sourceRect, originView, prodId) {
    if (!dom.pdpPage || !dom.pdpMediaFrame) return false;
    var rect = (sourceRect && sourceRect.width > 24 && sourceRect.height > 24)
      ? sourceRect
      : resolveFallbackHeroRect(originView, prodId);
    if (!rect || rect.width <= 24 || rect.height <= 24) return false;

    state.pdpSourceRect = {
      left: rect.left,
      top: rect.top,
      width: rect.width,
      height: rect.height
    };

    // Measure un-transformed target #pdpMediaFrame coordinates cleanly (offscreen opacity:0)
    dom.pdpPage.classList.add("is-hero-zoom-measure");
    var target = dom.pdpMediaFrame.getBoundingClientRect();
    dom.pdpPage.classList.remove("is-hero-zoom-measure");
    if (!target || target.width < 40 || target.height < 40) return false;

    // V106 Pure-GPU Uniform Scale (Zero clip-path! Zero bottle-cap crop! Zero CPU/GPU desync!)
    var sx = rect.width / target.width;
    var sy = rect.height / target.height;
    var k = Math.max(0.22, Math.min(0.92, Math.min(sx, sy) * 1.04));

    var scx = rect.left + rect.width * 0.5;
    var scy = rect.top + rect.height * 0.5;
    var tcx = target.left + target.width * 0.5;
    var tcy = target.top + target.height * 0.5;
    var dx = scx - tcx;
    var dy = scy - tcy;

    var cardRad = originView === "list" ? 22 : 18;
    var rStart = Math.min(72, Math.max(24, cardRad / k));

    dom.pdpPage.style.setProperty("--hz-tx", dx.toFixed(1) + "px");
    dom.pdpPage.style.setProperty("--hz-ty", dy.toFixed(1) + "px");
    dom.pdpPage.style.setProperty("--hz-sc", k.toFixed(4));
    dom.pdpPage.style.setProperty("--hz-rad", rStart.toFixed(1) + "px");
    return true;
  }

  function openProductPage(prod, sourceRect, originView, opts) {
    opts = opts || {};
    var isDirectGlide = Boolean(opts.isDirectGlide);
    if ((loaderActive && !isDirectGlide) || !prod || state.pdpOpen) return;
    clearListTimers(pdpAnimTimers);
    hideToast(); closeCatPopup(); closeMenu(false, true); closeUserMenu(false, true); closeCartDrawer(false, true); closeInfoSheet();

    if (state.view === "list") {
      if (reelState.delayTimer) { clearTimeout(reelState.delayTimer); reelState.delayTimer = null; }
      if (reelState.status === "playing") pauseListMediaToFrontImage(false);
      listWheelCountdownStart = 0;
      setListWheelArcProgress(0);
    }

    populatePdpContent(prod);
    preparePdpMedia(prod);
    if (window.DT_AUDIO && typeof window.DT_AUDIO.setProductAudio === "function") {
      window.DT_AUDIO.setProductAudio(prod.audioUrl || "");
    }
    state.pdpOpen = true;
    state.pdpOriginView = originView || state.view;
    state.pdpProductId = prod.id;
    state.pdpSourceRect = null;
    var isDirect = isDirectGlide || Boolean(opts.isDirect);
    openedFromDirectLink = isDirect;
    syncPdpBackCue(isDirect);

    document.title = prod.name + " — Dharatatva";
    if (isDirect) {
      try {
        window.history.replaceState({ dtOverlay: "pdp" }, "", window.location.pathname + "#product/" + encodeURIComponent(prod.id));
      } catch (e) {}
    } else {
      pushOverlayHistory("pdp", "#product/" + encodeURIComponent(prod.id));
    }
    if (!isDirectGlide) {
      try { if (navigator.vibrate) navigator.vibrate(10); } catch (e) {}
    }

    dom.pdpPage.classList.remove(
      "is-closing-slide", "is-instant", "is-tab-open",
      "is-pdp-glide-stage", "is-pdp-glide-rise", "is-pdp-logo-gliding",
      "is-hero-zoom-stage", "is-hero-zoom-open", "is-hero-zoom-settled", "is-hero-zoom-closing"
    );
    dom.pdpPage.setAttribute("aria-hidden", "false");

    if (isDirectGlide) {
      dom.pdpPage.classList.add("is-instant", "is-open", "is-pdp-glide-stage", "is-pdp-logo-gliding");
      document.body.classList.add("is-pdp-open");
      void dom.pdpPage.offsetWidth;
      return;
    }

    // V106 Blink-Free Pure-GPU Hero Product Zoom -> Staggered Bottom Content Cascade (NO 1780ms settle timer!)
    var hasZoom = applyPdpHeroZoomVars(sourceRect, state.pdpOriginView, prod.id);
    if (hasZoom) {
      dom.pdpPage.classList.add("is-hero-zoom-stage");
    }

    void dom.pdpPage.offsetWidth;
    requestAnimationFrame(function () {
      if (!state.pdpOpen) return;
      document.body.classList.add("is-pdp-open");
      dom.pdpPage.classList.add("is-open", "is-dock-in");
      if (hasZoom) {
        dom.pdpPage.classList.add("is-hero-zoom-open");
        pdpAnimTimers.push(setTimeout(function () {
          if (state.pdpOpen && dom.pdpPage) dom.pdpPage.classList.add("is-hero-zoom-settled");
        }, 980));
      }
    });
  }

  function closeProductPage() {
    if (!state.pdpOpen) return;
    clearListTimers(pdpAnimTimers);
    stopPdpMediaCompletely();
    if (window.DT_AUDIO && typeof window.DT_AUDIO.clearProductAudio === "function") {
      window.DT_AUDIO.clearProductAudio();
    }
    resetAllPdpCurtains();
    state.pdpActiveTab = null;
    state.pdpOpen = false;
    openedFromDirectLink = false;
    syncPdpBackCue(false);
    document.title = baseDocTitle;
    clearOverlayHashIfMatches("#product/");

    // Keep ribbon anchored cleanly on the viewed product for 2.6s after returning
    velocity = 0;
    pauseUntil = performance.now() + TIMING.idleResumeMs;

    var useHeroZoomClose = dom.pdpPage.classList.contains("is-hero-zoom-stage");
    if (useHeroZoomClose) {
      // Pure GPU reverse zoom straight back to the clicked card's coordinates (Zero clip-path jump!)
      dom.pdpPage.classList.remove("is-tab-open", "is-dock-in", "is-instant", "is-hero-zoom-open", "is-hero-zoom-settled");
      dom.pdpPage.classList.add("is-hero-zoom-closing");
      document.body.classList.remove("is-pdp-open");

      pdpAnimTimers.push(setTimeout(function () {
        if (state.pdpOpen || !dom.pdpPage) return;
        dom.pdpPage.classList.add("is-instant");
        dom.pdpPage.setAttribute("aria-hidden", "true");
        dom.pdpPage.classList.remove("is-open", "is-hero-zoom-stage", "is-hero-zoom-closing", "is-closing-slide");
        void dom.pdpPage.offsetWidth;
        requestAnimationFrame(function () {
          if (!state.pdpOpen && dom.pdpPage) {
            dom.pdpPage.classList.remove("is-instant");
          }
        });
      }, 560));
      return;
    }

    dom.pdpPage.classList.remove("is-tab-open", "is-open", "is-dock-in", "is-instant", "is-pdp-glide-stage", "is-pdp-glide-rise", "is-pdp-logo-gliding");
    dom.pdpPage.classList.add("is-closing-slide");
    document.body.classList.remove("is-pdp-open");

    pdpAnimTimers.push(setTimeout(function () {
      if (state.pdpOpen || !dom.pdpPage) return;
      dom.pdpPage.classList.add("is-instant");
      dom.pdpPage.setAttribute("aria-hidden", "true");
      dom.pdpPage.classList.remove("is-closing-slide");
      void dom.pdpPage.offsetWidth;
      requestAnimationFrame(function () {
        if (!state.pdpOpen && dom.pdpPage) dom.pdpPage.classList.remove("is-instant");
      });
    }, 520));
  }

  /* ==================== 6. CORNER-MORPH DRAWERS (MENU, SEARCH, USER, CART) ==================== */
  function closeAllPopups() {
    closeCatPopup();
    closeMenu(false, true);
    closeUserMenu(false, true);
    closeCartDrawer(false, true);
    closeInfoSheet();
    if (window.DT_PHASE2 && window.DT_PHASE2.closeAll) window.DT_PHASE2.closeAll();
  }

  function measureCornerMenuHeight() {
    var maxH = Math.max(320, (metrics.vh || window.innerHeight || 800) - 84);
    if (!dom.cornerMenuInner) return maxH;
    var topEl = dom.cornerMenuInner.querySelector(".corner-menu-top");
    var scrollEl = dom.cornerMenuInner.querySelector(".corner-menu-scroll");
    var footEl = dom.cornerMenuInner.querySelector(".corner-menu-footer");
    if (topEl && scrollEl && footEl) {
      var needed = topEl.offsetHeight + scrollEl.scrollHeight + footEl.offsetHeight + 14;
      return Math.min(maxH, Math.ceil(needed));
    }
    return Math.min(maxH, Math.ceil(dom.cornerMenuInner.scrollHeight) + 16);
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

    var mRect = dom.cornerMenuAnchor.getBoundingClientRect();
    var fullW = Math.round(mRect.width || metrics.shellW);
    dom.cornerMenuInner.style.width = "100%";
    dom.cornerMenuInner.style.height = "auto";
    dom.cornerMenuPanel.style.width = "100%";
    dom.cornerMenuPanel.style.height = measureCornerMenuHeight() + "px";

    dom.cornerMenuPanel.classList.remove("is-closing");
    void dom.cornerMenuPanel.offsetWidth;

    document.body.classList.add("is-menu-open");
    dom.cornerMenuScrim.classList.add("is-open");
    dom.cornerMenuPanel.classList.add("is-open");
    dom.cornerMenuPanel.setAttribute("aria-hidden", "false");
    dom.menuToggleBtn.setAttribute("aria-expanded", "true");
  }

  function closeMenu(fromScrim, immediate) {
    if (!state.menuOpen && !state.menuClosing) return;
    if (fromScrim === true && performance.now() - menuOpenedAt < 240) return;

    clearListTimers(menuCloseTimers);
    state.menuOpen = false;
    dom.menuToggleBtn.setAttribute("aria-expanded", "false");
    clearOverlayHashIfMatches("#menu");

    if (immediate) {
      state.menuClosing = false;
      document.body.classList.remove("is-menu-open");
      dom.cornerMenuScrim.classList.remove("is-open");
      dom.cornerMenuPanel.classList.remove("is-open", "is-closing");
      dom.cornerMenuPanel.setAttribute("aria-hidden", "true");
      return;
    }

    hapticClose();
    state.menuClosing = true;
    dom.cornerMenuPanel.classList.add("is-closing");
    dom.cornerMenuPanel.classList.remove("is-open");
    dom.cornerMenuScrim.classList.remove("is-open");
    dom.cornerMenuPanel.setAttribute("aria-hidden", "true");
    document.body.classList.remove("is-menu-open");

    menuCloseTimers.push(setTimeout(function () {
      dom.cornerMenuPanel.classList.remove("is-closing");
      state.menuClosing = false;
    }, 380));
  }

  function syncFarmaanScrollMetrics() {
    if (!dom.userMenuPanel || !dom.userMenuInner) return;
    var bodyH = dom.userMenuInner.offsetHeight || dom.userMenuInner.scrollHeight || 320;
    // 32px = 16px top overlap + 16px bottom overlap so rolls touch cleanly at exact center
    var halfTravel = Math.max(36, Math.round((bodyH - 32) * 0.5));
    dom.userMenuPanel.style.setProperty("--fm-half", halfTravel + "px");
  }

  function syncFarmaanKeyboardViewport() {
    if (!dom.userMenuAnchor) return;
    if (!state.userOpen || !window.visualViewport) {
      dom.userMenuAnchor.classList.remove("is-kb-open");
      dom.userMenuAnchor.style.height = "";
      dom.userMenuAnchor.style.bottom = "";
      return;
    }
    var vv = window.visualViewport;
    var kbOpen = (window.innerHeight - vv.height) > 120;
    dom.userMenuAnchor.classList.toggle("is-kb-open", kbOpen);
    if (kbOpen) {
      dom.userMenuAnchor.style.height = Math.max(260, Math.round(vv.height - 12)) + "px";
      dom.userMenuAnchor.style.bottom = "auto";
    } else {
      dom.userMenuAnchor.style.height = "";
      dom.userMenuAnchor.style.bottom = "";
    }
    syncFarmaanScrollMetrics();
  }

  function ensureUserScrollAssetsLoaded() {
    if (userScrollAssetsLoaded) return;
    userScrollAssetsLoaded = true;
    if (dom.userScrollTopImg) {
      dom.userScrollTopImg.addEventListener("load", syncFarmaanScrollMetrics, { once: true });
      dom.userScrollTopImg.src = "assets/images/scroll-top.webp?v=122";
    }
    if (dom.userScrollBotImg) {
      dom.userScrollBotImg.addEventListener("load", syncFarmaanScrollMetrics, { once: true });
      dom.userScrollBotImg.src = "assets/images/scroll-bot.webp?v=122";
    }
    if (dom.userMenuInner) {
      dom.userMenuInner.style.setProperty("--farmaan-mid-url", 'url("../assets/images/scroll-mid.webp?v=122")');
    }
    if (dom.userMenuPanel) dom.userMenuPanel.classList.add("is-scroll-loaded");
  }

  function openUserMenu() {
    if (loaderActive || state.userOpen) return;
    clearListTimers(userCloseTimers);
    closeCatPopup(); closeMenu(false, true); closeCartDrawer(false, true); closeInfoSheet();
    ensureUserScrollAssetsLoaded();

    state.userOpen = true;
    state.userClosing = false;
    userOpenedAt = performance.now();
    pushOverlayHistory("account", "#account");
    syncAccountUI();
    if (window.DT_AUTH && typeof window.DT_AUTH.onOpenUserDrawer === "function") {
      window.DT_AUTH.onOpenUserDrawer();
    }
    sfx("scrollUnroll");
    try { if (navigator.vibrate) navigator.vibrate(10); } catch (e) {}

    var fullW = Math.round(dom.userMenuAnchor.getBoundingClientRect().width || (metrics.shellW - 12));
    dom.userMenuInner.style.width = fullW + "px";
    dom.userMenuPanel.style.width = fullW + "px";
    dom.userMenuPanel.style.height = "";

    dom.userMenuPanel.classList.remove("is-closing", "is-open");
    syncFarmaanScrollMetrics();
    void dom.userMenuPanel.offsetWidth;

    document.body.classList.add("is-user-open");
    dom.userMenuScrim.classList.add("is-open");
    dom.userMenuPanel.setAttribute("aria-hidden", "false");
    dom.userToggleBtn.setAttribute("aria-expanded", "true");

    requestAnimationFrame(function () {
      if (!state.userOpen) return;
      syncFarmaanScrollMetrics();
      dom.userMenuPanel.classList.add("is-open");
      syncFarmaanKeyboardViewport();
    });
  }

  function closeUserMenu(fromScrim, immediate) {
    if (!state.userOpen && !state.userClosing) return;
    // v69: Never close Farmaan scroll from accidental backdrop tap
    if (fromScrim === true) return;
    if (window.DT_QUILL && typeof window.DT_QUILL.hide === "function") window.DT_QUILL.hide();

    clearListTimers(userCloseTimers);
    state.userOpen = false;
    dom.userToggleBtn.setAttribute("aria-expanded", "false");
    clearOverlayHashIfMatches("#account");
    if (dom.userMenuAnchor) {
      dom.userMenuAnchor.classList.remove("is-kb-open");
      dom.userMenuAnchor.style.height = "";
      dom.userMenuAnchor.style.bottom = "";
    }

    if (immediate) {
      state.userClosing = false;
      document.body.classList.remove("is-user-open");
      dom.userMenuScrim.classList.remove("is-open");
      dom.userMenuPanel.classList.remove("is-open", "is-closing");
      dom.userMenuPanel.setAttribute("aria-hidden", "true");
      return;
    }

    hapticClose();
    syncFarmaanScrollMetrics();
    state.userClosing = true;
    dom.userMenuPanel.classList.add("is-closing");
    dom.userMenuPanel.classList.remove("is-open");
    dom.userMenuScrim.classList.remove("is-open");
    dom.userMenuPanel.setAttribute("aria-hidden", "true");
    document.body.classList.remove("is-user-open");

    var isMemberSheet = dom.userMenuPanel && dom.userMenuPanel.classList.contains("is-member-app");
    userCloseTimers.push(setTimeout(function () {
      dom.userMenuPanel.classList.remove("is-closing");
      state.userClosing = false;
    }, isMemberSheet ? 380 : 660));
  }

  /* ==================== 7. FULL-SCREEN NATURE SHOWCASE CART + SMART COLLAPSE CHECKOUT (v62) ==================== */
  function ensureCartNatureBgLoaded() {
    // V94: Cart uses unified frosted smoky-glass backdrop (matches User Login drawer); leaf image retired!
    cartNatureBgLoaded = true;
  }

  function setChkBillDrawerOpen() {
    state.chkBillOpen = true;
  }

  function setCartStep(step) {
    var prevStep = state.cartStep;
    clearTimeout(cartCheckoutExitTimer);
    state.cartStep = step;
    var isBag = step === "bag";
    var isChk = step === "checkout";
    var isSuc = step === "success";
    var keepNatureStage = isBag || isChk;

    if (dom.cartDrawerPanel) {
      dom.cartDrawerPanel.classList.toggle("is-nature-bag", keepNatureStage);
      dom.cartDrawerPanel.classList.toggle("is-checkout-open", isChk);
      dom.cartDrawerPanel.classList.toggle("is-checkout-mode", isSuc);
    }

    dom.cartScrollBody.hidden = isSuc;
    if (dom.cartNatureStage) dom.cartNatureStage.hidden = !keepNatureStage;
    if (dom.cartChkCompactWrap) dom.cartChkCompactWrap.hidden = true;
    if (dom.cartBagExtras) dom.cartBagExtras.hidden = !(keepNatureStage && state.cart.length);
    dom.cartSuccessBody.hidden = !isSuc;
    dom.cartFooter.hidden = isSuc || !state.cart.length;
    dom.cartBackToBagBtn.hidden = true;

    if (dom.cartBagSummary) dom.cartBagSummary.hidden = true;
    if (dom.cartChkSummary) dom.cartChkSummary.hidden = false;
    setChkBillDrawerOpen(false);
    if (dom.cartBagBtns) dom.cartBagBtns.hidden = !isBag;
    if (dom.cartChkBtns) dom.cartChkBtns.hidden = !isChk;
    if (dom.chkErrorMsg && !isChk) dom.chkErrorMsg.hidden = true;

    if (isBag) {
      state.cartChkItemsExpanded = false;
      if (dom.cartItemsList) dom.cartItemsList.hidden = true;
      dom.cartDrawerKicker.textContent = t("cartKicker");
      ensureCartNatureBgLoaded();

      if (prevStep === "checkout" && dom.cartCheckoutBody && !dom.cartCheckoutBody.hidden) {
        dom.cartCheckoutBody.classList.remove("is-slide-in");
        dom.cartCheckoutBody.classList.add("is-slide-out");
        if (dom.chkFooterBillWrap && !dom.chkFooterBillWrap.hidden) {
          dom.chkFooterBillWrap.classList.remove("is-slide-in");
          dom.chkFooterBillWrap.classList.add("is-slide-out");
        }
        cartCheckoutExitTimer = setTimeout(function () {
          if (state.cartStep === "bag") {
            if (dom.cartCheckoutBody) {
              dom.cartCheckoutBody.hidden = true;
              dom.cartCheckoutBody.classList.remove("is-slide-out");
            }
            if (dom.chkFooterBillWrap) {
              dom.chkFooterBillWrap.hidden = true;
              dom.chkFooterBillWrap.classList.remove("is-slide-out");
            }
          }
        }, 260);
      } else {
        if (dom.cartCheckoutBody) {
          dom.cartCheckoutBody.hidden = true;
          dom.cartCheckoutBody.classList.remove("is-slide-in", "is-slide-out");
        }
        if (dom.chkFooterBillWrap) {
          dom.chkFooterBillWrap.hidden = true;
          dom.chkFooterBillWrap.classList.remove("is-slide-in", "is-slide-out");
        }
      }

      renderCartDrawer();
      dom.cartScrollBody.scrollTop = 0;
    } else if (isChk) {
      state.cartChkItemsExpanded = false;
      if (prevStep !== "checkout") state.cartUpsellOpen = false;
      renderCartUpsell();
      syncCartUpsellUI();
      if (dom.cartItemsList) dom.cartItemsList.hidden = true;
      dom.cartDrawerKicker.textContent = "PLACE ORDER";
      ensureCartNatureBgLoaded();

      var animateHoriz = Boolean(state.cartOpen && prevStep === "bag" && dom.cartDrawerPanel && dom.cartDrawerPanel.classList.contains("is-open"));
      if (dom.cartCheckoutBody) {
        dom.cartCheckoutBody.hidden = false;
        dom.cartCheckoutBody.classList.remove("is-slide-out", "is-slide-in");
      }
      if (dom.chkFooterBillWrap) {
        dom.chkFooterBillWrap.hidden = false;
        dom.chkFooterBillWrap.classList.remove("is-slide-out", "is-slide-in");
      }
      if (dom.cartChkBtns) dom.cartChkBtns.hidden = false;
      if (dom.cartBagBtns) dom.cartBagBtns.hidden = true;
      if (animateHoriz) {
        if (dom.cartCheckoutBody) void dom.cartCheckoutBody.offsetWidth;
        if (dom.chkFooterBillWrap) void dom.chkFooterBillWrap.offsetWidth;
        if (dom.cartCheckoutBody) dom.cartCheckoutBody.classList.add("is-slide-in");
        if (dom.chkFooterBillWrap) dom.chkFooterBillWrap.classList.add("is-slide-in");
      }

      renderCartDrawer();
      prefillCheckoutForm();
      updateCheckoutTotals();
      dom.cartScrollBody.scrollTop = 0;
    } else if (isSuc) {
      if (dom.cartCheckoutBody) {
        dom.cartCheckoutBody.hidden = true;
        dom.cartCheckoutBody.classList.remove("is-slide-in", "is-slide-out");
      }
      if (dom.chkFooterBillWrap) {
        dom.chkFooterBillWrap.hidden = true;
        dom.chkFooterBillWrap.classList.remove("is-slide-in", "is-slide-out");
      }
      dom.cartDrawerKicker.textContent = t("confirmedKicker");
      if (dom.cartHeaderMeta) dom.cartHeaderMeta.textContent = "THANK YOU";
      dom.cartSuccessBody.scrollTop = 0;
    }
  }

  function openCartDrawer(silentHaptic) {
    if (loaderActive || state.cartOpen) return;
    clearActiveBlooms();
    clearListTimers(cartCloseTimers);
    closeCatPopup(); closeMenu(false, true); closeUserMenu(false, true); closeInfoSheet();

    if (state.pdpOpen && pdpMedia.status === "playing") pausePdpMediaToFrontImage(false);

    state.cartOpen = true;
    state.cartClosing = false;
    cartOpenedAt = performance.now();
    pushOverlayHistory("cart", "#cart");
    state.cartUpsellOpen = false;
    ensureCartNatureBgLoaded();
    if (silentHaptic !== true) {
      try { if (navigator.vibrate) navigator.vibrate(8); } catch (e) {}
    }

    var aRect = dom.cartDrawerAnchor.getBoundingClientRect();
    var fullW = Math.round(aRect.width || metrics.shellW);
    var fullH = Math.round(Math.max(360, aRect.height || (metrics.vh - 60)));
    dom.cartDrawerInner.style.width = fullW + "px";
    dom.cartDrawerInner.style.height = fullH + "px";
    dom.cartDrawerPanel.style.width = fullW + "px";
    dom.cartDrawerPanel.style.height = fullH + "px";

    setCartStep(state.cart.length ? "checkout" : "bag");

    dom.cartDrawerPanel.classList.remove("is-closing");
    void dom.cartDrawerPanel.offsetWidth;

    document.body.classList.add("is-cart-open");
    dom.cartScrim.classList.add("is-open");
    dom.cartDrawerPanel.classList.add("is-open");
    dom.cartDrawerPanel.setAttribute("aria-hidden", "false");
    dom.cartToggleBtn.setAttribute("aria-expanded", "true");
    if (dom.pdpCartBtn) dom.pdpCartBtn.setAttribute("aria-expanded", "true");

    // Bulletproof post-open repaint for PDP -> Add to Bag -> Cart transition
    requestAnimationFrame(function () {
      if (!state.cartOpen) return;
      if (state.cart.length && state.cartStep === "checkout") {
        if (dom.cartFooter) dom.cartFooter.hidden = false;
        if (dom.chkFooterBillWrap) dom.chkFooterBillWrap.hidden = false;
        if (dom.cartChkBtns) dom.cartChkBtns.hidden = false;
        if (dom.cartCheckoutBody) dom.cartCheckoutBody.hidden = false;
        updateCheckoutTotals();
      }
      if (dom.cartDrawerPanel) dom.cartDrawerPanel.classList.toggle("is-cart-empty", !state.cart.length);
    });
  }

  function closeCartDrawer(fromScrim, immediate) {
    clearTimeout(cartFlyOpenTimer);
    if (!state.cartOpen && !state.cartClosing) return;
    if (fromScrim === true && performance.now() - cartOpenedAt < 240) return;

    clearListTimers(cartCloseTimers);
    state.cartOpen = false;
    dom.cartToggleBtn.setAttribute("aria-expanded", "false");
    clearOverlayHashIfMatches("#cart");

    if (immediate) {
      state.cartClosing = false;
      document.body.classList.remove("is-cart-open");
      dom.cartScrim.classList.remove("is-open");
      dom.cartDrawerPanel.classList.remove("is-open", "is-closing");
      dom.cartDrawerPanel.setAttribute("aria-hidden", "true");
      return;
    }

    hapticClose();
    state.cartClosing = true;
    dom.cartDrawerPanel.classList.add("is-closing");
    dom.cartDrawerPanel.classList.remove("is-open");
    dom.cartScrim.classList.remove("is-open");
    dom.cartDrawerPanel.setAttribute("aria-hidden", "true");
    document.body.classList.remove("is-cart-open");

    cartCloseTimers.push(setTimeout(function () {
      dom.cartDrawerPanel.classList.remove("is-closing");
      state.cartClosing = false;
    }, 350));
  }

  function getCartSubtotal() {
    return state.cart.reduce(function (s, c) { return s + (Number(c.price) || 0) * (Number(c.qty) || 0); }, 0);
  }

  function calcCheckoutPricing() {
    var sub = getCartSubtotal();
    var couponDisc = 0;
    var cp = STORE_SETTINGS.show_coupon_on_checkout ? state.appliedCoupon : null;
    if (cp && sub >= (cp.minOrder || 0)) {
      if (cp.type === "percent") {
        couponDisc = Math.round((sub * cp.value) / 100);
        if (cp.maxDiscount > 0) couponDisc = Math.min(couponDisc, cp.maxDiscount);
      } else {
        couponDisc = Math.min(sub, cp.value);
      }
    }
    var onlineDisc = (state.paymentMode === "UPI" && STORE_SETTINGS.online_discount > 0)
      ? Math.min(Math.max(0, sub - couponDisc), STORE_SETTINGS.online_discount)
      : 0;
    var net = Math.max(0, sub - couponDisc - onlineDisc);
    var ship = net >= STORE_SETTINGS.free_shipping_min ? 0 : STORE_SETTINGS.shipping_fee;
    if (state.paymentMode === "COD") ship += STORE_SETTINGS.cod_fee;
    return {
      subtotal: sub,
      couponDiscount: couponDisc,
      onlineDiscount: onlineDisc,
      discount: couponDisc + onlineDisc,
      shipping: ship,
      total: net + ship
    };
  }

  function estimateIndoreDeliveryEta(pin) {
    if (!pin || pin.length !== 6) return "";
    var p2 = Number(pin.slice(0, 2));
    if (pin.slice(0, 3) === "452") return "Indore local delivery: 1–2 days";
    if (p2 >= 45 && p2 <= 48) return "MP dispatch from Indore: 2–3 days";
    if ((p2 >= 40 && p2 <= 44) || (p2 >= 30 && p2 <= 39) || (p2 >= 11 && p2 <= 28)) return "Estimated delivery from Indore: 3–4 days";
    return "Estimated delivery from Indore: 4–6 days";
  }

  function syncPincodeCodState() {
    var pin = (dom.chkPincode && dom.chkPincode.value || "").replace(/\D/g, "");
    var etaEl = $("chkPincodeEta");
    if (etaEl) {
      var etaTxt = estimateIndoreDeliveryEta(pin);
      etaEl.hidden = !etaTxt;
      if (etaTxt) etaEl.textContent = "🚚 " + etaTxt;
    }
    if (pin.length === 6 && typeof window.__dtAutoLookupPincode === "function") {
      window.__dtAutoLookupPincode(pin, dom.chkCity, dom.chkState);
    }
    var codBlockedHere = !STORE_SETTINGS.cod_enabled && pin.length === 6;
    var codRadio = dom.payCardCod ? dom.payCardCod.querySelector('input[type="radio"]') : null;
    var upiRadio = dom.payCardUpi ? dom.payCardUpi.querySelector('input[type="radio"]') : null;

    if (dom.payCardCod) dom.payCardCod.classList.toggle("is-cod-unavail", codBlockedHere);
    if (codRadio) codRadio.disabled = codBlockedHere;

    if (codBlockedHere) {
      state.paymentMode = "UPI";
      if (upiRadio) upiRadio.checked = true;
      if (codRadio) codRadio.checked = false;
      if (dom.payCodHint) {
        var saveShort = STORE_SETTINGS.online_discount > 0
          ? (" · Save " + fmtPrice(STORE_SETTINGS.online_discount) + " on UPI")
          : " · Use UPI / Online";
        dom.payCodHint.textContent = "Not serviceable on " + pin + saveShort;
      }
      if (dom.payCodNotice) {
        dom.payCodNotice.hidden = true;
        dom.payCodNotice.innerHTML = "";
      }
    } else {
      if (dom.payCodHint) {
        dom.payCodHint.textContent = STORE_SETTINGS.cod_fee > 0
          ? ("+" + fmtPrice(STORE_SETTINGS.cod_fee) + " COD extra")
          : "Pay on delivery";
      }
      if (dom.payCodNotice) dom.payCodNotice.hidden = true;
    }

    // Online payment savings badge & hint
    if (dom.payUpiBadge) {
      dom.payUpiBadge.hidden = STORE_SETTINGS.online_discount <= 0;
      dom.payUpiBadge.textContent = "Save " + fmtPrice(STORE_SETTINGS.online_discount);
    }
    if (dom.payUpiHint) {
      dom.payUpiHint.textContent = "Instant · ₹0 Extra";
    }
    updateCheckoutTotals();
  }

  function prefillCheckoutForm() {
    var isAuthed = Boolean(window.DT_AUTH && typeof window.DT_AUTH.isLoggedIn === "function" && window.DT_AUTH.isLoggedIn());
    if (isAuthed) {
      dom.chkName.value = state.profile.name || "";
      dom.chkPhone.value = state.profile.phone || "";
      dom.chkEmail.value = state.profile.email || "";
      dom.chkAddress.value = state.profile.address || "";
      dom.chkCity.value = titleCaseText(state.profile.city || "");
      dom.chkState.value = titleCaseText(state.profile.state || "");
      dom.chkPincode.value = state.profile.pincode || "";
    } else {
      // Privacy-Safe Guest Checkout: NEVER auto-fill previous user details when logged out!
      dom.chkName.value = "";
      dom.chkPhone.value = "";
      dom.chkEmail.value = "";
      dom.chkAddress.value = "";
      dom.chkCity.value = "";
      dom.chkState.value = "";
      dom.chkPincode.value = "";
      var uBar = $("chkUnlockBar");
      if (uBar) uBar.hidden = true;
    }
    dom.chkErrorMsg.hidden = true;
    clearAllCheckoutFieldErrors();

    // v69: Email & State are always open by default (no hidden toggle)

    // Admin-controlled Coupon visibility (always starts collapsed as plain text!)
    if (dom.chkCouponSection) {
      dom.chkCouponSection.hidden = !STORE_SETTINGS.show_coupon_on_checkout;
    }
    if (!STORE_SETTINGS.show_coupon_on_checkout) {
      state.appliedCoupon = null;
    }
    if (dom.chkCouponExpand) dom.chkCouponExpand.hidden = !state.appliedCoupon;
    if (dom.chkCouponToggleBtn) {
      dom.chkCouponToggleBtn.setAttribute("aria-expanded", String(Boolean(state.appliedCoupon)));
    }
    if (dom.chkCouponToggleTxt) {
      dom.chkCouponToggleTxt.textContent = state.appliedCoupon
        ? ("Coupon applied: " + state.appliedCoupon.code)
        : t("haveCoupon");
    }

    if (window.DT_AUTH && typeof window.DT_AUTH.onCheckoutOpen === "function") {
      window.DT_AUTH.onCheckoutOpen();
    }
    syncPincodeCodState();
  }

  function updateCheckoutTotals() {
    var pr = calcCheckoutPricing();
    dom.chkSubVal.textContent = fmtPrice(pr.subtotal);
    if (dom.chkOnlineDiscRow) {
      dom.chkOnlineDiscRow.hidden = pr.onlineDiscount <= 0;
      dom.chkOnlineDiscVal.textContent = "-" + fmtPrice(pr.onlineDiscount);
    }
    dom.chkDiscRow.hidden = pr.couponDiscount <= 0;
    dom.chkDiscVal.textContent = "-" + fmtPrice(pr.couponDiscount);
    if (dom.chkShipLabel) {
      dom.chkShipLabel.textContent = (state.paymentMode === "COD" && STORE_SETTINGS.cod_fee > 0)
        ? "Ship + COD"
        : "Shipping";
    }
    dom.chkShipVal.textContent = pr.shipping <= 0 ? "FREE" : fmtPrice(pr.shipping);
    dom.chkTotalVal.textContent = fmtPrice(pr.total);
    if (dom.chkPlaceTotalVal) dom.chkPlaceTotalVal.textContent = fmtPrice(pr.total);
    if (dom.chkStripTotalVal) dom.chkStripTotalVal.textContent = fmtPrice(pr.total);
    if (dom.chkStripSaveBadge) {
      if (pr.discount > 0) {
        dom.chkStripSaveBadge.textContent = "Saved " + fmtPrice(pr.discount);
        dom.chkStripSaveBadge.hidden = false;
      } else if (pr.shipping <= 0) {
        dom.chkStripSaveBadge.textContent = "FREE Ship";
        dom.chkStripSaveBadge.hidden = false;
      } else {
        dom.chkStripSaveBadge.hidden = true;
      }
    }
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
      sfx("errorSoft");
    } else if (sub < (found.minOrder || 0)) {
      state.appliedCoupon = null;
      dom.chkCouponMsg.className = "chk-hint-msg is-err";
      dom.chkCouponMsg.textContent = "Minimum order " + fmtPrice(found.minOrder) + " required for " + code + ".";
    } else {
      state.appliedCoupon = found;
      dom.chkCouponMsg.className = "chk-hint-msg";
      dom.chkCouponMsg.textContent = "Coupon " + found.code + " applied!";
      sfx("rewardChime");
      burstBotanicalSparks(dom.chkApplyCouponBtn, 8);
      if (dom.chkCouponToggleTxt) dom.chkCouponToggleTxt.textContent = "Coupon applied: " + found.code;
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

    var firstName = String(orderRecord.name || "Patron").trim().split(/\s+/)[0] || "Patron";
    var greetTitle = $("successGreetingTitle");
    var greetSub = $("successGreetingSub");
    if (greetTitle) greetTitle.textContent = "Dhanyavaad, " + firstName + " ji!";
    if (greetSub) greetSub.textContent = "Aapka fresh Ayurvedic ritual ab tayyar ho raha hai.";

    dom.successOrderIdLine.innerHTML =
      '<span>ORDER ID · ' + esc(orderRecord.id) + '</span>' +
      '<span class="suc-copy-tag">COPY</span>';
    dom.successOrderIdLine.onclick = function () {
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(orderRecord.id);
        }
      } catch (e) {}
      try { if (navigator.vibrate) navigator.vibrate(10); } catch (e) {}
      showToast("Order ID " + orderRecord.id + " copied!");
    };

    var etaText = estimateIndoreDeliveryEta(String(orderRecord.pincode || "")) || "Estimated delivery: 2–5 days";
    var snapItems = Array.isArray(orderRecord.items) ? orderRecord.items : [];
    var itemsMiniHtml = snapItems.length
      ? '<div class="suc-ticket-items">' + snapItems.slice(0, 4).map(function (it) {
          var imgTag = it.image ? '<img src="' + esc(it.image) + '" alt="" class="suc-item-thumb" />' : '';
          return '<div class="suc-item-chip">' + imgTag +
            '<div class="suc-item-meta"><strong>' + esc(it.name) + '</strong>' +
            '<small>' + esc(it.size ? (it.size + " · ") : "") + 'QTY ' + esc(it.qty) + '</small></div></div>';
        }).join("") + (snapItems.length > 4 ? '<div class="suc-item-more">+' + (snapItems.length - 4) + ' more</div>' : '') + '</div>'
      : (orderRecord.itemsText ? '<div class="suc-ticket-items-txt">' + esc(orderRecord.itemsText) + '</div>' : '');

    dom.successSummaryBox.innerHTML =
      '<div class="suc-ticket-top">' +
        '<div class="suc-tracker" aria-label="Order progress">' +
          '<div class="suc-trk-step is-done"><span class="suc-trk-dot">✓</span><small>PLACED</small></div>' +
          '<span class="suc-trk-line is-active"></span>' +
          '<div class="suc-trk-step is-next"><span class="suc-trk-dot"></span><small>PACKING</small></div>' +
          '<span class="suc-trk-line"></span>' +
          '<div class="suc-trk-step"><span class="suc-trk-dot"></span><small>DISPATCH</small></div>' +
          '<span class="suc-trk-line"></span>' +
          '<div class="suc-trk-step"><span class="suc-trk-dot"></span><small>AT DOOR</small></div>' +
        '</div>' +
        itemsMiniHtml +
      '</div>' +
      '<div class="suc-ticket-perf" aria-hidden="true"><span></span></div>' +
      '<div class="suc-ticket-bot">' +
        '<div class="suc-kv-row"><span class="suc-k">DELIVERING TO</span><strong class="suc-v">' + esc(orderRecord.name) + ' · +91 ' + esc(orderRecord.phone) + '</strong></div>' +
        '<div class="suc-addr-line">' + esc(orderRecord.address) + ', ' + esc(orderRecord.city) + ' — ' + esc(orderRecord.pincode) + '</div>' +
        '<div class="suc-eta-pill">🌿 ' + esc(etaText) + '</div>' +
        '<div class="suc-pay-strip">' +
          '<div><span class="suc-k">PAYMENT</span><strong class="suc-v-mono">' + esc(orderRecord.paymentMode) + '</strong></div>' +
          '<div style="text-align:right;"><span class="suc-k">TOTAL PAID</span><strong class="suc-v-total">' + esc(fmtPrice(orderRecord.total)) + '</strong></div>' +
        '</div>' +
        '<div class="suc-trust-note">Apna <strong>PDF Invoice aur Live Tracking</strong> WhatsApp par turant paane ke liye neeche tap karein.</div>' +
      '</div>';

    checkoutSubmitting = false;
    if (orderRecord && orderRecord.phone) {
      fetch("/api/abandoned", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "recovered", phone: orderRecord.phone })
      }).catch(function () {});
    }
    setCartStep("success");
    var mudraEl = $("mudraSealWrap");
    if (mudraEl) {
      mudraEl.classList.remove("is-stamping");
      void mudraEl.offsetWidth;
      mudraEl.classList.add("is-stamping");
      setTimeout(function () { burstBotanicalSparks(mudraEl, 12); }, 145);
    }
    sfx("orderSeal");
    try { if (navigator.vibrate) navigator.vibrate([28, 40, 14]); } catch (e) {}
    if (window.DT_AUTH && typeof window.DT_AUTH.onOrderPlaced === "function") {
      window.DT_AUTH.onOrderPlaced(orderRecord);
    }
    syncAccountUI();
  }

  function clearSingleCheckoutFieldError(inputId) {
    var wrap = document.querySelector('.chk-field-wrap[data-wrap-for="' + inputId + '"]');
    var errEl = document.querySelector('.chk-field-err[data-err-for="' + inputId + '"]');
    var inp = $(inputId);
    if (wrap) wrap.classList.remove("is-field-err", "is-shake");
    if (errEl) { errEl.textContent = ""; errEl.hidden = true; }
    if (inp) inp.removeAttribute("aria-invalid");
  }

  function clearAllCheckoutFieldErrors() {
    ["chkName", "chkPhone", "chkPincode", "chkCity", "chkAddress"].forEach(clearSingleCheckoutFieldError);
  }

  function setCheckoutFieldError(inputId, msg) {
    var wrap = document.querySelector('.chk-field-wrap[data-wrap-for="' + inputId + '"]');
    var errEl = document.querySelector('.chk-field-err[data-err-for="' + inputId + '"]');
    var inp = $(inputId);
    if (wrap) {
      wrap.classList.remove("is-shake");
      wrap.classList.add("is-field-err");
      void wrap.offsetWidth;
      wrap.classList.add("is-shake");
    }
    if (errEl) {
      errEl.textContent = msg;
      errEl.hidden = false;
    }
    if (inp) inp.setAttribute("aria-invalid", "true");
  }

  var checkoutSubmitting = false;
  function handleCheckoutSubmit(ev) {
    if (ev && typeof ev.preventDefault === "function") ev.preventDefault();
    if (checkoutSubmitting || (dom.chkPlaceOrderBtn && dom.chkPlaceOrderBtn.disabled)) return;
    dom.chkErrorMsg.hidden = true;
    clearAllCheckoutFieldErrors();

    var name = (dom.chkName.value || "").trim();
    var phone = (dom.chkPhone.value || "").replace(/\D/g, "").slice(-10);
    var email = (dom.chkEmail.value || "").trim();
    var address = (dom.chkAddress.value || "").trim();
    var city = (dom.chkCity.value || "").trim();
    var stateName = (dom.chkState.value || "").trim();
    var pincode = (dom.chkPincode.value || "").replace(/\D/g, "");

    var missing = [];
    if (!name) missing.push({ id: "chkName", msg: "Enter full name" });
    if (phone.length !== 10) missing.push({ id: "chkPhone", msg: "Enter 10-digit mobile" });
    if (pincode.length !== 6) missing.push({ id: "chkPincode", msg: "Enter 6-digit pincode" });
    if (!city) missing.push({ id: "chkCity", msg: "Enter city" });
    if (!address) missing.push({ id: "chkAddress", msg: "Enter house, street & landmark" });

    if (missing.length) {
      // Ensure manual address fields are visible if any address field is missing
      var hasAddrMissing = missing.some(function (m) {
        return m.id === "chkPincode" || m.id === "chkCity" || m.id === "chkAddress";
      });
      var manualWrap = $("chkManualAddrWrap");
      var savedWrap = $("chkSavedAddrWrap");
      if (hasAddrMissing && manualWrap && manualWrap.hidden) {
        manualWrap.hidden = false;
        if (savedWrap) savedWrap.hidden = true;
      }

      missing.forEach(function (m) { setCheckoutFieldError(m.id, m.msg); });
      sfx("errorSoft");
      try { if (navigator.vibrate) navigator.vibrate([12, 30, 12]); } catch (e) {}

      var firstId = missing[0].id;
      var firstWrap = document.querySelector('.chk-field-wrap[data-wrap-for="' + firstId + '"]');
      var firstInp = $(firstId);
      if (firstWrap && dom.cartScrollBody) {
        var wrapRect = firstWrap.getBoundingClientRect();
        var scRect = dom.cartScrollBody.getBoundingClientRect();
        var targetTop = dom.cartScrollBody.scrollTop + (wrapRect.top - scRect.top) - 24;
        dom.cartScrollBody.scrollTo({ top: Math.max(0, targetTop), behavior: "smooth" });
      }
      if (firstInp) {
        setTimeout(function () { try { firstInp.focus({ preventScroll: true }); } catch (e) { firstInp.focus(); } }, 220);
      }
      return;
    }

    if (!STORE_SETTINGS.cod_enabled && state.paymentMode === "COD") {
      syncPincodeCodState();
      dom.chkErrorMsg.textContent = "Pincode " + pincode + " par COD temporarily unavailable hai. UPI / Online se order place karein.";
      dom.chkErrorMsg.hidden = false;
      return;
    }

    city = titleCaseText(city);
    stateName = titleCaseText(stateName);
    var isAuthedNow = Boolean(window.DT_AUTH && typeof window.DT_AUTH.isLoggedIn === "function" && window.DT_AUTH.isLoggedIn());
    if (isAuthedNow) {
      state.profile = { name: name, phone: phone, email: email, address: address, city: city, state: stateName, pincode: pincode };
      saveProfile();
    }

    var payload = {
      customer_name: name,
      customer_phone: phone,
      customer_email: email,
      address_line: address,
      city: city,
      state: stateName,
      pincode: pincode,
      payment_mode: state.paymentMode,
      coupon_code: (STORE_SETTINGS.show_coupon_on_checkout && state.appliedCoupon) ? state.appliedCoupon.code : "",
      idempotency_key: "dt_" + phone + "_" + Math.floor(Date.now() / 15000),
      items: state.cart.map(function (c) {
        return { product_id: c.id, variant_label: c.size, qty: c.qty };
      })
    };

    checkoutSubmitting = true;
    dom.chkPlaceOrderBtn.disabled = true;
    if (dom.chkPlaceOrderTxt) dom.chkPlaceOrderTxt.textContent = t("placingOrder");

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
        var itemsSnap = state.cart.map(function (c) {
          return { name: c.name, size: c.size || "", qty: c.qty || 1, image: c.image || "", price: c.price || 0 };
        });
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
          items: itemsSnap,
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
        checkoutSubmitting = false;
        dom.chkPlaceOrderBtn.disabled = false;
        if (dom.chkPlaceOrderTxt) dom.chkPlaceOrderTxt.textContent = t("placeOrder");
      });
  }

  /* ==================== ACCOUNT, CART ITEMS, UPSELL & LIVE TRACKING ==================== */
  function syncAccountUI() {
    if (window.DT_AUTH && typeof window.DT_AUTH.renderAccountDrawer === "function") {
      window.DT_AUTH.renderAccountDrawer();
      return;
    }
    if (state.profile.phone && dom.accountNameLabel) {
      dom.accountNameLabel.textContent = state.profile.name || ("+91 " + state.profile.phone);
    }
  }

  function addToCart(prod, customSize, customPrice, qtyToAdd, opts) {
    if (!prod || isProductOutOfStock(prod)) {
      sfx("errorSoft");
      showToast(t("outOfStock"));
      return;
    }
    var size = customSize || prod.sizeLabel || "";
    var price = customPrice || prod.price;
    var qty = qtyToAdd || 1;
    var key = prod.id + "::" + size;

    var itemMrp = prod.mrp || price;
    if (prod.variants && prod.variants.length && size) {
      var mv = prod.variants.find(function (v) { return v.label === size; });
      if (mv && mv.mrp) itemMrp = mv.mrp;
    }
    var existingIdx = state.cart.findIndex(function (c) { return c.key === key; });
    if (existingIdx !== -1) {
      state.cart[existingIdx].qty = Math.min(20, state.cart[existingIdx].qty + qty);
      state.cart[existingIdx].mrp = itemMrp;
      state.cartActiveIdx = existingIdx;
    } else {
      state.cart.push({ key: key, id: prod.id, name: prod.name, size: size, price: price, mrp: itemMrp, image: prod.image, qty: qty });
      state.cartActiveIdx = state.cart.length - 1;
    }
    state.lastAddedCartKey = key;
    // Hold Grid ribbon steady so active product & emerald ADD ✓ tick never drift away mid-click!
    velocity = 0;
    pauseUntil = performance.now() + TIMING.idleResumeMs;
    try { localStorage.setItem("dt_cart", JSON.stringify(state.cart)); } catch (e) {}
    // Strictly ONE crisp single haptic pulse for the entire Add-to-Bag journey!
    try { if (navigator.vibrate) navigator.vibrate(18); } catch (e) {}

    var autoOpen = !(opts && opts.openDrawer === false);
    var srcEl = (opts && opts.sourceEl) || null;
    clearTimeout(cartFlyOpenTimer);
    if (srcEl) flashAddButtonTick(srcEl);

    if (state.cartOpen) {
      renderCartDrawer();
      animateFlyToCart(prod, srcEl, null);
    } else {
      animateFlyToCart(prod, srcEl, function () {
        if (autoOpen && !state.cartOpen) {
          cartFlyOpenTimer = setTimeout(function () {
            if (!state.cartOpen) openCartDrawer(true);
          }, 600);
        }
      });
    }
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
      if (state.cartStep === "success") {
        dom.cartHeaderMeta.textContent = "THANK YOU";
      } else {
        dom.cartHeaderMeta.textContent = total + (total === 1 ? " ITEM" : " ITEMS");
      }
    }
  }

  function syncCartUpsellUI() {
    if (dom.cartThumbsUpsellBar) {
      dom.cartThumbsUpsellBar.classList.toggle("is-upsell-open", state.cartUpsellOpen);
    }
    if (dom.cartUpsellToggleBtn) {
      dom.cartUpsellToggleBtn.setAttribute("aria-expanded", String(state.cartUpsellOpen));
      dom.cartUpsellToggleBtn.classList.toggle("is-open", state.cartUpsellOpen);
    }
    if (dom.cartUpsellBlock) {
      dom.cartUpsellBlock.hidden = !state.cartUpsellOpen;
    }
  }

  function renderCartUpsell() {
    var inCartIds = {};
    state.cart.forEach(function (c) { inCartIds[c.id] = true; });
    var picks = PRODUCTS.filter(function (p) { return !inCartIds[p.id] && p.featured && !isProductOutOfStock(p); }).slice(0, 4);
    if (!picks.length || !state.cart.length) {
      state.cartUpsellOpen = false;
      if (dom.cartUpsellToggleRow) dom.cartUpsellToggleRow.hidden = true;
      if (dom.cartUpsellBlock) dom.cartUpsellBlock.hidden = true;
      return;
    }
    if (dom.cartUpsellToggleRow) dom.cartUpsellToggleRow.hidden = false;
    if (dom.cartUpsellCount) dom.cartUpsellCount.textContent = String(picks.length);
    dom.cartUpsellStrip.innerHTML = "";
    picks.forEach(function (p) {
      var card = document.createElement("div");
      card.className = "upsell-mini-card";
      card.innerHTML =
        '<img src="' + esc(p.image) + '" alt="" loading="eager" />' +
        '<div class="upsell-mini-info"><strong>' + esc(p.name) + '</strong><small>' + esc(fmtPrice(p.price)) + '</small></div>' +
        '<button type="button" class="related-add-mini" aria-label="Add ' + esc(p.name) + '">+</button>';
      card.addEventListener("click", function (ev) {
        if (ev.target && ev.target.closest && ev.target.closest(".related-add-mini")) return;
        sfx("paperOpen");
        closeCartDrawer(false, true);
        setTimeout(function () {
          openProductPage(p, null, state.view);
        }, 120);
      });
      card.querySelector(".related-add-mini").addEventListener("click", function (ev) {
        ev.stopPropagation();
        addToCart(p, null, null, 1, { openDrawer: false, sourceEl: ev.currentTarget });
        if (state.cartOpen && state.cartStep === "checkout") {
          renderCartUpsell();
          updateCheckoutTotals();
        }
      });
      dom.cartUpsellStrip.appendChild(card);
    });
    dom.cartUpsellStrip.scrollLeft = 0;
    syncCartUpsellUI();
  }

  function resolveCartItemMrp(item) {
    if (!item) return 0;
    if (item.mrp && Number(item.mrp) > Number(item.price || 0)) return Number(item.mrp);
    var prod = PRODUCTS.find(function (p) { return p.id === item.id; });
    if (!prod) return Number(item.price) || 0;
    if (prod.variants && prod.variants.length && item.size) {
      var v = prod.variants.find(function (vr) { return vr.label === item.size; });
      if (v && v.mrp) return Number(v.mrp);
    }
    return Number(prod.mrp) || Number(item.price) || 0;
  }

  function resolveCartItemCategory(item) {
    if (!item) return "APOTHECARY";
    var prod = PRODUCTS.find(function (p) { return p.id === item.id; });
    if (prod && prod.category) return catLabel(prod.category);
    return "PURE HERBAL";
  }

  function resolveCartItemHighlights(item) {
    var prod = item ? PRODUCTS.find(function (p) { return p.id === item.id; }) : null;
    var pts = [];
    if (prod && Array.isArray(prod.herbs) && prod.herbs.length) {
      pts.push(prod.herbs.slice(0, 3).join(" · "));
    }
    pts.push("100% Natural · Zero Preservatives");
    if (prod && prod.category === "health") {
      pts.push("Small-batch dark granular churna");
    } else if (prod && prod.sizeLabel) {
      pts.push("Small-batch Ayurvedic formulation");
    } else {
      pts.push("Handcrafted in small Indian batches");
    }
    return pts.slice(0, 3);
  }

  function syncCartStageMeta(idx) {
    if (!state.cart.length) return;
    var safeIdx = Math.max(0, Math.min(state.cart.length - 1, idx));
    state.cartActiveIdx = safeIdx;

    if (dom.cartStageCurNum) dom.cartStageCurNum.textContent = String(safeIdx + 1);
    if (dom.cartStageTotNum) dom.cartStageTotNum.textContent = String(state.cart.length);

    if (dom.cartStageSwipeCue) {
      dom.cartStageSwipeCue.hidden = state.cart.length <= 1;
      dom.cartStageSwipeCue.textContent = (safeIdx < state.cart.length - 1) ? "Swipe for next →" : "← Swipe back";
    }

    if (dom.cartShowcaseTrack) {
      dom.cartShowcaseTrack.querySelectorAll(".cart-stage-slide").forEach(function (sl, k) {
        sl.classList.toggle("is-centered", k === safeIdx);
      });
    }
    if (dom.cartStageThumbs) {
      dom.cartStageThumbs.querySelectorAll(".cart-sthumb-btn").forEach(function (tb, k) {
        var on = k === safeIdx;
        tb.classList.toggle("is-active", on);
        tb.setAttribute("aria-selected", String(on));
      });
    }
  }

  function syncCartTotalsUI() {
    var sub = getCartSubtotal();
    if (dom.cartSubtotalVal) dom.cartSubtotalVal.textContent = fmtPrice(sub);
    if (dom.cartCheckoutTotalVal) dom.cartCheckoutTotalVal.textContent = fmtPrice(sub);
    var remFree = STORE_SETTINGS.free_shipping_min - sub;
    if (dom.cartShipHint) dom.cartShipHint.textContent = remFree <= 0 ? "FREE" : ("Add " + fmtPrice(remFree) + " for FREE");
    if (state.cartStep === "checkout") {
      renderCartCompactCheckoutBar(sub);
      updateCheckoutTotals();
    }
  }

  function fmtCartLineBadge(qty, unitPrice) {
    var q = Math.max(1, Number(qty) || 1);
    var p = Number(unitPrice) || 0;
    return q === 1 ? ("1 × " + fmtPrice(p)) : ("×" + q + " = " + fmtPrice(p * q));
  }

  function updateCartItemQtyInPlace(idx, delta) {
    var item = state.cart[idx];
    if (!item) return;
    sfx("cartStep");
    try { if (navigator.vibrate) navigator.vibrate(10); } catch (e) {}

    var nextQty = (Number(item.qty) || 1) + delta;
    if (nextQty <= 0) {
      state.cart.splice(idx, 1);
      state.cartActiveIdx = Math.max(0, Math.min(idx, state.cart.length - 1));
      saveCart();
      renderCartDrawer();
      return;
    }

    item.qty = Math.min(20, nextQty);
    saveCart();
    syncCartTotalsUI();

    // Update ONLY this Royal Glass Card & its Mini Thumb in-place (ZERO carousel rebuild or scroll jump!)
    if (dom.cartShowcaseTrack) {
      var sl = dom.cartShowcaseTrack.querySelector('.cart-stage-slide[data-cidx="' + idx + '"]');
      if (sl) {
        var qEl = sl.querySelector(".crc-qty-val");
        if (qEl) qEl.textContent = String(item.qty);
        var ltEl = sl.querySelector(".crc-line-tot");
        if (ltEl) {
          ltEl.textContent = fmtCartLineBadge(item.qty, Number(item.price) || 0);
          ltEl.hidden = false;
        }
      }
    }
    if (dom.cartStageThumbs) {
      var tb = dom.cartStageThumbs.querySelector('.cart-sthumb-btn[data-tidx="' + idx + '"]');
      if (tb) {
        var badge = tb.querySelector(".cart-sthumb-q");
        if (item.qty > 1) {
          if (!badge) {
            badge = document.createElement("em");
            badge.className = "cart-sthumb-q";
            tb.appendChild(badge);
          }
          badge.textContent = String(item.qty);
        } else if (badge) {
          badge.remove();
        }
      }
    }
  }

  function scrollCartShowcaseTo(idx, smooth) {
    var track = dom.cartShowcaseTrack;
    if (!track || !state.cart.length) return;
    var slides = track.querySelectorAll(".cart-stage-slide");
    var safeIdx = Math.max(0, Math.min(slides.length - 1, idx));
    var target = slides[safeIdx];
    if (!target) return;
    var left = target.offsetLeft - (track.clientWidth - target.offsetWidth) * 0.5;
    track.scrollTo({ left: Math.max(0, left), behavior: smooth ? "smooth" : "auto" });
  }

  function handleCartShowcaseScroll() {
    var track = dom.cartShowcaseTrack;
    if (!track || !state.cart.length) return;
    var slides = track.querySelectorAll(".cart-stage-slide");
    if (!slides.length) return;

    // Gentle sunlit valley parallax while sliding Royal Glass Cards
    var maxScroll = Math.max(1, track.scrollWidth - track.clientWidth);
    var ratio = Math.max(0, Math.min(1, track.scrollLeft / maxScroll));
    if (dom.cartNatureBgImg && state.cart.length > 1) {
      var shiftX = (0.5 - ratio) * 18;
      dom.cartNatureBgImg.style.transform = "translate3d(" + shiftX.toFixed(1) + "px, 0, 0) scale(1.05)";
    }

    var tRect = track.getBoundingClientRect();
    var centerX = tRect.left + tRect.width * 0.5;
    var bestIdx = 0;
    var bestDist = Infinity;
    slides.forEach(function (sl, i) {
      var r = sl.getBoundingClientRect();
      var dist = Math.abs((r.left + r.width * 0.5) - centerX);
      if (dist < bestDist) { bestDist = dist; bestIdx = i; }
    });
    if (bestIdx !== state.cartActiveIdx) {
      syncCartStageMeta(bestIdx);
      try { if (navigator.vibrate) navigator.vibrate(5); } catch (e) {}
    }
  }

  function renderCartNatureShowcase() {
    if (!dom.cartNatureStage || !dom.cartShowcaseTrack) return;
    var count = state.cart.length;

    if (!count) {
      dom.cartShowcaseTrack.innerHTML = "";
      dom.cartShowcaseTrack.hidden = true;
      if (dom.cartStageCounter) dom.cartStageCounter.hidden = true;
      if (dom.cartStageSwipeCue) dom.cartStageSwipeCue.hidden = true;
      if (dom.cartStageThumbs) dom.cartStageThumbs.hidden = true;
      if (dom.cartThumbsUpsellBar) dom.cartThumbsUpsellBar.hidden = true;
      if (dom.cartStageEmpty) dom.cartStageEmpty.hidden = false;
      if (dom.cartNatureBgImg) dom.cartNatureBgImg.style.transform = "translate3d(0,0,0) scale(1.02)";
      return;
    }

    dom.cartShowcaseTrack.hidden = false;
    if (dom.cartStageEmpty) dom.cartStageEmpty.hidden = true;
    if (dom.cartStageCounter) dom.cartStageCounter.hidden = false;

    state.cartActiveIdx = Math.max(0, Math.min(count - 1, state.cartActiveIdx));

    // Build Royal 3D Frosted Glass Cards with Left Editorial Content + Right Half-Overflowing Cutout Product!
    dom.cartShowcaseTrack.innerHTML = "";
    dom.cartShowcaseTrack.classList.toggle("is-single", count === 1);

    state.cart.forEach(function (item, idx) {
      var unitP = Number(item.price) || 0;
      var unitMrp = resolveCartItemMrp(item);
      var q = Number(item.qty) || 1;
      var lineTotal = unitP * q;
      var discPct = unitMrp > unitP ? Math.round(((unitMrp - unitP) / unitMrp) * 100) : 0;
      var catBadge = resolveCartItemCategory(item);

      var sl = document.createElement("div");
      sl.className = "cart-stage-slide" + (idx === state.cartActiveIdx ? " is-centered" : "");
      sl.setAttribute("data-cidx", String(idx));

      sl.innerHTML =
        '<article class="cart-royal-card">' +
          '<div class="cart-royal-glass" aria-hidden="true"></div>' +
          '<div class="crc-upper-zone">' +
            '<div class="crc-upper-left">' +
              '<div class="crc-top-pills">' +
                '<span class="crc-cat-pill">' + esc(catBadge) + '</span>' +
              '</div>' +
              '<h3 class="crc-title">' + esc(item.name) + '</h3>' +
              (item.size
                ? '<div class="crc-weight-wrap"><span class="crc-size-pill"><i class="crc-size-dot" aria-hidden="true"></i>' + esc(item.size) + '</span></div>'
                : '') +
            '</div>' +
          '</div>' +
          '<div class="cart-royal-cutout-stage" aria-hidden="true">' +
            '<img class="cart-royal-cutout-img" src="' + esc(item.image) + '" alt="' + esc(item.name) + '" loading="eager" />' +
          '</div>' +
          '<div class="crc-double-rule" aria-hidden="true"></div>' +
          '<div class="crc-lower-zone">' +
            '<div class="crc-price-main">' +
              '<strong class="crc-sale">' + esc(fmtPrice(unitP)) + '</strong>' +
              (unitMrp > unitP ? '<span class="crc-mrp">' + esc(fmtPrice(unitMrp)) + '</span>' : '') +
              (discPct > 0 ? '<span class="crc-off">' + esc(discPct) + '% OFF</span>' : '') +
            '</div>' +
            '<div class="crc-bottom-bar">' +
              '<div class="crc-qty-stepper" aria-label="Quantity">' +
                '<button type="button" class="crc-qbtn" data-crc-dec="' + idx + '" aria-label="Decrease quantity">−</button>' +
                '<span class="crc-qty-val">' + esc(q) + '</span>' +
                '<button type="button" class="crc-qbtn" data-crc-inc="' + idx + '" aria-label="Increase quantity">+</button>' +
              '</div>' +
              '<span class="crc-line-tot">' + esc(fmtCartLineBadge(q, unitP)) + '</span>' +
            '</div>' +
          '</div>' +
        '</article>';

      sl.querySelector("[data-crc-dec]").addEventListener("click", function (ev) {
        ev.stopPropagation();
        updateCartItemQtyInPlace(idx, -1);
      });
      sl.querySelector("[data-crc-inc]").addEventListener("click", function (ev) {
        ev.stopPropagation();
        updateCartItemQtyInPlace(idx, 1);
      });
      sl.addEventListener("click", function () {
        if (idx !== state.cartActiveIdx) {
          syncCartStageMeta(idx);
          scrollCartShowcaseTo(idx, true);
        }
      });

      dom.cartShowcaseTrack.appendChild(sl);
    });

    // Build Compact Circular Thumbnails Strip for 1-Tap Jump across multi-item carts
    if (dom.cartThumbsUpsellBar) dom.cartThumbsUpsellBar.hidden = count <= 0;
    if (dom.cartStageThumbs) {
      dom.cartStageThumbs.innerHTML = "";
      dom.cartStageThumbs.hidden = true;
      if (count > 1) {
        state.cart.forEach(function (item, idx) {
          var tb = document.createElement("button");
          tb.type = "button";
          tb.className = "cart-sthumb-btn" + (idx === state.cartActiveIdx ? " is-active" : "");
          tb.setAttribute("data-tidx", String(idx));
          tb.setAttribute("aria-label", item.name);
          tb.setAttribute("aria-selected", String(idx === state.cartActiveIdx));
          tb.innerHTML =
            '<img src="' + esc(item.image) + '" alt="" loading="eager" />' +
            (item.qty > 1 ? '<em class="cart-sthumb-q">' + esc(item.qty) + '</em>' : '');
          tb.addEventListener("click", function () {
            sfx("cartStep");
            syncCartStageMeta(idx);
            scrollCartShowcaseTo(idx, true);
          });
          dom.cartStageThumbs.appendChild(tb);
        });
      }
    }

    syncCartStageMeta(state.cartActiveIdx);
    requestAnimationFrame(function () {
      scrollCartShowcaseTo(state.cartActiveIdx, false);
    });
  }

  function renderCartCompactCheckoutBar(sub) {
    if (!dom.cartChkCompactWrap) return;
    var totalQty = state.cart.reduce(function (s, c) { return s + (Number(c.qty) || 0); }, 0);
    if (dom.cartChkCompactCount) {
      dom.cartChkCompactCount.textContent = totalQty + (totalQty === 1 ? " Item in Bag" : " Items in Bag");
    }
    if (dom.cartChkCompactSub) {
      dom.cartChkCompactSub.textContent = "Subtotal " + fmtPrice(sub) + " · " + (state.cartChkItemsExpanded ? "Hide items" : "Tap to view");
    }
    if (dom.cartChkMiniThumbs) {
      dom.cartChkMiniThumbs.innerHTML = state.cart.slice(0, 4).map(function (it) {
        return '<span class="chk-mthumb"><img src="' + esc(it.image) + '" alt="" /></span>';
      }).join("") + (state.cart.length > 4 ? '<span class="chk-mthumb is-more">+' + (state.cart.length - 4) + '</span>' : '');
    }
  }

  function renderCartDrawer() {
    var wrap = dom.cartItemsList;
    wrap.innerHTML = "";
    updateCartBadge();

    if (dom.cartDrawerPanel) dom.cartDrawerPanel.classList.toggle("is-cart-empty", !state.cart.length);
    if (!state.cart.length) {
      wrap.innerHTML = '<div class="cart-empty-msg">' + esc(t("emptyCart")) + '</div>';
      dom.cartFooter.hidden = true;
      if (dom.cartUpsellToggleRow) dom.cartUpsellToggleRow.hidden = true;
      dom.cartUpsellBlock.hidden = true;
      if (dom.cartChkCompactWrap) dom.cartChkCompactWrap.hidden = true;
      if (state.cartStep === "checkout") {
        setCartStep("bag");
        return;
      }
      renderCartNatureShowcase();
      state.lastAddedCartKey = "";
      return;
    }

    var sub = 0;
    var justKey = state.lastAddedCartKey;
    state.lastAddedCartKey = "";

    state.cart.forEach(function (item, idx) {
      var unitP = Number(item.price) || 0;
      var q = Number(item.qty) || 1;
      var lineTotal = unitP * q;
      sub += lineTotal;

      var row = document.createElement("div");
      row.className = "cart-row" + (justKey && item.key === justKey ? " is-just-added" : "");
      var metaLine = (item.size ? (esc(item.size) + " · ") : "") + esc(fmtPrice(unitP)) +
        (q > 1 ? (' · <span class="cart-row-line-total">' + esc(fmtPrice(lineTotal)) + '</span>') : "");
      row.innerHTML =
        '<img src="' + esc(item.image) + '" alt="' + esc(item.name) + '" loading="eager" />' +
        '<div class="cart-row-info"><strong>' + esc(item.name) + '</strong><div class="cart-row-meta">' + metaLine + '</div></div>' +
        '<div class="cart-row-qty">' +
          '<button type="button" data-dec="' + idx + '" aria-label="Decrease">−</button>' +
          '<span>' + esc(q) + '</span>' +
          '<button type="button" data-inc="' + idx + '" aria-label="Increase">+</button>' +
        '</div>';
      wrap.appendChild(row);
    });

    wrap.querySelectorAll("[data-dec]").forEach(function (b) {
      b.addEventListener("click", function () {
        sfx("cartStep");
        var i = Number(b.getAttribute("data-dec"));
        state.cart[i].qty -= 1;
        if (state.cart[i].qty <= 0) {
          state.cart.splice(i, 1);
          if (state.cartActiveIdx >= state.cart.length) state.cartActiveIdx = Math.max(0, state.cart.length - 1);
        }
        saveCart();
        renderCartDrawer();
      });
    });
    wrap.querySelectorAll("[data-inc]").forEach(function (b) {
      b.addEventListener("click", function () {
        sfx("cartStep");
        var i = Number(b.getAttribute("data-inc"));
        state.cart[i].qty = Math.min(20, state.cart[i].qty + 1);
        saveCart();
        renderCartDrawer();
      });
    });

    if (dom.cartSubtotalVal) dom.cartSubtotalVal.textContent = fmtPrice(sub);
    if (dom.cartCheckoutTotalVal) dom.cartCheckoutTotalVal.textContent = fmtPrice(sub);
    var remFree = STORE_SETTINGS.free_shipping_min - sub;
    if (dom.cartShipHint) dom.cartShipHint.textContent = remFree <= 0 ? "FREE" : ("Add " + fmtPrice(remFree) + " for FREE");
    dom.cartFooter.hidden = state.cartStep === "success";

    if (state.cartStep === "bag" || state.cartStep === "checkout") {
      if (dom.cartItemsList) dom.cartItemsList.hidden = true;
      renderCartNatureShowcase();
    }

    renderCartUpsell();
    if (state.cartStep === "checkout") updateCheckoutTotals();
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
    var openedFromMenu = Boolean(state.menuOpen);
    var openedFromCart = Boolean(state.cartOpen);
    closeAllPopups();
    state.infoReturnTo = openedFromMenu ? "menu" : (openedFromCart ? "cart" : "");
    state.infoOpen = true;
    document.body.classList.add("is-info-open");
    pushOverlayHistory("info", "#info-" + type);
    var body = dom.infoSheetBody;
    body.innerHTML = "";

    var pageKey = type === "story" ? "about" : type;

    if (SITE_PAGES[pageKey]) {
      var pg = SITE_PAGES[pageKey];
      var liveMail = STORE_SETTINGS.care_email || "care@dharatatva.in";
      var liveHrs = STORE_SETTINGS.sanctum_hours || "Mon–Sat · 9:30 AM – 6:30 PM";
      var liveFree = fmtPrice(STORE_SETTINGS.free_shipping_min || 499);
      var liveShip = fmtPrice(STORE_SETTINGS.shipping_fee || 50);
      function fillLiveCopy(s) {
        return String(s || "")
          .replace(/care@dharatatva\.com/gi, liveMail)
          .replace(/₹499/g, liveFree)
          .replace(/₹50/g, liveShip)
          .replace(/Mon\s*[–-]\s*Sat,\s*9:30 AM\s*[–-]\s*6:30 PM/gi, liveHrs);
      }
      if (dom.infoSheetKicker) dom.infoSheetKicker.textContent = pg.kicker || "DHARATATVA";
      dom.infoSheetTitle.textContent = pg.title;

      var chipsHtml = (pg.chips || []).map(function (ch) {
        return '<span class="dt-page-chip">' + esc(fillLiveCopy(ch)) + '</span>';
      }).join("");

      var outHtml =
        '<div class="dt-page-hero">' +
          '<h4>' + esc(fillLiveCopy(pg.heroTitle)) + '</h4>' +
          '<p>' + esc(fillLiveCopy(pg.heroBody)) + '</p>' +
          (chipsHtml ? '<div class="dt-page-meta-row">' + chipsHtml + '</div>' : '') +
        '</div>';

      (pg.sections || []).forEach(function (sec, sIdx) {
        var bulletsHtml = (sec.bullets && sec.bullets.length)
          ? '<ul class="dt-page-bullets">' + sec.bullets.map(function (b) { return '<li><span>' + esc(fillLiveCopy(b)) + '</span></li>'; }).join("") + '</ul>'
          : '';
        outHtml +=
          '<section class="dt-page-sec">' +
            '<div class="dt-page-sec-head">' +
              '<span class="dt-page-sec-num">' + String(sIdx + 1).padStart(2, "0") + '</span>' +
              '<h5>' + esc(fillLiveCopy(sec.heading)) + '</h5>' +
            '</div>' +
            (sec.body ? '<p>' + esc(fillLiveCopy(sec.body)) + '</p>' : '') +
            bulletsHtml +
          '</section>';
      });

      if (pg.calloutTitle) {
        outHtml +=
          '<div class="dt-page-callout">' +
            '<strong>' + esc(fillLiveCopy(pg.calloutTitle)) + '</strong>' +
            '<p>' + esc(fillLiveCopy(pg.calloutText || "")) + '</p>' +
          '</div>';
      }

      outHtml +=
        '<button type="button" class="menu-wa-cta dt-page-foot-wa" data-page-wa="1">' +
          '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.0" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5Z"></path></svg>' +
          '<span>' + esc(t("menuChatWa")) + '</span>' +
        '</button>';

      body.innerHTML = outHtml;
      var waBtn = body.querySelector("[data-page-wa]");
      if (waBtn) {
        waBtn.addEventListener("click", function () {
          window.open("https://wa.me/" + STORE_SETTINGS.whatsapp_phone + "?text=" + encodeURIComponent("Namaste Dharatatva! Mujhe " + pg.title + " ke baare mein jaankari chahiye."), "_blank", "noopener,noreferrer");
        });
      }
    } else if (type === "faq") {
      if (dom.infoSheetKicker) dom.infoSheetKicker.textContent = "APOTHECARY HELP";
      dom.infoSheetTitle.textContent = t("menuFaq");
      var stage = document.createElement("div");
      stage.className = "info-faq-stage";
      var wm = document.createElement("span");
      wm.className = "dt-faq-watermark";
      wm.setAttribute("aria-hidden", "true");
      wm.textContent = "?";
      stage.appendChild(wm);



      var listWrap = document.createElement("div");
      listWrap.className = "pdp-faqs-list";
      GLOBAL_FAQS.forEach(function (f, fIdx) {
        var card = buildEditorialFaqCard(f, fIdx);
        card.classList.add("dt-write-block");
        listWrap.appendChild(card);
      });
      stage.appendChild(listWrap);
      body.appendChild(stage);
    } else if (type === "track") {
      if (dom.infoSheetKicker) dom.infoSheetKicker.textContent = "LIVE ORDER STATUS";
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

  function closeInfoSheet(returnToOrigin) {
    var ret = returnToOrigin ? state.infoReturnTo : "";
    state.infoOpen = false;
    state.infoReturnTo = "";
    document.body.classList.remove("is-info-open");
    dom.infoScrim.classList.remove("is-open");
    dom.infoSheet.classList.remove("is-open");
    dom.infoSheet.setAttribute("aria-hidden", "true");
    clearOverlayHashIfMatches("#info-");
    if (ret === "menu") {
      setTimeout(function () { openMenu(); }, 60);
    } else if (ret === "cart") {
      setTimeout(function () { openCartDrawer(); }, 60);
    }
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
    [dom.soundToggleBtn, dom.pdpSoundBtn, dom.pdpInlineSoundBtn].forEach(function (btn) {
      if (!btn) return;
      btn.classList.toggle("is-playing", !!playing);
      btn.setAttribute("aria-pressed", String(!!playing));
    });
  }

  /* ==================== 8. TOUCH / WHEEL CONTROLS & BATTERY-SAFE MAIN LOOP ==================== */
  function attachControls() {
    var lastY = 0, lastT = 0, movedPx = 0;

    function onStart(y) {
      if (loaderActive || state.view !== "grid" || anyOverlayOpen()) return;
      if (riseActive) {
        if (!document.body.classList.contains("is-chrome-ready")) return;
        riseActive = false;
        document.body.classList.remove("is-rising");
        renderRibbon(null);
      }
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
      if (loaderActive || state.view !== "grid" || anyOverlayOpen()) return;
      if (riseActive) {
        if (!document.body.classList.contains("is-chrome-ready")) return;
        riseActive = false;
        document.body.classList.remove("is-rising");
        renderRibbon(null);
      }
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

    // V88 Radial Wheel List View: Vertical Rotary Swipe + Momentum + Video Tap-to-Return & Direct Video Swipe!
    var lwLastY = 0, lwStartY = 0, lwLastT = 0, lwMoved = 0, lwStartedInVideo = false;

    function onListWheelStart(y, target) {
      if (state.view !== "list" || anyOverlayOpen()) return;
      if (target && target.closest && (target.closest(".list-bottom-stack") || target.closest("#listWheelHubBtn"))) return;
      lwStartY = y;
      lwLastY = y;
      lwLastT = performance.now();
      lwMoved = 0;
      listWheelWasDragged = false;
      clearTimeout(reelState.autoNextTimer);
      reelState.autoNextTimer = null;
      lwStartedInVideo = (reelState.status === "playing");
      if (!lwStartedInVideo) {
        if (listWheelRiseActive) {
          listWheelRiseActive = false;
          renderListWheel(true, null);
        }
        listWheelDragging = true;
        listWheelTarget = null;
        listWheelVel = 0;
        listWheelCountdownStart = 0;
        setListWheelArcProgress(0);
      }
    }

    function onListWheelMove(y) {
      if (state.view !== "list" || anyOverlayOpen()) return;
      var dy = y - lwLastY;
      lwMoved += Math.abs(dy);
      if (lwMoved > 9) listWheelWasDragged = true;

      // Direct swipe during video playback -> immediately exit video & spin wheel smoothly!
      if (lwStartedInVideo && !listWheelDragging && Math.abs(y - lwStartY) > 18) {
        stopListMediaCompletely();
        lwStartedInVideo = false;
        listWheelDragging = true;
        listWheelTarget = null;
        listWheelVel = 0;
      }
      if (!listWheelDragging) return;

      var now = performance.now();
      var dt = Math.max(8, now - lwLastT) / 1000;
      var dNodes = -dy / 145;
      listWheelPos = normalizePos(listWheelPos + dNodes);
      listWheelVel = dNodes / dt;
      lwLastY = y;
      lwLastT = now;
      renderListWheel(false);
    }

    function onListWheelEnd() {
      if (lwStartedInVideo && !listWheelDragging) {
        // Pure tap while video was playing -> stop video and return to Radial Wheel!
        if (!listWheelWasDragged && reelState.status === "playing") {
          try { if (navigator.vibrate) navigator.vibrate(8); } catch (e) {}
          pauseListMediaToFrontImage(false);
        }
        lwStartedInVideo = false;
        setTimeout(function () { listWheelWasDragged = false; }, 80);
        return;
      }
      if (!listWheelDragging) return;
      listWheelDragging = false;
      reelState.status = "idle";
      if (Math.abs(listWheelVel) < 0.45) {
        listWheelVel = 0;
        listWheelTarget = normalizePos(Math.round(listWheelPos));
      }
      setTimeout(function () { listWheelWasDragged = false; }, 90);
    }

    dom.listViewport.addEventListener("touchstart", function (e) {
      if (e.touches && e.touches.length > 1) {
        if (e.cancelable) e.preventDefault();
        return;
      }
      if (!e.touches.length) return;
      onListWheelStart(e.touches[0].clientY, e.target);
    }, { passive: false });

    dom.listViewport.addEventListener("touchmove", function (e) {
      if (e.touches && e.touches.length > 1) {
        if (e.cancelable) e.preventDefault();
        return;
      }
      if (!e.touches.length || (!listWheelDragging && !lwStartedInVideo)) return;
      if (e.cancelable) e.preventDefault();
      onListWheelMove(e.touches[0].clientY);
    }, { passive: false });

    dom.listViewport.addEventListener("touchend", onListWheelEnd, { passive: true });
    dom.listViewport.addEventListener("touchcancel", onListWheelEnd, { passive: true });

    dom.listViewport.addEventListener("mousedown", function (e) {
      onListWheelStart(e.clientY, e.target);
    });
    window.addEventListener("mousemove", function (e) {
      if (state.view === "list" && (listWheelDragging || lwStartedInVideo)) onListWheelMove(e.clientY);
    });
    window.addEventListener("mouseup", function () {
      if (state.view === "list" && (listWheelDragging || lwStartedInVideo)) onListWheelEnd();
    });

    dom.listViewport.addEventListener("wheel", function (e) {
      if (state.view !== "list" || anyOverlayOpen()) return;
      e.preventDefault();
      if (reelState.status === "playing") stopListMediaCompletely();
      var step = (e.deltaY || 0) > 0 ? 1 : -1;
      spinListWheelTo(Math.round(listWheelPos) + step, true);
    }, { passive: false });

    dom.listHeroStage.addEventListener("click", function () {
      if (listWheelWasDragged || anyOverlayOpen()) return;
      if (reelState.status === "playing") {
        try { if (navigator.vibrate) navigator.vibrate(8); } catch (e) {}
        pauseListMediaToFrontImage(false);
      }
    });

    if (dom.listWheelHubBtn) {
      dom.listWheelHubBtn.addEventListener("click", function (ev) {
        ev.stopPropagation();
        cycleListWheelNextCategory();
      });
    }

    // 1. PDP Clean Photo & Info Dock: Finger-Follow Live Upward Pull -> Elastic Bounce Drawer!
    var pmStartX = 0, pmStartY = 0, pmAxis = "", pmDragging = false, pmDragDx = 0, pmDragDy = 0, pmFromDock = false;

    function previewDrawerLiveDrag(upPx) {
      var h = Math.max(420, window.innerHeight || 780);
      var clamped = Math.max(0, Math.min(h * 0.85, upPx));
      var pct = Math.min(1, clamped / 240);
      dom.pdpTabOverlay.classList.add("is-dragging-live");
      dom.pdpTabOverlay.style.visibility = "visible";
      dom.pdpTabOverlay.style.opacity = String(Math.max(0.32, pct));
      dom.pdpTabOverlay.style.transform = "translate3d(0," + Math.round(h - clamped * 1.15) + "px,0)";
      if (dom.pdpMediaFrame) {
        dom.pdpMediaFrame.style.transition = "none";
        dom.pdpMediaFrame.style.filter = "blur(" + (pct * 16).toFixed(1) + "px) brightness(" + (1 - pct * 0.28).toFixed(3) + ")";
      }
      var topChr = dom.pdpPage ? dom.pdpPage.querySelector(".pdp-top-chrome") : null;
      if (topChr) {
        topChr.style.opacity = String(Math.max(0.26, 1 - pct * 0.74).toFixed(2));
        topChr.style.filter = "blur(" + (pct * 5).toFixed(1) + "px)";
      }
      if (dom.pdpPanelDetails && dom.pdpPanelDetails.hidden) {
        dom.pdpPanelDetails.hidden = false;
        dom.pdpPanelIngredients.hidden = true;
        dom.pdpPanelReviews.hidden = true;
        dom.pdpPanelFaq.hidden = true;
        dom.pdpOverlayScroll.scrollTop = 0;
        var dragUnits = collectPdpRevealUnits(dom.pdpPanelDetails, true);
        resetCurtainUnits(dragUnits, dom.pdpPanelDetails);
        if (dragUnits[0]) {
          lightAncestorShells(dragUnits[0], dom.pdpPanelDetails);
          dragUnits[0].classList.add("is-curtain-open");
        }
      }
    }

    function beginClosedPdpTouch(e, isDock) {
      if (!state.pdpOpen || state.pdpActiveTab) return;
      if (!isDock && dom.pdpScrollContainer && dom.pdpScrollContainer.scrollTop > 10) return;
      if (e.touches.length > 1) {
        if (e.cancelable) e.preventDefault();
        pmDragging = false;
        return;
      }
      if (!isDock && e.target && e.target.closest && (e.target.closest("#pdpPlayToggleBtn") || e.target.closest("#pdpSlideDots"))) return;
      if (isDock && e.target && e.target.closest && (e.target.closest("button") || e.target.closest(".pdp-variants-row"))) return;
      pmStartX = e.touches[0].clientX;
      pmStartY = e.touches[0].clientY;
      pmAxis = "";
      pmDragDx = 0;
      pmDragDy = 0;
      pmFromDock = Boolean(isDock);
      pmDragging = true;
    }

    function moveClosedPdpTouch(e) {
      if (!pmDragging || !e.touches.length) return;
      if (e.touches.length > 1) {
        if (e.cancelable) e.preventDefault();
        return;
      }
      var dx = e.touches[0].clientX - pmStartX;
      var dy = e.touches[0].clientY - pmStartY;
      if (!pmAxis && (Math.abs(dx) > 7 || Math.abs(dy) > 7)) {
        pmAxis = (!pmFromDock && Math.abs(dx) >= Math.abs(dy)) ? "x" : "y";
      }
      if (pmAxis === "x" && !pmFromDock && state.pdpSlides.length > 1 && pdpMedia.status !== "playing") {
        if (e.cancelable) e.preventDefault();
        var atStart = state.pdpSlideIdx === 0 && dx > 0;
        var atEnd = state.pdpSlideIdx === state.pdpSlides.length - 1 && dx < 0;
        pmDragDx = (atStart || atEnd) ? dx * 0.28 : dx;
        dom.pdpSliderTrack.classList.add("is-dragging");
        dom.pdpSliderTrack.style.transform = "translate3d(calc(" + (-state.pdpSlideIdx * 100) + "% + " + pmDragDx.toFixed(1) + "px),0,0)";
      } else if (pmAxis === "y") {
        pmDragDy = dy;
        // Let vertical drag on fixed hero photo stay silky without prematurely dragging the tab drawer!
        if (e.cancelable) e.preventDefault();
      }
    }

    function endClosedPdpTouch(e) {
      if (!pmDragging) return;
      pmDragging = false;
      dom.pdpSliderTrack.classList.remove("is-dragging");
      var touch = e.changedTouches && e.changedTouches[0];
      if (!touch) { clearPdpLiveDragStyles(); return; }
      var dx = touch.clientX - pmStartX;
      var dy = touch.clientY - pmStartY;

      if (pmAxis === "x" && !pmFromDock && state.pdpSlides.length > 1) {
        if (dx < -38 && state.pdpSlideIdx < state.pdpSlides.length - 1) setPdpSlide(state.pdpSlideIdx + 1, false);
        else if (dx > 38 && state.pdpSlideIdx > 0) setPdpSlide(state.pdpSlideIdx - 1, false);
        else setPdpSlide(state.pdpSlideIdx, false);
      } else if (pmAxis === "y" && dy < -26) {
        clearPdpLiveDragStyles();
        if (dom.pdpScrollContainer) {
          try { dom.pdpScrollContainer.scrollBy({ top: Math.min(300, Math.max(190, -dy * 2.2)), behavior: "smooth" }); }
          catch (e) { dom.pdpScrollContainer.scrollTop += 220; }
        }
      } else if (pmAxis === "y" && dy > 26 && dom.pdpScrollContainer && dom.pdpScrollContainer.scrollTop > 4) {
        clearPdpLiveDragStyles();
        try { dom.pdpScrollContainer.scrollTo({ top: 0, behavior: "smooth" }); }
        catch (e) { dom.pdpScrollContainer.scrollTop = 0; }
      } else {
        clearPdpLiveDragStyles();
      }
    }

    dom.pdpMediaFrame.addEventListener("click", function (ev) {
      if (!state.pdpOpen || state.pdpActiveTab || !state.pdpSheetExpanded) return;
      if (ev.target && ev.target.closest && (ev.target.closest("#pdpPlayToggleBtn") || ev.target.closest("#pdpSlideDots"))) return;
      setPdpSheetExpanded(false, false);
    });
    dom.pdpMediaFrame.addEventListener("touchstart", function (e) { beginClosedPdpTouch(e, false); }, { passive: false });
    dom.pdpMediaFrame.addEventListener("touchmove", moveClosedPdpTouch, { passive: false });
    dom.pdpMediaFrame.addEventListener("touchend", endClosedPdpTouch, { passive: true });
    dom.pdpMediaFrame.addEventListener("touchcancel", endClosedPdpTouch, { passive: true });

    if (dom.pdpSheetHandleBtn) {
      dom.pdpSheetHandleBtn.addEventListener("click", function () {
        setPdpSheetExpanded(!state.pdpSheetExpanded, false);
      });
    }
    if (dom.pdpReadMoreBtn) {
      dom.pdpReadMoreBtn.addEventListener("click", function (ev) {
        ev.stopPropagation();
        sfx("paperOpen");
        setPdpTab("details");
      });
    }
    if (dom.pdpScrollContainer) {
      dom.pdpScrollContainer.addEventListener("scroll", syncPdpNativeScrollState, { passive: true });
    }
    if (dom.pdpHeroSpacer) {
      var spTapY = 0, spTapX = 0;
      dom.pdpHeroSpacer.addEventListener("touchstart", function (ev) {
        if (ev.touches.length === 1) {
          spTapX = ev.touches[0].clientX;
          spTapY = ev.touches[0].clientY;
        }
      }, { passive: true });
      dom.pdpHeroSpacer.addEventListener("click", function (ev) {
        if (!state.pdpOpen || state.pdpActiveTab) return;
        if (dom.pdpScrollContainer && dom.pdpScrollContainer.scrollTop > 10) {
          if (Math.abs((ev.clientY || spTapY) - spTapY) < 16 && Math.abs((ev.clientX || spTapX) - spTapX) < 16) {
            setPdpSheetExpanded(false, false);
          }
        }
      });
    }

    // 2. Inside Opened Drawer: Elastic Pull-to-Next / Pull-to-Prev Resistance + Live Drag-Down Close on Details!
    var ovX0 = 0, ovY0 = 0, ovTopAtStart = true, ovBotAtStart = true, ovPullDir = 0, ovPullDist = 0, ovOnHandle = false;
    var PULL_THRESHOLD = 62;

    dom.pdpTabOverlay.addEventListener("touchstart", function (e) {
      pdpLastScrollTouchTs = performance.now();
      if (!state.pdpOpen || !state.pdpActiveTab || !e.touches.length) return;
      ovX0 = e.touches[0].clientX;
      ovY0 = e.touches[0].clientY;
      ovPullDir = 0;
      ovPullDist = 0;
      ovOnHandle = Boolean(e.target && e.target.closest && e.target.closest(".pdp-frame-handle-bar"));
      var sc = dom.pdpOverlayScroll;
      ovTopAtStart = sc.scrollTop <= 3;
      ovBotAtStart = (sc.scrollTop + sc.clientHeight) >= (sc.scrollHeight - 5);
    }, { passive: true });

    dom.pdpTabOverlay.addEventListener("touchmove", function (e) {
      if (!state.pdpOpen || !state.pdpActiveTab || !e.touches.length) return;
      var dx = e.touches[0].clientX - ovX0;
      var dy = e.touches[0].clientY - ovY0;
      if (Math.abs(dx) > Math.abs(dy) * 1.15) return;

      var sc = dom.pdpOverlayScroll;
      var atTop = sc.scrollTop <= 3;
      var atBot = (sc.scrollTop + sc.clientHeight) >= (sc.scrollHeight - 5);
      var curIdx = PDP_TAB_ORDER.indexOf(state.pdpActiveTab);
      var hasNext = curIdx < PDP_TAB_ORDER.length - 1;

      if (dy < -10 && (ovBotAtStart || atBot) && hasNext) {
        // Elastic Pull-Up for Next Tab
        ovPullDir = 1;
        ovPullDist = Math.min(110, -dy);
        var damp = Math.min(26, ovPullDist * 0.24);
        var pct = Math.min(1, ovPullDist / PULL_THRESHOLD);
        if (dom.pdpOverlayFrame) dom.pdpOverlayFrame.style.transform = "";
        if (dom.pdpPullCueBot) {
          dom.pdpPullCueBot.classList.add("is-show");
          dom.pdpPullCueBot.classList.toggle("is-armed", pct >= 1);
        }
        if (dom.pdpPullProgBar) dom.pdpPullProgBar.style.transform = "scaleX(" + pct.toFixed(3) + ")";
      } else if (dy > 10 && (ovOnHandle || ovTopAtStart || atTop)) {
        // Elastic Pull-Down for Prev Tab (or Live Finger-Follow Close back to Product Photo on Details!)
        ovPullDir = -1;
        ovPullDist = dy;
        if (curIdx === 0) {
          var dragDown = Math.max(0, Math.min(320, dy * 0.85));
          var backPct = Math.min(1, dragDown / 240);
          dom.pdpTabOverlay.classList.add("is-dragging-live");
          dom.pdpTabOverlay.style.transform = "translate3d(0," + dragDown.toFixed(1) + "px,0)";

        } else {
          var dampDown = Math.min(26, dy * 0.24);
          if (dom.pdpOverlayFrame) dom.pdpOverlayFrame.style.transform = "";
        }
        if (dom.pdpPullCueTop) {
          dom.pdpPullCueTop.classList.add("is-show");
          dom.pdpPullCueTop.classList.toggle("is-armed", dy >= PULL_THRESHOLD);
        }
      }
    }, { passive: true });

    dom.pdpTabOverlay.addEventListener("touchend", function () {
      if (!state.pdpOpen || !state.pdpActiveTab) { clearPdpLiveDragStyles(); return; }
      var dir = ovPullDir;
      var dist = ovPullDist;
      ovPullDir = 0;
      ovPullDist = 0;
      clearPdpLiveDragStyles();

      if (dir === 1 && dist >= PULL_THRESHOLD) {
        stepPdpTab(1);
      } else if (dir === -1 && dist >= PULL_THRESHOLD) {
        stepPdpTab(-1);
      }
    }, { passive: true });
    dom.pdpTabOverlay.addEventListener("touchcancel", clearPdpLiveDragStyles, { passive: true });

    // 3. Desktop Mouse Wheel on PDP -> Steps smoothly through Photo <-> Details <-> Ingredients <-> Reviews <-> FAQ!
    var pdpWheelLockUntil = 0;
    dom.pdpPage.addEventListener("wheel", function (e) {
      if (!state.pdpOpen || state.cartOpen) return;
      var now = performance.now();
      var dy = e.deltaY || 0;
      if (Math.abs(dy) < 14) return;

      if (state.pdpActiveTab) {
        var sc = dom.pdpOverlayScroll;
        var canScrollDown = (sc.scrollTop + sc.clientHeight) < (sc.scrollHeight - 4);
        var canScrollUp = sc.scrollTop > 4;
        if ((dy > 0 && canScrollDown) || (dy < 0 && canScrollUp)) return;
      }

      e.preventDefault();
      if (now < pdpWheelLockUntil) return;
      pdpWheelLockUntil = now + 420;
      stepPdpTab(dy > 0 ? 1 : -1);
    }, { passive: false });
  }

  function anyOverlayOpen() {
    return state.menuOpen || state.menuClosing ||
           state.userOpen || state.userClosing || state.cartOpen || state.cartClosing ||
           state.pdpOpen || state.catPopupOpen || state.infoOpen ||
           Boolean(window.DT_PHASE2 && window.DT_PHASE2.isAnyOpen());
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
          var curRiseDur = riseDurationMs || TIMING.ribbonRiseMs;
          renderRibbon(elapsed);
          if (elapsed >= curRiseDur * 0.68 && !document.body.classList.contains("is-chrome-ready")) {
            document.body.classList.add("is-chrome-ready");
          }
          if (elapsed >= curRiseDur + 140) {
            riseActive = false;
            renderRibbon(null);
            document.body.classList.remove("is-rising");
            document.body.classList.add("is-chrome-ready");
            pauseUntil = performance.now() + 900;
            tryOpenPendingDeepLink();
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
        tickListWheel(dt, now);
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

  function executePdpLogoGlide(prod) {
    if (deepLinkGlideStarted) return;
    deepLinkGlideStarted = true;
    deepLinkGlideWaitingCatalog = false;
    clearTimeout(deepLinkFallbackTimer);
    deepLinkFallbackTimer = null;

    if (!prod) {
      pendingDeepLinkId = "";
      openedFromDirectLink = false;
      dom.loaderOverlay.classList.remove("is-pdp-glide", "is-ready", "is-full", "is-clearing", "is-revealing");
      finishLoaderImmediately();
      return;
    }

    pendingDeepLinkId = "";
    if (dom.loaderSub) dom.loaderSub.textContent = prod.name || "Elements of Earth";

    // Preload hero image immediately so it is 100% sharp when the stage rises!
    if (prod.image) {
      try { var pre = new Image(); pre.src = prod.image; } catch (e) {}
    }

    // Mount PDP silently behind the solid handmade paper wash so #pdpLogoImg coordinates can be measured cleanly
    isPoppingHistory = true;
    openProductPage(prod, null, state.view, { isDirectGlide: true });
    setTimeout(function () { isPoppingHistory = false; }, 100);

    // Beat 1: Calm settle (160ms) -> Visible 0%..100% loading fill (920ms)
    var fillDurationMs = 920;
    timers.push(setTimeout(function () {
      dom.loaderOverlay.classList.add("is-ready");
      if (dom.progressFill) dom.progressFill.style.transition = "none";
      var c0 = performance.now();

      function tickPdpCounter(now) {
        var p = Math.min(1, (now - c0) / fillDurationMs);
        var e = gentleCounterEase(p);
        if (dom.counterText) dom.counterText.textContent = String(Math.round(e * 100)).padStart(3, "0") + "%";
        if (dom.progressFill) dom.progressFill.style.transform = "scaleX(" + e.toFixed(4) + ")";
        if (p < 1) {
          counterRafId = requestAnimationFrame(tickPdpCounter);
        } else {
          counterRafId = null;
          if (dom.counterText) dom.counterText.textContent = "100%";
          if (dom.progressFill) dom.progressFill.style.transform = "scaleX(1)";
          holdAndGlideToPdpHeader();
        }
      }
      counterRafId = requestAnimationFrame(tickPdpCounter);
    }, 160));

    // Beat 2: Loading Complete -> Golden Sheen & Emblem Pulse (420ms) -> Clean Text Fade (230ms)
    function holdAndGlideToPdpHeader() {
      dom.loaderOverlay.classList.add("is-full");
      timers.push(setTimeout(function () {
        dom.loaderOverlay.classList.add("is-clearing");
        timers.push(setTimeout(launchSlowPdpLogoGlide, 230));
      }, 420));
    }

    // Beat 3: Slow-Motion Center-to-PDP-Header Logo Glide (960ms) + Graceful Rising Product Stage!
    function launchSlowPdpLogoGlide() {
      document.body.classList.remove("is-loading");
      document.body.classList.add("is-header-ready", "is-chrome-ready");
      dom.loaderOverlay.classList.add("is-revealing");

      var fromRect = dom.emblemWrap.getBoundingClientRect();
      var targetLogo = dom.pdpLogoImg || dom.headerLogoImg;
      var toRect = targetLogo ? targetLogo.getBoundingClientRect() : { left: (window.innerWidth * 0.5) - 14, top: 18, width: 28, height: 28 };

      var dx = (toRect.left + toRect.width * 0.5) - (fromRect.left + fromRect.width * 0.5);
      var dy = (toRect.top + toRect.height * 0.5) - (fromRect.top + fromRect.height * 0.5);
      var sc = Math.max(0.18, toRect.width / Math.max(1, fromRect.width));

      var glideMs = 960;
      dom.emblemWrap.style.transition = "transform " + glideMs + "ms cubic-bezier(0.45, 0, 0.20, 1)";
      requestAnimationFrame(function () {
        dom.emblemWrap.style.transform =
          "translate3d(" + dx.toFixed(1) + "px," + dy.toFixed(1) + "px,0) scale(" + sc.toFixed(4) + ")";
      });

      // Product Photo & Buy Dock rise smoothly from below right after logo begins its ascent
      timers.push(setTimeout(function () {
        if (dom.pdpPage) dom.pdpPage.classList.add("is-pdp-glide-rise", "is-dock-in");
      }, 180));

      // Seamless hand-off into PDP header emblem right as slow-motion glide lands!
      timers.push(setTimeout(function () {
        if (dom.pdpPage) dom.pdpPage.classList.remove("is-pdp-logo-gliding");
        dom.loaderOverlay.classList.add("is-done");
        loaderActive = false;

        timers.push(setTimeout(function () {
          dom.loaderOverlay.style.display = "none";
          dom.loaderOverlay.classList.remove("is-pdp-glide", "is-ready", "is-full", "is-clearing", "is-revealing");
          dom.emblemWrap.style.transition = "";
          dom.emblemWrap.style.transform = "";
          if (dom.loaderSub) dom.loaderSub.textContent = "Elements of Earth";
          if (dom.pdpPage) dom.pdpPage.classList.remove("is-instant", "is-pdp-glide-stage", "is-pdp-glide-rise");
        }, 280));
      }, glideMs - 20));
    }
  }

  function runDeepLinkMicroReveal() {
    clearTimers();
    clearTimeout(deepLinkFallbackTimer);
    loaderActive = true;
    riseActive = false;
    deepLinkGlideStarted = false;
    deepLinkGlideWaitingCatalog = false;
    document.body.classList.add("is-loading");
    document.body.classList.remove("is-rising", "is-header-ready", "is-chrome-ready");

    // Prepare catalog/ribbon silently in background
    renderRibbon(null);
    startMainLoop();

    var prodMatch = PRODUCTS.find(function (p) { return p.id === pendingDeepLinkId; });
    if (dom.loaderSub) {
      dom.loaderSub.textContent = (prodMatch && prodMatch.name) ? prodMatch.name : "Opening Ritual...";
    }
    if (prodMatch && prodMatch.image) {
      try { var pre = new Image(); pre.src = prodMatch.image; } catch (e) {}
    }

    dom.loaderOverlay.style.display = "flex";
    dom.loaderOverlay.classList.remove("is-done", "is-clearing", "is-full", "is-revealing", "is-micro-reveal", "is-ready");
    dom.loaderOverlay.classList.add("is-pdp-glide");
    dom.emblemWrap.style.transition = "none";
    dom.emblemWrap.style.transform = "translate3d(0,0,0) scale(1)";
    if (dom.counterText) dom.counterText.textContent = "000%";
    if (dom.progressFill) {
      dom.progressFill.style.transition = "none";
      dom.progressFill.style.transform = "scaleX(0)";
    }

    if (prodMatch) {
      executePdpLogoGlide(prodMatch);
    } else {
      // First-time visitor whose product isn't in local fallback yet -> show centered logo while /api/catalog loads
      timers.push(setTimeout(function () {
        dom.loaderOverlay.classList.add("is-ready");
      }, 80));
      deepLinkGlideWaitingCatalog = true;
      deepLinkFallbackTimer = setTimeout(function () {
        if (!deepLinkGlideStarted) {
          var retryProd = PRODUCTS.find(function (p) { return p.id === pendingDeepLinkId; }) || null;
          executePdpLogoGlide(retryProd);
        }
      }, 2800);
    }
  }

  function runSequence(isReplay) {
    clearTimers();
    if (state.pdpOpen) closeProductPage();
    closeAllPopups();
    if (state.view !== "grid") switchView("grid");

    // V83: WhatsApp auth return (?wa_auth=) or policy page (#page/) stays instant;
    // Shared product links (#product/<id>) play a crisp 0.7s Brand Micro-Reveal -> Direct Product Page (zero Home flash!)
    var hasWaReturn = (window.location.search || "").indexOf("wa_auth=") !== -1;
    if (!isReplay && (pendingDeepPage || hasWaReturn)) {
      finishLoaderImmediately();
      return;
    }
    if (!isReplay && pendingDeepLinkId) {
      runDeepLinkMicroReveal();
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
    dom.loaderOverlay.classList.remove("is-ready", "is-full", "is-clearing", "is-revealing", "is-done", "is-replay-instant");
    dom.emblemWrap.style.transition = "none";
    dom.emblemWrap.style.transform = "translate3d(0,0,0) scale(1)";
    dom.counterText.textContent = "000%";
    dom.progressFill.style.transform = "scaleX(0)";

    function startLoaderCounter() {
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
    }

    if (isReplay) {
      dom.loaderOverlay.classList.add("is-replay-instant", "is-ready");
      void dom.loaderOverlay.offsetWidth;
      dom.loaderOverlay.classList.remove("is-replay-instant");
      startLoaderCounter();
    } else {
      timers.push(setTimeout(function () {
        dom.loaderOverlay.classList.add("is-ready");
        startLoaderCounter();
      }, TIMING.splashSettleMs));
    }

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


  /* ==================== BACKEND-CONTROLLED BOTANICAL PAPER THEME ENGINE (v42) ==================== */
  var DAY_KEYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
  var DAY_THEMES = {
    normal: { sub: "", chrome: "#E5DEC9" },
    mon: { sub: "Chandan Ash-Ivory", chrome: "#E8E7E1" },
    tue: { sub: "Geru Muted Clay", chrome: "#E6D3C6" },
    wed: { sub: "Neem Dusty Sage", chrome: "#D5DEC9" },
    thu: { sub: "Haldi Matte Gold", chrome: "#E8DCB9" },
    fri: { sub: "Gulab Rose-Ash", chrome: "#E6D5D9" },
    sat: { sub: "Aparajita Mist Slate", chrome: "#D1DAE3" },
    sun: { sub: "Jatamansi Ash-Mist", chrome: "#DDD7E4" }
  };

  function getAdminPreviewDayParam() {
    try {
      var m = /[?&]preview_day=(normal|auto|sun|mon|tue|wed|thu|fri|sat)\b/i.exec(window.location.search || "");
      return m ? m[1].toLowerCase() : "";
    } catch (e) { return ""; }
  }

  function applyServerPaperTheme(serverMode) {
    var previewParam = getAdminPreviewDayParam();
    var cleanServer = (serverMode === "auto" || DAY_THEMES[serverMode]) ? serverMode : "auto";

    // Persist live backend mode locally for 0-flicker next load (never save Admin preview param!)
    try {
      localStorage.removeItem("dt_day_preview");
      localStorage.setItem("dt_server_theme", cleanServer);
    } catch (e) {}

    var activeMode = previewParam || cleanServer;
    var resolved = activeMode === "auto"
      ? (DAY_KEYS[new Date().getDay()] || "thu")
      : (DAY_THEMES[activeMode] ? activeMode : "normal");
    var info = DAY_THEMES[resolved] || DAY_THEMES.normal;

    document.documentElement.setAttribute("data-day", resolved);
    if (dom.dtThemeColorMeta) dom.dtThemeColorMeta.setAttribute("content", info.chrome);
    if (dom.loaderSub) {
      dom.loaderSub.textContent = info.sub ? ("Elements of Earth · " + info.sub) : "Elements of Earth";
    }
  }

  /* ==================== 10. PWA SERVICE WORKER + INSTALL PROMPT ==================== */
  function initPwa() {
    if ("serviceWorker" in navigator && window.location.protocol.indexOf("http") === 0) {
      window.addEventListener("load", function () {
        navigator.serviceWorker.register("./sw.js").then(function (r) { if (r && r.update) r.update().catch(function () {}); }).catch(function () {});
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
      "ribbonViewport", "paperTintLayer", "ayurvedaScriptLayer", "ayurvedaSceneLayer", "ayurvedaSceneImg",
      "ribbonRopeSvg", "ropePathGlow", "ropePathCore", "vineTwinTendril", "vineFoliageGroup", "vineGrowTip",
      "vineRoot1", "vineRoot2", "vineRoot3", "vineRoot4",
      "bgCategoryStage", "bgWordA", "bgWordB", "ribbonLayer",
      "gridProductCaption", "gridCaptionTitleBtn", "gridProdTitle", "gridProdPrice", "gridProdMrp", "gridQuickAddBtn", "gridAddTxt",
      "listViewport", "listStoryBar", "listStoryFill", "listHeroStage", "listHeroImg", "listHeroVideo", "listAyurvedaSceneLayer", "listAyurvedaSceneImg",
      "listReelLayer", "listReelImgA", "listReelImgB",
      "listSunRaysLayer", "listSunRaysPivot", "listSunRaysRotator", "listWheelStage", "listWheelHubBtn", "listWheelArcProg", "listWheelCatText", "listWheelCatName", "listWheelCards", "listCirclesTrack", "listProductCaption", "listCaptionTitleBtn", "listHeroName", "listHeroPrice", "listHeroMrp", "listAddBagBtn", "listAddTxt",
      "siteHeader", "menuToggleBtn", "headerLockup", "headerLogoImg", "headerWordmark",
      "userToggleBtn", "cartToggleBtn", "cartCountBadge",
      "dtThemeColorMeta", "cornerMenuScrim", "cornerMenuAnchor", "cornerMenuPanel", "cornerMenuInner", "menuCloseBtn", "menuUserBtn", "menuCareHours", "menuCareEmail", "pwaInstallRow", "pwaInstallBtn",
      "userMenuScrim", "userMenuAnchor", "userMenuPanel", "userMenuInner", "userScrollTopImg", "userScrollBotImg", "userCloseBtn",
      "accountNameLabel", "accountSubLabel", "accountNameInput", "accountPhoneInput", "accountLoginBtn", "accountOrdersList", "accountTrackBtn", "accountBagBtn", "accountFaqBtn",
      "pdpZoomBackdrop", "pdpZoomGhost", "pdpZoomGhostImg", "pdpPage", "pdpAmbientImg", "pdpBackBtn", "pdpBackLabel", "pdpLogoBtn", "pdpLogoImg", "pdpShareBtn", "pdpCartBtn", "pdpBagCount",
      "pdpStageShell", "pdpMediaFrame", "pdpSliderTrack", "pdpHeroVideo", "pdpReelLayer", "pdpReelImgA", "pdpReelImgB",
      "pdpSlideDots", "pdpPlayToggleBtn", "pdpPlayRingProg", "pdpPlayIcon", "pdpPauseIcon",
      "pdpHeroUsps", "pdpTitleKicker", "pdpTopPriceHint", "pdpScrollContainer", "pdpHeroSpacer", "pdpInlineTabBar", "pdpInlineSoundBtn", "pdpTabScrim", "pdpSwipeCue", "pdpInfoDock", "pdpSheetHandleBtn", "pdpSheetCueTxt", "pdpCollapsedStoryRow", "pdpCollapsedStory", "pdpReadMoreBtn", "pdpSheetScroll", "pdpSheetLead", "pdpSheetBenefits", "pdpVarActiveHint", "pdpFrozenBar", "pdpDrawerTopBar", "pdpDrawerProdName", "pdpDrawerTabTag", "pdpHerbariumBanner", "pdpHerbBannerImg", "pdpHerbBannerTitle", "pdpHerbBannerSub", "pdpInfoName", "pdpReviewTriggerBtn", "pdpRatingNum", "pdpReviewCountTxt",
      "pdpPriceVal", "pdpMrpVal", "pdpDiscountBadge", "pdpVariantsRow", "pdpQtyDec", "pdpQtyVal", "pdpQtyInc", "pdpAddCartBtn", "pdpAddCartLabel",
      "pdpTabOverlay", "pdpOverlayHeader", "pdpPullCueTop", "pdpPullCueTopTxt", "pdpPullCueBot", "pdpPullCueBotTxt", "pdpPullProgBar", "pdpOverlayTabsPill", "pdpOvCurvedNotch", "pdpOverlayCloseBtn", "pdpOverlayFrame", "pdpOverlayScroll",
      "pdpPanelDetails", "pdpPanelIngredients", "pdpPanelReviews", "pdpPanelFaq",
      "pdpCatKicker", "pdpStockTag", "pdpDetSolutionWord", "pdpDetFormulaBar", "pdpStoryText", "pdpDetBenefitsGrid", "pdpDetArchSub", "pdpDetRitualArch", "pdpDetRitualTip", "pdpDetJourneyTitle", "pdpDetMilestoneArc", "pdpMetaGrid", "pdpBatchPassportBtn", "pdpPassportTitle", "pdpPassportSub", "pdpDetNotesBlock", "pdpRelatedBlock", "pdpRelatedStrip",
      "pdpIngTapHint", "pdpHerbsRow", "pdpIngMonograph", "pdpMonoTitle", "pdpMonoSubtitle", "pdpMonoBenefits", "pdpMonoCautionHead", "pdpMonoCautionRow", "pdpMonoSynergyGrid", "pdpMonoBestUsed", "pdpIngDeepKicker", "pdpIngDeepPara", "pdpIngPointersList", "pdpRevBigScore", "pdpRevBadgeSub", "pdpRevParamsTrack", "pdpRevPhotoRow", "pdpRevPhotoStack", "pdpRatingPill", "pdpRevIndexPill", "pdpRevSortSelect", "pdpReviewsList", "pdpRevLightbox", "pdpRevLbTitle", "pdpRevLbClose", "pdpRevLbHero", "pdpRevLbHeroImg", "pdpRevLbCaption", "pdpRevLbGrid", "pdpFaqCountPill", "pdpFaqsList", "pdpSwipeHint",
      "pdpWhitePill", "pdpPillRestoreBtn", "pdpPillThumb", "pdpPillName", "pdpPillPrice", "pdpPillAddBtn", "pdpSoundBtn",
      "catPopupScrim", "bottomDock", "btnViewGrid", "btnViewList", "catPopup", "catPillBtn", "catPillLabel", "soundToggleBtn",
      "cartScrim", "cartDrawerAnchor", "cartDrawerPanel", "cartDrawerInner", "cartNatureBg", "cartNatureBgImg", "cartBackToBagBtn", "cartDrawerKicker", "cartHeaderMeta", "cartCloseBtn",
      "cartScrollBody", "cartNatureStage", "cartStageCounter", "cartStageCurNum", "cartStageTotNum", "cartShowcaseTrack", "cartStageDetails",
      "cartStageName", "cartStageSize", "cartStageSale", "cartStageMrp", "cartStageOff", "cartStageLineTotal", "cartStageQtyDec", "cartStageQtyVal", "cartStageQtyInc", "cartStageSwipeCue", "cartStageThumbs", "cartStageEmpty", "cartEmptyExploreBtn",
      "cartChkCompactWrap", "cartChkCompactBtn", "cartChkMiniThumbs", "cartChkCompactCount", "cartChkCompactSub", "cartChkCompactChev",
      "cartItemsList", "cartThumbsUpsellBar", "cartBagExtras", "cartUpsellToggleRow", "cartUpsellToggleBtn", "cartUpsellCloseBtn", "cartUpsellCount", "cartUpsellBlock", "cartUpsellStrip", "cartPromiseNotes",
      "cartCheckoutBody", "checkoutForm", "chkName", "chkPhone", "chkEmail", "chkAddress", "chkCity", "chkPincode", "chkState",
      "chkOptToggle", "chkOptionalWrap", "chkCouponSection", "chkCouponToggleBtn", "chkCouponToggleTxt", "chkCouponExpand", "chkCouponInput", "chkApplyCouponBtn", "chkCouponMsg", "payCardUpi", "payUpiBadge", "payUpiHint", "payCardCod", "payCodHint", "payCodNotice",
      "chkSubVal", "chkOnlineDiscRow", "chkOnlineDiscVal", "chkDiscRow", "chkDiscVal", "chkShipLabel", "chkShipVal", "chkTotalVal", "chkErrorMsg", "chkPlaceOrderBtn", "chkPlaceOrderTxt", "chkPlaceTotalVal",
      "cartSuccessBody", "successOrderIdLine", "successSummaryBox", "successWaBtn", "successTrackBtn", "successContinueBtn",
      "cartFooter", "cartBagSummary", "cartChkSummary", "chkFooterBillWrap", "chkBillDrawer", "chkBillToggleBtn", "chkStripTotalVal", "chkStripSaveBadge", "chkStripHint", "cartBagBtns", "cartChkBtns", "cartChkBackBtn", "cartSubtotalVal", "cartCheckoutTotalVal", "cartShipHint", "cartShopMoreBtn", "cartCheckoutBtn",
      "infoScrim", "infoSheet", "infoSheetKicker", "infoSheetTitle", "infoSheetBody", "infoBackBtn", "infoCloseBtn",
      "dtToast",
      "loaderOverlay", "loaderWash", "loaderPortalOuter", "loaderPortalInner", "skipBtn",
      "loaderCenter", "emblemWrap", "loaderSub", "progressFill", "counterText"
    ].forEach(function (id) { dom[id] = $(id); });

    bootstrapCatalogFromCache();
    try { checkInitialDeepLink(); } catch (e) {}
    initPwa();

    window.addEventListener("dt-audio-state", function (ev) {
      syncAudioButtons(!!(ev.detail && ev.detail.playing));
    });
    function handleSoundToggle() {
      var playing = false;
      if (window.DT_AUDIO && typeof window.DT_AUDIO.toggle === "function") {
        playing = window.DT_AUDIO.toggle();
      } else if (window.DT_SFX) {
        playing = window.DT_SFX.isMuted();
      }
      if (window.DT_SFX) {
        window.DT_SFX.setMuted(!playing);
        if (playing) window.DT_SFX.play("chime");
      }
      userManuallyMutedAudio = !playing;
      syncAudioButtons(playing);
      showToast(playing ? "Ambient & chimes on" : "Sound muted");
    }
    dom.soundToggleBtn.addEventListener("click", handleSoundToggle);
    dom.pdpSoundBtn.addEventListener("click", handleSoundToggle);
    if (dom.pdpInlineSoundBtn) dom.pdpInlineSoundBtn.addEventListener("click", handleSoundToggle);
    if (dom.pdpTabScrim) dom.pdpTabScrim.addEventListener("click", function () { hapticClose(); setPdpTab(null); });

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
    window.addEventListener("hashchange", function () {
      var pid = extractProductIdFromLocation();
      if (!pid) return;
      if (state.pdpOpen && state.pdpProduct && state.pdpProduct.id === pid) return;
      var found = PRODUCTS.find(function (p) { return p.id === pid; });
      if (found) {
        if (state.pdpOpen) closeProductPage();
        openedFromDirectLink = true;
        openProductPage(found, null, state.view, { isDirect: true });
      } else {
        pendingDeepLinkId = pid;
        openedFromDirectLink = true;
        fetchLiveCatalog();
      }
    });

    initAyurvedaSceneArt();
    initVineFoliage();
    buildRibbon();
    attachControls();
    renderCatPopup();
    updateCartBadge();
    applyTranslations();
    applyServerPaperTheme(STORE_SETTINGS.paper_theme_mode || "auto");

    var userManuallyMutedAudio = false;
    function tryAutoStartAmbientMusic() {
      if (userManuallyMutedAudio || document.hidden) return;
      if (!window.DT_AUDIO) return;
      try {
        if (typeof window.DT_AUDIO.isPlaying === "function" && window.DT_AUDIO.isPlaying()) {
          syncAudioButtons(true);
          return;
        }
        if (typeof window.DT_AUDIO.enableAutoPlay === "function") window.DT_AUDIO.enableAutoPlay();
        if (typeof window.DT_AUDIO.play === "function") {
          var p = window.DT_AUDIO.play();
          if (p && typeof p.catch === "function") p.catch(function () {});
        } else if (typeof window.DT_AUDIO.toggle === "function" && !(typeof window.DT_AUDIO.isPlaying === "function" && window.DT_AUDIO.isPlaying())) {
          window.DT_AUDIO.toggle();
        }
        if (typeof window.DT_AUDIO.isPlaying === "function") {
          syncAudioButtons(window.DT_AUDIO.isPlaying());
        }
      } catch (e) {}
    }

    // Attempt immediate autoplay on load (and again after live settings audio URL arrives)
    tryAutoStartAmbientMusic();
    window.addEventListener("load", function () {
      setTimeout(tryAutoStartAmbientMusic, 120);
    }, { once: true });

    // Mobile browsers block unmuted autoplay before first gesture -> start seamlessly on very first touch/click/key!
    function onFirstAudioUnlock() {
      if (userManuallyMutedAudio) return;
      tryAutoStartAmbientMusic();
      if (window.DT_AUDIO && typeof window.DT_AUDIO.isPlaying === "function" && window.DT_AUDIO.isPlaying()) {
        ["pointerdown", "touchstart", "click", "keydown"].forEach(function (evName) {
          window.removeEventListener(evName, onFirstAudioUnlock, true);
        });
      }
    }
    ["pointerdown", "touchstart", "click", "keydown"].forEach(function (evName) {
      window.addEventListener(evName, onFirstAudioUnlock, { capture: true, passive: true });
    });
    syncLiveCareAndCmsUI();

    dom.skipBtn.addEventListener("click", finishLoaderImmediately);

    // Header Drawers
    dom.menuToggleBtn.addEventListener("click", function () { if (state.infoOpen) { closeInfoSheet(false); openMenu(); } else if (state.menuOpen) closeMenu(false, false); else openMenu(); });
    if (dom.pdpBatchPassportBtn) dom.pdpBatchPassportBtn.addEventListener("click", function () { if (window.DT_PHASE2 && state.pdpProduct) window.DT_PHASE2.openBatchPassport(state.pdpProduct); });
    dom.menuCloseBtn.addEventListener("click", function () { closeMenu(false, false); });
    if (dom.menuUserBtn) {
      dom.menuUserBtn.addEventListener("click", function () {
        closeMenu(false, true);
        openUserMenu();
      });
    }
    dom.cornerMenuScrim.addEventListener("click", function () { closeMenu(true, false); });


    dom.userToggleBtn.addEventListener("click", function () { if (state.userOpen) closeUserMenu(false, false); else openUserMenu(); });
    dom.userCloseBtn.addEventListener("click", function () { closeUserMenu(false, false); });
    dom.userMenuScrim.addEventListener("click", function (ev) {
      ev.stopPropagation();
      // v69: Cross (×) button only closes Farmaan Login modal
    });
    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", syncFarmaanKeyboardViewport, { passive: true });
    }
    if (dom.userMenuPanel) {
      dom.userMenuPanel.addEventListener("focusin", function (ev) {
        if (ev.target && ev.target.matches && ev.target.matches("input, textarea, select")) {
          dom.userMenuPanel.classList.add("is-input-focused");
        }
      });
      dom.userMenuPanel.addEventListener("focusout", function () {
        setTimeout(function () {
          var ae = document.activeElement;
          var stillIn = Boolean(ae && dom.userMenuPanel.contains(ae) && ae.matches && ae.matches("input, textarea, select"));
          dom.userMenuPanel.classList.toggle("is-input-focused", stillIn);
        }, 120);
      });
    }

    dom.headerLockup.addEventListener("click", function () {
      if (state.pdpOpen) closeProductPage();
      closeAllPopups();
      if (state.view === "list") switchView("grid");
      jumpToIndex(0);
    });
    dom.cartToggleBtn.addEventListener("click", function () { if (state.cartOpen) closeCartDrawer(false, false); else openCartDrawer(); });

    document.querySelectorAll("[data-menu-action]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var act = btn.getAttribute("data-menu-action");
        if (act === "home") {
          closeMenu(false, false);
          if (state.pdpOpen) closeProductPage();
          if (state.view === "list") switchView("grid");
          else jumpToIndex(0);
        } else if (act === "about" || act === "story" || act === "track" || act === "faq") {
          openInfoSheet(act);
        } else if (act === "support") {
          closeMenu(false, false);
          window.open("https://wa.me/" + STORE_SETTINGS.whatsapp_phone + "?text=" + encodeURIComponent("Namaste! Mujhe Dharatatva products ke baare mein jaankari chahiye."), "_blank", "noopener,noreferrer");
        } else if (act === "replay") {
          runSequence(true);
        }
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

    // Account login & profile submit handled by js/customer-auth.js (DT_AUTH)
    if (dom.accountTrackBtn) dom.accountTrackBtn.addEventListener("click", function () { openInfoSheet("track"); });
    if (dom.accountBagBtn) dom.accountBagBtn.addEventListener("click", openCartDrawer);
    if (dom.accountFaqBtn) dom.accountFaqBtn.addEventListener("click", function () { openInfoSheet("faq"); });

    // Grid & List Captions
    dom.gridCaptionTitleBtn.addEventListener("click", function () {
      var n = nodes[activeProdIdx];
      if (n && n.prod) openProductPage(n.prod, n.el.getBoundingClientRect(), "grid");
    });
    dom.gridQuickAddBtn.addEventListener("click", function (ev) {
      ev.stopPropagation();
      var n = nodes[activeProdIdx];
      if (n && n.prod) addToCart(n.prod, null, null, 1, { openDrawer: false, sourceEl: dom.gridQuickAddBtn });
    });

    dom.listCaptionTitleBtn.addEventListener("click", function () {
      var node = nodes[state.listIndex];
      var wn = listWheelNodes[state.listIndex];
      var rect = wn && wn.el ? wn.el.getBoundingClientRect() : null;
      if (node && node.prod) openProductPage(node.prod, rect, "list");
    });
    dom.listAddBagBtn.addEventListener("click", function (ev) {
      ev.stopPropagation();
      var node = nodes[state.listIndex];
      if (node && node.prod) addToCart(node.prod, null, null, 1, { openDrawer: false, sourceEl: dom.listAddBagBtn });
    });

    // PDP Chrome, Play/Pause, 4-Tab Overlay & Compact White Pill
    dom.pdpBackBtn.addEventListener("click", function () { hapticClose(); closeProductPage(); });
    if (dom.pdpLogoBtn) {
      dom.pdpLogoBtn.addEventListener("click", function () {
        hapticClose();
        closeProductPage();
        closeAllPopups();
        if (state.view === "list") switchView("grid");
        jumpToIndex(0);
      });
    }
    dom.pdpShareBtn.addEventListener("click", shareActiveProduct);
    dom.pdpCartBtn.addEventListener("click", function () { if (state.cartOpen) closeCartDrawer(false, false); else openCartDrawer(); });
    dom.pdpPlayToggleBtn.addEventListener("click", function (ev) {
      ev.stopPropagation();
      togglePdpHeroMedia();
    });
    dom.pdpReviewTriggerBtn.addEventListener("click", function () {
      setPdpTab("reviews");
    });
    dom.pdpOverlayCloseBtn.addEventListener("click", function () {
      hapticClose();
      setPdpTab(null);
    });
    dom.pdpPillRestoreBtn.addEventListener("click", function () {
      setPdpTab(null);
    });
    dom.pdpRevSortSelect.addEventListener("change", function () {
      state.pdpRevSort = dom.pdpRevSortSelect.value || "recent";
      if (state.pdpProduct) renderPdpReviewsSection(state.pdpProduct);
    });
    var revScrollRaf = false;
    dom.pdpReviewsList.addEventListener("scroll", function () {
      if (revScrollRaf) return;
      revScrollRaf = true;
      requestAnimationFrame(function () {
        revScrollRaf = false;
        syncCenteredReviewCard();
      });
    }, { passive: true });
    dom.pdpRevLbClose.addEventListener("click", function () { hapticClose(); closeRevLightbox(); });


    document.querySelectorAll("[data-pdp-tab]").forEach(function (tabBtn) {
      tabBtn.addEventListener("click", function () {
        setPdpTab(tabBtn.getAttribute("data-pdp-tab"));
      });
    });

    dom.pdpQtyDec.addEventListener("click", function () {
      try { if (navigator.vibrate) navigator.vibrate(10); } catch (e) {}
      if (state.pdpQty > 1) { state.pdpQty -= 1; sfx("cartStep"); syncPdpCardValues(); }
    });
    dom.pdpQtyInc.addEventListener("click", function () {
      try { if (navigator.vibrate) navigator.vibrate(10); } catch (e) {}
      if (state.pdpQty < 10) { state.pdpQty += 1; sfx("cartStep"); syncPdpCardValues(); }
    });
    function handlePdpAddCurrent() {
      if (!state.pdpProduct) return;
      var info = getActivePdpPrice();
      if (info.stockQty <= 0) { showToast(t("outOfStock")); return; }
      var q = state.pdpQty;
      state.pdpQty = 1;
      syncPdpCardValues();
      addToCart(state.pdpProduct, info.size, info.price, q, { sourceEl: dom.pdpAddCartBtn });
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
    dom.cartShopMoreBtn.addEventListener("click", function () {
      closeCartDrawer(false, false);
    });
    if (dom.cartEmptyExploreBtn) {
      dom.cartEmptyExploreBtn.addEventListener("click", function () { closeCartDrawer(false, false); });
    }
    function autoCollapseUpsellOnShowcase() {
      if (!state.cartUpsellOpen) return;
      state.cartUpsellOpen = false;
      syncCartUpsellUI();
    }
    if (dom.cartShowcaseTrack) {
      dom.cartShowcaseTrack.addEventListener("pointerdown", autoCollapseUpsellOnShowcase, { passive: true });
      dom.cartShowcaseTrack.addEventListener("touchstart", autoCollapseUpsellOnShowcase, { passive: true });
      dom.cartShowcaseTrack.addEventListener("scroll", function () {
        autoCollapseUpsellOnShowcase();
        if (cartStageScrollRaf) return;
        cartStageScrollRaf = true;
        requestAnimationFrame(function () {
          cartStageScrollRaf = false;
          handleCartShowcaseScroll();
        });
      }, { passive: true });
    }

    if (dom.cartUpsellToggleBtn) {
      dom.cartUpsellToggleBtn.addEventListener("click", function () {
        sfx("cartStep");
        try { if (navigator.vibrate) navigator.vibrate(8); } catch (e) {}
        state.cartUpsellOpen = !state.cartUpsellOpen;
        syncCartUpsellUI();
        if (state.cartUpsellOpen && dom.cartUpsellBlock) {
          setTimeout(function () {
            try { dom.cartUpsellBlock.scrollIntoView({ behavior: "smooth", block: "nearest" }); } catch (e) {}
          }, 80);
        }
      });
    }
    if (dom.cartUpsellCloseBtn) {
      dom.cartUpsellCloseBtn.addEventListener("click", function () {
        sfx("cartStep");
        state.cartUpsellOpen = false;
        syncCartUpsellUI();
      });
    }
    if (dom.cartChkCompactBtn) {
      dom.cartChkCompactBtn.addEventListener("click", function () {
        sfx("cartStep");
        state.cartChkItemsExpanded = !state.cartChkItemsExpanded;
        dom.cartChkCompactBtn.setAttribute("aria-expanded", String(state.cartChkItemsExpanded));
        if (dom.cartChkCompactWrap) dom.cartChkCompactWrap.classList.toggle("is-expanded", state.cartChkItemsExpanded);
        if (dom.cartItemsList) dom.cartItemsList.hidden = !state.cartChkItemsExpanded;
        renderCartCompactCheckoutBar(getCartSubtotal());
      });
    }
    dom.cartCheckoutBtn.addEventListener("click", function () {
      if (!state.cart.length) return;
      sfx("checkoutStart");
      setCartStep("checkout");
    });

    if (dom.chkBillToggleBtn) {
      dom.chkBillToggleBtn.addEventListener("click", function () {
        sfx("cartStep");
        try { if (navigator.vibrate) navigator.vibrate(7); } catch (e) {}
        setChkBillDrawerOpen(!state.chkBillOpen);
      });
    }
    if (dom.cartCheckoutBody && dom.cartScrollBody) {
      dom.cartCheckoutBody.addEventListener("focusin", function (ev) {
        var inp = ev.target;
        if (!inp || !inp.matches || !inp.matches("input, textarea")) return;
        setTimeout(function () {
          if (state.cartStep !== "checkout" || !dom.cartScrollBody) return;
          var scRect = dom.cartScrollBody.getBoundingClientRect();
          var inRect = inp.getBoundingClientRect();
          if (inRect.bottom > scRect.bottom - 20 || inRect.top < scRect.top + 14) {
            var targetTop = dom.cartScrollBody.scrollTop + (inRect.top - scRect.top) - (scRect.height * 0.30);
            dom.cartScrollBody.scrollTo({ top: Math.max(0, targetTop), behavior: "smooth" });
          }
        }, 260);
      });
    }
    if (dom.chkCouponToggleBtn && dom.chkCouponExpand) {
      dom.chkCouponToggleBtn.addEventListener("click", function () {
        var willShow = dom.chkCouponExpand.hidden;
        dom.chkCouponExpand.hidden = !willShow;
        dom.chkCouponToggleBtn.setAttribute("aria-expanded", String(willShow));
        if (willShow && dom.chkCouponInput) setTimeout(function () { dom.chkCouponInput.focus(); }, 40);
      });
    }
    ["chkName", "chkPhone", "chkPincode", "chkCity", "chkAddress"].forEach(function (fid) {
      var el = $(fid);
      if (el) el.addEventListener("input", function () { clearSingleCheckoutFieldError(fid); });
    });
    if (dom.chkPincode) {
      dom.chkPincode.addEventListener("input", syncPincodeCodState);
      dom.chkPincode.addEventListener("blur", syncPincodeCodState);
    }
    var abandonedCaptureTimer = null;
    function scheduleAbandonedCapture() {
      clearTimeout(abandonedCaptureTimer);
      abandonedCaptureTimer = setTimeout(function () {
        if (!state.cartOpen || state.cartStep !== "checkout" || !state.cart.length) return;
        var ph = (dom.chkPhone && dom.chkPhone.value || "").replace(/\D/g, "").slice(-10);
        if (ph.length !== 10) return;
        var pr = calcCheckoutPricing();
        fetch("/api/abandoned", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "capture",
            phone: ph,
            name: (dom.chkName && dom.chkName.value || "").trim(),
            email: (dom.chkEmail && dom.chkEmail.value || "").trim(),
            city: (dom.chkCity && dom.chkCity.value || "").trim(),
            pincode: (dom.chkPincode && dom.chkPincode.value || "").replace(/\D/g, ""),
            total_amount: pr.total,
            items: state.cart.map(function (c) { return { id: c.id, name: c.name, size: c.size, qty: c.qty, price: c.price }; })
          })
        }).catch(function () {});
      }, 2200);
    }
    ["chkPhone", "chkName", "chkPincode", "chkCity"].forEach(function (fid) {
      if (dom[fid]) dom[fid].addEventListener("blur", scheduleAbandonedCapture);
    });
    dom.chkApplyCouponBtn.addEventListener("click", applyCouponInput);
    document.querySelectorAll('input[name="payMode"]').forEach(function (rad) {
      rad.addEventListener("change", function () {
        if (rad.value === "COD" && !STORE_SETTINGS.cod_enabled) {
          var pin = (dom.chkPincode && dom.chkPincode.value || "").replace(/\D/g, "");
          if (pin.length === 6) {
            syncPincodeCodState();
            return;
          }
        }
        state.paymentMode = rad.value === "COD" ? "COD" : "UPI";
        updateCheckoutTotals();
      });
    });
    dom.checkoutForm.addEventListener("submit", handleCheckoutSubmit);
    if (dom.cartChkBackBtn) {
      dom.cartChkBackBtn.addEventListener("click", function () { closeCartDrawer(false, false); });
    }
    if (dom.chkPlaceOrderBtn) {
      dom.chkPlaceOrderBtn.addEventListener("click", function () { handleCheckoutSubmit(); });
    }

    dom.successWaBtn.addEventListener("click", function () {
      var o = state.lastOrder;
      if (!o) return;
      var msg = "Hi Dharatatva, please send my Invoice & Live Tracking for Order #" + o.id;
      window.open("https://wa.me/" + STORE_SETTINGS.whatsapp_phone + "?text=" + encodeURIComponent(msg), "_blank", "noopener,noreferrer");
    });
    if (dom.successTrackBtn) dom.successTrackBtn.addEventListener("click", function () {
      var o = state.lastOrder;
      closeCartDrawer(false, true);
      if (o) openInfoSheet("track", o.id, o.phone);
    });
    dom.successContinueBtn.addEventListener("click", function () { closeCartDrawer(false, false); });

    dom.infoScrim.addEventListener("click", function () { closeInfoSheet(false); });
    dom.infoCloseBtn.addEventListener("click", function () { hapticClose(); closeInfoSheet(false); });
    if (dom.infoBackBtn) {
      dom.infoBackBtn.addEventListener("click", function () {
        try { if (navigator.vibrate) navigator.vibrate(7); } catch (e) {}
        closeInfoSheet(true);
      });
    }

    // Resize & Orientation Handler (including open drawers!)
    function onViewportChange() {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        calcMetrics();
        if (!riseActive && !loaderActive && state.view === "grid") renderRibbon(null);
        if (state.pdpOpen && state.pdpActiveTab) positionOverlayCurvedNotch(state.pdpActiveTab);
      }, 100);
    }
    window.addEventListener("resize", onViewportChange);
    window.addEventListener("orientationchange", onViewportChange);

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        if (window.DT_PHASE2 && window.DT_PHASE2.isPassportOpen()) window.DT_PHASE2.closeBatchPassport();
        else if (state.cartOpen) closeCartDrawer(false, false);
        else if (state.infoOpen) closeInfoSheet();
        else if (state.menuOpen || state.userOpen || state.catPopupOpen) closeAllPopups();
        else if (state.pdpRevLightboxOpen) closeRevLightbox();
        else if (state.pdpOpen && state.pdpActiveTab) setPdpTab(null);
        else if (state.pdpOpen) closeProductPage();
      }
    });

    // Clean v46 Bridge for js/customer-auth.js (Auth, Account Hub, Saved Address Slider)
    window.DT_BRIDGE = {
      getState: function () { return state; },
      getSettings: function () { return STORE_SETTINGS; },
      getProducts: function () { return PRODUCTS; },
      saveProfile: saveProfile,
      clearDeviceProfile: function () {
        state.profile = { name: "", phone: "", email: "", address: "", city: "", state: "", pincode: "" };
        try {
          localStorage.removeItem("dt_customer_profile");
          localStorage.removeItem("dt_saved_addresses");
          localStorage.removeItem("dt_v11_phone");
          localStorage.removeItem("dt_v10_phone");
        } catch (e) {}
        ["chkName", "chkPhone", "chkEmail", "chkAddress", "chkCity", "chkState", "chkPincode"].forEach(function (k) {
          if (dom[k]) dom[k].value = "";
        });
        var uBar = $("chkUnlockBar");
        if (uBar) uBar.hidden = true;
      },
      showToast: showToast,
      burstSparks: burstBotanicalSparks,
      fmtPrice: fmtPrice,
      esc: esc,
      addToCart: addToCart,
      openInfoSheet: openInfoSheet,
      openCartDrawer: openCartDrawer,
      openProductPage: openProductPage,
      closeAllPopups: closeAllPopups,
      resolveProductArchetype: resolveProductArchetype,
      pushOverlayHistory: pushOverlayHistory,
      clearOverlayHashIfMatches: clearOverlayHashIfMatches,
      closeUserMenu: function () { closeUserMenu(false, false); },
      syncFarmaanMetrics: syncFarmaanScrollMetrics,
      syncPincodeCodState: syncPincodeCodState,
      setCartStep: setCartStep,
      applyRewardVoucher: function (voucher) {
        if (!voucher || !voucher.code) return;
        var found = LIVE_COUPONS.find(function (c) { return c.code === voucher.code; });
        if (!found) {
          found = { code: voucher.code, type: "flat", value: Number(voucher.value) || 50, minOrder: Number(voucher.min_order) || 499, maxDiscount: Number(voucher.value) || 50 };
          LIVE_COUPONS.push(found);
        }
        state.appliedCoupon = found;
        if (dom.chkCouponInput) dom.chkCouponInput.value = found.code;
        updateCheckoutTotals();
      },
      refreshCatalog: fetchLiveCatalog
    };
    if (window.DT_AUTH && typeof window.DT_AUTH.init === "function") {
      window.DT_AUTH.init();
    }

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
