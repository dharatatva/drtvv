/**
 * Dharatatva v57 — Interactive "Batch & Craft Passport" (Trust Moat)
 * Displays live Batch No., Crafted / Best Before dates, Preparation Vidhi,
 * SS-304 Vessel Craft, Indian Herb Origins & 0% Preservative Seal.
 */
(function () {
  "use strict";

  var $ = function (id) { return document.getElementById(id); };
  var passportOpen = false;

  function bridge() { return window.DT_BRIDGE || {}; }
  function esc(s) {
    if (bridge().esc) return bridge().esc(s);
    return String(s === null || s === undefined ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function sfx(name) { if (window.DT_SFX && typeof window.DT_SFX.play === "function") window.DT_SFX.play(name); }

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

  function init() {
    if ($("bpCloseBtn")) $("bpCloseBtn").addEventListener("click", closeBatchPassport);
    if ($("batchPassportScrim")) $("batchPassportScrim").addEventListener("click", closeBatchPassport);
  }

  window.DT_PHASE2 = {
    openBatchPassport: openBatchPassport,
    closeBatchPassport: closeBatchPassport,
    isPassportOpen: function () { return passportOpen; },
    isAnyOpen: function () { return passportOpen; },
    closeAll: function () { closeBatchPassport(); }
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
