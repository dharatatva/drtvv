/**
 * Dharatatva v50 — Glass Bento Customer Sanctuary
 * - Sliding 3-Tab Botanical Sage/White Bottom Navigation (Home · Orders · Profile)
 * - Glass Prana Credit Card (₹100 = 1 Point, 1 Pt = ₹1, 1-Tap ₹25/₹50/₹100 Vouchers, ZERO lifetime spend shown!)
 * - Smart Refill Alert Engine: Counts from Delivered Date (usage_days * qty), triggers ONLY when <= 5 days left,
 *   auto-hides if customer already reordered, and includes × Dismiss with Yes/No confirmation popup!
 * - 2×2 Glassmorphic Category Bento Grid (Men · Women · Kids · Health) with tinted fill on purchase
 * - Modern Profile (Top-Center Avatar · Name + Pencil Edit · Saved Addresses · Bottom-Right Logout)
 * - Two-Way Device-to-Account Auto-Sync + Tap-Tap / Voice / Photo Verified Reviews
 */
(function () {
  "use strict";

  var $ = function (id) { return document.getElementById(id); };

  var auth = {
    initialized: false,
    loggedIn: false,
    didDeviceSync: false,
    account: null,
    addresses: [],
    orders: [],
    loyalty: null,
    dismissedRefills: [],
    pendingDismissRefill: null,
    activeTab: "home",
    selectedWardrobeCat: "",
    ordCatFilter: "all",
    ordSearchQuery: "",
    activeReceiptId: "",
    expandedOrders: {},
    claimOrder: null,
    claimReason: "",
    claimPhotos: [],
    addrLabel: "Home",
    editingAddrId: "",
    chkSaveLabel: "Home",
    selectedChkAddrId: "",
    chkForceManual: false,
    chkUnlockDismissed: false,
    chkIdentityInfo: null,
    pendingOtpChannel: "email",
    pendingOtpIdentifier: "",
    resendLeft: 0,
    resendTimer: null,
    waPollTimer: null,
    waPollToken: "",
    waPollContext: "drawer",
    gsiLoaded: false,
    googleTokenClient: null,
    googleClientIdBound: "",
    lastPinLookedUp: "",
    revCtx: null,
    revRating: 5,
    revParams: {},
    revTags: [],
    revImages: [],
    speechRec: null,
    isListening: false,
    rtTimerId: null,
    rtTotalSec: 180,
    rtLeftSec: 180,
    rtRunning: false
  };

  function bridge() { return window.DT_BRIDGE || {}; }
  function toast(msg) { if (bridge().showToast) bridge().showToast(msg); }
  function sfx(name) { if (window.DT_SFX && typeof window.DT_SFX.play === "function") window.DT_SFX.play(name); }
  function celebrateLogin() {
    sfx("loginWelcome");
    var av = $("userTopAvatar");
    if (av && bridge().burstSparks) setTimeout(function () { bridge().burstSparks(av, 8); }, 120);
  }
  function esc(s) {
    if (bridge().esc) return bridge().esc(s);
    return String(s === null || s === undefined ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function fmtPrice(v) { return bridge().fmtPrice ? bridge().fmtPrice(v) : ("₹" + Number(v || 0).toLocaleString("en-IN")); }
  function cleanPhone(v) {
    var d = String(v || "").replace(/\D/g, "");
    return d.length >= 10 ? d.slice(-10) : "";
  }
  function parseJsonRes(r) {
    return r.text().then(function (txt) {
      var d = null;
      try { d = txt ? JSON.parse(txt) : null; } catch (e) { d = null; }
      return { ok: r.ok, status: r.status, d: d };
    });
  }
  function cleanEmail(v) {
    var e = String(v || "").trim().toLowerCase();
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e) ? e : "";
  }
  function initialsOf(name) {
    var parts = String(name || "DT").trim().split(/\s+/);
    return ((parts[0] ? parts[0][0] : "") + (parts[1] ? parts[1][0] : (parts[0] && parts[0][1] ? parts[0][1] : ""))).toUpperCase() || "DT";
  }
  function titleCase(s) {
    return String(s || "").trim().replace(/\w\S*/g, function (w) {
      return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
    });
  }

  function loadLocalAddresses() {
    try {
      var raw = localStorage.getItem("dt_saved_addresses");
      var parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) { return []; }
  }
  function saveLocalAddresses(list) {
    try { localStorage.setItem("dt_saved_addresses", JSON.stringify((list || []).slice(0, 12))); } catch (e) {}
  }
  function loadLocalDismissedRefills() {
    try {
      var raw = localStorage.getItem("dt_refill_dismissed");
      var arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (e) { return []; }
  }
  function saveLocalDismissedRefills(list) {
    try { localStorage.setItem("dt_refill_dismissed", JSON.stringify((list || []).slice(0, 80))); } catch (e) {}
  }
  function getDeviceProfile() {
    var st = bridge().getState ? bridge().getState() : null;
    if (st && st.profile) return st.profile;
    try { return JSON.parse(localStorage.getItem("dt_customer_profile") || "{}") || {}; } catch (e) { return {}; }
  }

  function setAuthMsg(txt, isErr) {
    var el = $("authMsgLine");
    if (!el) return;
    if (!txt) { el.hidden = true; el.textContent = ""; return; }
    el.hidden = false;
    el.className = "auth-msg-line" + (isErr ? " is-err" : "");
    el.textContent = txt;
  }

  function stopWaPoll() {
    if (auth.waPollTimer) { clearInterval(auth.waPollTimer); auth.waPollTimer = null; }
    auth.waPollToken = "";
  }

  /* ==================== TWO-WAY SMART SYNC: DEVICE CHECKOUT PROFILE <-> LOGGED-IN ACCOUNT ==================== */
  function syncProfileToStorefront() {
    var st = bridge().getState ? bridge().getState() : null;
    if (!st || !auth.account) return;
    if (auth.account.name) st.profile.name = auth.account.name;
    if (auth.account.phone) st.profile.phone = auth.account.phone;
    if (auth.account.email) st.profile.email = auth.account.email;
    var defAddr = auth.addresses.find(function (a) { return a.is_default; }) || auth.addresses[0];
    if (defAddr) {
      st.profile.address = defAddr.address_line || st.profile.address;
      st.profile.city = defAddr.city || st.profile.city;
      st.profile.state = defAddr.state || st.profile.state;
      st.profile.pincode = defAddr.pincode || st.profile.pincode;
    }
    if (bridge().saveProfile) bridge().saveProfile();
  }

  function autoImportDeviceProfileIfAccountMissing() {
    if (!auth.loggedIn || !auth.account || auth.didDeviceSync) return;
    var dp = getDeviceProfile();
    var dpName = String(dp.name || "").trim();
    var dpPhone = cleanPhone(dp.phone);
    var dpAddr = String(dp.address || "").trim();
    var dpCity = String(dp.city || "").trim();
    var dpPin = String(dp.pincode || "").replace(/\D/g, "").slice(0, 6);
    var dpState = String(dp.state || "").trim();

    var needProfPatch = (!auth.account.name && dpName) || (!auth.account.phone && dpPhone);
    var needAddrSave = auth.addresses.length === 0 && dpAddr && dpCity && dpPin.length === 6;

    if (!needProfPatch && !needAddrSave) {
      auth.didDeviceSync = true;
      return;
    }
    auth.didDeviceSync = true;

    var chain = Promise.resolve();
    if (needProfPatch) {
      chain = chain.then(function () {
        return fetch("/api/account/profile", {
          method: "PATCH",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: auth.account.name || dpName,
            phone: auth.account.phone || dpPhone || undefined
          })
        })
          .then(parseJsonRes)
          .then(function (res) {
            if (res.ok && res.d && res.d.ok && res.d.account) {
              auth.account = res.d.account;
              if (Array.isArray(res.d.addresses) && res.d.addresses.length) {
                auth.addresses = res.d.addresses;
                saveLocalAddresses(auth.addresses);
              }
              if (res.d.loyalty) auth.loyalty = res.d.loyalty;
            }
          })
          .catch(function () {});
      });
    }

    chain.then(function () {
      if (auth.addresses.length === 0 && dpAddr && dpCity && dpPin.length === 6) {
        return fetch("/api/account/addresses", {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            label: "Home",
            recipient_name: (auth.account && auth.account.name) || dpName || "Patron",
            phone: (auth.account && auth.account.phone) || dpPhone || "",
            address_line: dpAddr,
            city: dpCity,
            state: dpState,
            pincode: dpPin,
            is_default: true
          })
        })
          .then(parseJsonRes)
          .then(function (res) {
            if (res.ok && res.d && res.d.ok && Array.isArray(res.d.addresses)) {
              auth.addresses = res.d.addresses;
              saveLocalAddresses(auth.addresses);
            }
          })
          .catch(function () {});
      }
    }).finally(function () {
      applySessionData(auth.account, auth.addresses);
      fetchAccountOrders();
    });
  }

  function applySessionData(account, addresses) {
    auth.loggedIn = Boolean(account && account.id);
    auth.account = account || null;
    auth.addresses = Array.isArray(addresses) ? addresses : [];
    if (auth.addresses.length) saveLocalAddresses(auth.addresses);

    var userBtn = $("userToggleBtn");
    if (userBtn) userBtn.classList.toggle("is-logged-in", auth.loggedIn);
    var menuUserBtn = $("menuUserBtn");
    if (menuUserBtn) menuUserBtn.classList.toggle("is-logged-in", auth.loggedIn);

    var panel = $("userMenuPanel");
    if (panel) panel.classList.toggle("is-member-app", auth.loggedIn);
    document.body.classList.toggle("is-auth-member", Boolean(auth.loggedIn));
    if ($("accRefreshBtn")) $("accRefreshBtn").hidden = !auth.loggedIn;
    if ($("userTopPtsBtn")) $("userTopPtsBtn").hidden = !auth.loggedIn;
    if ($("accTabsBar")) $("accTabsBar").hidden = !auth.loggedIn;
    if ($("accNavNotch")) $("accNavNotch").hidden = !auth.loggedIn;
    if ($("userTabKicker") && !auth.loggedIn) $("userTabKicker").hidden = true;
    if ($("userTopKicker")) {
      if (auth.loggedIn && auth.account) {
        var topSub = [auth.account.phone ? ("+91 " + auth.account.phone) : "", auth.account.email || ""].filter(Boolean)[0] || "VERIFIED PATRON";
        $("userTopKicker").textContent = topSub;
      } else {
        $("userTopKicker").textContent = "DHARATATVA FARMAAN";
      }
    }
    if ($("userTopName")) {
      if (auth.loggedIn && auth.account) {
        var topNm = auth.account.name || getDeviceProfile().name || (auth.account.phone ? ("+91 " + auth.account.phone) : "Patron");
        $("userTopName").textContent = topNm;
      } else {
        $("userTopName").textContent = "Namasté, Guest";
      }
    }

    var topAv = $("userTopAvatar");
    if (topAv) {
      if (auth.loggedIn && auth.account) {
        if (auth.account.avatar_url) topAv.innerHTML = '<img src="' + esc(auth.account.avatar_url) + '" alt="" />';
        else topAv.textContent = initialsOf(auth.account.name || getDeviceProfile().name || auth.account.phone || "DT");
      } else {
        topAv.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"></circle><path d="M5 20a7 7 0 0 1 14 0"></path></svg>';
      }
    }

    if (auth.loggedIn && auth.account) {
      syncProfileToStorefront();
      auth.chkForceManual = false;
      auth.chkUnlockDismissed = false;
      persistAuthCache();
      autoImportDeviceProfileIfAccountMissing();
    } else {
      auth.didDeviceSync = false;
      try { localStorage.removeItem("dt_auth_cache"); } catch (e) {}
    }
    renderAccountDrawer();
    renderCheckoutAddressArea();
  }

  /* ==================== 1. SESSION CHECK, MAGIC WA RETURN & PINCODE LOOKUP ==================== */
  function persistAuthCache() {
    if (!auth.loggedIn || !auth.account || !auth.account.id) return;
    try {
      localStorage.setItem("dt_auth_cache", JSON.stringify({
        account: auth.account,
        addresses: auth.addresses || [],
        orders: Array.isArray(auth.orders) ? auth.orders.slice(0, 25) : [],
        loyalty: auth.loyalty || null,
        ts: Date.now()
      }));
      localStorage.setItem("dt_auth_sync", String(Date.now()));
    } catch (e) {}
  }

  function hydrateCachedAuthForZeroFlicker() {
    auth.dismissedRefills = loadLocalDismissedRefills();
    try {
      var raw = localStorage.getItem("dt_auth_cache");
      if (!raw) return;
      var c = JSON.parse(raw);
      if (c && c.account && c.account.id && !auth.loggedIn) {
        auth.loggedIn = true;
        auth.account = c.account;
        auth.addresses = Array.isArray(c.addresses) ? c.addresses : loadLocalAddresses();
        if (Array.isArray(c.orders) && c.orders.length) auth.orders = c.orders;
        if (c.loyalty && typeof c.loyalty === "object") auth.loyalty = c.loyalty;
        var userBtn = $("userToggleBtn");
        if (userBtn) userBtn.classList.add("is-logged-in");
      }
    } catch (e) {}
  }

  function handleMagicWhatsAppReturnLink() {
    try {
      var params = new URLSearchParams(window.location.search || "");
      var waToken = (params.get("wa_auth") || "").trim();
      if (!waToken) return false;

      params.delete("wa_auth");
      var cleanUrl = window.location.pathname + (params.toString() ? ("?" + params.toString()) : "") + (window.location.hash || "");
      try { window.history.replaceState(null, "", cleanUrl); } catch (e) {}

      fetch("/api/auth/whatsapp-status?token=" + encodeURIComponent(waToken), { credentials: "same-origin", cache: "no-cache" })
        .then(parseJsonRes)
        .then(function (res) {
          if (res.ok && res.d && res.d.verified && res.d.account) {
            applySessionData(res.d.account, res.d.addresses || []);
            var nm = res.d.account.name ? (", " + res.d.account.name.split(/\s+/)[0]) : "";
            celebrateLogin();
            toast("Namasté" + nm + "! Welcome back to Dharatatva");
            fetchAccountOrders();
          } else fetchSession();
        })
        .catch(function () { fetchSession(); });
      return true;
    } catch (e) { return false; }
  }

  function fetchSession() {
    if (typeof fetch !== "function") return;
    fetch("/api/auth/session", { credentials: "same-origin", cache: "no-cache" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (d && d.ok && d.authenticated && d.account) {
          applySessionData(d.account, d.addresses || []);
        } else if (d && d.ok && d.authenticated === false) {
          if (auth.loggedIn) applySessionData(null, []);
          var localAddrs = loadLocalAddresses();
          if (localAddrs.length && !auth.addresses.length) auth.addresses = localAddrs;
        }
      })
      .catch(function () {});
  }

  var IN_PIN_CITIES = {
    "110": ["New Delhi", "Delhi"], "121": ["Faridabad", "Haryana"], "122": ["Gurugram", "Haryana"],
    "141": ["Ludhiana", "Punjab"], "143": ["Amritsar", "Punjab"], "144": ["Jalandhar", "Punjab"], "160": ["Chandigarh", "Chandigarh"],
    "201": ["Noida", "Uttar Pradesh"], "208": ["Kanpur", "Uttar Pradesh"], "221": ["Varanasi", "Uttar Pradesh"],
    "226": ["Lucknow", "Uttar Pradesh"], "282": ["Agra", "Uttar Pradesh"], "248": ["Dehradun", "Uttarakhand"],
    "302": ["Jaipur", "Rajasthan"], "313": ["Udaipur", "Rajasthan"], "342": ["Jodhpur", "Rajasthan"], "324": ["Kota", "Rajasthan"],
    "380": ["Ahmedabad", "Gujarat"], "382": ["Gandhinagar", "Gujarat"], "390": ["Vadodara", "Gujarat"], "395": ["Surat", "Gujarat"], "360": ["Rajkot", "Gujarat"],
    "400": ["Mumbai", "Maharashtra"], "401": ["Thane", "Maharashtra"], "411": ["Pune", "Maharashtra"], "422": ["Nashik", "Maharashtra"], "440": ["Nagpur", "Maharashtra"],
    "452": ["Indore", "Madhya Pradesh"], "453": ["Indore", "Madhya Pradesh"], "455": ["Dewas", "Madhya Pradesh"], "456": ["Ujjain", "Madhya Pradesh"],
    "457": ["Ratlam", "Madhya Pradesh"], "462": ["Bhopal", "Madhya Pradesh"], "474": ["Gwalior", "Madhya Pradesh"], "482": ["Jabalpur", "Madhya Pradesh"], "486": ["Rewa", "Madhya Pradesh"],
    "492": ["Raipur", "Chhattisgarh"], "403": ["Panaji", "Goa"],
    "500": ["Hyderabad", "Telangana"], "530": ["Visakhapatnam", "Andhra Pradesh"], "520": ["Vijayawada", "Andhra Pradesh"],
    "560": ["Bengaluru", "Karnataka"], "570": ["Mysuru", "Karnataka"], "575": ["Mangaluru", "Karnataka"],
    "600": ["Chennai", "Tamil Nadu"], "641": ["Coimbatore", "Tamil Nadu"], "625": ["Madurai", "Tamil Nadu"],
    "682": ["Kochi", "Kerala"], "695": ["Thiruvananthapuram", "Kerala"], "673": ["Kozhikode", "Kerala"],
    "700": ["Kolkata", "West Bengal"], "711": ["Howrah", "West Bengal"], "751": ["Bhubaneswar", "Odisha"], "781": ["Guwahati", "Assam"],
    "800": ["Patna", "Bihar"], "834": ["Ranchi", "Jharkhand"], "831": ["Jamshedpur", "Jharkhand"]
  };

  function inferIndianStateFromPin(pin) {
    var p2 = Number(pin.slice(0, 2));
    if (p2 === 11) return "Delhi";
    if (p2 >= 12 && p2 <= 13) return "Haryana";
    if (p2 >= 14 && p2 <= 16) return p2 === 16 ? "Chandigarh" : "Punjab";
    if (p2 === 17) return "Himachal Pradesh";
    if (p2 >= 18 && p2 <= 19) return "Jammu & Kashmir";
    if (p2 >= 20 && p2 <= 28) return (pin.slice(0, 3) >= "244" && pin.slice(0, 3) <= "263") ? "Uttarakhand" : "Uttar Pradesh";
    if (p2 >= 30 && p2 <= 34) return "Rajasthan";
    if (p2 >= 36 && p2 <= 39) return "Gujarat";
    if (p2 >= 40 && p2 <= 44) return pin.slice(0, 3) === "403" ? "Goa" : "Maharashtra";
    if (p2 >= 45 && p2 <= 48) return "Madhya Pradesh";
    if (p2 === 49) return "Chhattisgarh";
    if (p2 >= 50 && p2 <= 53) return p2 === 50 ? "Telangana" : "Andhra Pradesh";
    if (p2 >= 56 && p2 <= 59) return "Karnataka";
    if (p2 >= 60 && p2 <= 64) return "Tamil Nadu";
    if (p2 >= 67 && p2 <= 69) return "Kerala";
    if (p2 >= 70 && p2 <= 74) return "West Bengal";
    if (p2 >= 75 && p2 <= 77) return "Odisha";
    if (p2 === 78) return "Assam";
    if (p2 >= 80 && p2 <= 85) return p2 >= 81 && p2 <= 83 ? "Jharkhand" : "Bihar";
    return "";
  }

  function applyAutoPinValue(el, val) {
    if (!el || !val) return;
    var canOverwrite = !el.value.trim() || el.getAttribute("data-pin-autofilled") === "1";
    if (canOverwrite) {
      el.value = val;
      el.setAttribute("data-pin-autofilled", "1");
      try { el.dispatchEvent(new Event("input", { bubbles: true })); } catch (e) {}
    }
  }

  function autoLookupPincode(pinVal, cityInputEl, stateInputEl) {
    var pin = String(pinVal || "").replace(/\D/g, "");
    if (pin.length !== 6) {
      auth.lastPinLookedUp = "";
      return;
    }
    var cityEmpty = cityInputEl && !cityInputEl.value.trim();
    var stateEmpty = stateInputEl && !stateInputEl.value.trim();
    if (pin === auth.lastPinLookedUp && !cityEmpty && !stateEmpty) return;
    auth.lastPinLookedUp = pin;

    // 1. Instant zero-latency local Indian City/State autofill
    var hit = IN_PIN_CITIES[pin.slice(0, 3)];
    if (hit) {
      applyAutoPinValue(cityInputEl, hit[0]);
      applyAutoPinValue(stateInputEl, hit[1]);
    } else {
      var stGuess = inferIndianStateFromPin(pin);
      if (stGuess) applyAutoPinValue(stateInputEl, stGuess);
    }

    // 2. Live India Post API refinement for exact District & State across all 19,000+ Indian pincodes
    fetch("https://api.postalpincode.in/pincode/" + encodeURIComponent(pin))
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (arr) {
        var entry = Array.isArray(arr) && arr[0];
        var po = entry && entry.Status === "Success" && Array.isArray(entry.PostOffice) && entry.PostOffice[0];
        if (!po) return;
        var dist = (po.District && po.District !== "NA") ? po.District : (po.Block || "");
        if (dist) applyAutoPinValue(cityInputEl, dist);
        if (po.State) applyAutoPinValue(stateInputEl, po.State);
      })
      .catch(function () {});
  }

  /* ==================== 2. DIRECT 1-TAP GOOGLE POPUP ==================== */
  function getGoogleClientId() {
    var settings = bridge().getSettings ? bridge().getSettings() : {};
    return String(settings.google_client_id || "").trim();
  }

  function ensureGsiScript(cb) {
    if (window.google && window.google.accounts && window.google.accounts.oauth2) { if (cb) cb(true); return; }
    if (auth.gsiLoaded) {
      if (cb) setTimeout(function () { cb(Boolean(window.google && window.google.accounts && window.google.accounts.oauth2)); }, 350);
      return;
    }
    auth.gsiLoaded = true;
    var s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client";
    s.async = true;
    s.defer = true;
    s.onload = function () { prepareGoogleTokenClient(); if (cb) cb(true); };
    s.onerror = function () { if (cb) cb(false); };
    document.head.appendChild(s);
  }

  function exchangeGoogleToken(payloadObj) {
    var hintPhone = cleanPhone(($("authPhoneInput") && $("authPhoneInput").value) || ($("chkPhone") && $("chkPhone").value) || getDeviceProfile().phone || "");
    payloadObj.phone = hintPhone;
    setAuthMsg("Signing you in with Google...", false);

    fetch("/api/auth/google", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payloadObj)
    })
      .then(parseJsonRes)
      .then(function (res) {
        if (!res.ok || !res.d || !res.d.ok) throw new Error((res.d && res.d.error) || "Google sign-in could not be verified.");
        setAuthMsg("", false);
        applySessionData(res.d.account, res.d.addresses || []);
        var nm = res.d.account && res.d.account.name ? res.d.account.name.split(/\s+/)[0] : "Guest";
        celebrateLogin();
        toast("Namasté, " + nm + "!");
        fetchAccountOrders();
      })
      .catch(function (err) { setAuthMsg(err.message || "Google sign-in failed. Please try again.", true); });
  }

  function prepareGoogleTokenClient() {
    var clientId = getGoogleClientId();
    if (!clientId || !window.google || !window.google.accounts || !window.google.accounts.oauth2) return null;
    if (auth.googleTokenClient && auth.googleClientIdBound === clientId) return auth.googleTokenClient;

    auth.googleClientIdBound = clientId;
    auth.googleTokenClient = window.google.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: "openid email profile",
      callback: function (resp) {
        var gBtn = $("authGoogleBtn");
        if (gBtn) gBtn.disabled = false;
        if (!resp || resp.error || !resp.access_token) {
          if (resp && resp.error && resp.error !== "popup_closed_by_user" && resp.error !== "access_denied") {
            setAuthMsg("Google sign-in was cancelled. Please try again.", true);
          } else setAuthMsg("", false);
          return;
        }
        exchangeGoogleToken({ access_token: resp.access_token });
      },
      error_callback: function () {
        var gBtn = $("authGoogleBtn");
        if (gBtn) gBtn.disabled = false;
        setAuthMsg("", false);
      }
    });
    return auth.googleTokenClient;
  }

  function startGoogleLogin() {
    var clientId = getGoogleClientId();
    if (!clientId) { setAuthMsg("Google Sign-In is not configured yet in Admin Store Profile.", true); return; }
    setAuthMsg("", false);
    var gBtn = $("authGoogleBtn");
    var readyClient = prepareGoogleTokenClient();
    if (readyClient) {
      if (gBtn) gBtn.disabled = true;
      try { readyClient.requestAccessToken({ prompt: "select_account" }); }
      catch (e) { if (gBtn) gBtn.disabled = false; setAuthMsg("Please allow popups for Google Sign-In.", true); }
      return;
    }
    setAuthMsg("Connecting to Google...", false);
    if (gBtn) gBtn.disabled = true;
    ensureGsiScript(function (ok) {
      if (gBtn) gBtn.disabled = false;
      var client = ok ? prepareGoogleTokenClient() : null;
      if (!client) { setAuthMsg("Could not connect to Google. Please try Email or WhatsApp.", true); return; }
      setAuthMsg("", false);
      try { client.requestAccessToken({ prompt: "select_account" }); }
      catch (e) { setAuthMsg("Please tap Google once more to open sign-in.", false); }
    });
  }

  /* ==================== 3. REVERSE WHATSAPP OTP & EMAIL OTP ==================== */
  function startReverseWhatsApp(phoneRaw, context) {
    var phone = cleanPhone(phoneRaw);
    stopWaPoll();
    auth.waPollContext = context || "drawer";
    if (context === "drawer") setAuthMsg("", false);

    var waBtnEl = context === "drawer" ? $("authWaBtn") : $("chkUnlockWaBtn");
    var waBtnOrig = waBtnEl ? waBtnEl.innerHTML : "";
    if (waBtnEl) { waBtnEl.disabled = true; waBtnEl.textContent = "Opening..."; }

    var waWin = null;
    try { waWin = window.open("about:blank", "_blank"); } catch (e) { waWin = null; }

    fetch("/api/auth/whatsapp-init", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone: phone })
    })
      .then(parseJsonRes)
      .then(function (res) {
        if (!res.ok || !res.d || !res.d.ok) throw new Error((res.d && res.d.error) || "Unable to start WhatsApp verification.");
        var d = res.d;
        var keyText = d.verify_key || ("DHT-" + d.code);
        auth.waPollToken = d.poll_token;
        auth.pendingOtpChannel = "whatsapp";
        auth.pendingOtpIdentifier = phone || d.phone || "";

        if (context === "checkout") {
          $("chkUnlockVerifyWrap").hidden = false;
          $("chkUnlockWaRow").hidden = false;
          $("chkUnlockOtpRow").hidden = true;
          $("chkUnlockHint").textContent = "Send key " + keyText + " on WhatsApp — saved addresses will unlock automatically.";
          $("chkUnlockWaCode").textContent = keyText;
          $("chkUnlockWaLink").href = d.wa_url;
        } else {
          setEmailCardOpen(false);
          $("authWaVerifyBox").hidden = false;
          $("authOtpBox").hidden = true;
          $("authWaCodeVal").textContent = keyText;
          $("authWaOpenLink").href = d.wa_url;
          $("authWaStatusTxt").textContent = "Waiting for WhatsApp Confirmation...";
        }

        if (waWin && !waWin.closed) { try { waWin.location.href = d.wa_url; } catch (e) {} }

        var tries = 0;
        auth.waPollTimer = setInterval(function () {
          tries += 1;
          if (tries > 90 || !auth.waPollToken) { stopWaPoll(); return; }
          fetch("/api/auth/whatsapp-status?token=" + encodeURIComponent(auth.waPollToken), { credentials: "same-origin" })
            .then(function (pr) { return pr.ok ? pr.json() : null; })
            .then(function (pd) {
              if (!pd || !pd.ok) return;
              if (pd.expired) { stopWaPoll(); return; }
              if (pd.verified && pd.account) {
                stopWaPoll();
                $("authWaVerifyBox").hidden = true;
                applySessionData(pd.account, pd.addresses || []);
                celebrateLogin();
        toast("Namasté! Sanctuary Unlocked");
                fetchAccountOrders();
              }
            })
            .catch(function () {});
        }, 2000);
      })
      .catch(function (err) {
        if (waWin && !waWin.closed) { try { waWin.close(); } catch (e) {} }
        if (context === "drawer") setAuthMsg(err.message || "WhatsApp verification error.", true);
        else toast(err.message || "WhatsApp verification error.");
      })
      .finally(function () {
        if (waBtnEl) { waBtnEl.disabled = false; waBtnEl.innerHTML = waBtnOrig; }
      });
  }

  function setEmailCardOpen(open) {
    if ($("authAltRow")) $("authAltRow").hidden = Boolean(open);
    if ($("authEmailExpand")) $("authEmailExpand").hidden = !open;
    if ($("authEmailToggleBtn")) $("authEmailToggleBtn").setAttribute("aria-expanded", String(Boolean(open)));
    if (bridge().syncFarmaanMetrics) requestAnimationFrame(bridge().syncFarmaanMetrics);
    if (open) {
      stopWaPoll();
      if ($("authWaVerifyBox")) $("authWaVerifyBox").hidden = true;
      setAuthMsg("", false);
      if ($("authEmailInput")) setTimeout(function () { $("authEmailInput").focus(); }, 60);
    } else {
      if ($("authOtpBox")) $("authOtpBox").hidden = true;
      setAuthMsg("", false);
    }
  }

  function startResendCountdown() {
    clearInterval(auth.resendTimer);
    auth.resendLeft = 45;
    var btn = $("authOtpResendBtn");
    if (!btn) return;
    btn.disabled = true;
    btn.textContent = "Resend in 45s";
    auth.resendTimer = setInterval(function () {
      auth.resendLeft -= 1;
      if (auth.resendLeft <= 0) {
        clearInterval(auth.resendTimer);
        btn.disabled = false;
        btn.textContent = "Resend OTP";
      } else btn.textContent = "Resend in " + auth.resendLeft + "s";
    }, 1000);
  }

  function clearOtpInputs() {
    var boxes = document.querySelectorAll("#authOtpDigits .dt-otp-digit");
    boxes.forEach(function (inp) { inp.value = ""; });
    if (boxes[0]) boxes[0].focus();
  }
  function readOtpInputs() {
    var code = "";
    document.querySelectorAll("#authOtpDigits .dt-otp-digit").forEach(function (inp) { code += (inp.value || "").replace(/\D/g, ""); });
    return code;
  }

  function sendEmailOtpFlow(emailRaw, phoneHint, context) {
    var email = cleanEmail(emailRaw);
    var phone = cleanPhone(phoneHint);
    if (!email && !phone) {
      if (context === "drawer") setAuthMsg("Please enter a valid email address.", true);
      else toast("Please enter a valid email address.");
      return;
    }
    if (context === "drawer") setAuthMsg("", false);
    var sendBtn = $("authEmailSendBtn");
    if (sendBtn && context === "drawer") { sendBtn.disabled = true; sendBtn.textContent = "Sending..."; }

    fetch("/api/auth/email-otp", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: email, phone: phone })
    })
      .then(parseJsonRes)
      .then(function (res) {
        if (!res.ok || !res.d || !res.d.ok) throw new Error((res.d && res.d.error) || "Unable to send OTP right now.");
        var d = res.d;
        auth.pendingOtpChannel = "email";
        auth.pendingOtpIdentifier = d.email || email || phone;

        if (context === "checkout") {
          $("chkUnlockVerifyWrap").hidden = false;
          $("chkUnlockWaRow").hidden = true;
          $("chkUnlockOtpRow").hidden = false;
          $("chkUnlockHint").textContent = d.provider_missing
            ? (d.message || "Email service not configured.")
            : ("4-digit OTP sent to " + (auth.chkIdentityInfo && auth.chkIdentityInfo.maskedEmail ? auth.chkIdentityInfo.maskedEmail : "your email"));
          $("chkUnlockOtpInput").value = d.demo_otp || "";
          $("chkUnlockOtpInput").focus();
        } else {
          $("authWaVerifyBox").hidden = true;
          if (d.provider_missing && !d.demo_otp) {
            $("authOtpBox").hidden = true;
            setAuthMsg("Email OTP is not configured yet in Cloudflare.", true);
            return;
          }
          $("authOtpBox").hidden = false;
          $("authOtpTargetTxt").textContent = "Code sent to " + (d.email || email);
          clearOtpInputs();
          if (d.demo_otp) {
            var ds = String(d.demo_otp).split("");
            document.querySelectorAll("#authOtpDigits .dt-otp-digit").forEach(function (inp, i) { inp.value = ds[i] || ""; });
            setAuthMsg(d.message || "", false);
          } else toast("4-digit sign-in code sent to your email.");
          startResendCountdown();
        }
      })
      .catch(function (err) {
        if (context === "drawer") setAuthMsg(err.message || "Email OTP error.", true);
        else toast(err.message || "Email OTP error.");
      })
      .finally(function () {
        if (sendBtn && context === "drawer") { sendBtn.disabled = false; sendBtn.textContent = "Send OTP →"; }
      });
  }

  function submitVerifyOtp(codeRaw, context) {
    var code = String(codeRaw || "").replace(/\D/g, "").slice(0, 4);
    if (code.length !== 4) {
      if (context === "drawer") setAuthMsg("Please enter the 4-digit code.", true);
      else toast("Please enter the 4-digit code.");
      return;
    }
    var body = {
      channel: auth.pendingOtpChannel === "whatsapp" ? "whatsapp" : "email",
      identifier: auth.pendingOtpIdentifier,
      otp: code
    };
    var hintPh = cleanPhone(($("chkPhone") && $("chkPhone").value) || getDeviceProfile().phone || "");
    if (auth.pendingOtpChannel === "email" && hintPh) body.phone = hintPh;

    var vBtn = context === "checkout" ? $("chkUnlockOtpGoBtn") : $("authOtpVerifyBtn");
    if (vBtn) vBtn.disabled = true;

    fetch("/api/auth/verify-otp", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    })
      .then(parseJsonRes)
      .then(function (res) {
        if (!res.ok || !res.d || !res.d.ok) throw new Error((res.d && res.d.error) || "Invalid verification code.");
        stopWaPoll();
        setAuthMsg("", false);
        $("authOtpBox").hidden = true;
        $("authWaVerifyBox").hidden = true;
        setEmailCardOpen(false);
        applySessionData(res.d.account, res.d.addresses || []);
        celebrateLogin();
        toast("Namasté! Sanctuary Unlocked");
        fetchAccountOrders();
      })
      .catch(function (err) {
        if (context === "drawer") setAuthMsg(err.message || "Verification failed.", true);
        else toast(err.message || "Verification failed.");
      })
      .finally(function () { if (vBtn) vBtn.disabled = false; });
  }

  /* ==================== 4. V50 GLASS BENTO DASHBOARD · SMART REFILL · 3-TAB SLIDING NAV ==================== */
  var CAT_ICONS_SVG = {
    men: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="10" cy="14" r="5"></circle><path d="M19 5l-5.4 5.4"></path><path d="M15 5h4v4"></path></svg>',
    women: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="9" r="5"></circle><path d="M12 14v7"></path><path d="M9 18h6"></path></svg>',
    kids: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8"></circle><path d="M9 10h.01"></path><path d="M15 10h.01"></path><path d="M9 14.5c.8 1.2 1.8 1.8 3 1.8s2.2-.6 3-1.8"></path></svg>',
    health: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"></path><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"></path></svg>'
  };

  function resolveItemMeta(it) {
    var catalog = bridge().getProducts ? bridge().getProducts() : [];
    var prod = catalog.find(function (p) {
      return (it.product_id && p.id === it.product_id) ||
        (it.product_name && String(p.name || "").toLowerCase() === String(it.product_name || "").toLowerCase());
    });
    var cat = (it.category_id || (prod && prod.category) || "").toLowerCase();
    if (!cat) {
      var nm = String(it.product_name || "").toLowerCase();
      if (nm.indexOf("kid") !== -1 || nm.indexOf("baby") !== -1) cat = "kids";
      else if (nm.indexOf("churna") !== -1 || nm.indexOf("granule") !== -1 || nm.indexOf("herb-o") !== -1 || nm.indexOf("health") !== -1 || nm.indexOf("drop") !== -1) cat = "health";
      else if (nm.indexOf("saffron") !== -1 || nm.indexOf("kumkum") !== -1 || nm.indexOf("rose") !== -1 || nm.indexOf("women") !== -1 || nm.indexOf("ubtan") !== -1) cat = "women";
      else cat = "men";
    }
    var img = it.image || (prod && prod.image) || "assets/logo.svg";
    var uDays = Number(it.usage_days) || (prod && Number(prod.usageDays)) || (prod && prod.details && Number(prod.details.usageDays)) || 30;
    return { cat: cat, image: img, prod: prod || null, usageDays: uDays };
  }

  function getActiveOrdersList() {
    var st = bridge().getState ? bridge().getState() : { myOrders: [] };
    return auth.orders.length ? auth.orders : (st.myOrders || []);
  }

  function openWaSupportForOrder(ord) {
    var settings = bridge().getSettings ? bridge().getSettings() : {};
    var waNum = String(settings.whatsapp_phone || "919800000000").replace(/\D/g, "");
    var nm = (auth.account && auth.account.name) || getDeviceProfile().name || "";
    var msg = ord
      ? ("Namasté Dharatatva! I need quick assistance with my order #" + ord.id + ".")
      : ("Namasté Dharatatva! " + (nm ? ("This is " + nm + ". ") : "") + "I need assistance with my Ayurvedic care.");
    window.open("https://wa.me/" + waNum + "?text=" + encodeURIComponent(msg), "_blank", "noopener,noreferrer");
  }

  function reorderSingleItem(it, openCartAfter) {
    var meta = resolveItemMeta(it);
    if (meta.prod && bridge().addToCart) {
      bridge().addToCart(meta.prod, it.variant_label || meta.prod.sizeLabel, it.unit_price || meta.prod.price, 1, { openDrawer: Boolean(openCartAfter) });
      if (openCartAfter && bridge().closeUserMenu) bridge().closeUserMenu();
      else toast((it.product_name || meta.prod.name) + " added to bag!");
      return true;
    }
    toast("Product currently unavailable in catalog.");
    return false;
  }

  function reorderFullOrder(o) {
    var added = 0;
    (o.items || []).forEach(function (it) {
      var meta = resolveItemMeta(it);
      if (meta.prod && bridge().addToCart) {
        bridge().addToCart(meta.prod, it.variant_label || meta.prod.sizeLabel, it.unit_price || meta.prod.price, it.qty || 1, { openDrawer: false });
        added += 1;
      }
    });
    if (added > 0 && bridge().openCartDrawer) {
      if (bridge().closeUserMenu) bridge().closeUserMenu();
      bridge().openCartDrawer();
      toast("Added " + added + " item(s) to bag!");
    } else toast("Items from this order are unavailable right now.");
  }

  /* Sliding 3-Tab Switcher (0: home, 1: orders, 2: profile) */
  function positionAccNavNotch() {
    var nav = $("accTabsBar");
    var card = $("userMenuInner");
    var notch = $("accNavNotch");
    if (!nav || !card || !notch || nav.hidden) return;
    var activeBtn = nav.querySelector(".acc-snav-btn.is-active");
    if (!activeBtn) return;
    var cardRect = card.getBoundingClientRect();
    var btnRect = activeBtn.getBoundingClientRect();
    if (!cardRect.width || !btnRect.width) return;
    var cx = (btnRect.left - cardRect.left) + (btnRect.width * 0.5);
    var clamped = Math.max(32, Math.min(cardRect.width - 32, cx));
    notch.style.transform = "translate3d(" + clamped.toFixed(1) + "px, 0, 0)";
  }

  function scheduleAccNavNotch() {
    requestAnimationFrame(positionAccNavNotch);
    setTimeout(positionAccNavNotch, 120);
    setTimeout(positionAccNavNotch, 280);
    setTimeout(positionAccNavNotch, 440);
  }

  function animateSanctuaryPanel(el) {
    if (!el) return;
    el.classList.remove("is-tab-entering");
    void el.offsetWidth;
    el.classList.add("is-tab-entering");
  }

  function setAccountTab(tab) {
    var validTab = (tab === "orders" || tab === "profile") ? tab : "home";
    var idx = validTab === "home" ? 0 : validTab === "orders" ? 1 : 2;
    auth.activeTab = validTab;
    closeReviewModal();
    closeClaimModal();
    closeRefillConfirmModal();
    closeRitualTimer();

    var nav = $("accTabsBar");
    if (nav) nav.setAttribute("data-active-idx", String(idx));
    var panelEl = $("userMenuPanel");
    if (panelEl) panelEl.setAttribute("data-acc-active", validTab);
    var tkEl = $("userTabKicker");
    if (tkEl) {
      tkEl.hidden = !(auth.loggedIn && (validTab === "home" || validTab === "profile"));
      tkEl.textContent = validTab === "profile" ? "YOUR PROFILE" : "DHARATATVA · SANCTUARY";
    }

    document.querySelectorAll("#accTabsBar [data-acc-tab]").forEach(function (b) {
      var on = b.getAttribute("data-acc-tab") === validTab;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-selected", String(on));
    });

    var pHome = $("accPanelHome");
    var pOrd = $("accPanelOrders");
    var pProf = $("accPanelProfile");
    if (pHome) pHome.hidden = validTab !== "home";
    if (pOrd) pOrd.hidden = validTab !== "orders";
    if (pProf) pProf.hidden = validTab !== "profile";
    if ($("accAppScroll")) $("accAppScroll").scrollTop = 0;

    if (validTab === "home") {
      renderAccountDashboard();
      animateSanctuaryPanel(pHome);
    } else if (validTab === "orders") {
      renderAccountOrders();
      animateSanctuaryPanel(pOrd);
    } else if (validTab === "profile") {
      renderLoyaltyCard();
      renderAccountAddresses();
      animateSanctuaryPanel(pProf);
    }
    scheduleAccNavNotch();
  }

  function fetchAccountOrders(showSpin) {
    if (!auth.loggedIn) return;
    var rBtn = $("accRefreshBtn");
    if (showSpin && rBtn) rBtn.classList.add("is-spin");

    fetch("/api/account/orders", { credentials: "same-origin", cache: "no-cache" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (d && d.ok) {
          if (Array.isArray(d.orders)) auth.orders = d.orders;
          if (d.loyalty) auth.loyalty = d.loyalty;
          persistAuthCache();
          if (Array.isArray(d.dismissed_refills)) {
            var merged = loadLocalDismissedRefills().concat(d.dismissed_refills);
            auth.dismissedRefills = merged.filter(function (v, i, a) { return a.indexOf(v) === i; });
            saveLocalDismissedRefills(auth.dismissedRefills);
          }
          renderAccountDashboard();
          renderAccountOrders();
        }
      })
      .catch(function () {})
      .finally(function () { if (rBtn) rBtn.classList.remove("is-spin"); });
  }

  /* --- V73 ORDER-ONLY PRANA POINTS (Header Badge + Profile Detail Card · Admin Configurable Rate!) --- */
  function getPranaRuleConfig() {
    var st = (bridge().getSettings && bridge().getSettings()) || {};
    var loy = auth.loyalty || {};
    var spendUnit = Math.max(10, Number(loy.spend_unit || st.loyalty_spend_unit) || 100);
    var ptsPerUnit = Math.max(0, Number(loy.pts_per_unit !== undefined ? loy.pts_per_unit : (st.loyalty_pts_per_unit !== undefined ? st.loyalty_pts_per_unit : 1)));
    return { spendUnit: spendUnit, ptsPerUnit: ptsPerUnit };
  }

  function renderLoyaltyCard() {
    var cfg = getPranaRuleConfig();
    var loy = auth.loyalty || {
      balance: 0,
      tier: "Earth Seeker",
      active_vouchers: []
    };
    var bal = Math.max(0, Number(loy.balance) || 0);

    // Sync Header Prana Points badge right alongside Name & Mobile!
    if ($("userTopPtsBtn")) $("userTopPtsBtn").hidden = !auth.loggedIn;
    if ($("userTopPtsVal")) $("userTopPtsVal").textContent = String(bal);
    if ($("accDataPtsVal")) $("accDataPtsVal").textContent = String(bal);

    if ($("accLoyaltyPts")) $("accLoyaltyPts").textContent = String(bal);
    if ($("accLoyaltyTier")) $("accLoyaltyTier").textContent = loy.tier || "Earth Seeker";
    if ($("accPranaRuleTxt")) {
      $("accPranaRuleTxt").textContent = cfg.ptsPerUnit > 0
        ? ("Every ₹" + cfg.spendUnit + " order = +" + cfg.ptsPerUnit + (cfg.ptsPerUnit === 1 ? " Pt" : " Pts") + " (1 Pt = ₹1)")
        : "Prana Points earning is currently paused";
    }

    if ($("accLoyaltyHint")) {
      if (bal >= 100) $("accLoyaltyHint").textContent = "Ready! Claim ₹100 or ₹50 Off";
      else if (bal >= 50) $("accLoyaltyHint").textContent = "Ready! Claim ₹50 Off (or save for ₹100)";
      else if (bal >= 25) $("accLoyaltyHint").textContent = "Ready! Claim ₹25 Off on next order";
      else $("accLoyaltyHint").textContent = (25 - bal) + " more pts to unlock ₹25 Off";
    }

    var claimBtn = $("accClaimRewardBtn");
    if (claimBtn) {
      claimBtn.disabled = false;
      if (bal >= 100) {
        claimBtn.hidden = false;
        claimBtn.innerHTML = "<span>Claim ₹100 →</span>";
      } else if (bal >= 50) {
        claimBtn.hidden = false;
        claimBtn.innerHTML = "<span>Claim ₹50 →</span>";
      } else if (bal >= 25) {
        claimBtn.hidden = false;
        claimBtn.innerHTML = "<span>Claim ₹25 →</span>";
      } else {
        claimBtn.hidden = true;
      }
    }

    var vRow = $("accLoyaltyVoucherRow");
    if (vRow) {
      var vs = Array.isArray(loy.active_vouchers) ? loy.active_vouchers : [];
      vRow.hidden = !vs.length;
      vRow.innerHTML = "";
      vs.forEach(function (v) {
        var pill = document.createElement("div");
        pill.className = "acc-voucher-pill";
        pill.innerHTML =
          '<div><strong>' + esc(v.code) + '</strong> · ₹' + esc(v.value) + ' Off (min ₹' + esc(v.min_order) + ')</div>' +
          '<button type="button" class="acc-voucher-apply">Use Now</button>';
        pill.querySelector(".acc-voucher-apply").addEventListener("click", function () {
          if (bridge().applyRewardVoucher) bridge().applyRewardVoucher(v);
          if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(v.code).catch(function () {});
          toast("Code " + v.code + " applied to Place Order!");
          if (bridge().closeUserMenu) bridge().closeUserMenu();
          if (bridge().openCartDrawer) bridge().openCartDrawer();
        });
        vRow.appendChild(pill);
      });
    }
  }

  function handleLoyaltyClaim() {
    var bal = Number(auth.loyalty && auth.loyalty.balance) || 0;
    if (bal < 25) {
      toast("Order regularly to reach 25 Prana Points and unlock ₹25 Off!");
      return;
    }
    var pts = bal >= 100 ? 100 : bal >= 50 ? 50 : 25;
    var btn = $("accClaimRewardBtn");
    if (btn) { btn.disabled = true; btn.textContent = "Generating..."; }

    fetch("/api/account/loyalty", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ points: pts })
    })
      .then(parseJsonRes)
      .then(function (res) {
        if (!res.ok || !res.d || !res.d.ok) throw new Error((res.d && res.d.error) || "Unable to redeem right now.");
        if (res.d.loyalty) auth.loyalty = res.d.loyalty;
        renderLoyaltyCard();
        var v = res.d.voucher;
        if (v && bridge().applyRewardVoucher) bridge().applyRewardVoucher(v);
        if (v && navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(v.code).catch(function () {});
        sfx("rewardChime");
        if (bridge().burstSparks) bridge().burstSparks($("accClaimRewardBtn"), 10);
        toast("Voucher " + (v ? v.code : "") + " unlocked & applied!");
      })
      .catch(function (err) { toast(err.message || "Redemption error."); })
      .finally(function () { renderLoyaltyCard(); });
  }

  /* --- SMART REFILL ENGINE (Counts from Delivered Date · Triggers <= 5 Days Left · Skips if Reordered · Yes/No Dismiss) --- */
  function computeDueRefills(allOrders) {
    // Orders are sorted newest-first; track the LATEST non-cancelled order per product_id!
    var latestByProd = {};
    allOrders.forEach(function (o) {
      var st = String(o.order_status || "pending").toLowerCase();
      if (st === "cancelled") return;
      (o.items || []).forEach(function (it) {
        var pid = String(it.product_id || it.product_name || "").trim();
        if (!pid || latestByProd[pid]) return; // Already saw a newer order for this product!
        latestByProd[pid] = { order: o, item: it, status: st };
      });
    });

    var nowMs = Date.now();
    var due = [];
    Object.keys(latestByProd).forEach(function (pid) {
      var rec = latestByProd[pid];
      // If the customer's LATEST order for this product is already in progress (not yet delivered), NEVER show refill alert!
      if (rec.status !== "delivered") return;

      var dismissKey = rec.order.id + "::" + pid;
      if (auth.dismissedRefills.indexOf(dismissKey) !== -1) return;

      var delivStr = rec.order.delivered_at || rec.order.updated_at || rec.order.created_at || "";
      if (!delivStr) return;
      var delivTs = Date.parse(String(delivStr).replace(" ", "T") + (String(delivStr).indexOf("Z") !== -1 ? "" : "Z"));
      if (!delivTs || isNaN(delivTs)) return;

      var meta = resolveItemMeta(rec.item);
      var totalSupplyDays = Math.max(5, meta.usageDays) * Math.max(1, Number(rec.item.qty) || 1);
      var elapsedDays = Math.floor((nowMs - delivTs) / 86400000);
      var remainingDays = totalSupplyDays - elapsedDays;

      var alertBefore = Number(rec.item.refill_alert_days || (meta.prod && meta.prod.refillAlertDays) || 5);
      if (!Number.isFinite(alertBefore) || alertBefore < 1) alertBefore = 5;
      // Show ONLY when within Admin-configured alert window (and not older than 45 days overdue)
      if (remainingDays <= alertBefore && remainingDays >= -45) {
        due.push({
          dismissKey: dismissKey,
          order: rec.order,
          item: rec.item,
          meta: meta,
          remainingDays: remainingDays,
          totalSupplyDays: totalSupplyDays
        });
      }
    });

    due.sort(function (a, b) { return a.remainingDays - b.remainingDays; });
    return due.slice(0, 3);
  }

  function openRefillConfirmModal(dueObj) {
    auth.pendingDismissRefill = dueObj;
    if ($("accRefillConfirmTitle")) $("accRefillConfirmTitle").textContent = "Hide refill alert?";
    if ($("accRefillConfirmDesc")) {
      $("accRefillConfirmDesc").textContent =
        "Kya aap " + (dueObj.item.product_name || "is product") + " ka reorder reminder hatana chahte hain?";
    }
    if ($("accRefillConfirmModal")) $("accRefillConfirmModal").hidden = false;
  }

  function closeRefillConfirmModal() {
    auth.pendingDismissRefill = null;
    if ($("accRefillConfirmModal")) $("accRefillConfirmModal").hidden = true;
  }

  function confirmDismissRefill() {
    var target = auth.pendingDismissRefill;
    closeRefillConfirmModal();
    if (!target) return;
    if (auth.dismissedRefills.indexOf(target.dismissKey) === -1) {
      auth.dismissedRefills.push(target.dismissKey);
      saveLocalDismissedRefills(auth.dismissedRefills);
    }
    renderAccountDashboard();
    toast("Refill reminder hidden.");

    fetch("/api/account/refill-dismiss", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dismiss_key: target.dismissKey })
    }).catch(function () {});
  }

  function fmtShortOrderDate(raw) {
    if (!raw) return "";
    var str = String(raw).trim();
    var iso = str.indexOf("T") !== -1 ? str : str.replace(" ", "T");
    if (!/[zZ]|[+-]\d\d:?\d\d$/.test(iso)) iso += "Z";
    var dt = new Date(iso);
    if (isNaN(dt.getTime())) return str.slice(0, 10);
    try {
      return dt.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
    } catch (e) {
      return str.slice(0, 10);
    }
  }

  function fmtTinyStageDate(raw) {
    if (!raw) return "";
    var str = String(raw).trim();
    var mos = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
    // Handle DD/MM/YYYY or D/M/YYYY (from en-IN toLocaleDateString local orders!)
    var dmy = str.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{2,4})$/);
    if (dmy) {
      var dd = Number(dmy[1]);
      var mm = Number(dmy[2]);
      if (dd >= 1 && dd <= 31 && mm >= 1 && mm <= 12) return dd + " " + mos[mm - 1];
    }
    var iso = str.indexOf("T") !== -1 ? str : str.replace(" ", "T");
    if (!/[zZ]|[+-]\d\d:?\d\d$/.test(iso)) iso += "Z";
    var dt = new Date(iso);
    if (isNaN(dt.getTime())) {
      var ymd = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
      if (ymd) return Number(ymd[3]) + " " + (mos[Number(ymd[2]) - 1] || "");
      return "";
    }
    try {
      return dt.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
    } catch (e) {
      return dt.getDate() + " " + (mos[dt.getMonth()] || "");
    }
  }

  function buildThirdPartyTrackUrl(courierRaw, awbRaw) {
    var c = String(courierRaw || "").toLowerCase().trim();
    var awb = encodeURIComponent(String(awbRaw || "").trim());
    if (!awb) return "";
    if (c.indexOf("dtdc") !== -1) return "https://www.dtdc.in/tracking/tracking_results.asp?strCnno=" + awb;
    if (c.indexOf("delhivery") !== -1) return "https://www.delhivery.com/track-v2/package/" + awb;
    if (c.indexOf("bluedart") !== -1 || c.indexOf("blue dart") !== -1) return "https://www.bluedart.com/tracking?trackFor=0&trackNo=" + awb;
    if (c.indexOf("xpressbees") !== -1 || c.indexOf("xpress") !== -1) return "https://www.xpressbees.com/shipment/tracking?awbNo=" + awb;
    if (c.indexOf("shiprocket") !== -1) return "https://shiprocket.co/tracking/" + awb;
    if (c.indexOf("india post") !== -1 || c.indexOf("speed post") !== -1 || c.indexOf("indiapost") !== -1) return "https://www.indiapost.gov.in/_layouts/15/dop.portal.tracking/trackconsignment.aspx";
    if (c.indexOf("ecom") !== -1) return "https://ecomexpress.in/tracking/?awb_field=" + awb;
    if (c.indexOf("shadowfax") !== -1) return "https://tracker.shadowfax.in/#/track/" + awb;
    if (c.indexOf("ekart") !== -1) return "https://ekartlogistics.com/shipmenttrack/" + awb;
    if (c.indexOf("trackon") !== -1) return "https://trackon.in/data/singleShipment?id=" + awb;
    return "https://t.17track.net/en#nums=" + awb;
  }

  function openProductFromOrderItem(itemObj) {
    if (!itemObj) return;
    var prods = (bridge().getProducts && bridge().getProducts()) || [];
    var pid = String(itemObj.product_id || "").trim();
    var pnm = String(itemObj.product_name || "").trim().toLowerCase();
    var found = prods.find(function (p) { return pid && p.id === pid; })
      || prods.find(function (p) { return pnm && String(p.name || "").toLowerCase() === pnm; })
      || prods.find(function (p) { return pnm && String(p.name || "").toLowerCase().indexOf(pnm) !== -1; });
    if (!found) {
      toast("Product page not available right now.");
      return;
    }
    if (bridge().closeUserMenu) bridge().closeUserMenu();
    setTimeout(function () {
      if (bridge().openProductPage) bridge().openProductPage(found, null, "account");
    }, 180);
  }

  /**
   * Horizontal 5-Step Process Bar (Placed -> Confirmed -> Packed -> Shipped -> Delivered)
   * Stays in ONE single horizontal row!
   * When opts.showDates is true, shows compact date directly underneath each stage in the same row.
   * When opts.showActions is true, shows compact Track ↗ directly under Shipped & Help directly under Delivered.
   */
  function buildVisualOrderChart(orderOrStatus, opts) {
    opts = opts || {};
    var isObj = orderOrStatus && typeof orderOrStatus === "object";
    var orderObj = isObj ? orderOrStatus : null;
    var st = String((isObj ? orderObj.order_status : orderOrStatus) || "pending").toLowerCase();
    if (st === "cancelled") return '<div class="acc-ord-awb" style="color:#9B2C2C;">Order Cancelled</div>';

    var steps = [
      { k: "pending", l: "Placed" },
      { k: "confirmed", l: "Confirmed" },
      { k: "packed", l: "Packed" },
      { k: "dispatched", l: st === "out_for_delivery" ? "Out Today" : "Shipped" },
      { k: "delivered", l: "Delivered" }
    ];
    var rankMap = { pending: 0, confirmed: 1, packed: 2, dispatched: 3, out_for_delivery: 3, delivered: 4 };
    var curIdx = rankMap[st] !== undefined ? rankMap[st] : 0;
    var pct = st === "out_for_delivery" ? 86 : Math.round((curIdx / (steps.length - 1)) * 100);

    var dPlaced = orderObj ? fmtTinyStageDate(orderObj.created_at || orderObj.date || "") : "";
    var dConf = orderObj ? fmtTinyStageDate(orderObj.confirmed_at || "") : "";
    var dPack = orderObj ? fmtTinyStageDate(orderObj.packed_at || "") : "";
    var dShip = orderObj ? fmtTinyStageDate(orderObj.ofd_at || orderObj.dispatched_at || "") : "";
    var dDeliv = orderObj ? fmtTinyStageDate(orderObj.delivered_at || "") : "";
    var dFallback = orderObj ? fmtTinyStageDate(orderObj.updated_at || orderObj.created_at || "") : "";
    var trackUrl = (orderObj && orderObj.awb_number) ? buildThirdPartyTrackUrl(orderObj.courier_name, orderObj.awb_number) : "";

    function dateForStep(idx) {
      if (idx > curIdx) return "—";
      if (idx === 0) return dPlaced || "Done";
      if (idx === 1) return dConf || (curIdx === 1 ? dFallback : dPlaced) || "Done";
      if (idx === 2) return dPack || (curIdx === 2 ? dFallback : dConf || dPlaced) || "Done";
      if (idx === 3) return dShip || (curIdx === 3 ? dFallback : dPack || dPlaced) || "Done";
      if (idx === 4) return dDeliv || dFallback || "Done";
      return "Done";
    }

    return (
      '<div class="acc-chart-bar' + (opts.clickable ? ' is-clickable-stages' : '') + (opts.showDates ? ' is-dates-open' : '') + '"' +
        (opts.clickable ? ' role="button" tabindex="0" aria-label="Tap to expand order dates, tracking and bill"' : '') + '>' +
        '<div class="acc-chart-line"><div class="acc-chart-fill" style="width:' + pct + '%;"></div></div>' +
        steps.map(function (s, idx) {
          var done = idx <= curIdx;
          var extraHtml = "";
          if (opts.showDates) {
            extraHtml += '<em class="acc-stage-dt' + (done ? ' is-done' : '') + '">' + esc(dateForStep(idx)) + '</em>';
          }
          if (opts.showActions && orderObj) {
            if (idx === 3 && (curIdx >= 3 || orderObj.awb_number)) {
              extraHtml += orderObj.awb_number
                ? '<button type="button" class="acc-stage-act is-track" data-ext-track="' + esc(trackUrl) + '">Track ↗</button>'
                : '<button type="button" class="acc-stage-act is-track" data-fallback-track="' + esc(orderObj.id) + '">Track ↗</button>';
            } else if (idx === 4 && st === "delivered") {
              // Strictly Delivered-Only Help / Photo Issue Claim!
              if (orderObj.claim) {
                var clLbl = orderObj.claim.status === "open"
                  ? "Claim Open"
                  : (orderObj.claim.resolution === "replacement" ? "Replaced ✓" : (orderObj.claim.resolution === "refund" ? "Refunded ✓" : "Resolved"));
                extraHtml += '<span class="acc-stage-act is-claim-badge">' + esc(clLbl) + '</span>';
              } else if (orderObj.claim_eligible !== false) {
                extraHtml += '<button type="button" class="acc-stage-act is-help" data-stage-claim="' + esc(orderObj.id) + '">Help</button>';
              } else {
                extraHtml += '<button type="button" class="acc-stage-act is-help" data-stage-help="' + esc(orderObj.id) + '">Help</button>';
              }
            }
          }
          return (
            '<div class="acc-chart-node' + (done ? ' is-done' : '') + (idx === curIdx ? ' is-current' : '') + '">' +
              '<span class="acc-chart-dot">' + (done ? '✓' : '') + '</span>' +
              '<span class="acc-chart-lbl">' + esc(s.l) + '</span>' +
              extraHtml +
            '</div>'
          );
        }).join("") +
      '</div>'
    );
  }

  function buildInlineOrderChartHtml(orderObj) {
    var items = Array.isArray(orderObj.items) ? orderObj.items : [];
    var isDelivered = String(orderObj.order_status || "").toLowerCase() === "delivered";
    var itemsRows = items.map(function (it, idx) {
      var lineAmt = it.line_total || ((Number(it.unit_price) || 0) * (Number(it.qty) || 1));
      var varTxt = it.variant_label ? (' (' + esc(it.variant_label) + ')') : '';
      var revChip = isDelivered
        ? (it.reviewed
            ? '<span class="acc-item-rev-done">✓ Reviewed</span>'
            : '<button type="button" class="ord-rate-mini" data-rev-item-idx="' + idx + '">★ Write Review</button>')
        : '';
      return (
        '<div class="ord-chart-line">' +
          '<div class="ord-chart-left">' +
            '<button type="button" class="ord-prod-link" data-open-prod-idx="' + idx + '">' + esc(it.product_name) + varTxt + ' ×' + esc(it.qty || 1) + '</button>' +
            revChip +
          '</div>' +
          '<strong class="ord-chart-rate">' + esc(fmtPrice(lineAmt)) + '</strong>' +
        '</div>'
      );
    }).join("");

    var addr = [orderObj.address_line, orderObj.city, orderObj.pincode].filter(Boolean).join(", ");
    var awbRow = orderObj.awb_number
      ? '<div class="ord-chart-awb"><span>' + esc(orderObj.courier_name || "Courier") + ' · AWB: <strong>' + esc(orderObj.awb_number) + '</strong></span><button type="button" class="ord-stage-chip" data-copy-awb="' + esc(orderObj.awb_number) + '">Copy</button></div>'
      : '';

    return (
      '<div class="ord-inline-chart">' +
        itemsRows +
        '<div class="ord-chart-sep"></div>' +
        (Number(orderObj.discount) > 0
          ? '<div class="ord-chart-line is-save"><span>Savings</span><strong>-' + esc(fmtPrice(orderObj.discount)) + '</strong></div>'
          : '') +
        '<div class="ord-chart-line"><span>Shipping</span><strong>' + (Number(orderObj.shipping_fee) > 0 ? esc(fmtPrice(orderObj.shipping_fee)) : 'FREE') + '</strong></div>' +
        '<div class="ord-chart-line is-total"><span>Paid (' + esc(orderObj.payment_mode || "UPI") + ')</span><strong>' + esc(fmtPrice(orderObj.total_amount || orderObj.total)) + '</strong></div>' +
        awbRow +
        (addr ? '<div class="ord-chart-addr">Deliver to: ' + esc(addr) + '</div>' : '') +
      '</div>'
    );
  }

  function computeUpcomingRefills(allOrders) {
    var latestByProd = {};
    allOrders.forEach(function (o) {
      var st = String(o.order_status || "pending").toLowerCase();
      if (st === "cancelled") return;
      (o.items || []).forEach(function (it) {
        var pid = String(it.product_id || it.product_name || "").trim();
        if (!pid || latestByProd[pid]) return;
        latestByProd[pid] = { order: o, item: it, status: st };
      });
    });

    var nowMs = Date.now();
    var upcoming = [];
    Object.keys(latestByProd).forEach(function (pid) {
      var rec = latestByProd[pid];
      var dismissKey = rec.order.id + "::" + pid;
      if (auth.dismissedRefills.indexOf(dismissKey) !== -1) return;

      var meta = resolveItemMeta(rec.item);
      var totalSupplyDays = Math.max(5, meta.usageDays) * Math.max(1, Number(rec.item.qty) || 1);
      var refStr = rec.order.delivered_at || rec.order.updated_at || rec.order.created_at || "";
      var refTs = refStr ? Date.parse(String(refStr).replace(" ", "T") + (String(refStr).indexOf("Z") !== -1 ? "" : "Z")) : 0;
      var elapsedDays = (refTs && !isNaN(refTs)) ? Math.max(0, Math.floor((nowMs - refTs) / 86400000)) : 0;
      var remainingDays = totalSupplyDays - elapsedDays;

      if (rec.status === "delivered" && remainingDays <= 5) return;

      upcoming.push({
        order: rec.order,
        item: rec.item,
        meta: meta,
        status: rec.status,
        remainingDays: Math.max(1, remainingDays),
        totalSupplyDays: totalSupplyDays
      });
    });

    upcoming.sort(function (a, b) { return a.remainingDays - b.remainingDays; });
    return upcoming.slice(0, 4);
  }

  function renderAccountDashboard() {
    renderLoyaltyCard();
    var list = getActiveOrdersList();
    var valid = list.filter(function (o) { return String(o.order_status || "").toLowerCase() !== "cancelled"; });

    if ($("accOrdTabBadge")) {
      $("accOrdTabBadge").hidden = list.length <= 0;
    }

    // 1. Recent / Active Order Stage — Dates Always Shown Under Each Stage · Zero Track/WhatsApp Buttons!
    var activeOrd = list.find(function (o) {
      var st = String(o.order_status || "pending").toLowerCase();
      return st === "pending" || st === "confirmed" || st === "packed" || st === "dispatched" || st === "out_for_delivery";
    }) || valid[0] || null;

    var activeBox = $("accActiveOrderCard");
    if (activeBox) {
      if (activeOrd) {
        var stLbl = String(activeOrd.order_status || "pending").toUpperCase();
        var isLive = stLbl !== "DELIVERED";
        var itemPreview = (activeOrd.items || []).map(function (it) {
          return (it.product_name || "Ritual") + (Number(it.qty) > 1 ? (" ×" + it.qty) : "");
        }).slice(0, 2).join(", ");
        if ((activeOrd.items || []).length > 2) itemPreview += " +" + ((activeOrd.items || []).length - 2) + " more";

        activeBox.hidden = false;
        activeBox.innerHTML =
          '<div class="acc-active-top">' +
            '<span class="acc-live-pill">' + (isLive ? '<i aria-hidden="true"></i>' : '✓ ') + (isLive ? 'RECENT ORDER · ' : 'LAST DELIVERED · ') + esc(stLbl) + '</span>' +
            '<div style="display:inline-flex;align-items:center;gap:6px;">' +
              '<strong class="fm-order-ref">#' + esc(activeOrd.id) + '</strong>' +
              '<button type="button" id="accRepeatLastBtn" class="acc-repeat-mini-btn" aria-label="Repeat this order">↻ Repeat</button>' +
            '</div>' +
          '</div>' +
          (itemPreview ? ('<div class="fm-order-brief">' + esc(itemPreview) + '</div>') : '') +
          buildVisualOrderChart(activeOrd, { showDates: true, showActions: false, clickable: false });
        var repBtn = $("accRepeatLastBtn");
        if (repBtn) repBtn.addEventListener("click", function () {
          try { if (navigator.vibrate) navigator.vibrate(9); } catch (e) {}
          reorderFullOrder(activeOrd);
        });
      } else {
        activeBox.hidden = true;
      }
    }

    // 2. Due Soon Refills (<= 5 days left, Yes/No dismiss)
    var refillBox = $("accRefillAlertsBox");
    var dueList = computeDueRefills(list);
    if (refillBox) {
      refillBox.hidden = !dueList.length;
      refillBox.innerHTML = "";
      if (dueList.length) {
        var dueHead = document.createElement("div");
        dueHead.className = "acc-sec-head";
        dueHead.innerHTML = '<span class="acc-sec-kicker">REFILL DUE SOON</span><small class="acc-sec-sub">Running low</small>';
        refillBox.appendChild(dueHead);

        dueList.forEach(function (d) {
          var badgeTxt = d.remainingDays <= 0
            ? "Likely finished"
            : ("~" + d.remainingDays + (d.remainingDays === 1 ? " day left" : " days left"));
          var row = document.createElement("div");
          row.className = "fm-refill-row is-due";
          row.innerHTML =
            '<div class="fm-refill-thumb"><img src="' + esc(d.meta.image) + '" alt="" loading="lazy" /></div>' +
            '<div class="fm-refill-copy">' +
              '<strong>' + esc(d.item.product_name) + '</strong>' +
              '<small class="is-urgent">' + esc(badgeTxt) + '</small>' +
            '</div>' +
            '<div class="fm-refill-acts">' +
              '<button type="button" class="fm-ink-link is-forest acc-refill-go">Reorder →</button>' +
              '<button type="button" class="fm-refill-x acc-refill-x" aria-label="Hide reminder">×</button>' +
            '</div>';
          row.querySelector(".acc-refill-x").addEventListener("click", function () { openRefillConfirmModal(d); });
          row.querySelector(".acc-refill-go").addEventListener("click", function () { reorderSingleItem(d.item, true); });
          refillBox.appendChild(row);
        });
      }
    }

    // 3. Upcoming Finishing Schedule
    var upcomingBox = $("accUpcomingRefillsBox");
    var upcomingList = computeUpcomingRefills(list);
    if (upcomingBox) {
      upcomingBox.hidden = !upcomingList.length;
      upcomingBox.innerHTML = "";
      if (upcomingList.length) {
        var upHead = document.createElement("div");
        upHead.className = "acc-sec-head";
        upHead.innerHTML = '<span class="acc-sec-kicker">UPCOMING REFILLS</span><small class="acc-sec-sub">Estimated supply</small>';
        upcomingBox.appendChild(upHead);

        upcomingList.forEach(function (u) {
          var stNice = u.status === "out_for_delivery" ? "Out for delivery" : (u.status === "dispatched" ? "In transit" : (u.status === "packed" ? "Packed" : (u.status === "confirmed" ? "Confirmed" : "Order placed")));
          var etaTxt = u.status === "delivered"
            ? ("~" + u.remainingDays + " days left")
            : (stNice + " · ~" + u.totalSupplyDays + "d supply");
          var row = document.createElement("div");
          row.className = "fm-refill-row";
          row.innerHTML =
            '<div class="fm-refill-thumb"><img src="' + esc(u.meta.image) + '" alt="" loading="lazy" /></div>' +
            '<div class="fm-refill-copy">' +
              '<strong>' + esc(u.item.product_name) + '</strong>' +
              '<small>' + esc(etaTxt) + '</small>' +
            '</div>' +
            '<div class="fm-refill-acts">' +
              '<button type="button" class="fm-ink-link is-forest">Reorder →</button>' +
            '</div>';
          row.querySelector("button").addEventListener("click", function () { reorderSingleItem(u.item, false); });
          upcomingBox.appendChild(row);
        });
      }
    }

    if ($("accFirstOrderCta")) $("accFirstOrderCta").hidden = valid.length > 0;
  }

  /* --- TAB 2: V74 ORDERS (Unified Expand: Eye OR Stage Bar Expands Inline Horizontal Dates/Track/Help + Bill Chart Together! Multi-Thumb Preview!) --- */
  function renderReceiptPreview() {}

  function renderAccountOrders() {
    var wrap = $("accountOrdersList");
    if (!wrap) return;
    var allOrders = getActiveOrdersList();

    var q = String(auth.ordSearchQuery || "").trim().toLowerCase();
    var filtered = allOrders.filter(function (o) {
      var items = o.items || [];
      if (q) {
        var itemStr = items.map(function (it) { return (it.product_name || "") + " " + resolveItemMeta(it).cat; }).join(" ");
        var hay = (o.id + " " + (o.order_status || "") + " " + (o.city || "") + " " + (o.awb_number || "") + " " + itemStr + " " + (o.itemsText || "")).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });

    if (!filtered.length) {
      wrap.innerHTML = '<div class="acc-empty-box">' + (allOrders.length ? "No orders match your search." : "No orders yet. Once you order, live delivery stages & bills will appear here.") + '</div>';
      return;
    }

    var eyeSvg = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.8-7 10-7 10 7 10 7-3.8 7-10 7-10-7-10-7Z"></path><circle cx="12" cy="12" r="3"></circle></svg>';
    var eyeOffSvg = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.94 17.94A10.94 10.94 0 0 1 12 19c-6.2 0-10-7-10-7a18.5 18.5 0 0 1 5.06-5.94"></path><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c6.2 0 10 7 10 7a18.5 18.5 0 0 1-2.16 3.19"></path><line x1="1" y1="1" x2="23" y2="23"></line></svg>';

    wrap.innerHTML = "";
    filtered.forEach(function (o) {
      var status = (o.order_status || "pending").toLowerCase();
      var items = Array.isArray(o.items) ? o.items : [];
      var firstItem = items[0] || null;
      var moreCount = Math.max(0, items.length - 1);
      var isExpanded = Boolean(auth.expandedOrders[o.id]);

      var card = document.createElement("div");
      card.className = "acc-ord-card is-v73-card" + (isExpanded ? " is-expanded" : "");

      var previewHtml = "";
      if (firstItem) {
        // Show 1 image if 1 product, 2 spaced images if 2 products, up to 3 spaced images if 3+ products!
        var thumbItems = items.slice(0, 3);
        var thumbsHtml = '<div class="ord-prev-thumbs' + (thumbItems.length > 1 ? ' is-multi' : '') + '">' +
          thumbItems.map(function (it) {
            var m = resolveItemMeta(it);
            return '<img class="ord-prev-img" src="' + esc(m.image) + '" alt="" loading="lazy" />';
          }).join("") +
        '</div>';

        var subLine = moreCount > 0
          ? ("+" + moreCount + (moreCount === 1 ? " more product" : " more products"))
          : ((firstItem.variant_label ? (firstItem.variant_label + " · ") : "") + "Qty " + (firstItem.qty || 1));

        previewHtml =
          '<div class="ord-preview-row">' +
            thumbsHtml +
            '<div class="ord-prev-copy">' +
              '<strong class="ord-prev-title">' + esc(firstItem.product_name) + '</strong>' +
              '<small class="ord-prev-more' + (moreCount > 0 ? ' is-multi' : '') + '">' + esc(subLine) + '</small>' +
            '</div>' +
            '<button type="button" class="ord-eye-btn' + (isExpanded ? ' is-open' : '') + '" data-toggle-order="' + esc(o.id) + '" aria-expanded="' + String(isExpanded) + '" aria-label="View order details and stage dates">' +
              (isExpanded ? eyeOffSvg : eyeSvg) +
            '</button>' +
          '</div>';
      } else {
        previewHtml =
          '<div class="ord-preview-row">' +
            '<div class="ord-prev-copy"><strong>' + esc(o.itemsText || "Dharatatva Order") + '</strong></div>' +
            '<button type="button" class="ord-eye-btn' + (isExpanded ? ' is-open' : '') + '" data-toggle-order="' + esc(o.id) + '" aria-expanded="' + String(isExpanded) + '" aria-label="View order details">' +
              (isExpanded ? eyeOffSvg : eyeSvg) +
            '</button>' +
          '</div>';
      }

      card.innerHTML =
        '<div class="acc-ord-top">' +
          '<div><span class="acc-ord-id">#' + esc(o.id) + '</span><span class="acc-ord-date">' + esc(fmtShortOrderDate(o.created_at || o.date || "")) + ' · ' + esc(o.payment_mode || "UPI") + '</span></div>' +
          '<div><div class="acc-ord-total">' + esc(fmtPrice(o.total_amount || o.total)) + '</div><span class="acc-ord-status">' + esc(status) + '</span></div>' +
        '</div>' +
        '<div class="ord-stage-trigger-wrap" data-toggle-order="' + esc(o.id) + '">' +
          buildVisualOrderChart(o, { showDates: isExpanded, showActions: isExpanded, clickable: true }) +
        '</div>' +
        previewHtml +
        (isExpanded ? buildInlineOrderChartHtml(o) : '');

      function toggleUnifiedOrder(ev) {
        if (ev) ev.stopPropagation();
        try { if (navigator.vibrate) navigator.vibrate(7); } catch (e) {}
        auth.expandedOrders[o.id] = !auth.expandedOrders[o.id];
        renderAccountOrders();
      }

      card.querySelectorAll("[data-toggle-order]").forEach(function (el) {
        el.addEventListener("click", toggleUnifiedOrder);
      });

      card.querySelectorAll("[data-open-prod-idx]").forEach(function (pb) {
        pb.addEventListener("click", function (ev) {
          ev.stopPropagation();
          var idx = Number(pb.getAttribute("data-open-prod-idx"));
          if (items[idx]) openProductFromOrderItem(items[idx]);
        });
      });

      card.querySelectorAll("[data-ext-track]").forEach(function (tb) {
        tb.addEventListener("click", function (ev) {
          ev.stopPropagation();
          var url = tb.getAttribute("data-ext-track");
          if (url) window.open(url, "_blank", "noopener");
        });
      });
      card.querySelectorAll("[data-fallback-track]").forEach(function (fb) {
        fb.addEventListener("click", function (ev) {
          ev.stopPropagation();
          var ph = (auth.account && auth.account.phone) || o.customer_phone || "";
          if (bridge().openInfoSheet) bridge().openInfoSheet("track", o.id, ph);
        });
      });

      card.querySelectorAll("[data-copy-awb]").forEach(function (cp) {
        cp.addEventListener("click", function (ev) {
          ev.stopPropagation();
          var awb = cp.getAttribute("data-copy-awb");
          if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(awb).then(function () { toast("AWB copied: " + awb); });
          else toast("AWB: " + awb);
        });
      });

      card.querySelectorAll("[data-stage-help]").forEach(function (hb) {
        hb.addEventListener("click", function (ev) {
          ev.stopPropagation();
          openWaSupportForOrder(o);
        });
      });
      card.querySelectorAll("[data-stage-claim]").forEach(function (cb) {
        cb.addEventListener("click", function (ev) {
          ev.stopPropagation();
          openClaimModal(o);
        });
      });

      card.querySelectorAll("[data-rev-item-idx]").forEach(function (rb) {
        rb.addEventListener("click", function (ev) {
          ev.stopPropagation();
          var idx = Number(rb.getAttribute("data-rev-item-idx"));
          if (items[idx]) openReviewModal(o, items[idx]);
        });
      });

      wrap.appendChild(card);
    });
  }

  /* --- GUIDED RITUAL COMPANION TIMER (DAILY RETENTION LOOP) --- */
  function getRitualTimerConfig(item) {
    var nm = String((item && item.product_name) || "").toLowerCase();
    var cat = String((item && item.cat) || "").toLowerCase();
    if (cat === "health" || nm.indexOf("churna") !== -1 || nm.indexOf("granule") !== -1) {
      return { title: "Evening Churna Ritual", sec: 60, guide: "Take 1 level tsp with lukewarm water. Breathe calmly and avoid cold water for 20 minutes." };
    }
    if (nm.indexOf("oil") !== -1 || nm.indexOf("elixir") !== -1) {
      return { title: "3-Min Scalp & Root Massage", sec: 180, guide: "Warm a few drops in palms. Massage gently in slow circles using fingertip pads, never nails." };
    }
    if (nm.indexOf("face wash") !== -1 || nm.indexOf("cleanser") !== -1) {
      return { title: "30-Sec Botanical Cleanse", sec: 30, guide: "Massage softly across damp skin focusing on T-zone so pure botanicals lift oil without stripping." };
    }
    if (nm.indexOf("ubtan") !== -1 || nm.indexOf("mask") !== -1) {
      return { title: "Botanical Renewal Steep", sec: 480, guide: "Relax while whole herbs polish & calm your skin. Rinse with cool water before it dries rock-hard." };
    }
    return { title: "Mindful Barrier Press", sec: 45, guide: "Warm a pea-sized scoop between palms and press gently onto slightly damp skin to seal hydration." };
  }

  function fmtClock(sec) {
    var s = Math.max(0, Math.floor(sec));
    var m = Math.floor(s / 60);
    var r = s % 60;
    return String(m).padStart(2, "0") + ":" + String(r).padStart(2, "0");
  }

  function stopRitualInterval() {
    if (auth.rtTimerId) { clearInterval(auth.rtTimerId); auth.rtTimerId = null; }
    auth.rtRunning = false;
    if ($("accRtMandala")) $("accRtMandala").classList.remove("is-breathing");
    if ($("accRtToggleBtn")) $("accRtToggleBtn").textContent = auth.rtLeftSec <= 0 ? "Start Again" : "Start Ritual";
  }

  function syncRitualDisplay() {
    if ($("accRtTimeDisplay")) $("accRtTimeDisplay").textContent = fmtClock(auth.rtLeftSec);
    if ($("accRtBreathCue")) {
      if (!auth.rtRunning) $("accRtBreathCue").textContent = auth.rtLeftSec <= 0 ? "Ritual Complete · Shanti" : "Tap Start to begin";
      else $("accRtBreathCue").textContent = ((auth.rtTotalSec - auth.rtLeftSec) % 8) < 4 ? "Breathe in slowly..." : "Exhale & relax...";
    }
  }

  function openRitualTimer(item) {
    stopRitualInterval();
    var cfg = getRitualTimerConfig(item);
    auth.rtTotalSec = cfg.sec;
    auth.rtLeftSec = cfg.sec;
    if ($("accRtTitle")) $("accRtTitle").textContent = cfg.title;
    if ($("accRtProdName")) $("accRtProdName").textContent = (item && item.product_name) || "Dharatatva Ritual";
    if ($("accRtGuideStep")) $("accRtGuideStep").textContent = cfg.guide;
    syncRitualDisplay();
    if ($("accRitualTimerModal")) $("accRitualTimerModal").hidden = false;
    sfx("paperOpen");
  }

  function closeRitualTimer() {
    stopRitualInterval();
    if ($("accRitualTimerModal")) $("accRitualTimerModal").hidden = true;
  }

  function toggleRitualTimer() {
    if (auth.rtRunning) {
      stopRitualInterval();
      syncRitualDisplay();
      return;
    }
    if (auth.rtLeftSec <= 0) auth.rtLeftSec = auth.rtTotalSec;
    auth.rtRunning = true;
    if ($("accRtMandala")) $("accRtMandala").classList.add("is-breathing");
    if ($("accRtToggleBtn")) $("accRtToggleBtn").textContent = "Pause";
    sfx("chime");
    syncRitualDisplay();

    auth.rtTimerId = setInterval(function () {
      auth.rtLeftSec -= 1;
      if (auth.rtLeftSec <= 0) {
        auth.rtLeftSec = 0;
        stopRitualInterval();
        syncRitualDisplay();
        sfx("rewardChime");
        try { if (navigator.vibrate) navigator.vibrate([20, 40, 20]); } catch (e) {}
        if (bridge().burstSparks) bridge().burstSparks($("accRtMandala"), 12);
        toast("Ritual complete! Pure daily balance.");
      } else {
        syncRitualDisplay();
      }
    }, 1000);
  }

  /* ==================== 5. TAP-TAP + VOICE MIC + PHOTO REVIEW SYSTEM ==================== */
  function openReviewModal(orderObj, itemObj) {
    var meta = resolveItemMeta(itemObj);
    var isHealth = meta.cat === "health";
    auth.revCtx = { order: orderObj, item: itemObj, meta: meta };
    auth.revRating = 5;
    auth.revTags = [];
    auth.revImages = [];

    var paramKeys = isHealth
      ? ["Purity", "Results", "Granules", "Value", "Pack"]
      : ["Purity", "Results", "Aroma", "Value", "Pack"];
    auth.revParams = {};
    paramKeys.forEach(function (k) { auth.revParams[k] = 5; });

    $("accRevProdImg").src = meta.image;
    $("accRevProdName").textContent = itemObj.product_name || "Dharatatva Product";
    $("accRevTextInput").value = "";
    renderReviewStars();
    renderReviewParams(paramKeys);
    renderReviewQuickTags(isHealth);
    renderReviewPhotos();
    if ($("accRevSuccessStamp")) $("accRevSuccessStamp").hidden = true;
    document.body.classList.add("is-rev-modal-open");
    $("accReviewModal").hidden = false;
  }

  function closeReviewModal() {
    stopVoiceRecognition();
    if (window.DT_QUILL && typeof window.DT_QUILL.hide === "function") window.DT_QUILL.hide();
    if ($("accRevSuccessStamp")) $("accRevSuccessStamp").hidden = true;
    if ($("accReviewModal")) $("accReviewModal").hidden = true;
    document.body.classList.remove("is-rev-modal-open");
    auth.revCtx = null;
  }

  var REV_STAR_MOODS = {
    1: "Needs Care · Tell us what went wrong",
    2: "Fair · We will make it better",
    3: "Good · Honest Ayurvedic feel",
    4: "Loved it! · Great ritual",
    5: "Pure Bliss ✨ · Truly Loved"
  };

  function burstStarSparks(btnEl, ratingVal) {
    if (!btnEl) return;
    try {
      var r = btnEl.getBoundingClientRect();
      var cx = r.left + r.width * 0.5;
      var cy = r.top + r.height * 0.5;
      var count = Math.min(10, 4 + ratingVal);
      for (var i = 0; i < count; i++) {
        var sp = document.createElement("span");
        sp.className = "acc-star-spark";
        var ang = (Math.PI * 2 * i) / count + (Math.random() * 0.45 - 0.22);
        var dist = 20 + Math.random() * 24;
        sp.style.left = cx.toFixed(1) + "px";
        sp.style.top = cy.toFixed(1) + "px";
        sp.style.setProperty("--sx", (Math.cos(ang) * dist).toFixed(1) + "px");
        sp.style.setProperty("--sy", (Math.sin(ang) * dist).toFixed(1) + "px");
        document.body.appendChild(sp);
        (function (node) { setTimeout(function () { if (node.parentNode) node.parentNode.removeChild(node); }, 560); })(sp);
      }
    } catch (e) {}
  }

  function renderReviewStars(celebrateIdx) {
    var btns = document.querySelectorAll("#accRevStarRow [data-star]");
    btns.forEach(function (b) {
      var n = Number(b.getAttribute("data-star"));
      var lit = n <= auth.revRating;
      b.classList.toggle("is-lit", lit);
      if (celebrateIdx && lit) {
        b.classList.remove("is-star-pop");
        void b.offsetWidth;
        b.style.animationDelay = ((n - 1) * 35) + "ms";
        b.classList.add("is-star-pop");
        if (n === celebrateIdx) burstStarSparks(b, auth.revRating);
      }
    });
    var mood = $("accRevStarMood");
    if (mood) {
      mood.textContent = REV_STAR_MOODS[auth.revRating] || REV_STAR_MOODS[5];
      if (celebrateIdx) {
        mood.classList.remove("is-pop");
        void mood.offsetWidth;
        mood.classList.add("is-pop");
      }
    }
  }

  var PARAM_RATING_WORDS = {
    1: "Needs Care",
    2: "Okay",
    3: "Good",
    4: "Loved It",
    5: "Pure Gold"
  };

  function renderReviewParams(keys) {
    var grid = $("accRevParamsGrid");
    if (!grid) return;
    grid.innerHTML = "";
    var card = document.createElement("div");
    card.className = "acc-rslider-card";
    grid.appendChild(card);

    keys.forEach(function (k) {
      var val = Number(auth.revParams[k]) || 5;
      var row = document.createElement("div");
      row.className = "acc-rslider-row is-slim";
      row.innerHTML =
        '<span class="acc-rslider-name">' + esc(k) + '</span>' +
        '<div class="acc-rslider-track" role="slider" tabindex="0" aria-label="' + esc(k) + ' rating" aria-valuemin="1" aria-valuemax="5" aria-valuenow="' + esc(val) + '">' +
          '<div class="acc-rslider-fill" style="width:' + (((val - 1) / 4) * 100) + '%;"></div>' +
          '<div class="acc-rslider-notches" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>' +
          '<span class="acc-rslider-thumb" style="left:' + (((val - 1) / 4) * 100) + '%;"></span>' +
        '</div>' +
        '<span class="acc-rslider-meta">' +
          '<em class="acc-rslider-word">' + esc(PARAM_RATING_WORDS[val] || "Pure Gold") + '</em>' +
          '<strong class="acc-rslider-val">' + esc(val) + '★</strong>' +
        '</span>';

      var track = row.querySelector(".acc-rslider-track");
      var fill = row.querySelector(".acc-rslider-fill");
      var thumb = row.querySelector(".acc-rslider-thumb");
      var wordEl = row.querySelector(".acc-rslider-word");
      var valEl = row.querySelector(".acc-rslider-val");

      function setParamRating(nextVal, celebrate) {
        var clamped = Math.max(1, Math.min(5, Math.round(nextVal)));
        var changed = clamped !== (Number(auth.revParams[k]) || 5);
        auth.revParams[k] = clamped;
        var pct = ((clamped - 1) / 4) * 100;
        fill.style.width = pct + "%";
        thumb.style.left = pct + "%";
        track.setAttribute("aria-valuenow", String(clamped));
        wordEl.textContent = PARAM_RATING_WORDS[clamped] || "Pure Gold";
        valEl.textContent = clamped + " ★";
        if (celebrate && changed) {
          row.classList.remove("is-param-pop");
          void row.offsetWidth;
          row.classList.add("is-param-pop");
          burstStarSparks(thumb, Math.min(4, clamped));
          try { if (navigator.vibrate) navigator.vibrate(clamped === 5 ? [8, 18, 10] : 7); } catch (e) {}
        }
      }

      function ratingFromClientX(clientX) {
        var r = track.getBoundingClientRect();
        if (!r || r.width < 10) return 5;
        var ratio = Math.max(0, Math.min(1, (clientX - r.left) / r.width));
        return Math.round(1 + ratio * 4);
      }

      var dragging = false;
      track.addEventListener("pointerdown", function (ev) {
        dragging = true;
        try { track.setPointerCapture(ev.pointerId); } catch (e) {}
        row.classList.add("is-sliding");
        setParamRating(ratingFromClientX(ev.clientX), true);
      });
      track.addEventListener("pointermove", function (ev) {
        if (!dragging) return;
        setParamRating(ratingFromClientX(ev.clientX), true);
      });
      function endSlide() {
        if (!dragging) return;
        dragging = false;
        row.classList.remove("is-sliding");
      }
      track.addEventListener("pointerup", endSlide);
      track.addEventListener("pointercancel", endSlide);

      card.appendChild(row);
    });
  }

  function renderReviewQuickTags(isHealth) {
    var row = $("accRevQuickTags");
    if (!row) return;
    var tags = isHealth
      ? ["100% Pure", "Easy Granules", "Safe Packaging", "Gentle Digestion", "Worth the Price"]
      : ["100% Pure", "Leak-Proof Pack", "Natural Aroma", "Visible Results", "Worth the Price"];
    row.innerHTML = "";
    tags.forEach(function (tg) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "acc-rtag-btn" + (auth.revTags.indexOf(tg) !== -1 ? " is-on" : "");
      b.textContent = tg;
      b.addEventListener("click", function () {
        var i = auth.revTags.indexOf(tg);
        if (i === -1) auth.revTags.push(tg);
        else auth.revTags.splice(i, 1);
        b.classList.toggle("is-on", i === -1);
      });
      row.appendChild(b);
    });
  }

  function renderReviewPhotos() {
    var wrap = $("accRevPhotoPreview");
    if (!wrap) return;
    wrap.innerHTML = "";
    auth.revImages.forEach(function (src, idx) {
      var box = document.createElement("div");
      box.className = "acc-rphoto-thumb";
      box.innerHTML = '<img src="' + esc(src) + '" alt="" /><button type="button" aria-label="Remove">×</button>';
      box.querySelector("button").addEventListener("click", function () {
        auth.revImages.splice(idx, 1);
        renderReviewPhotos();
      });
      wrap.appendChild(box);
    });
  }

  function compressPhotoFile(file) {
    return new Promise(function (resolve) {
      var reader = new FileReader();
      reader.onload = function (ev) {
        var img = new Image();
        img.onload = function () {
          var maxDim = 720;
          var w = img.naturalWidth || 600;
          var h = img.naturalHeight || 600;
          if (w > maxDim || h > maxDim) {
            if (w >= h) { h = Math.round(h * (maxDim / w)); w = maxDim; }
            else { w = Math.round(w * (maxDim / h)); h = maxDim; }
          }
          var canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          canvas.getContext("2d").drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL("image/jpeg", 0.72));
        };
        img.onerror = function () { resolve(""); };
        img.src = ev.target.result;
      };
      reader.onerror = function () { resolve(""); };
      reader.readAsDataURL(file);
    });
  }

  var voiceSilenceTimer = null;
  var voiceRestartTimer = null;
  var voiceBaseText = "";
  var voiceFinalAccum = "";
  var voiceLastSpeechTs = 0;

  function syncKalamVoicePreview(committedTxt, interimTxt) {
    var chip = $("accRevLiveChip");
    var ta = $("accRevTextInput");
    var fullVal = (committedTxt + (interimTxt ? (committedTxt ? " " : "") + interimTxt : "")).trim();
    if (chip) chip.hidden = !auth.isListening;
    if (ta) {
      ta.classList.toggle("is-voice-live", Boolean(auth.isListening));
      var prevVal = ta.value;
      var nextVal = fullVal.slice(0, 500);
      if (nextVal !== prevVal) {
        ta.value = nextVal;
        try { ta.setSelectionRange(nextVal.length, nextVal.length); } catch (e) {}
        ta.scrollTop = ta.scrollHeight;
        if (window.DT_QUILL && typeof window.DT_QUILL.track === "function") {
          window.DT_QUILL.track(ta, true);
        }
      } else if (auth.isListening && window.DT_QUILL && typeof window.DT_QUILL.track === "function") {
        window.DT_QUILL.track(ta, false);
      }
    }
  }

  function stopVoiceRecognition() {
    auth.isListening = false;
    clearTimeout(voiceSilenceTimer); voiceSilenceTimer = null;
    clearTimeout(voiceRestartTimer); voiceRestartTimer = null;
    if (auth.speechRec) {
      var oldRec = auth.speechRec;
      auth.speechRec = null;
      oldRec.onend = null;
      oldRec.onerror = null;
      oldRec.onresult = null;
      try { oldRec.stop(); } catch (e) {}
    }
    if ($("accRevVoiceBtn")) $("accRevVoiceBtn").classList.remove("is-listening");
    if ($("accRevVoiceTxt")) $("accRevVoiceTxt").textContent = "Tap & Speak";
    if ($("accRevLiveChip")) $("accRevLiveChip").hidden = true;
    if ($("accRevTextInput")) $("accRevTextInput").classList.remove("is-voice-live");
    if (window.DT_QUILL && typeof window.DT_QUILL.rest === "function") window.DT_QUILL.rest();
  }

  function toggleVoiceReview() {
    if (auth.isListening) {
      stopVoiceRecognition();
      try { if (navigator.vibrate) navigator.vibrate(8); } catch (e) {}
      return;
    }
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { toast("Voice typing not supported in this browser — you can type or tap highlights!"); return; }

    var ta = $("accRevTextInput");
    voiceBaseText = ta ? ta.value.trim() : "";
    voiceFinalAccum = "";
    voiceLastSpeechTs = Date.now();
    auth.isListening = true;

    if ($("accRevVoiceBtn")) $("accRevVoiceBtn").classList.add("is-listening");
    if ($("accRevVoiceTxt")) $("accRevVoiceTxt").textContent = "Stop Mic";
    syncKalamVoicePreview(voiceBaseText, "");
    try { if (navigator.vibrate) navigator.vibrate(14); } catch (e) {}

    function resetSilenceGuard() {
      clearTimeout(voiceSilenceTimer);
      voiceSilenceTimer = setTimeout(function () {
        if (auth.isListening && (Date.now() - voiceLastSpeechTs) >= 17500) {
          stopVoiceRecognition();
          toast("Mic paused after silence — tap again to continue speaking.");
        }
      }, 18000);
    }
    resetSilenceGuard();

    function startSession() {
      if (!auth.isListening) return;
      var rec = new SR();
      rec.lang = "en-IN";
      rec.interimResults = true;
      rec.continuous = true;
      rec.maxAlternatives = 1;
      auth.speechRec = rec;

      var sessionFinal = "";

      rec.onresult = function (ev) {
        voiceLastSpeechTs = Date.now();
        resetSilenceGuard();
        var interim = "";
        var finalsNow = "";
        for (var i = 0; i < ev.results.length; i++) {
          var tr = ev.results[i][0] && ev.results[i][0].transcript ? ev.results[i][0].transcript.trim() : "";
          if (!tr) continue;
          if (ev.results[i].isFinal) {
            finalsNow = finalsNow ? (finalsNow + " " + tr) : tr;
          } else {
            interim = interim ? (interim + " " + tr) : tr;
          }
        }
        sessionFinal = finalsNow;
        var committed = [voiceBaseText, voiceFinalAccum, sessionFinal].filter(Boolean).join(" ").trim();
        syncKalamVoicePreview(committed, interim);
      };

      rec.onerror = function (ev) {
        var code = ev && ev.error ? String(ev.error) : "";
        if (code === "not-allowed" || code === "service-not-allowed" || code === "audio-capture") {
          toast("Microphone permission needed to speak your review.");
          stopVoiceRecognition();
        }
        // Ignore transient "no-speech" / "aborted" so Android Chrome auto-resumes smoothly!
      };

      rec.onend = function () {
        if (sessionFinal) {
          voiceFinalAccum = voiceFinalAccum ? (voiceFinalAccum + " " + sessionFinal) : sessionFinal;
          sessionFinal = "";
          var committed = [voiceBaseText, voiceFinalAccum].filter(Boolean).join(" ").trim();
          syncKalamVoicePreview(committed, "");
        }
        // Auto-resume seamlessly if user hasn't tapped Stop and silence < 18s!
        if (auth.isListening && (Date.now() - voiceLastSpeechTs) < 17500) {
          clearTimeout(voiceRestartTimer);
          voiceRestartTimer = setTimeout(function () {
            if (auth.isListening) startSession();
          }, 160);
        } else {
          stopVoiceRecognition();
        }
      };

      try { rec.start(); } catch (e) { stopVoiceRecognition(); }
    }

    startSession();
  }

  function submitProductReview() {
    if (!auth.revCtx) return;
    stopVoiceRecognition();
    var txt = ($("accRevTextInput").value || "").trim();
    if (!txt && !auth.revTags.length) { toast("Tap at least one highlight or speak/write a short line."); return; }
    var btn = $("accRevSubmitBtn");
    if (btn) { btn.disabled = true; btn.textContent = "Posting..."; }

    fetch("/api/account/reviews", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        product_id: auth.revCtx.item.product_id,
        order_id: auth.revCtx.order.id,
        city: auth.revCtx.order.city || "",
        rating: auth.revRating,
        params: auth.revParams,
        tags: auth.revTags,
        review_text: txt,
        images: auth.revImages
      })
    })
      .then(parseJsonRes)
      .then(function (res) {
        if (!res.ok || !res.d || !res.d.ok) throw new Error((res.d && res.d.error) || "Could not post review.");
        auth.revCtx.item.reviewed = true;
        if (res.d.loyalty) auth.loyalty = res.d.loyalty;
        sfx("rewardChime");
        try { if (navigator.vibrate) navigator.vibrate([16, 40, 22]); } catch (e) {}
        var stamp = $("accRevSuccessStamp");
        if (stamp) {
          stamp.hidden = false;
          if (bridge().burstSparks) bridge().burstSparks(stamp, 12);
          setTimeout(function () {
            closeReviewModal();
            renderAccountDashboard();
            renderAccountOrders();
            if (bridge().refreshCatalog) bridge().refreshCatalog();
            toast(res.d.message || "Thank you! Review published.");
          }, 1150);
        } else {
          closeReviewModal();
          renderAccountDashboard();
          renderAccountOrders();
          if (bridge().refreshCatalog) bridge().refreshCatalog();
          toast(res.d.message || "Thank you! Review published.");
        }
      })
      .catch(function (err) { toast(err.message || "Review submit failed."); })
      .finally(function () { if (btn) { btn.disabled = false; btn.textContent = "✓ Post Verified Review"; } });
  }

  /* --- V80 DELIVERED-ONLY PHOTO DAMAGE / LEAK CLAIM SHEET --- */
  function renderClaimPhotos() {
    var wrap = $("accClaimPhotoPreview");
    if (!wrap) return;
    wrap.innerHTML = "";
    auth.claimPhotos.forEach(function (src, idx) {
      var box = document.createElement("div");
      box.className = "acc-rphoto-thumb";
      box.innerHTML = '<img src="' + esc(src) + '" alt="" /><button type="button" aria-label="Remove">×</button>';
      box.querySelector("button").addEventListener("click", function () {
        auth.claimPhotos.splice(idx, 1);
        renderClaimPhotos();
      });
      wrap.appendChild(box);
    });
  }

  function openClaimModal(orderObj) {
    if (!orderObj || String(orderObj.order_status || "").toLowerCase() !== "delivered") return;
    auth.claimOrder = orderObj;
    auth.claimReason = "";
    auth.claimPhotos = [];
    if ($("accClaimOrdTitle")) $("accClaimOrdTitle").textContent = "Report Issue · #" + orderObj.id;
    if ($("accClaimNoteInput")) $("accClaimNoteInput").value = "";
    document.querySelectorAll("#accClaimReasons [data-creason]").forEach(function (b) { b.classList.remove("is-on"); });
    renderClaimPhotos();
    if ($("accClaimModal")) $("accClaimModal").hidden = false;
  }

  function closeClaimModal() {
    if ($("accClaimModal")) $("accClaimModal").hidden = true;
    auth.claimOrder = null;
    auth.claimReason = "";
    auth.claimPhotos = [];
  }

  function submitOrderClaim() {
    if (!auth.claimOrder) return;
    if (!auth.claimReason) { toast("Please select what went wrong (Leak / Damaged / Wrong / Missing)."); return; }
    if (!auth.claimPhotos.length) { toast("Please attach at least 1 photo of the parcel or product."); return; }

    var btn = $("accClaimSubmitBtn");
    if (btn) { btn.disabled = true; btn.textContent = "Submitting..."; }

    fetch("/api/account/claims", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        order_id: auth.claimOrder.id,
        reason: auth.claimReason,
        note: ($("accClaimNoteInput") && $("accClaimNoteInput").value.trim()) || "",
        photos: auth.claimPhotos
      })
    })
      .then(parseJsonRes)
      .then(function (res) {
        if (!res.ok || !res.d || !res.d.ok) throw new Error((res.d && res.d.error) || "Could not submit issue right now.");
        if (res.d.claim) auth.claimOrder.claim = res.d.claim;
        closeClaimModal();
        renderAccountOrders();
        sfx("chime");
        toast(res.d.message || "Issue submitted! Our team will resolve shortly.");
      })
      .catch(function (err) { toast(err.message || "Submission failed."); })
      .finally(function () { if (btn) { btn.disabled = false; btn.textContent = "Submit Issue for Resolution"; } });
  }

  /* --- TAB 3: MODERN PROFILE + INTEGRATED SAVED ADDRESSES --- */
  function setProfileEditOpen(open) {
    if ($("accProfileForm")) $("accProfileForm").hidden = !open;
    if ($("accProfEditToggleBtn")) $("accProfEditToggleBtn").setAttribute("aria-expanded", String(Boolean(open)));
    if (open && $("accountNameInput")) setTimeout(function () { $("accountNameInput").focus(); }, 50);
  }

  function setAccAddrLabel(lbl) {
    auth.addrLabel = lbl;
    document.querySelectorAll("#accAddrLabelPills [data-albl]").forEach(function (b) {
      b.classList.toggle("is-active", b.getAttribute("data-albl") === lbl);
    });
  }

  function parkAccAddrFormSafely() {
    var form = $("accAddrForm");
    var sec = document.querySelector(".acc-prof-addr-sec");
    if (form && sec && form.parentNode !== sec) {
      sec.appendChild(form);
    }
  }

  function openAccAddrForm(addr) {
    var dp = getDeviceProfile();
    var form = $("accAddrForm");
    if (!form) return;
    auth.editingAddrId = (addr && addr.id) ? String(addr.id) : "__new__";
    $("accAddrEditId").value = (addr && addr.id) || "";
    setAccAddrLabel((addr && addr.label) || "Home");
    $("accAddrName").value = (addr && addr.recipient_name) || (auth.account && auth.account.name) || dp.name || "";
    $("accAddrPhone").value = (addr && addr.phone) || (auth.account && auth.account.phone) || dp.phone || "";
    $("accAddrPin").value = (addr && addr.pincode) || "";
    $("accAddrCity").value = (addr && addr.city) || "";
    $("accAddrState").value = (addr && addr.state) || "";
    $("accAddrLine").value = (addr && addr.address_line) || "";
    $("accAddrDefault").checked = addr ? Boolean(addr.is_default) : true;

    // Re-render list so the card being edited seamlessly transforms into #accAddrForm in-place (zero duplicate card above!)
    renderAccountAddresses();
    form.hidden = false;
    setTimeout(function () { form.scrollIntoView({ behavior: "smooth", block: "nearest" }); }, 60);
  }

  function closeAccAddrForm() {
    auth.editingAddrId = "";
    parkAccAddrFormSafely();
    if ($("accAddrForm")) $("accAddrForm").hidden = true;
    renderAccountAddresses();
  }

  function renderAccountAddresses() {
    var wrap = $("accAddressList");
    if (!wrap) return;
    var form = $("accAddrForm");
    // Park form outside list before clearing innerHTML so we never detach/destroy it
    parkAccAddrFormSafely();
    wrap.innerHTML = "";

    var isEditingExisting = Boolean(auth.editingAddrId && auth.editingAddrId !== "__new__");
    var mountedForm = false;

    if (!auth.addresses.length) {
      if (auth.editingAddrId !== "__new__") {
        wrap.innerHTML = '<div class="acc-empty-box">No saved addresses yet. Tap + Add New above for 1-tap checkout.</div>';
      }
      if (form && auth.editingAddrId === "__new__") {
        wrap.appendChild(form);
        form.hidden = false;
      }
      return;
    }

    auth.addresses.forEach(function (a) {
      // If this address card is currently being edited, mount the editable form right in its exact slot!
      if (isEditingExisting && String(a.id) === String(auth.editingAddrId) && form) {
        wrap.appendChild(form);
        form.hidden = false;
        mountedForm = true;
        return;
      }

      var card = document.createElement("div");
      card.className = "acc-addr-card" + (a.is_default ? " is-default" : "");
      card.setAttribute("data-addr-id", String(a.id));
      card.innerHTML =
        '<div class="acc-addr-head">' +
          '<span class="acc-tag-pill">' + esc(a.label || "Home") + '</span>' +
          (a.is_default ? '<span class="acc-def-pill">Default</span>' : '') +
        '</div>' +
        '<div class="acc-addr-body">' +
          '<strong>' + esc(a.recipient_name || (auth.account && auth.account.name) || "Patron") + (a.phone ? (' · +91 ' + esc(a.phone)) : '') + '</strong>' +
          esc(a.address_line) + ', ' + esc(titleCase(a.city)) + (a.state ? (', ' + esc(titleCase(a.state))) : '') + ' - <strong>' + esc(a.pincode) + '</strong>' +
        '</div>' +
        '<div class="acc-addr-acts">' +
          (!a.is_default ? '<button type="button" data-def-aid="' + esc(a.id) + '">Set Default</button>' : '') +
          '<button type="button" data-edit-aid="' + esc(a.id) + '">Edit</button>' +
          '<button type="button" class="is-del" data-del-aid="' + esc(a.id) + '">Delete</button>' +
        '</div>';

      card.querySelector(".acc-addr-body").addEventListener("click", function () { openAccAddrForm(a); });

      var defBtn = card.querySelector("[data-def-aid]");
      if (defBtn) {
        defBtn.addEventListener("click", function () {
          fetch("/api/account/addresses", {
            method: "PATCH",
            credentials: "same-origin",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id: a.id, is_default: true })
          })
            .then(function (r) { return r.json(); })
            .then(function (d) {
              if (d && d.ok) {
                auth.addresses = d.addresses || [];
                saveLocalAddresses(auth.addresses);
                renderAccountAddresses();
                renderCheckoutAddressArea();
                toast("Default address updated!");
              }
            }).catch(function () {});
        });
      }
      var edBtn = card.querySelector("[data-edit-aid]");
      if (edBtn) edBtn.addEventListener("click", function () { openAccAddrForm(a); });
      var delBtn = card.querySelector("[data-del-aid]");
      if (delBtn) {
        delBtn.addEventListener("click", function () {
          fetch("/api/account/addresses?id=" + encodeURIComponent(a.id), { method: "DELETE", credentials: "same-origin" })
            .then(function (r) { return r.json(); })
            .then(function (d) {
              if (d && d.ok) {
                if (String(auth.editingAddrId) === String(a.id)) auth.editingAddrId = "";
                auth.addresses = d.addresses || [];
                saveLocalAddresses(auth.addresses);
                renderAccountAddresses();
                renderCheckoutAddressArea();
                toast("Address removed");
              }
            }).catch(function () {});
        });
      }
      wrap.appendChild(card);
    });

    if (form && auth.editingAddrId === "__new__") {
      wrap.appendChild(form);
      form.hidden = false;
    } else if (form && !mountedForm) {
      form.hidden = true;
    }
  }

  function renderAccountDrawer() {
    var guestView = $("authGuestView");
    var memberView = $("authMemberView");
    if (!guestView || !memberView) return;

    guestView.hidden = auth.loggedIn;
    memberView.hidden = !auth.loggedIn;
    if ($("accTabsBar")) $("accTabsBar").hidden = !auth.loggedIn;
    if ($("accNavNotch")) $("accNavNotch").hidden = !auth.loggedIn;

    var panel = $("userMenuPanel");
    if (panel) panel.classList.toggle("is-member-app", auth.loggedIn);
    document.body.classList.toggle("is-auth-member", Boolean(auth.loggedIn));

    if (auth.loggedIn && auth.account) {
      var a = auth.account;
      var dp = getDeviceProfile();
      var effName = a.name || dp.name || "";
      var effPhone = a.phone || cleanPhone(dp.phone) || "";
      var firstName = effName.trim().split(/\s+/)[0] || "Patron";
      var subText = [effPhone ? ("+91 " + effPhone) : "", a.email || ""].filter(Boolean).join(" · ") || "Verified Patron";

      if ($("accountNameLabel")) $("accountNameLabel").textContent = effName || "Patron";
      if ($("accountSubLabel")) $("accountSubLabel").textContent = subText;
      var dataAv = $("accDataAvatar");
      if (dataAv) {
        if (a.avatar_url) {
          dataAv.innerHTML = '<img src="' + esc(a.avatar_url) + '" alt="" />';
        } else if (effName) {
          dataAv.textContent = initialsOf(effName);
        } else {
          dataAv.innerHTML = '<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"></circle><path d="M5 20a7 7 0 0 1 14 0"></path></svg>';
        }
      }
      if ($("userTopName")) $("userTopName").textContent = effName || "Patron";
      if ($("userTopKicker")) $("userTopKicker").textContent = (effPhone ? ("+91 " + effPhone) : (a.email || "VERIFIED PATRON"));
      if ($("accProfDisplayName")) $("accProfDisplayName").textContent = effName || "Patron";
      if ($("accProfDisplaySub")) $("accProfDisplaySub").textContent = subText;

      var av = $("accAvatarBadge");
      if (av) {
        if (a.avatar_url) av.innerHTML = '<img src="' + esc(a.avatar_url) + '" alt="" />';
        else av.textContent = initialsOf(effName || effPhone || "DT");
      }
      $("accountNameInput").value = effName;
      $("accountPhoneInput").value = effPhone;
      $("accountEmailInput").value = a.email || dp.email || "";
      $("accountDobInput").value = a.dob || "";

      renderAccountDashboard();
      renderAccountOrders();
      renderAccountAddresses();
    }
    if (bridge().syncFarmaanMetrics) requestAnimationFrame(bridge().syncFarmaanMetrics);
  }

  /* ==================== 6. CHECKOUT SAVED-ADDRESS SLIDER & RETURNING-USER INLINE UNLOCK ==================== */
  function setChkSaveLabel(lbl) {
    auth.chkSaveLabel = lbl;
    document.querySelectorAll("#chkSaveLabelRow [data-clbl]").forEach(function (b) {
      b.classList.toggle("is-active", b.getAttribute("data-clbl") === lbl);
    });
  }

  function applyAddressToCheckoutInputs(addr) {
    if (!addr) return;
    if (addr.recipient_name && $("chkName")) $("chkName").value = addr.recipient_name;
    if (addr.phone && $("chkPhone")) $("chkPhone").value = addr.phone;
    if ($("chkPincode")) $("chkPincode").value = addr.pincode || "";
    if ($("chkCity")) $("chkCity").value = titleCase(addr.city || "");
    if ($("chkState")) $("chkState").value = titleCase(addr.state || "");
    if ($("chkAddress")) $("chkAddress").value = addr.address_line || "";
    if (bridge().syncPincodeCodState) bridge().syncPincodeCodState();
  }

  function renderCheckoutAddressArea() {
    var savedWrap = $("chkSavedAddrWrap");
    var track = $("chkSavedAddrTrack");
    var manualWrap = $("chkManualAddrWrap");
    var modeBtn = $("chkAddrModeBtn");
    var optToggle = $("chkOptToggle");
    var unlockBar = $("chkUnlockBar");
    if (!savedWrap || !track || !manualWrap) return;

    var hasSaved = auth.loggedIn && auth.addresses.length > 0;
    if (auth.loggedIn && unlockBar) unlockBar.hidden = true;
    var saveLabelRow = $("chkSaveLabelRow");
    if (saveLabelRow) saveLabelRow.hidden = !auth.loggedIn;

    if (!hasSaved) {
      savedWrap.hidden = true;
      manualWrap.hidden = false;
      if (modeBtn) modeBtn.hidden = true;
      if (optToggle) optToggle.hidden = false;
      return;
    }

    if (auth.chkForceManual) {
      savedWrap.hidden = true;
      manualWrap.hidden = false;
      if (modeBtn) { modeBtn.hidden = false; modeBtn.textContent = "← Saved Addresses"; }
      if (optToggle) optToggle.hidden = false;
      return;
    }

    savedWrap.hidden = false;
    manualWrap.hidden = true;
    if (modeBtn) { modeBtn.hidden = false; modeBtn.textContent = "+ New Address"; }
    if (optToggle) optToggle.hidden = true;

    if (!auth.selectedChkAddrId || !auth.addresses.some(function (a) { return a.id === auth.selectedChkAddrId; })) {
      var def = auth.addresses.find(function (a) { return a.is_default; }) || auth.addresses[0];
      auth.selectedChkAddrId = def ? def.id : "";
    }

    track.innerHTML = "";
    auth.addresses.forEach(function (a) {
      var isSel = a.id === auth.selectedChkAddrId;
      var card = document.createElement("div");
      card.className = "chk-bill-card" + (isSel ? " is-selected" : "");
      card.setAttribute("role", "radio");
      card.setAttribute("aria-checked", String(isSel));
      card.innerHTML =
        '<div class="chk-bill-head">' +
          '<div class="chk-bill-tags">' +
            '<span class="acc-tag-pill">' + esc(a.label || "Home") + '</span>' +
            (a.is_default ? '<span class="acc-def-pill">Default</span>' : '') +
          '</div>' +
          '<span class="chk-bill-tick" aria-hidden="true">✓</span>' +
        '</div>' +
        '<div class="chk-bill-name">' + esc(a.recipient_name || (auth.account && auth.account.name) || "Patron") + '</div>' +
        '<div class="chk-bill-addr">' + esc(a.address_line) + ', ' + esc(titleCase(a.city)) + (a.state ? (', ' + esc(titleCase(a.state))) : '') + '</div>' +
        '<div class="chk-bill-foot">' +
          '<span>PIN: ' + esc(a.pincode) + '</span>' +
          '<button type="button" class="chk-bill-edit">Edit</button>' +
        '</div>';

      card.addEventListener("click", function (ev) {
        if (ev.target && ev.target.closest && ev.target.closest(".chk-bill-edit")) {
          ev.stopPropagation();
          auth.chkForceManual = true;
          applyAddressToCheckoutInputs(a);
          setChkSaveLabel(a.label || "Home");
          renderCheckoutAddressArea();
          return;
        }
        try { if (navigator.vibrate) navigator.vibrate(8); } catch (e) {}
        auth.selectedChkAddrId = a.id;
        applyAddressToCheckoutInputs(a);
        renderCheckoutAddressArea();
      });
      track.appendChild(card);
    });

    var addCard = document.createElement("button");
    addCard.type = "button";
    addCard.className = "chk-bill-add-card";
    addCard.innerHTML = '<span class="chk-bill-add-plus">+</span><span>Add New<br>Address</span>';
    addCard.addEventListener("click", function () {
      auth.chkForceManual = true;
      if ($("chkPincode")) $("chkPincode").value = "";
      if ($("chkCity")) $("chkCity").value = "";
      if ($("chkState")) $("chkState").value = "";
      if ($("chkAddress")) $("chkAddress").value = "";
      renderCheckoutAddressArea();
      if ($("chkPincode")) $("chkPincode").focus();
    });
    track.appendChild(addCard);

    var chosen = auth.addresses.find(function (a) { return a.id === auth.selectedChkAddrId; });
    if (chosen) applyAddressToCheckoutInputs(chosen);
  }

  function checkReturningCustomerOnCheckout() {
    if (auth.loggedIn || auth.chkUnlockDismissed) return;
    var phone = cleanPhone($("chkPhone") && $("chkPhone").value);
    var email = cleanEmail($("chkEmail") && $("chkEmail").value);
    if (!phone && !email) { if ($("chkUnlockBar")) $("chkUnlockBar").hidden = true; return; }

    fetch("/api/auth/check-identity", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone: phone, email: email })
    })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d || !d.ok || !d.exists || !(d.addressCount > 0)) {
          if ($("chkUnlockBar")) $("chkUnlockBar").hidden = true;
          return;
        }
        auth.chkIdentityInfo = d;
        var bar = $("chkUnlockBar");
        if (!bar) return;
        var nm = d.firstName ? ("Welcome back, " + d.firstName + "!") : "Welcome back!";
        $("chkUnlockTitle").innerHTML = "<strong>" + esc(nm) + "</strong> " + esc(d.addressCount) + (d.addressCount === 1 ? " saved address found" : " saved addresses found");
        $("chkUnlockEmailBtn").hidden = !d.hasEmail;
        $("chkUnlockVerifyWrap").hidden = true;
        bar.hidden = false;
      })
      .catch(function () {});
  }

  function syncOrderToCustomerAccount(orderRecord) {
    if (!orderRecord || !orderRecord.id || !orderRecord.phone) return;
    var stateVal = ($("chkState") && $("chkState").value.trim()) || "";
    var emailVal = ($("chkEmail") && $("chkEmail").value.trim()) || "";

    var localList = loadLocalAddresses();
    var dup = localList.some(function (a) {
      return a.pincode === orderRecord.pincode && String(a.address_line || "").toLowerCase() === String(orderRecord.address || "").toLowerCase();
    });
    if (!dup && orderRecord.address && orderRecord.pincode) {
      localList.unshift({
        id: "local_" + Date.now().toString(36),
        label: auth.chkSaveLabel || "Home",
        recipient_name: orderRecord.name,
        phone: orderRecord.phone,
        address_line: orderRecord.address,
        city: orderRecord.city,
        state: stateVal,
        pincode: orderRecord.pincode,
        is_default: localList.length === 0
      });
      saveLocalAddresses(localList);
    }

    fetch("/api/auth/post-order-sync", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        order_id: orderRecord.id,
        phone: orderRecord.phone,
        name: orderRecord.name,
        email: emailVal,
        address_line: orderRecord.address,
        city: orderRecord.city,
        state: stateVal,
        pincode: orderRecord.pincode,
        label: auth.chkSaveLabel || "Home"
      })
    })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (d && d.ok && d.account) {
          applySessionData(d.account, d.addresses || []);
          fetchAccountOrders();
        }
      })
      .catch(function () {});
  }

  /* ==================== 7. EVENT BINDINGS ==================== */
  function bindEvents() {
    if ($("authWaBtn")) $("authWaBtn").addEventListener("click", function () { startReverseWhatsApp($("authPhoneInput").value, "drawer"); });
    if ($("authWaCancelBtn")) $("authWaCancelBtn").addEventListener("click", function () { stopWaPoll(); $("authWaVerifyBox").hidden = true; });
    if ($("authGoogleBtn")) $("authGoogleBtn").addEventListener("click", startGoogleLogin);
    if ($("authEmailToggleBtn")) $("authEmailToggleBtn").addEventListener("click", function () { setEmailCardOpen(true); });
    if ($("authEmailCollapseBtn")) $("authEmailCollapseBtn").addEventListener("click", function () { setEmailCardOpen(false); });
    if ($("authEmailSendBtn")) $("authEmailSendBtn").addEventListener("click", function () { sendEmailOtpFlow($("authEmailInput").value, "", "drawer"); });
    if ($("authEmailInput")) {
      $("authEmailInput").addEventListener("keydown", function (e) {
        if (e.key === "Enter") { e.preventDefault(); sendEmailOtpFlow($("authEmailInput").value, "", "drawer"); }
      });
    }

    var otpInputs = document.querySelectorAll("#authOtpDigits .dt-otp-digit");
    otpInputs.forEach(function (inp, idx) {
      inp.addEventListener("input", function () {
        var v = (inp.value || "").replace(/\D/g, "");
        if (v.length > 1) {
          v.slice(0, 4).split("").forEach(function (ch, k) { if (otpInputs[k]) otpInputs[k].value = ch; });
          if (otpInputs[Math.min(3, v.length - 1)]) otpInputs[Math.min(3, v.length - 1)].focus();
        } else {
          inp.value = v;
          if (v && otpInputs[idx + 1]) otpInputs[idx + 1].focus();
        }
        if (readOtpInputs().length === 4) submitVerifyOtp(readOtpInputs(), "drawer");
      });
      inp.addEventListener("keydown", function (e) {
        if (e.key === "Backspace" && !inp.value && otpInputs[idx - 1]) otpInputs[idx - 1].focus();
      });
    });
    if ($("authOtpVerifyBtn")) $("authOtpVerifyBtn").addEventListener("click", function () { submitVerifyOtp(readOtpInputs(), "drawer"); });
    if ($("authOtpBackBtn")) $("authOtpBackBtn").addEventListener("click", function () { $("authOtpBox").hidden = true; setAuthMsg("", false); });
    if ($("authOtpResendBtn")) {
      $("authOtpResendBtn").addEventListener("click", function () {
        if (auth.pendingOtpChannel === "email") sendEmailOtpFlow(auth.pendingOtpIdentifier, "", "drawer");
        else startReverseWhatsApp(auth.pendingOtpIdentifier, "drawer");
      });
    }

    // Sliding 3-Tab Bottom Nav & Dashboard Actions
    document.querySelectorAll("#accTabsBar [data-acc-tab]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        try { if (navigator.vibrate) navigator.vibrate(7); } catch (e) {}
        setAccountTab(btn.getAttribute("data-acc-tab"));
      });
    });
    if ($("accRefreshBtn")) $("accRefreshBtn").addEventListener("click", function () { fetchAccountOrders(true); });
    function jumpToProfilePrana() {
      try { if (navigator.vibrate) navigator.vibrate(7); } catch (e) {}
      setAccountTab("profile");
      setTimeout(function () {
        var card = $("accProfPranaCard");
        if (card) {
          card.scrollIntoView({ behavior: "smooth", block: "nearest" });
          card.classList.remove("is-pulse");
          void card.offsetWidth;
          card.classList.add("is-pulse");
        }
      }, 120);
    }
    if ($("userTopPtsBtn")) $("userTopPtsBtn").addEventListener("click", jumpToProfilePrana);
    if ($("accDataPtsBtn")) $("accDataPtsBtn").addEventListener("click", jumpToProfilePrana);
    window.addEventListener("resize", function () {
      if (auth.loggedIn) positionAccNavNotch();
    }, { passive: true });
    if ($("accHeaderSupportBtn")) $("accHeaderSupportBtn").addEventListener("click", function () { openWaSupportForOrder(null); });
    if ($("accProfHelpBtn")) $("accProfHelpBtn").addEventListener("click", function () {
      try { if (navigator.vibrate) navigator.vibrate(7); } catch (e) {}
      openWaSupportForOrder(null);
    });
    if ($("accClaimRewardBtn")) $("accClaimRewardBtn").addEventListener("click", handleLoyaltyClaim);
    if ($("accHowEarnBtn")) {
      $("accHowEarnBtn").addEventListener("click", function () {
        if ($("accEarnGuide")) $("accEarnGuide").hidden = !$("accEarnGuide").hidden;
      });
    }
    if ($("accShowAllPurchasedBtn")) {
      $("accShowAllPurchasedBtn").addEventListener("click", function () {
        auth.selectedWardrobeCat = "";
        renderAccountDashboard();
      });
    }
    if ($("accExploreStoreBtn")) $("accExploreStoreBtn").addEventListener("click", function () { if (bridge().closeUserMenu) bridge().closeUserMenu(); });

    // Refill Dismiss Confirmation Popup (Yes / No)
    if ($("accRefillNoBtn")) $("accRefillNoBtn").addEventListener("click", closeRefillConfirmModal);
    if ($("accRefillYesBtn")) $("accRefillYesBtn").addEventListener("click", confirmDismissRefill);

    // Ritual Companion Timer Controls
    if ($("accRtCloseBtn")) $("accRtCloseBtn").addEventListener("click", closeRitualTimer);
    if ($("accRtToggleBtn")) $("accRtToggleBtn").addEventListener("click", toggleRitualTimer);
    if ($("accRtResetBtn")) {
      $("accRtResetBtn").addEventListener("click", function () {
        stopRitualInterval();
        auth.rtLeftSec = auth.rtTotalSec;
        syncRitualDisplay();
      });
    }

    // Profile Pencil Edit Toggle + Bag Link + Logout
    if ($("accProfEditToggleBtn")) {
      $("accProfEditToggleBtn").addEventListener("click", function () {
        var isOpen = $("accProfileForm") && !$("accProfileForm").hidden;
        setProfileEditOpen(!isOpen);
      });
    }
    if ($("accProfEditCancelBtn")) $("accProfEditCancelBtn").addEventListener("click", function () { setProfileEditOpen(false); });
    if ($("accProfCartBtn")) {
      $("accProfCartBtn").addEventListener("click", function () {
        if (bridge().closeUserMenu) bridge().closeUserMenu();
        if (bridge().openCartDrawer) bridge().openCartDrawer();
      });
    }

    // Orders Search & Category Filter
    if ($("accOrderSearchInput")) {
      $("accOrderSearchInput").addEventListener("input", function () {
        auth.ordSearchQuery = $("accOrderSearchInput").value || "";
        if ($("accOrderSearchClear")) $("accOrderSearchClear").hidden = !auth.ordSearchQuery;
        renderAccountOrders();
      });
    }
    if ($("accOrderSearchClear")) {
      $("accOrderSearchClear").addEventListener("click", function () {
        auth.ordSearchQuery = "";
        if ($("accOrderSearchInput")) $("accOrderSearchInput").value = "";
        $("accOrderSearchClear").hidden = true;
        renderAccountOrders();
      });
    }
    document.querySelectorAll("#accOrdCatChips [data-ocat]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        auth.ordCatFilter = btn.getAttribute("data-ocat") || "all";
        renderAccountOrders();
      });
    });

    // Review Modal
    if ($("accRevCloseBtn")) $("accRevCloseBtn").addEventListener("click", closeReviewModal);
    if ($("accClaimCloseBtn")) $("accClaimCloseBtn").addEventListener("click", closeClaimModal);
    document.querySelectorAll("#accClaimReasons [data-creason]").forEach(function (b) {
      b.addEventListener("click", function () {
        auth.claimReason = b.getAttribute("data-creason") || "";
        document.querySelectorAll("#accClaimReasons [data-creason]").forEach(function (x) {
          x.classList.toggle("is-on", x === b);
        });
      });
    });
    if ($("accClaimPhotoFile")) {
      $("accClaimPhotoFile").addEventListener("change", function (ev) {
        var files = Array.from((ev.target && ev.target.files) || []).slice(0, 2 - auth.claimPhotos.length);
        Promise.all(files.map(compressPhotoFile)).then(function (urls) {
          urls.filter(Boolean).forEach(function (u) { if (auth.claimPhotos.length < 2) auth.claimPhotos.push(u); });
          renderClaimPhotos();
        });
        ev.target.value = "";
      });
    }
    if ($("accClaimSubmitBtn")) $("accClaimSubmitBtn").addEventListener("click", submitOrderClaim);
    var starRowEl = $("accRevStarRow");
    function setOverallStar(val, force) {
      var next = Math.max(1, Math.min(5, Number(val) || 5));
      if (!force && next === auth.revRating) return;
      auth.revRating = next;
      renderReviewStars(next);
      try { if (navigator.vibrate) navigator.vibrate(next >= 4 ? [12, 26, 16] : 10); } catch (e) {}
    }
    document.querySelectorAll("#accRevStarRow [data-star]").forEach(function (b) {
      b.addEventListener("click", function () {
        setOverallStar(b.getAttribute("data-star"), true);
      });
    });
    if (starRowEl) {
      var starSwiping = false;
      function starFromX(cx) {
        var r = starRowEl.getBoundingClientRect();
        if (!r || r.width < 20) return 5;
        var ratio = Math.max(0, Math.min(0.999, (cx - r.left) / r.width));
        return Math.floor(ratio * 5) + 1;
      }
      starRowEl.addEventListener("pointerdown", function (ev) {
        starSwiping = true;
        try { starRowEl.setPointerCapture(ev.pointerId); } catch (e) {}
        setOverallStar(starFromX(ev.clientX), true);
      });
      starRowEl.addEventListener("pointermove", function (ev) {
        if (!starSwiping) return;
        setOverallStar(starFromX(ev.clientX), false);
      });
      starRowEl.addEventListener("pointerup", function () { starSwiping = false; });
      starRowEl.addEventListener("pointercancel", function () { starSwiping = false; });
    }
    if ($("accRevVoiceBtn")) $("accRevVoiceBtn").addEventListener("click", toggleVoiceReview);
    if ($("accRevPhotoFile")) {
      $("accRevPhotoFile").addEventListener("change", function () {
        var files = Array.prototype.slice.call($("accRevPhotoFile").files || []).slice(0, 2 - auth.revImages.length);
        $("accRevPhotoFile").value = "";
        Promise.all(files.map(compressPhotoFile)).then(function (urls) {
          urls.filter(Boolean).forEach(function (u) { if (auth.revImages.length < 2) auth.revImages.push(u); });
          renderReviewPhotos();
        });
      });
    }
    if ($("accRevSubmitBtn")) $("accRevSubmitBtn").addEventListener("click", submitProductReview);

    // Logout (Complete Server + Device Privacy Wipe!)
    if ($("authLogoutBtn")) {
      $("authLogoutBtn").addEventListener("click", function () {
        fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" })
          .finally(function () {
            auth.orders = [];
            auth.loyalty = null;
            auth.addresses = [];
            auth.activeTab = "home";
            auth.activeReceiptId = "";
            auth.selectedChkAddrId = "";
            auth.chkIdentityInfo = null;
            auth.chkUnlockDismissed = false;
            try {
              localStorage.removeItem("dt_auth_cache");
              localStorage.removeItem("dt_saved_addresses");
              localStorage.removeItem("dt_customer_profile");
            } catch (e) {}
            if (bridge().clearDeviceProfile) bridge().clearDeviceProfile();
            setProfileEditOpen(false);
            closeReviewModal();
            closeRefillConfirmModal();
            applySessionData(null, []);
            toast("Signed out safely.");
          });
      });
    }

    // Address Book inside Profile
    if ($("accAddAddrBtn")) $("accAddAddrBtn").addEventListener("click", function () { openAccAddrForm(null); });
    if ($("accAddrCancelBtn")) $("accAddrCancelBtn").addEventListener("click", closeAccAddrForm);
    document.querySelectorAll("#accAddrLabelPills [data-albl]").forEach(function (b) {
      b.addEventListener("click", function () { setAccAddrLabel(b.getAttribute("data-albl")); });
    });
    if ($("accAddrPin")) {
      $("accAddrPin").addEventListener("input", function () { autoLookupPincode($("accAddrPin").value, $("accAddrCity"), $("accAddrState")); });
    }
    if ($("accAddrForm")) {
      $("accAddrForm").addEventListener("submit", function (ev) {
        ev.preventDefault();
        var editId = ($("accAddrEditId").value || "").trim();
        var payload = {
          id: editId || undefined,
          label: auth.addrLabel,
          recipient_name: ($("accAddrName").value || "").trim(),
          phone: cleanPhone($("accAddrPhone").value),
          pincode: ($("accAddrPin").value || "").replace(/\D/g, "").slice(0, 6),
          city: ($("accAddrCity").value || "").trim(),
          state: ($("accAddrState").value || "").trim(),
          address_line: ($("accAddrLine").value || "").trim(),
          is_default: $("accAddrDefault").checked
        };
        if (!payload.address_line || !payload.city || payload.pincode.length !== 6) {
          toast("Please enter address, city and 6-digit pincode.");
          return;
        }
        fetch("/api/account/addresses", {
          method: editId ? "PATCH" : "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        })
          .then(parseJsonRes)
          .then(function (res) {
            if (!res.ok || !res.d || !res.d.ok) throw new Error((res.d && res.d.error) || "Save failed");
            auth.addresses = res.d.addresses || [];
            saveLocalAddresses(auth.addresses);
            closeAccAddrForm();
            renderAccountAddresses();
            renderCheckoutAddressArea();
            toast("Address saved!");
          })
          .catch(function (err) { toast(err.message || "Address save error."); });
      });
    }

    // Profile Save (+10 Prana Points when complete!)
    if ($("accProfileForm")) {
      $("accProfileForm").addEventListener("submit", function (ev) {
        ev.preventDefault();
        var payload = {
          name: ($("accountNameInput").value || "").trim(),
          phone: cleanPhone($("accountPhoneInput").value),
          email: cleanEmail($("accountEmailInput").value),
          dob: ($("accountDobInput").value || "").trim()
        };
        fetch("/api/account/profile", {
          method: "PATCH",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        })
          .then(parseJsonRes)
          .then(function (res) {
            if (!res.ok || !res.d || !res.d.ok) throw new Error((res.d && res.d.error) || "Update failed");
            if (res.d.loyalty) auth.loyalty = res.d.loyalty;
            setProfileEditOpen(false);
            applySessionData(res.d.account, res.d.addresses || auth.addresses);
            fetchAccountOrders();
            toast("Profile saved!");
          })
          .catch(function (err) { toast(err.message || "Profile save error."); });
      });
    }

    // Checkout Address Slider & Returning User Unlock
    document.querySelectorAll("#chkSaveLabelRow [data-clbl]").forEach(function (b) {
      b.addEventListener("click", function () { setChkSaveLabel(b.getAttribute("data-clbl")); });
    });
    if ($("chkAddrModeBtn")) {
      $("chkAddrModeBtn").addEventListener("click", function () {
        auth.chkForceManual = !auth.chkForceManual;
        if (auth.chkForceManual) {
          if ($("chkPincode")) $("chkPincode").value = "";
          if ($("chkCity")) $("chkCity").value = "";
          if ($("chkState")) $("chkState").value = "";
          if ($("chkAddress")) $("chkAddress").value = "";
        }
        renderCheckoutAddressArea();
      });
    }
    if ($("chkPincode")) {
      $("chkPincode").addEventListener("input", function () { autoLookupPincode($("chkPincode").value, $("chkCity"), $("chkState")); });
      $("chkPincode").addEventListener("blur", function () { autoLookupPincode($("chkPincode").value, $("chkCity"), $("chkState")); });
      $("chkPincode").addEventListener("change", function () { autoLookupPincode($("chkPincode").value, $("chkCity"), $("chkState")); });
      if ($("chkCity")) $("chkCity").addEventListener("input", function (ev) { if (ev.isTrusted) this.setAttribute("data-pin-autofilled", "0"); });
      if ($("chkState")) $("chkState").addEventListener("input", function (ev) { if (ev.isTrusted) this.setAttribute("data-pin-autofilled", "0"); });
    }
    if ($("chkPhone")) {
      var chkPhoneTimer = null;
      $("chkPhone").addEventListener("input", function () {
        clearTimeout(chkPhoneTimer);
        if (cleanPhone($("chkPhone").value)) chkPhoneTimer = setTimeout(checkReturningCustomerOnCheckout, 280);
        else if ($("chkUnlockBar")) $("chkUnlockBar").hidden = true;
      });
    }
    if ($("chkEmail")) {
      $("chkEmail").addEventListener("blur", function () {
        if (cleanEmail($("chkEmail").value)) checkReturningCustomerOnCheckout();
      });
    }
    if ($("chkUnlockDismissBtn")) $("chkUnlockDismissBtn").addEventListener("click", function () { auth.chkUnlockDismissed = true; stopWaPoll(); $("chkUnlockBar").hidden = true; });
    if ($("chkUnlockWaBtn")) $("chkUnlockWaBtn").addEventListener("click", function () { startReverseWhatsApp($("chkPhone").value, "checkout"); });
    if ($("chkUnlockEmailBtn")) $("chkUnlockEmailBtn").addEventListener("click", function () { sendEmailOtpFlow($("chkEmail").value, $("chkPhone").value, "checkout"); });
    if ($("chkUnlockGoogleBtn")) $("chkUnlockGoogleBtn").addEventListener("click", startGoogleLogin);
    if ($("chkUnlockOtpGoBtn")) $("chkUnlockOtpGoBtn").addEventListener("click", function () { submitVerifyOtp($("chkUnlockOtpInput").value, "checkout"); });
    if ($("chkUnlockOtpInput")) {
      $("chkUnlockOtpInput").addEventListener("input", function () {
        var v = ($("chkUnlockOtpInput").value || "").replace(/\D/g, "");
        $("chkUnlockOtpInput").value = v;
        if (v.length === 4) submitVerifyOtp(v, "checkout");
      });
    }
  }

  function ensureInit() {
    if (auth.initialized) return;
    auth.initialized = true;
    hydrateCachedAuthForZeroFlicker();
    bindEvents();
    renderAccountDrawer();
    if (!handleMagicWhatsAppReturnLink()) fetchSession();
    window.addEventListener("storage", function (ev) {
      if (ev && ev.key === "dt_auth_sync") fetchSession();
    });
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden && !auth.loggedIn) fetchSession();
    });
  }

  window.DT_AUTH = {
    init: ensureInit,
    isLoggedIn: function () { return Boolean(auth.loggedIn); },
    onOpenUserDrawer: function () {
      ensureInit();
      setAuthMsg("", false);
      renderAccountDrawer();
      if (auth.loggedIn) {
        setAccountTab(auth.activeTab || "home");
        scheduleAccNavNotch();
        fetchAccountOrders();
      } else if (getGoogleClientId()) {
        ensureGsiScript();
      }
    },
    onCheckoutOpen: function () {
      ensureInit();
      auth.chkForceManual = false;
      auth.chkUnlockDismissed = false;
      if (auth.loggedIn && auth.account) {
        if (auth.account.name && $("chkName") && !$("chkName").value) $("chkName").value = auth.account.name;
        if (auth.account.phone && $("chkPhone") && !$("chkPhone").value) $("chkPhone").value = auth.account.phone;
        if (auth.account.email && $("chkEmail") && !$("chkEmail").value) $("chkEmail").value = auth.account.email;
      } else if (getGoogleClientId()) {
        ensureGsiScript();
      }
      renderCheckoutAddressArea();
      if (!auth.loggedIn && $("chkUnlockBar")) {
        $("chkUnlockBar").hidden = true;
      }
    },
    onOrderPlaced: syncOrderToCustomerAccount,
    renderAccountDrawer: renderAccountDrawer
  };

  window.__dtAutoLookupPincode = autoLookupPincode;
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", ensureInit);
  else ensureInit();
})();
