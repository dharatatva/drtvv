/**
 * Dharatatva v48 — Direct 1-Tap Google Popup, Unified Pills, App-Style Customer Sanctuary & Checkout Slider
 * - Direct Google OAuth2 Popup on Tap 1 (ZERO second Google button, ZERO odd fallback text!)
 * - Glitch-free attractive Email OTP Card
 * - Reverse WhatsApp Verification (365-day session + ?wa_auth= cross-tab magic return)
 * - Full App-Style Customer Sanctuary:
 *     * Home Dashboard (KPIs, Active Delivery Tracker, Men/Women/Kids/Health Breakdown, Regular Rituals Reorder)
 *     * Searchable Orders Tab (Category filter chips, item thumbnails, Track / Reorder / Receipt / WhatsApp Help)
 *     * Saved Addresses Book (Auto Pincode -> City/State) & Profile Editor
 * - Checkout Bill-Style Saved Address Slider + Returning-User Inline Unlock
 */
(function () {
  "use strict";

  var $ = function (id) { return document.getElementById(id); };

  var auth = {
    initialized: false,
    loggedIn: false,
    account: null,
    addresses: [],
    orders: [],
    activeTab: "home",
    ordCatFilter: "all",
    ordSearchQuery: "",
    activeReceiptId: "",
    addrLabel: "Home",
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
    lastPinLookedUp: ""
  };

  function bridge() { return window.DT_BRIDGE || {}; }
  function toast(msg) { if (bridge().showToast) bridge().showToast(msg); }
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

  function applySessionData(account, addresses) {
    auth.loggedIn = Boolean(account && account.id);
    auth.account = account || null;
    auth.addresses = Array.isArray(addresses) ? addresses : [];
    if (auth.addresses.length) saveLocalAddresses(auth.addresses);

    var userBtn = $("userToggleBtn");
    if (userBtn) userBtn.classList.toggle("is-logged-in", auth.loggedIn);

    var panel = $("userMenuPanel");
    if (panel) panel.classList.toggle("is-member-app", auth.loggedIn);
    if ($("accRefreshBtn")) $("accRefreshBtn").hidden = !auth.loggedIn;
    if ($("userTopKicker")) $("userTopKicker").textContent = auth.loggedIn ? "MY SANCTUARY" : "YOUR ACCOUNT";

    var topAv = $("userTopAvatar");
    if (topAv) {
      if (auth.loggedIn && auth.account) {
        if (auth.account.avatar_url) {
          topAv.innerHTML = '<img src="' + esc(auth.account.avatar_url) + '" alt="" />';
        } else {
          topAv.textContent = initialsOf(auth.account.name || auth.account.phone || "DT");
        }
      } else {
        topAv.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"></circle><path d="M5 20a7 7 0 0 1 14 0"></path></svg>';
      }
    }

    if (auth.loggedIn && auth.account) {
      syncProfileToStorefront();
      auth.chkForceManual = false;
      auth.chkUnlockDismissed = false;
      try {
        localStorage.setItem("dt_auth_cache", JSON.stringify({
          account: auth.account,
          addresses: auth.addresses,
          ts: Date.now()
        }));
        localStorage.setItem("dt_auth_sync", String(Date.now()));
      } catch (e) {}
    } else {
      try { localStorage.removeItem("dt_auth_cache"); } catch (e) {}
    }
    renderAccountDrawer();
    renderCheckoutAddressArea();
  }

  /* ==================== 1. SESSION CHECK, MAGIC WA RETURN & PINCODE LOOKUP ==================== */
  function hydrateCachedAuthForZeroFlicker() {
    try {
      var raw = localStorage.getItem("dt_auth_cache");
      if (!raw) return;
      var c = JSON.parse(raw);
      if (c && c.account && c.account.id && !auth.loggedIn) {
        auth.loggedIn = true;
        auth.account = c.account;
        auth.addresses = Array.isArray(c.addresses) ? c.addresses : loadLocalAddresses();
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
            toast("Namasté" + nm + "! Welcome back to Dharatatva");
            fetchAccountOrders();
          } else {
            fetchSession();
          }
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

  function autoLookupPincode(pinVal, cityInputEl, stateInputEl) {
    var pin = String(pinVal || "").replace(/\D/g, "");
    if (pin.length !== 6 || pin === auth.lastPinLookedUp) return;
    auth.lastPinLookedUp = pin;
    fetch("https://api.postalpincode.in/pincode/" + encodeURIComponent(pin))
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (arr) {
        var entry = Array.isArray(arr) && arr[0];
        var po = entry && entry.Status === "Success" && Array.isArray(entry.PostOffice) && entry.PostOffice[0];
        if (!po) return;
        if (cityInputEl && !cityInputEl.value.trim() && (po.District || po.Block)) {
          cityInputEl.value = po.District || po.Block;
        }
        if (stateInputEl && !stateInputEl.value.trim() && po.State) {
          stateInputEl.value = po.State;
        }
      })
      .catch(function () {});
  }

  /* ==================== 2. DIRECT 1-TAP GOOGLE POPUP (ZERO SECOND BUTTON!) ==================== */
  function getGoogleClientId() {
    var settings = bridge().getSettings ? bridge().getSettings() : {};
    return String(settings.google_client_id || "").trim();
  }

  function ensureGsiScript(cb) {
    if (window.google && window.google.accounts && window.google.accounts.oauth2) {
      if (cb) cb(true);
      return;
    }
    if (auth.gsiLoaded) {
      if (cb) setTimeout(function () { cb(Boolean(window.google && window.google.accounts && window.google.accounts.oauth2)); }, 350);
      return;
    }
    auth.gsiLoaded = true;
    var s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client";
    s.async = true;
    s.defer = true;
    s.onload = function () {
      prepareGoogleTokenClient();
      if (cb) cb(true);
    };
    s.onerror = function () { if (cb) cb(false); };
    document.head.appendChild(s);
  }

  function exchangeGoogleToken(payloadObj) {
    var hintPhone = cleanPhone(($("authPhoneInput") && $("authPhoneInput").value) || ($("chkPhone") && $("chkPhone").value) || "");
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
        if (!res.ok || !res.d || !res.d.ok) {
          throw new Error((res.d && res.d.error) || "Google sign-in could not be verified.");
        }
        setAuthMsg("", false);
        applySessionData(res.d.account, res.d.addresses || []);
        var nm = res.d.account && res.d.account.name ? res.d.account.name.split(/\s+/)[0] : "Guest";
        toast("Namasté, " + nm + "!");
        fetchAccountOrders();
      })
      .catch(function (err) {
        setAuthMsg(err.message || "Google sign-in failed. Please try again.", true);
      });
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
          } else {
            setAuthMsg("", false);
          }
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
    if (!clientId) {
      setAuthMsg("Google Sign-In is not configured yet in Admin Store Profile.", true);
      return;
    }
    setAuthMsg("", false);
    var gBtn = $("authGoogleBtn");

    var readyClient = prepareGoogleTokenClient();
    if (readyClient) {
      if (gBtn) gBtn.disabled = true;
      try {
        readyClient.requestAccessToken({ prompt: "select_account" });
      } catch (e) {
        if (gBtn) gBtn.disabled = false;
        setAuthMsg("Please allow popups for Google Sign-In.", true);
      }
      return;
    }

    setAuthMsg("Connecting to Google...", false);
    if (gBtn) gBtn.disabled = true;
    ensureGsiScript(function (ok) {
      if (gBtn) gBtn.disabled = false;
      var client = ok ? prepareGoogleTokenClient() : null;
      if (!client) {
        setAuthMsg("Could not connect to Google. Please try Email or WhatsApp.", true);
        return;
      }
      setAuthMsg("", false);
      try {
        client.requestAccessToken({ prompt: "select_account" });
      } catch (e) {
        setAuthMsg("Please tap Google once more to open sign-in.", false);
      }
    });
  }

  /* ==================== 3. REVERSE WHATSAPP OTP ==================== */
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
        if (!res.ok || !res.d || !res.d.ok) {
          throw new Error((res.d && res.d.error) || "Unable to start WhatsApp verification.");
        }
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

        if (waWin && !waWin.closed) {
          try { waWin.location.href = d.wa_url; } catch (e) {}
        }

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

  /* ==================== 4. ATTRACTIVE EMAIL OTP FLOW ==================== */
  function setEmailCardOpen(open) {
    var altRow = $("authAltRow");
    var emailCard = $("authEmailExpand");
    var toggleBtn = $("authEmailToggleBtn");
    if (altRow) altRow.hidden = Boolean(open);
    if (emailCard) emailCard.hidden = !open;
    if (toggleBtn) toggleBtn.setAttribute("aria-expanded", String(Boolean(open)));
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
      } else {
        btn.textContent = "Resend in " + auth.resendLeft + "s";
      }
    }, 1000);
  }

  function clearOtpInputs() {
    var boxes = document.querySelectorAll("#authOtpDigits .dt-otp-digit");
    boxes.forEach(function (inp) { inp.value = ""; });
    if (boxes[0]) boxes[0].focus();
  }

  function readOtpInputs() {
    var code = "";
    document.querySelectorAll("#authOtpDigits .dt-otp-digit").forEach(function (inp) {
      code += (inp.value || "").replace(/\D/g, "");
    });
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
        if (!res.ok || !res.d || !res.d.ok) {
          throw new Error((res.d && res.d.error) || "Unable to send OTP right now.");
        }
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
          } else {
            toast("4-digit sign-in code sent to your email.");
          }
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
    if (auth.pendingOtpChannel === "email" && cleanPhone($("chkPhone") && $("chkPhone").value)) {
      body.phone = cleanPhone($("chkPhone").value);
    }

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
        if (!res.ok || !res.d || !res.d.ok) {
          throw new Error((res.d && res.d.error) || "Invalid verification code.");
        }
        stopWaPoll();
        setAuthMsg("", false);
        $("authOtpBox").hidden = true;
        $("authWaVerifyBox").hidden = true;
        setEmailCardOpen(false);
        applySessionData(res.d.account, res.d.addresses || []);
        toast("Namasté! Sanctuary Unlocked");
        fetchAccountOrders();
      })
      .catch(function (err) {
        if (context === "drawer") setAuthMsg(err.message || "Verification failed.", true);
        else toast(err.message || "Verification failed.");
      })
      .finally(function () {
        if (vBtn) vBtn.disabled = false;
      });
  }

  /* ==================== 5. FULL APP-STYLE CUSTOMER SANCTUARY ENGINE ==================== */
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
    return { cat: cat, image: img, prod: prod || null };
  }

  function getActiveOrdersList() {
    var st = bridge().getState ? bridge().getState() : { myOrders: [] };
    return auth.orders.length ? auth.orders : (st.myOrders || []);
  }

  function openWaSupportForOrder(ord) {
    var settings = bridge().getSettings ? bridge().getSettings() : {};
    var waNum = String(settings.whatsapp_phone || "919800000000").replace(/\D/g, "");
    var nm = (auth.account && auth.account.name) || "";
    var msg = ord
      ? ("Namasté Dharatatva! I need quick assistance with my order #" + ord.id + " (" + fmtPrice(ord.total_amount || ord.total) + ").")
      : ("Namasté Dharatatva! " + (nm ? ("This is " + nm + ". ") : "") + "I need assistance with my Ayurvedic care order.");
    window.open("https://wa.me/" + waNum + "?text=" + encodeURIComponent(msg), "_blank", "noopener,noreferrer");
  }

  function reorderSingleItem(it) {
    var meta = resolveItemMeta(it);
    if (meta.prod && bridge().addToCart) {
      bridge().addToCart(meta.prod, it.variant_label || meta.prod.sizeLabel, it.unit_price || meta.prod.price, 1, { openDrawer: false });
      toast((it.product_name || meta.prod.name) + " added to bag!");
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
    } else {
      toast("Items from this order are unavailable right now.");
    }
  }

  function setAccountTab(tab) {
    auth.activeTab = tab;
    document.querySelectorAll("#accTabsBar [data-acc-tab]").forEach(function (b) {
      var on = b.getAttribute("data-acc-tab") === tab;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-selected", String(on));
    });
    if ($("accPanelHome")) $("accPanelHome").hidden = tab !== "home";
    if ($("accPanelOrders")) $("accPanelOrders").hidden = tab !== "orders";
    if ($("accPanelAddresses")) $("accPanelAddresses").hidden = tab !== "addresses";
    if ($("accPanelProfile")) $("accPanelProfile").hidden = tab !== "profile";
    if ($("accAppScroll")) $("accAppScroll").scrollTop = 0;

    if (tab === "home") renderAccountDashboard();
    else if (tab === "orders") renderAccountOrders();
    else if (tab === "addresses") renderAccountAddresses();
  }

  function fetchAccountOrders(showSpin) {
    if (!auth.loggedIn) return;
    var rBtn = $("accRefreshBtn");
    if (showSpin && rBtn) rBtn.classList.add("is-spin");

    fetch("/api/account/orders", { credentials: "same-origin", cache: "no-cache" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (d && d.ok && Array.isArray(d.orders)) {
          auth.orders = d.orders;
          renderAccountDashboard();
          renderAccountOrders();
        }
      })
      .catch(function () {})
      .finally(function () {
        if (rBtn) rBtn.classList.remove("is-spin");
      });
  }

  /* --- TAB 1: HOME DASHBOARD (KPIs · Active Order · Men/Women/Kids/Health Breakdown · Regular Rituals) --- */
  function renderAccountDashboard() {
    var list = getActiveOrdersList();
    var valid = list.filter(function (o) { return String(o.order_status || "").toLowerCase() !== "cancelled"; });
    var totalSpent = 0;
    var totalUnits = 0;

    var catStats = {
      men: { id: "men", label: "MEN", qty: 0, spent: 0, names: {} },
      women: { id: "women", label: "WOMEN", qty: 0, spent: 0, names: {} },
      kids: { id: "kids", label: "KIDS", qty: 0, spent: 0, names: {} },
      health: { id: "health", label: "HEALTH", qty: 0, spent: 0, names: {} }
    };
    var regMap = {};

    valid.forEach(function (o) {
      totalSpent += Number(o.total_amount || o.total || 0);
      (o.items || []).forEach(function (it) {
        var q = Number(it.qty) || 1;
        var lt = Number(it.line_total) || (Number(it.unit_price) || 0) * q;
        var meta = resolveItemMeta(it);
        totalUnits += q;
        var bucket = catStats[meta.cat] || catStats.men;
        bucket.qty += q;
        bucket.spent += lt;
        if (it.product_name) bucket.names[it.product_name] = (bucket.names[it.product_name] || 0) + q;

        var rk = (it.product_id || it.product_name || "item") + "::" + (it.variant_label || "");
        if (!regMap[rk]) {
          regMap[rk] = {
            product_id: it.product_id,
            product_name: it.product_name,
            variant_label: it.variant_label,
            unit_price: it.unit_price || (meta.prod && meta.prod.price) || 0,
            image: meta.image,
            count: 0
          };
        }
        regMap[rk].count += q;
      });
    });

    if ($("accStatOrders")) $("accStatOrders").textContent = String(valid.length);
    if ($("accStatSpent")) $("accStatSpent").textContent = fmtPrice(totalSpent);
    if ($("accStatItems")) $("accStatItems").textContent = String(totalUnits);
    if ($("accOrdTabBadge")) {
      $("accOrdTabBadge").hidden = list.length <= 0;
      $("accOrdTabBadge").textContent = String(list.length);
    }

    // Active Delivery Spotlight Card
    var activeOrd = list.find(function (o) {
      var st = String(o.order_status || "pending").toLowerCase();
      return st === "pending" || st === "confirmed" || st === "packed" || st === "dispatched";
    });
    var activeBox = $("accActiveOrderCard");
    if (activeBox) {
      if (activeOrd) {
        activeBox.hidden = false;
        var steps = ["pending", "confirmed", "packed", "dispatched", "delivered"];
        var stLow = String(activeOrd.order_status || "pending").toLowerCase();
        var curIdx = Math.max(0, steps.indexOf(stLow));
        var stepper = '<div class="track-stepper">' + steps.map(function (s, idx) {
          return '<span class="track-step' + (idx <= curIdx ? ' is-done' : '') + '">' + esc(s.slice(0, 4).toUpperCase()) + '</span>';
        }).join("") + '</div>';

        activeBox.innerHTML =
          '<div class="acc-active-top">' +
            '<span class="acc-live-pill"><i aria-hidden="true"></i> ACTIVE ORDER · ' + esc(stLow.toUpperCase()) + '</span>' +
            '<strong style="font-size:13px;">' + esc(fmtPrice(activeOrd.total_amount || activeOrd.total)) + '</strong>' +
          '</div>' +
          '<div style="font-family:var(--font-serif);font-size:14.5px;font-weight:700;color:var(--ink);">#' + esc(activeOrd.id) +
            (activeOrd.awb_number ? (' · <span style="font-size:11px;font-family:var(--font-sans);color:var(--forest);">AWB ' + esc(activeOrd.awb_number) + '</span>') : '') +
          '</div>' +
          stepper +
          '<div class="acc-ord-actions-grid" style="grid-template-columns:1fr 1fr;">' +
            '<button type="button" class="acc-act-btn is-primary" id="accActTrackBtn">Live Track</button>' +
            '<button type="button" class="acc-act-btn is-wa" id="accActWaBtn">WhatsApp Help</button>' +
          '</div>';

        var tb = $("accActTrackBtn");
        if (tb) tb.addEventListener("click", function () {
          var ph = (auth.account && auth.account.phone) || activeOrd.customer_phone || "";
          if (bridge().openInfoSheet) bridge().openInfoSheet("track", activeOrd.id, ph);
        });
        var wb = $("accActWaBtn");
        if (wb) wb.addEventListener("click", function () { openWaSupportForOrder(activeOrd); });
      } else {
        activeBox.hidden = true;
      }
    }

    // 2x2 Category Purchase Breakdown (Men · Women · Kids · Health)
    var catGrid = $("accCategoryGrid");
    if (catGrid) {
      catGrid.innerHTML = "";
      ["men", "women", "kids", "health"].forEach(function (cid) {
        var c = catStats[cid];
        var topProd = Object.keys(c.names).sort(function (a, b) { return c.names[b] - c.names[a]; })[0] || "";
        var card = document.createElement("button");
        card.type = "button";
        card.className = "acc-cat-card" + (c.qty > 0 ? " has-buys" : "");
        card.innerHTML =
          '<div class="acc-cat-top">' +
            '<span class="acc-cat-name"><i class="acc-cat-dot is-' + cid + '" aria-hidden="true"></i>' + esc(c.label) + '</span>' +
            '<span class="acc-cat-arrow" aria-hidden="true">›</span>' +
          '</div>' +
          '<div class="acc-cat-count">' + (c.qty > 0 ? (c.qty + (c.qty === 1 ? " Item" : " Items")) : "Explore") + '</div>' +
          '<div class="acc-cat-meta">' + (c.qty > 0 ? (esc(fmtPrice(c.spent)) + (topProd ? (" · " + esc(topProd)) : "")) : "No orders yet") + '</div>';

        card.addEventListener("click", function () {
          if (c.qty > 0) {
            auth.ordCatFilter = cid;
            setAccountTab("orders");
          } else {
            if (bridge().closeUserMenu) bridge().closeUserMenu();
            toast("Browsing " + c.label + " collection");
          }
        });
        catGrid.appendChild(card);
      });
    }

    // Regular Rituals 1-Tap Reorder Strip
    var regItems = Object.values(regMap).sort(function (a, b) { return b.count - a.count; }).slice(0, 6);
    var regBlock = $("accRegularBlock");
    var regStrip = $("accRegularStrip");
    if (regBlock && regStrip) {
      regBlock.hidden = !regItems.length;
      regStrip.innerHTML = "";
      regItems.forEach(function (ri) {
        var rc = document.createElement("div");
        rc.className = "acc-reg-card";
        rc.innerHTML =
          '<div class="acc-reg-top">' +
            '<img src="' + esc(ri.image) + '" alt="" loading="lazy" />' +
            '<div class="acc-reg-meta"><strong>' + esc(ri.product_name) + '</strong><small>Ordered ' + esc(ri.count) + '×</small></div>' +
          '</div>' +
          '<div class="acc-reg-foot">' +
            '<span class="acc-reg-price">' + esc(fmtPrice(ri.unit_price)) + '</span>' +
            '<button type="button" class="acc-reg-add">+ Bag</button>' +
          '</div>';
        rc.querySelector(".acc-reg-add").addEventListener("click", function () { reorderSingleItem(ri); });
        regStrip.appendChild(rc);
      });
    }

    if ($("accFirstOrderCta")) {
      $("accFirstOrderCta").hidden = valid.length > 0;
    }
  }

  /* --- TAB 2: SEARCHABLE ORDERS + CATEGORY FILTER + ACTION BUTTONS + IN-APP RECEIPT --- */
  function renderReceiptPreview(orderObj) {
    var box = $("accReceiptView");
    if (!box) return;
    if (!orderObj) { box.hidden = true; box.innerHTML = ""; return; }
    box.hidden = false;
    var itemsHtml = (orderObj.items || []).map(function (it) {
      return '<div class="acc-rec-line"><span>' + esc(it.product_name) + ' (' + esc(it.variant_label) + ') ×' + esc(it.qty) + '</span><strong>' + esc(fmtPrice(it.line_total || (it.unit_price * it.qty))) + '</strong></div>';
    }).join("");
    var addr = [orderObj.address_line, orderObj.city, orderObj.pincode].filter(Boolean).join(", ");
    box.innerHTML =
      '<div class="acc-rec-head">' +
        '<strong>Digital Receipt · #' + esc(orderObj.id) + '</strong>' +
        '<button type="button" class="auth-mini-x" id="accRecCloseBtn" aria-label="Close receipt">×</button>' +
      '</div>' +
      itemsHtml +
      (Number(orderObj.discount) > 0 ? '<div class="acc-rec-line" style="color:var(--forest);"><span>Discount</span><span>-' + esc(fmtPrice(orderObj.discount)) + '</span></div>' : '') +
      '<div class="acc-rec-line"><span>Shipping</span><span>' + (Number(orderObj.shipping_fee) > 0 ? esc(fmtPrice(orderObj.shipping_fee)) : 'FREE') + '</span></div>' +
      '<div class="acc-rec-line acc-rec-total"><span>Total (' + esc(orderObj.payment_mode || "UPI") + ')</span><span>' + esc(fmtPrice(orderObj.total_amount || orderObj.total)) + '</span></div>' +
      (addr ? '<div style="font-size:11px;color:var(--ink-muted);padding-top:2px;">Deliver to: ' + esc(addr) + '</div>' : '');

    var cb = $("accRecCloseBtn");
    if (cb) cb.addEventListener("click", function () { auth.activeReceiptId = ""; renderReceiptPreview(null); });
  }

  function renderAccountOrders() {
    var wrap = $("accountOrdersList");
    if (!wrap) return;
    var allOrders = getActiveOrdersList();

    // Update category filter chip active states & counts
    var catCounts = { all: allOrders.length, men: 0, women: 0, kids: 0, health: 0 };
    allOrders.forEach(function (o) {
      var seen = {};
      (o.items || []).forEach(function (it) {
        var cid = resolveItemMeta(it).cat;
        if (catCounts[cid] !== undefined && !seen[cid]) { catCounts[cid] += 1; seen[cid] = true; }
      });
    });
    var chipLabels = { all: "All", men: "Men", women: "Women", kids: "Kids", health: "Health" };
    document.querySelectorAll("#accOrdCatChips [data-ocat]").forEach(function (b) {
      var k = b.getAttribute("data-ocat");
      b.classList.toggle("is-active", k === auth.ordCatFilter);
      b.textContent = chipLabels[k] + (catCounts[k] > 0 ? (" (" + catCounts[k] + ")") : "");
    });

    var q = String(auth.ordSearchQuery || "").trim().toLowerCase();
    var filtered = allOrders.filter(function (o) {
      var items = o.items || [];
      if (auth.ordCatFilter !== "all") {
        var hasCat = items.some(function (it) { return resolveItemMeta(it).cat === auth.ordCatFilter; });
        if (!hasCat) return false;
      }
      if (q) {
        var itemStr = items.map(function (it) { return (it.product_name || "") + " " + resolveItemMeta(it).cat; }).join(" ");
        var hay = (o.id + " " + (o.order_status || "") + " " + (o.city || "") + " " + (o.awb_number || "") + " " + itemStr + " " + (o.itemsText || "")).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });

    if (auth.activeReceiptId) {
      var recOrd = allOrders.find(function (x) { return x.id === auth.activeReceiptId; });
      renderReceiptPreview(recOrd || null);
    } else {
      renderReceiptPreview(null);
    }

    if (!filtered.length) {
      wrap.innerHTML = '<div class="acc-empty-box">' + (allOrders.length ? "No orders match this search or category." : "No orders placed yet. Your fresh Ayurvedic orders will appear here.") + '</div>';
      return;
    }

    var steps = ["pending", "confirmed", "packed", "dispatched", "delivered"];
    wrap.innerHTML = "";

    filtered.forEach(function (o) {
      var status = (o.order_status || "pending").toLowerCase();
      var curIdx = Math.max(0, steps.indexOf(status));
      var stepper = status === "cancelled"
        ? '<div class="acc-ord-awb" style="color:#9B2C2C;">Order Cancelled</div>'
        : '<div class="track-stepper">' + steps.map(function (s, idx) {
            return '<span class="track-step' + (idx <= curIdx ? ' is-done' : '') + '">' + esc(s.slice(0, 4).toUpperCase()) + '</span>';
          }).join("") + '</div>';

      var card = document.createElement("div");
      card.className = "acc-ord-card";

      var itemsHtml = "";
      if (Array.isArray(o.items) && o.items.length) {
        itemsHtml = '<div class="acc-ord-item-list">' + o.items.map(function (it, idx) {
          var meta = resolveItemMeta(it);
          return (
            '<div class="acc-ord-item-row">' +
              '<img src="' + esc(meta.image) + '" alt="" loading="lazy" />' +
              '<div class="acc-ord-item-copy">' +
                '<strong>' + esc(it.product_name) + '</strong>' +
                '<div class="acc-ord-item-sub">' +
                  '<span class="acc-mini-cat-pill">' + esc(meta.cat) + '</span>' +
                  '<span>' + esc(it.variant_label || "") + ' ×' + esc(it.qty || 1) + ' · ' + esc(fmtPrice(it.line_total || it.unit_price)) + '</span>' +
                '</div>' +
              '</div>' +
              '<button type="button" class="acc-item-plus-btn" data-add-item-idx="' + idx + '" aria-label="Add to bag">+</button>' +
            '</div>'
          );
        }).join("") + '</div>';
      } else {
        itemsHtml = '<div class="acc-ord-items">' + esc(o.itemsText || "Dharatatva Order") + '</div>';
      }

      card.innerHTML =
        '<div class="acc-ord-top">' +
          '<div><span class="acc-ord-id">#' + esc(o.id) + '</span><span class="acc-ord-date">' + esc(String(o.created_at || o.date || "").slice(0, 16)) + ' · ' + esc(o.payment_mode || "UPI") + '</span></div>' +
          '<div><div class="acc-ord-total">' + esc(fmtPrice(o.total_amount || o.total)) + '</div><span class="acc-ord-status">' + esc(status) + '</span></div>' +
        '</div>' +
        stepper +
        itemsHtml +
        (o.awb_number
          ? '<div class="acc-ord-awb"><span>' + esc(o.courier_name || "Courier") + ' · AWB: <strong>' + esc(o.awb_number) + '</strong></span><button type="button" class="acc-mini-btn" data-copy-awb="' + esc(o.awb_number) + '">Copy</button></div>'
          : '') +
        '<div class="acc-ord-actions-grid">' +
          '<button type="button" class="acc-act-btn" data-track-oid="' + esc(o.id) + '">Track</button>' +
          '<button type="button" class="acc-act-btn is-primary" data-reorder-oid="' + esc(o.id) + '">Reorder</button>' +
          '<button type="button" class="acc-act-btn" data-receipt-oid="' + esc(o.id) + '">Bill</button>' +
          '<button type="button" class="acc-act-btn is-wa" data-help-oid="' + esc(o.id) + '">Help</button>' +
        '</div>';

      card.querySelectorAll("[data-add-item-idx]").forEach(function (ib) {
        ib.addEventListener("click", function () {
          var i = Number(ib.getAttribute("data-add-item-idx"));
          if (o.items && o.items[i]) reorderSingleItem(o.items[i]);
        });
      });
      var cpBtn = card.querySelector("[data-copy-awb]");
      if (cpBtn) {
        cpBtn.addEventListener("click", function () {
          var awb = cpBtn.getAttribute("data-copy-awb");
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(awb).then(function () { toast("AWB copied: " + awb); });
          } else { toast("AWB: " + awb); }
        });
      }
      var trBtn = card.querySelector("[data-track-oid]");
      if (trBtn) {
        trBtn.addEventListener("click", function () {
          var ph = (auth.account && auth.account.phone) || o.customer_phone || "";
          if (bridge().openInfoSheet) bridge().openInfoSheet("track", o.id, ph);
        });
      }
      var roBtn = card.querySelector("[data-reorder-oid]");
      if (roBtn) roBtn.addEventListener("click", function () { reorderFullOrder(o); });
      var rcBtn = card.querySelector("[data-receipt-oid]");
      if (rcBtn) rcBtn.addEventListener("click", function () {
        auth.activeReceiptId = (auth.activeReceiptId === o.id) ? "" : o.id;
        renderReceiptPreview(auth.activeReceiptId ? o : null);
        if (auth.activeReceiptId && $("accAppScroll")) $("accAppScroll").scrollTo({ top: 0, behavior: "smooth" });
      });
      var hpBtn = card.querySelector("[data-help-oid]");
      if (hpBtn) hpBtn.addEventListener("click", function () { openWaSupportForOrder(o); });

      wrap.appendChild(card);
    });
  }

  /* --- TAB 3: SAVED ADDRESSES BOOK --- */
  function setAccAddrLabel(lbl) {
    auth.addrLabel = lbl;
    document.querySelectorAll("#accAddrLabelPills [data-albl]").forEach(function (b) {
      b.classList.toggle("is-active", b.getAttribute("data-albl") === lbl);
    });
  }

  function openAccAddrForm(addr) {
    $("accAddrForm").hidden = false;
    $("accAddAddrBtn").hidden = true;
    $("accAddrEditId").value = (addr && addr.id) || "";
    setAccAddrLabel((addr && addr.label) || "Home");
    $("accAddrName").value = (addr && addr.recipient_name) || (auth.account && auth.account.name) || "";
    $("accAddrPhone").value = (addr && addr.phone) || (auth.account && auth.account.phone) || "";
    $("accAddrPin").value = (addr && addr.pincode) || "";
    $("accAddrCity").value = (addr && addr.city) || "";
    $("accAddrState").value = (addr && addr.state) || "";
    $("accAddrLine").value = (addr && addr.address_line) || "";
    $("accAddrDefault").checked = addr ? Boolean(addr.is_default) : true;
  }

  function closeAccAddrForm() {
    $("accAddrForm").hidden = true;
    $("accAddAddrBtn").hidden = false;
  }

  function renderAccountAddresses() {
    var wrap = $("accAddressList");
    if (!wrap) return;
    wrap.innerHTML = "";
    if (!auth.addresses.length) {
      wrap.innerHTML = '<div class="acc-empty-box">No saved addresses yet. Add Home or Office for 1-tap checkout.</div>';
      return;
    }

    auth.addresses.forEach(function (a) {
      var card = document.createElement("div");
      card.className = "acc-addr-card" + (a.is_default ? " is-default" : "");
      card.innerHTML =
        '<div class="acc-addr-head">' +
          '<span class="acc-tag-pill">' + esc(a.label || "Home") + '</span>' +
          (a.is_default ? '<span class="acc-def-pill">Default</span>' : '') +
        '</div>' +
        '<div class="acc-addr-body">' +
          '<strong>' + esc(a.recipient_name || (auth.account && auth.account.name) || "Customer") + (a.phone ? (' · +91 ' + esc(a.phone)) : '') + '</strong>' +
          esc(a.address_line) + ', ' + esc(a.city) + (a.state ? (', ' + esc(a.state)) : '') + ' - <strong>' + esc(a.pincode) + '</strong>' +
        '</div>' +
        '<div class="acc-addr-acts">' +
          (!a.is_default ? '<button type="button" data-def-aid="' + esc(a.id) + '">Set Default</button>' : '') +
          '<button type="button" data-edit-aid="' + esc(a.id) + '">Edit</button>' +
          '<button type="button" class="is-del" data-del-aid="' + esc(a.id) + '">Delete</button>' +
        '</div>';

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
          fetch("/api/account/addresses?id=" + encodeURIComponent(a.id), {
            method: "DELETE",
            credentials: "same-origin"
          })
            .then(function (r) { return r.json(); })
            .then(function (d) {
              if (d && d.ok) {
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
  }

  function renderAccountDrawer() {
    var guestView = $("authGuestView");
    var memberView = $("authMemberView");
    if (!guestView || !memberView) return;

    guestView.hidden = auth.loggedIn;
    memberView.hidden = !auth.loggedIn;

    var panel = $("userMenuPanel");
    if (panel) panel.classList.toggle("is-member-app", auth.loggedIn);

    if (auth.loggedIn && auth.account) {
      var a = auth.account;
      var firstName = (a.name || "").trim().split(/\s+/)[0] || "Patron";
      $("accountNameLabel").textContent = "Namasté, " + firstName;
      $("accountSubLabel").textContent = [a.phone ? ("+91 " + a.phone) : "", a.email || ""].filter(Boolean).join(" · ") || "Verified Patron";
      var av = $("accAvatarBadge");
      if (av) {
        if (a.avatar_url) av.innerHTML = '<img src="' + esc(a.avatar_url) + '" alt="" />';
        else av.textContent = initialsOf(a.name || a.phone || "DT");
      }
      $("accountNameInput").value = a.name || "";
      $("accountPhoneInput").value = a.phone || "";
      $("accountEmailInput").value = a.email || "";
      $("accountDobInput").value = a.dob || "";

      renderAccountDashboard();
      renderAccountOrders();
      renderAccountAddresses();
    }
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
    if ($("chkCity")) $("chkCity").value = addr.city || "";
    if ($("chkState")) $("chkState").value = addr.state || "";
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
        '<div class="chk-bill-name">' + esc(a.recipient_name || (auth.account && auth.account.name) || "Customer") + '</div>' +
        '<div class="chk-bill-addr">' + esc(a.address_line) + ', ' + esc(a.city) + (a.state ? (', ' + esc(a.state)) : '') + '</div>' +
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
    if (!phone && !email) {
      if ($("chkUnlockBar")) $("chkUnlockBar").hidden = true;
      return;
    }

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
        $("chkUnlockTitle").innerHTML =
          "<strong>" + esc(nm) + "</strong> " + esc(d.addressCount) + (d.addressCount === 1 ? " saved address found" : " saved addresses found");
        $("chkUnlockEmailBtn").hidden = !d.hasEmail;
        $("chkUnlockVerifyWrap").hidden = true;
        bar.hidden = false;
      })
      .catch(function () {});
  }

  /* ==================== 7. POST-ORDER AUTO-SAVE ==================== */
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

  /* ==================== 8. EVENT BINDINGS ==================== */
  function bindEvents() {
    // Guest Drawer: WhatsApp OTP
    if ($("authWaBtn")) {
      $("authWaBtn").addEventListener("click", function () {
        startReverseWhatsApp($("authPhoneInput").value, "drawer");
      });
    }
    if ($("authWaCancelBtn")) {
      $("authWaCancelBtn").addEventListener("click", function () {
        stopWaPoll();
        $("authWaVerifyBox").hidden = true;
      });
    }

    // Guest Drawer: Direct 1-Tap Google Popup
    if ($("authGoogleBtn")) {
      $("authGoogleBtn").addEventListener("click", startGoogleLogin);
    }

    // Guest Drawer: Attractive Glitch-Free Email Card Toggle
    if ($("authEmailToggleBtn")) {
      $("authEmailToggleBtn").addEventListener("click", function () { setEmailCardOpen(true); });
    }
    if ($("authEmailCollapseBtn")) {
      $("authEmailCollapseBtn").addEventListener("click", function () { setEmailCardOpen(false); });
    }
    if ($("authEmailSendBtn")) {
      $("authEmailSendBtn").addEventListener("click", function () {
        sendEmailOtpFlow($("authEmailInput").value, "", "drawer");
      });
    }
    if ($("authEmailInput")) {
      $("authEmailInput").addEventListener("keydown", function (e) {
        if (e.key === "Enter") { e.preventDefault(); sendEmailOtpFlow($("authEmailInput").value, "", "drawer"); }
      });
    }

    // 4-Box OTP Auto-Advance, Backspace & Paste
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
        if (e.key === "Backspace" && !inp.value && otpInputs[idx - 1]) {
          otpInputs[idx - 1].focus();
        }
      });
    });
    if ($("authOtpVerifyBtn")) {
      $("authOtpVerifyBtn").addEventListener("click", function () { submitVerifyOtp(readOtpInputs(), "drawer"); });
    }
    if ($("authOtpBackBtn")) {
      $("authOtpBackBtn").addEventListener("click", function () {
        $("authOtpBox").hidden = true;
        setAuthMsg("", false);
      });
    }
    if ($("authOtpResendBtn")) {
      $("authOtpResendBtn").addEventListener("click", function () {
        if (auth.pendingOtpChannel === "email") sendEmailOtpFlow(auth.pendingOtpIdentifier, "", "drawer");
        else startReverseWhatsApp(auth.pendingOtpIdentifier, "drawer");
      });
    }

    // Member App Sanctuary Navigation & Actions
    document.querySelectorAll("#accTabsBar [data-acc-tab]").forEach(function (btn) {
      btn.addEventListener("click", function () { setAccountTab(btn.getAttribute("data-acc-tab")); });
    });
    if ($("accRefreshBtn")) {
      $("accRefreshBtn").addEventListener("click", function () { fetchAccountOrders(true); });
    }
    if ($("accHeaderSupportBtn")) {
      $("accHeaderSupportBtn").addEventListener("click", function () { openWaSupportForOrder(null); });
    }
    if ($("accKpiOrdersBtn")) {
      $("accKpiOrdersBtn").addEventListener("click", function () { auth.ordCatFilter = "all"; setAccountTab("orders"); });
    }
    if ($("accExploreStoreBtn")) {
      $("accExploreStoreBtn").addEventListener("click", function () { if (bridge().closeUserMenu) bridge().closeUserMenu(); });
    }
    if ($("accProfCartBtn")) {
      $("accProfCartBtn").addEventListener("click", function () {
        if (bridge().closeUserMenu) bridge().closeUserMenu();
        if (bridge().openCartDrawer) bridge().openCartDrawer();
      });
    }

    // Orders Search & Category Filter Chips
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

    if ($("authLogoutBtn")) {
      $("authLogoutBtn").addEventListener("click", function () {
        fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" })
          .finally(function () {
            auth.orders = [];
            auth.activeTab = "home";
            auth.activeReceiptId = "";
            applySessionData(null, []);
            toast("Signed out safely.");
          });
      });
    }

    // Address Book Form
    if ($("accAddAddrBtn")) $("accAddAddrBtn").addEventListener("click", function () { openAccAddrForm(null); });
    if ($("accAddrCancelBtn")) $("accAddrCancelBtn").addEventListener("click", closeAccAddrForm);
    document.querySelectorAll("#accAddrLabelPills [data-albl]").forEach(function (b) {
      b.addEventListener("click", function () { setAccAddrLabel(b.getAttribute("data-albl")); });
    });
    if ($("accAddrPin")) {
      $("accAddrPin").addEventListener("input", function () {
        autoLookupPincode($("accAddrPin").value, $("accAddrCity"), $("accAddrState"));
      });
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

    // Profile Editor Form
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
            applySessionData(res.d.account, res.d.addresses || auth.addresses);
            toast("Profile updated!");
          })
          .catch(function (err) { toast(err.message || "Profile save error."); });
      });
    }

    // Checkout: Save-As Tag Pills, Toggle New/Saved, Pincode Auto-City/State, Returning Customer Check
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
      $("chkPincode").addEventListener("input", function () {
        autoLookupPincode($("chkPincode").value, $("chkCity"), $("chkState"));
      });
    }
    if ($("chkPhone")) {
      var chkPhoneTimer = null;
      $("chkPhone").addEventListener("input", function () {
        clearTimeout(chkPhoneTimer);
        if (cleanPhone($("chkPhone").value)) {
          chkPhoneTimer = setTimeout(checkReturningCustomerOnCheckout, 280);
        } else if ($("chkUnlockBar")) {
          $("chkUnlockBar").hidden = true;
        }
      });
    }
    if ($("chkEmail")) {
      $("chkEmail").addEventListener("blur", function () {
        if (cleanEmail($("chkEmail").value)) checkReturningCustomerOnCheckout();
      });
    }

    if ($("chkUnlockDismissBtn")) {
      $("chkUnlockDismissBtn").addEventListener("click", function () {
        auth.chkUnlockDismissed = true;
        stopWaPoll();
        $("chkUnlockBar").hidden = true;
      });
    }
    if ($("chkUnlockWaBtn")) {
      $("chkUnlockWaBtn").addEventListener("click", function () {
        startReverseWhatsApp($("chkPhone").value, "checkout");
      });
    }
    if ($("chkUnlockEmailBtn")) {
      $("chkUnlockEmailBtn").addEventListener("click", function () {
        sendEmailOtpFlow($("chkEmail").value, $("chkPhone").value, "checkout");
      });
    }
    if ($("chkUnlockGoogleBtn")) {
      $("chkUnlockGoogleBtn").addEventListener("click", startGoogleLogin);
    }
    if ($("chkUnlockOtpGoBtn")) {
      $("chkUnlockOtpGoBtn").addEventListener("click", function () {
        submitVerifyOtp($("chkUnlockOtpInput").value, "checkout");
      });
    }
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
    if (!handleMagicWhatsAppReturnLink()) {
      fetchSession();
    }
    window.addEventListener("storage", function (ev) {
      if (ev && ev.key === "dt_auth_sync") fetchSession();
    });
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden && !auth.loggedIn) fetchSession();
    });
  }

  window.DT_AUTH = {
    init: ensureInit,
    onOpenUserDrawer: function () {
      ensureInit();
      setAuthMsg("", false);
      renderAccountDrawer();
      if (auth.loggedIn) {
        setAccountTab(auth.activeTab || "home");
        fetchAccountOrders();
      } else if (getGoogleClientId()) {
        // Preload GSI script silently so 1st tap on Google opens native popup immediately!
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
      if (!auth.loggedIn && cleanPhone($("chkPhone") && $("chkPhone").value)) {
        checkReturningCustomerOnCheckout();
      }
    },
    onOrderPlaced: syncOrderToCustomerAccount,
    renderAccountDrawer: renderAccountDrawer
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", ensureInit);
  } else {
    ensureInit();
  }
})();
