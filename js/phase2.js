/**
 * Dharatatva v56 — Phase 2: Conversion & Retention Pack
 * 1. 3-Tap "Apothecary Ritual Finder" (15-second guided match -> 1-tap Add Full Ritual)
 * 2. Interactive "Batch & Craft Passport" (Herb Origin, Preparation Vidhi & 0% Preservative Seal)
 */
(function () {
  "use strict";

  var $ = function (id) { return document.getElementById(id); };

  var finder = {
    open: false,
    step: 1,       // 1 = Who, 2 = Need, 3 = Style, 4 = Result
    who: "",       // men | women | kids | health
    need: "",      // dynamic need id
    style: "",     // express | full
    matched: []
  };

  var passportOpen = false;

  function bridge() { return window.DT_BRIDGE || {}; }
  function esc(s) {
    if (bridge().esc) return bridge().esc(s);
    return String(s === null || s === undefined ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function fmtPrice(v) { return bridge().fmtPrice ? bridge().fmtPrice(v) : ("₹" + Number(v || 0).toLocaleString("en-IN")); }
  function sfx(name) { if (window.DT_SFX && typeof window.DT_SFX.play === "function") window.DT_SFX.play(name); }
  function toast(msg) { if (bridge().showToast) bridge().showToast(msg); }

  function isOos(p) {
    if (!p) return true;
    if (Array.isArray(p.variants) && p.variants.length) {
      return p.variants.every(function (v) { return v.stockQty !== undefined && Number(v.stockQty) <= 0; });
    }
    return p.stockQty !== undefined && Number(p.stockQty) <= 0;
  }

  /* ==================== 1. 3-TAP APOTHECARY RITUAL FINDER ==================== */
  var WHO_OPTIONS = [
    {
      id: "men", title: "Men", sub: "Cleanse, oil control & grooming",
      ico: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="10" cy="14" r="5"></circle><path d="M19 5l-5.4 5.4"></path><path d="M15 5h4v4"></path></svg>'
    },
    {
      id: "women", title: "Women", sub: "Radiance, softness & hair care",
      ico: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="9" r="5"></circle><path d="M12 14v7"></path><path d="M9 18h6"></path></svg>'
    },
    {
      id: "kids", title: "Kids", sub: "Ultra-gentle tear-free botanicals",
      ico: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8"></circle><path d="M9 10h.01"></path><path d="M15 10h.01"></path><path d="M9 14.5c.8 1.2 1.8 1.8 3 1.8s2.2-.6 3-1.8"></path></svg>'
    },
    {
      id: "health", title: "Health & Gut", sub: "Granular churnas & daily vitality",
      ico: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"></path><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"></path></svg>'
    }
  ];

  var NEEDS_BY_WHO = {
    men: [
      { id: "acne", title: "Oil & Acne Control", sub: "Neem, vetiver & pore clarity", kw: ["neem", "vetiver", "face wash", "cleanser", "scrub", "charcoal"] },
      { id: "glow", title: "Daily Hydration & Calm", sub: "Matte kokum moisture & post-sun", kw: ["kokum", "moisturizer", "sandalwood", "cream", "aloe", "face wash"] },
      { id: "hair", title: "Hair Fall & Scalp Roots", sub: "Slow-infused oils & mild wash", kw: ["oil", "hair", "bhringraj", "amla", "shampoo", "elixir"] },
      { id: "complete", title: "All-in-One Daily Care", sub: "Cleanse + hydrate + inner balance", kw: ["face wash", "moisturizer", "oil", "body", "herb-o-care"] }
    ],
    women: [
      { id: "glow", title: "Natural Glow & Tone", sub: "Kesar, kumkumadi & bright ubtan", kw: ["saffron", "kesar", "kumkum", "ubtan", "glow", "rose", "moisturizer", "face wash"] },
      { id: "acne", title: "Clear Pores & Calm Skin", sub: "Gentle botanical cleanse & balance", kw: ["neem", "tulsi", "face wash", "mask", "ubtan", "sandalwood"] },
      { id: "hair", title: "Long, Lustrous Hair", sub: "Bhringraj tailam & herbal wash", kw: ["hair", "oil", "bhringraj", "amla", "shampoo", "hibiscus"] },
      { id: "complete", title: "Complete Self-Care Ritual", sub: "AM radiance + PM nourishment", kw: ["face", "moisturizer", "oil", "ubtan", "depilatory", "health"] }
    ],
    kids: [
      { id: "wash", title: "Gentle Daily Wash", sub: "No harsh foam, soft cleansing", kw: ["wash", "cleanser", "shampoo", "mild", "soap", "baby", "kid"] },
      { id: "massage", title: "Nourishing Massage Oil", sub: "Warm cold-pressed bone & skin care", kw: ["oil", "massage", "almond", "sesame", "balm"] },
      { id: "barrier", title: "Soft Skin Moisture", sub: "Kokum & raw butter dryness shield", kw: ["moisturizer", "cream", "butter", "kokum", "lotion"] },
      { id: "complete", title: "Full Gentle Kid Ritual", sub: "Wash + massage + soft lock", kw: ["kid", "wash", "oil", "moisturizer"] }
    ],
    health: [
      { id: "digestion", title: "Digestion & Gut Rhythm", sub: "Light post-meal dark granules", kw: ["herb-o-care", "pet-o-care", "triphala", "churna", "granule", "gut", "digest"] },
      { id: "immunity", title: "Immunity & Daily Vitality", sub: "Seasonal shield & active mornings", kw: ["drop", "tulsi", "giloy", "amla", "ashwagandha", "herb-o-care", "rasayana"] },
      { id: "calm", title: "Stress & Restful Sleep", sub: "Adaptogenic roots for evening calm", kw: ["ashwagandha", "brahmi", "jatamansi", "oil", "granule", "herb-o-care"] },
      { id: "complete", title: "Complete Wellness Stack", sub: "Morning immunity + night balance", kw: ["herb-o-care", "pet-o-care", "triphala", "drop", "churna"] }
    ]
  };

  var STYLE_OPTIONS = [
    {
      id: "express",
      title: "2-Min Express Ritual",
      sub: "2 focused essentials — zero clutter, fast daily habit",
      badge: "2 PRODUCTS"
    },
    {
      id: "full",
      title: "Full Apothecary Ritual",
      sub: "3 synergistic steps — deep AM-to-PM Ayurvedic balance",
      badge: "3 PRODUCTS · BEST RESULTS"
    }
  ];

  function inferRoleTag(prod, idx) {
    var nm = String((prod && prod.name) || "").toLowerCase();
    var cat = String((prod && prod.category) || "").toLowerCase();
    if (cat === "health" || nm.indexOf("churna") !== -1 || nm.indexOf("granule") !== -1) return "PM INNER BALANCE";
    if (nm.indexOf("drop") !== -1) return "AM IMMUNITY";
    if (nm.indexOf("face wash") !== -1 || nm.indexOf("cleanser") !== -1) return "STEP · CLEANSE";
    if (nm.indexOf("shampoo") !== -1 || nm.indexOf("body wash") !== -1) return "STEP · PURIFY";
    if (nm.indexOf("moisturizer") !== -1 || nm.indexOf("cream") !== -1 || nm.indexOf("balm") !== -1) return "STEP · BARRIER LOCK";
    if (nm.indexOf("oil") !== -1 || nm.indexOf("elixir") !== -1) return "PM NOURISH OIL";
    if (nm.indexOf("ubtan") !== -1 || nm.indexOf("mask") !== -1 || nm.indexOf("scrub") !== -1) return "WEEKLY RENEWAL";
    return idx === 0 ? "CORE ESSENTIAL" : (idx === 1 ? "DAILY COMPANION" : "COMPLETER");
  }

  function computeMatchedRitual() {
    var all = (bridge().getProducts ? bridge().getProducts() : []).filter(function (p) { return !isOos(p); });
    if (!all.length) return [];

    var targetCount = finder.style === "full" ? 3 : 2;
    var needList = NEEDS_BY_WHO[finder.who] || NEEDS_BY_WHO.men;
    var needObj = needList.find(function (n) { return n.id === finder.need; }) || needList[0];
    var kws = (needObj && needObj.kw) || [];

    var scored = all.map(function (p) {
      var score = 0;
      var hay = (
        (p.name || "") + " " +
        (p.story || "") + " " +
        (Array.isArray(p.herbs) ? p.herbs.join(" ") : "") + " " +
        (p.category || "")
      ).toLowerCase();

      if (p.category === finder.who) score += 45;
      else if (finder.style === "full" && p.category === "health" && finder.who !== "health") score += 16;

      kws.forEach(function (kw) {
        if (hay.indexOf(kw) !== -1) score += 18;
      });
      if (p.featured) score += 5;
      return { prod: p, score: score };
    });

    scored.sort(function (a, b) { return b.score - a.score; });

    var picked = [];
    var usedArchetypes = {};
    var resolveArch = bridge().resolveProductArchetype || function () { return ""; };

    // First pass: prefer distinct archetypes so user gets a real routine (e.g. Wash + Moisturizer + Oil/Churna)
    for (var i = 0; i < scored.length && picked.length < targetCount; i++) {
      var cand = scored[i].prod;
      var arch = resolveArch(cand) || cand.id;
      if (!usedArchetypes[arch]) {
        usedArchetypes[arch] = true;
        picked.push(cand);
      }
    }
    // Second pass fallback if catalog has fewer unique archetypes
    for (var j = 0; j < scored.length && picked.length < targetCount; j++) {
      var cand2 = scored[j].prod;
      if (picked.indexOf(cand2) === -1) picked.push(cand2);
    }

    return picked;
  }

  function renderFinderStep() {
    var body = $("rfBody");
    var backBtn = $("rfBackBtn");
    var prog = $("rfStepDots");
    if (!body) return;

    if (backBtn) backBtn.hidden = finder.step <= 1;
    if (prog) {
      prog.querySelectorAll("i").forEach(function (dot, idx) {
        var stepNum = idx + 1;
        dot.classList.toggle("is-done", finder.step > stepNum);
        dot.classList.toggle("is-now", finder.step === stepNum || (finder.step === 4 && stepNum === 3));
      });
    }

    body.innerHTML = "";

    if (finder.step === 1) {
      body.innerHTML =
        '<div class="rf-q-head">' +
          '<span class="rf-step-tag">STEP 1 OF 3</span>' +
          '<h4>Kiske liye ritual chahiye?</h4>' +
          '<p>Choose who you are crafting this Ayurvedic routine for.</p>' +
        '</div>' +
        '<div class="rf-grid-2">' +
          WHO_OPTIONS.map(function (o) {
            return (
              '<button type="button" class="rf-opt-card' + (finder.who === o.id ? ' is-picked' : '') + '" data-rf-who="' + esc(o.id) + '">' +
                '<span class="rf-opt-ico">' + o.ico + '</span>' +
                '<strong>' + esc(o.title) + '</strong>' +
                '<small>' + esc(o.sub) + '</small>' +
              '</button>'
            );
          }).join("") +
        '</div>';

      body.querySelectorAll("[data-rf-who]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          sfx("cartStep");
          try { if (navigator.vibrate) navigator.vibrate(8); } catch (e) {}
          finder.who = btn.getAttribute("data-rf-who");
          finder.step = 2;
          renderFinderStep();
        });
      });
      return;
    }

    if (finder.step === 2) {
      var list = NEEDS_BY_WHO[finder.who] || NEEDS_BY_WHO.men;
      body.innerHTML =
        '<div class="rf-q-head">' +
          '<span class="rf-step-tag">STEP 2 OF 3 · ' + esc(finder.who.toUpperCase()) + '</span>' +
          '<h4>Sabse main need kya hai?</h4>' +
          '<p>Pick your primary focus so we match the exact herbs.</p>' +
        '</div>' +
        '<div class="rf-list-stack">' +
          list.map(function (n) {
            return (
              '<button type="button" class="rf-row-card' + (finder.need === n.id ? ' is-picked' : '') + '" data-rf-need="' + esc(n.id) + '">' +
                '<div class="rf-row-copy"><strong>' + esc(n.title) + '</strong><small>' + esc(n.sub) + '</small></div>' +
                '<span class="rf-row-arr" aria-hidden="true">›</span>' +
              '</button>'
            );
          }).join("") +
        '</div>';

      body.querySelectorAll("[data-rf-need]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          sfx("cartStep");
          try { if (navigator.vibrate) navigator.vibrate(8); } catch (e) {}
          finder.need = btn.getAttribute("data-rf-need");
          finder.step = 3;
          renderFinderStep();
        });
      });
      return;
    }

    if (finder.step === 3) {
      body.innerHTML =
        '<div class="rf-q-head">' +
          '<span class="rf-step-tag">STEP 3 OF 3 · ALMOST READY</span>' +
          '<h4>Aapka routine style kaisa ho?</h4>' +
          '<p>We will tailor your exact combo with zero extra fluff.</p>' +
        '</div>' +
        '<div class="rf-list-stack">' +
          STYLE_OPTIONS.map(function (s) {
            return (
              '<button type="button" class="rf-row-card is-tall" data-rf-style="' + esc(s.id) + '">' +
                '<div class="rf-row-copy">' +
                  '<span class="rf-style-badge">' + esc(s.badge) + '</span>' +
                  '<strong>' + esc(s.title) + '</strong>' +
                  '<small>' + esc(s.sub) + '</small>' +
                '</div>' +
                '<span class="rf-row-arr" aria-hidden="true">›</span>' +
              '</button>'
            );
          }).join("") +
        '</div>';

      body.querySelectorAll("[data-rf-style]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          try { if (navigator.vibrate) navigator.vibrate([10, 24, 10]); } catch (e) {}
          finder.style = btn.getAttribute("data-rf-style");
          finder.matched = computeMatchedRitual();
          finder.step = 4;
          renderFinderStep();
          sfx("rewardChime");
          if (bridge().burstSparks) bridge().burstSparks($("rfBody"), 10);
        });
      });
      return;
    }

    // STEP 4: Personalized Daily Ritual Result!
    var items = finder.matched || [];
    var total = items.reduce(function (s, p) { return s + (Number(p.price) || 0); }, 0);
    var totalMrp = items.reduce(function (s, p) { return s + (Number(p.mrp) || Number(p.price) || 0); }, 0);
    var save = Math.max(0, totalMrp - total);

    var cardsHtml = items.map(function (p, idx) {
      var role = inferRoleTag(p, idx);
      return (
        '<div class="rf-res-card" data-rf-pid="' + esc(p.id) + '">' +
          '<img src="' + esc(p.image) + '" alt="' + esc(p.name) + '" />' +
          '<div class="rf-res-meta">' +
            '<span class="rf-res-role">' + esc(role) + '</span>' +
            '<strong>' + esc(p.name) + '</strong>' +
            '<small>' + esc(p.sizeLabel || "") + ' · ' + esc((p.herbs || []).slice(0, 2).join(" · ")) + '</small>' +
          '</div>' +
          '<div class="rf-res-price">' +
            '<strong>' + esc(fmtPrice(p.price)) + '</strong>' +
            '<button type="button" class="rf-res-view" data-rf-open="' + esc(p.id) + '">Inspect</button>' +
          '</div>' +
        '</div>'
      );
    }).join("");

    body.innerHTML =
      '<div class="rf-q-head is-result">' +
        '<span class="rf-step-tag">YOUR PERSONALIZED MATCH</span>' +
        '<h4>Aapka Daily Ritual</h4>' +
        '<p>Crafted for <strong>' + esc(finder.who.toUpperCase()) + '</strong> · ' + (save > 0 ? ('Combo saves ' + esc(fmtPrice(save)) + ' on MRP') : '100% Natural · Small-Batch Fresh') + '</p>' +
      '</div>' +
      '<div class="rf-res-list">' + (cardsHtml || '<p class="rf-empty">Products are currently updating — explore the catalog directly.</p>') + '</div>' +
      '<div class="rf-res-actions">' +
        '<button type="button" id="rfRetakeBtn" class="rf-retake-btn">Retake</button>' +
        '<button type="button" id="rfAddAllBtn" class="rf-add-all-btn"' + (!items.length ? ' disabled' : '') + '>' +
          '<span>ADD FULL RITUAL · ' + esc(fmtPrice(total)) + '</span>' +
          '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="13 6 19 12 13 18"></polyline></svg>' +
        '</button>' +
      '</div>';

    body.querySelectorAll("[data-rf-open]").forEach(function (vb) {
      vb.addEventListener("click", function () {
        var pid = vb.getAttribute("data-rf-open");
        var prod = items.find(function (x) { return x.id === pid; });
        if (prod && bridge().openProductPage) {
          closeRitualFinder();
          bridge().openProductPage(prod, null, "grid");
        }
      });
    });

    var retakeBtn = $("rfRetakeBtn");
    if (retakeBtn) {
      retakeBtn.addEventListener("click", function () {
        sfx("cartStep");
        finder.step = 1;
        renderFinderStep();
      });
    }

    var addAllBtn = $("rfAddAllBtn");
    if (addAllBtn) {
      addAllBtn.addEventListener("click", function () {
        if (!items.length || !bridge().addToCart) return;
        closeRitualFinder();
        items.forEach(function (p, i) {
          var isLast = i === items.length - 1;
          setTimeout(function () {
            bridge().addToCart(p, p.sizeLabel, p.price, 1, {
              openDrawer: isLast,
              sourceEl: addAllBtn
            });
          }, i * 110);
        });
      });
    }
  }

  function openRitualFinder() {
    if (finder.open) return;
    if (bridge().closeAllPopups) bridge().closeAllPopups();
    finder.open = true;
    finder.step = 1;
    finder.who = "";
    finder.need = "";
    finder.style = "";
    finder.matched = [];
    renderFinderStep();
    sfx("paperOpen");

    if ($("ritualFinderScrim")) $("ritualFinderScrim").classList.add("is-open");
    if ($("ritualFinderSheet")) {
      $("ritualFinderSheet").classList.add("is-open");
      $("ritualFinderSheet").setAttribute("aria-hidden", "false");
    }
    if (bridge().pushOverlayHistory) bridge().pushOverlayHistory("ritual", "#ritual-finder");
  }

  function closeRitualFinder() {
    if (!finder.open) return;
    finder.open = false;
    if ($("ritualFinderScrim")) $("ritualFinderScrim").classList.remove("is-open");
    if ($("ritualFinderSheet")) {
      $("ritualFinderSheet").classList.remove("is-open");
      $("ritualFinderSheet").setAttribute("aria-hidden", "true");
    }
    if (bridge().clearOverlayHashIfMatches) bridge().clearOverlayHashIfMatches("#ritual-finder");
  }

  /* ==================== 2. INTERACTIVE "BATCH & CRAFT PASSPORT" (TRUST MOAT) ==================== */
  var HERB_ORIGINS = [
    { key: "kokum", region: "Ratnagiri, Konkan (MH)", note: "Sun-dried raw cold-pressed seed butter" },
    { key: "ashwagandha", region: "Neemuch / Nagaur (MP–RJ)", note: "Full-spectrum winter-harvest root" },
    { key: "saffron", region: "Pampore, Kashmir (J&K)", note: "Grade-A authentic crimson kesar threads" },
    { key: "kesar", region: "Pampore, Kashmir (J&K)", note: "Grade-A authentic crimson kesar threads" },
    { key: "vetiver", region: "Bharatpur Plains (RJ)", note: "Wild-dug aromatic khus root fibres" },
    { key: "khus", region: "Bharatpur Plains (RJ)", note: "Wild-dug aromatic khus root fibres" },
    { key: "neem", region: "Malwa Plateau (MP)", note: "Shade-dried organic bitter leaf decoction" },
    { key: "sandalwood", region: "Mysuru Forests (KA)", note: "Sustainably sourced cooling chandan heartwood" },
    { key: "amla", region: "Pratapgarh (UP)", note: "Sun-matured whole forest gooseberry" },
    { key: "bhringraj", region: "Satpura Belt (MP)", note: "Wild-harvested Keshraj whole herb" },
    { key: "triphala", region: "Central Indian Forests", note: "Balanced Amla · Haritaki · Bibhitaki trio" },
    { key: "tulsi", region: "Malwa Farms (MP)", note: "Sacred Rama & Krishna whole-leaf harvest" },
    { key: "turmeric", region: "Erode & Sangli", note: "High-curcumin wild kasturi & haldi rhizome" },
    { key: "haldi", region: "Erode & Sangli", note: "High-curcumin wild kasturi & haldi rhizome" },
    { key: "rose", region: "Pushkar Valley (RJ)", note: "Steam-distilled Damask gulab petals" },
    { key: "aloe", region: "Rajasthan Arid Belt", note: "Fresh inner-fillet cold-stabilized pulp" },
    { key: "giloy", region: "Vindhya Foothills (MP)", note: "Neem-climbing mature Guduchi stems" },
    { key: "moringa", region: "Madhya Pradesh", note: "Shade-dried nutrient-dense drumstick leaf" },
    { key: "reetha", region: "Himalayan Foothills", note: "Whole soapnut pericarp botanical saponins" },
    { key: "shikakai", region: "Central India", note: "Sun-dried whole pods for gentle scalp wash" }
  ];

  function resolveHerbOrigin(herbName) {
    var low = String(herbName || "").toLowerCase();
    for (var i = 0; i < HERB_ORIGINS.length; i++) {
      if (low.indexOf(HERB_ORIGINS[i].key) !== -1) return HERB_ORIGINS[i];
    }
    return { region: "Sourced Across India", note: "Small-batch ethically harvested whole botanical" };
  }

  function resolveCraftMethod(prod) {
    var resolveArch = bridge().resolveProductArchetype || function () { return ""; };
    var arch = resolveArch(prod);
    if (arch === "health-churna") {
      return {
        vidhi: "Slow-Dried Dark Granular Churna",
        vessel: "Food-Grade SS-304 Controlled Dehydration",
        detail: "Whole roots and fruits are coarse-granulated at low heat so volatile herbal oils stay sealed far longer than dusty fine powders."
      };
    }
    if (arch === "hair-oil") {
      return {
        vidhi: "Classical Taila Pak Vidhi",
        vessel: "Jacketed SS-304 Slow-Simmer Infusion",
        detail: "Whole herbs are steeped slowly in cold-pressed seed oils until every drop of water evaporates and lipid-soluble actives fuse completely."
      };
    }
    if (arch === "moisturizer") {
      return {
        vidhi: "Cold-Whipped Unrefined Plant Butter",
        vessel: "Small-Batch Temperature-Controlled SS-304",
        detail: "Raw Indian seed butters and botanical infusions are emulsified gently below 55°C without mineral oil, silicones, or parabens."
      };
    }
    if (arch === "ubtan-mask") {
      return {
        vidhi: "Shade-Dried Dry-Milled Apothecary Blend",
        vessel: "Low-RPM Stone & SS-304 Sifting",
        detail: "Kept moisture-free so zero synthetic preservatives are ever needed — activated fresh the moment you mix with water or rosewater."
      };
    }
    return {
      vidhi: "Controlled Botanical Decoction & Extraction",
      vessel: "Jacketed SS-304 Extraction Vessel · Indore",
      detail: "Whole leaves and roots are slowly extracted in purified water using gentle plant cleansers — zero SLS/SLES, zero synthetic fragrance."
    };
  }

  function formatYearMonth(ym) {
    var s = String(ym || "").trim();
    if (!s) return "";
    var m = /^(\d{4})-(\d{2})/.exec(s);
    if (!m) return s;
    var months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    var mo = Math.max(0, Math.min(11, parseInt(m[2], 10) - 1));
    return months[mo] + " " + m[1];
  }

  function openBatchPassport(prod) {
    if (!prod) return;
    passportOpen = true;

    var batchNo = prod.batchNo || (prod.meta && prod.meta.Batch) || "DT26-01";
    var mfgStr = formatYearMonth(prod.mfgDate) || "Dec 2026";
    var expStr = formatYearMonth(prod.expDate) || "May 2028";
    var craft = resolveCraftMethod(prod);
    var herbs = (Array.isArray(prod.herbs) && prod.herbs.length) ? prod.herbs : ["Pure Whole Botanicals"];

    if ($("bpBatchCode")) $("bpBatchCode").textContent = "BATCH #" + String(batchNo).toUpperCase();
    if ($("bpProdName")) $("bpProdName").textContent = prod.name;
    if ($("bpCraftDates")) {
      $("bpCraftDates").innerHTML =
        '<div><small>CRAFTED</small><strong>' + esc(mfgStr) + '</strong></div>' +
        '<div><small>BEST BEFORE</small><strong>' + esc(expStr) + '</strong></div>' +
        '<div><small>APOTHECARY</small><strong>Indore, MP</strong></div>';
    }
    if ($("bpMethodBox")) {
      $("bpMethodBox").innerHTML =
        '<span class="bp-sec-kicker">PREPARATION VIDHI</span>' +
        '<strong>' + esc(craft.vidhi) + '</strong>' +
        '<span class="bp-vessel-tag">' + esc(craft.vessel) + '</span>' +
        '<p>' + esc(craft.detail) + '</p>';
    }
    if ($("bpOriginsList")) {
      $("bpOriginsList").innerHTML = herbs.slice(0, 6).map(function (h) {
        var orig = resolveHerbOrigin(h);
        return (
          '<div class="bp-origin-row">' +
            '<span class="bp-origin-dot" aria-hidden="true"></span>' +
            '<div class="bp-origin-copy">' +
              '<strong>' + esc(h) + '</strong>' +
              '<small>' + esc(orig.note) + '</small>' +
            '</div>' +
            '<span class="bp-origin-loc">' + esc(orig.region) + '</span>' +
          '</div>'
        );
      }).join("");
    }

    sfx("paperOpen");
    try { if (navigator.vibrate) navigator.vibrate(10); } catch (e) {}

    if ($("batchPassportScrim")) $("batchPassportScrim").classList.add("is-open");
    if ($("batchPassportModal")) {
      $("batchPassportModal").classList.add("is-open");
      $("batchPassportModal").setAttribute("aria-hidden", "false");
    }
    if (bridge().pushOverlayHistory) bridge().pushOverlayHistory("passport", "#batch-passport");
  }

  function closeBatchPassport() {
    if (!passportOpen) return;
    passportOpen = false;
    if ($("batchPassportScrim")) $("batchPassportScrim").classList.remove("is-open");
    if ($("batchPassportModal")) {
      $("batchPassportModal").classList.remove("is-open");
      $("batchPassportModal").setAttribute("aria-hidden", "true");
    }
    if (bridge().clearOverlayHashIfMatches) bridge().clearOverlayHashIfMatches("#batch-passport");
  }

  /* ==================== EVENT BINDINGS ==================== */
  function init() {
    var rfBack = $("rfBackBtn");
    if (rfBack) {
      rfBack.addEventListener("click", function () {
        sfx("cartStep");
        if (finder.step > 1) { finder.step -= 1; renderFinderStep(); }
      });
    }
    if ($("rfCloseBtn")) $("rfCloseBtn").addEventListener("click", closeRitualFinder);
    if ($("ritualFinderScrim")) $("ritualFinderScrim").addEventListener("click", closeRitualFinder);

    if ($("bpCloseBtn")) $("bpCloseBtn").addEventListener("click", closeBatchPassport);
    if ($("batchPassportScrim")) $("batchPassportScrim").addEventListener("click", closeBatchPassport);
  }

  window.DT_PHASE2 = {
    openRitualFinder: openRitualFinder,
    closeRitualFinder: closeRitualFinder,
    openBatchPassport: openBatchPassport,
    closeBatchPassport: closeBatchPassport,
    isFinderOpen: function () { return finder.open; },
    isPassportOpen: function () { return passportOpen; },
    isAnyOpen: function () { return finder.open || passportOpen; },
    closeAll: function () { closeRitualFinder(); closeBatchPassport(); }
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
