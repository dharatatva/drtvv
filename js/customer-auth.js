/**
 * Dharatatva v46 — Customer Auth, Account Hub & Checkout Saved-Address Slider
 * - Reverse WhatsApp Verification (₹0 Cost + 24-Hr Free Meta Session)
 * - Google Identity Services 1-Tap Sign-In (₹0 Cost)
 * - Email OTP with Namaste Greeting (Brevo / Resend Free Tier)
 * - 3-Tab Account Hub (Live Orders + Reorder · Multiple Addresses · Profile)
 * - Checkout Bill-Style Saved Address Slider + Returning-User Inline Unlock + Pincode Auto-City/State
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
    activeTab: "orders",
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
    waPollContext: "drawer", // drawer | checkout
    gsiLoaded: false,
    gsiPendingCallback: null,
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

  /* ==================== 1. SESSION CHECK & PINCODE AUTO-CITY/STATE ==================== */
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

      // Clean ?wa_auth from address bar immediately so bookmarking/sharing stays clean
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

  /* ==================== 2. GOOGLE 1-TAP SIGN-IN (₹0 COST) ==================== */
  function ensureGsiScript(cb) {
    if (window.google && window.google.accounts && window.google.accounts.id) {
      cb(true);
      return;
    }
    if (auth.gsiLoaded) {
      setTimeout(function () { cb(Boolean(window.google && window.google.accounts)); }, 450);
      return;
    }
    auth.gsiLoaded = true;
    var s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client";
    s.async = true;
    s.defer = true;
    s.onload = function () { cb(true); };
    s.onerror = function () { cb(false); };
    document.head.appendChild(s);
  }

  function handleGoogleCredential(response) {
    if (!response || !response.credential) return;
    var hintPhone = cleanPhone(($("authPhoneInput") && $("authPhoneInput").value) || ($("chkPhone") && $("chkPhone").value) || "");
    setAuthMsg("Verifying Google account...", false);
    fetch("/api/auth/google", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ credential: response.credential, phone: hintPhone })
    })
      .then(parseJsonRes)
      .then(function (res) {
        if (!res.ok || !res.d || !res.d.ok) {
          throw new Error((res.d && res.d.error) || "Google sign-in failed.");
        }
        setAuthMsg("", false);
        applySessionData(res.d.account, res.d.addresses || []);
        toast("Namaste, " + ((res.d.account && res.d.account.name) || "Welcome") + "!");
        fetchAccountOrders();
      })
      .catch(function (err) {
        setAuthMsg(err.message || "Google sign-in failed.", true);
        toast(err.message || "Google sign-in failed.");
      });
  }

  function startGoogleLogin() {
    var settings = bridge().getSettings ? bridge().getSettings() : {};
    var clientId = String(settings.google_client_id || "").trim();
    if (!clientId) {
      setAuthMsg("Google Sign-In is almost ready — add your Google Client ID in Admin -> Store Profile.", true);
      return;
    }
    setAuthMsg("Opening Google Sign-In...", false);
    ensureGsiScript(function (ok) {
      if (!ok || !window.google || !window.google.accounts || !window.google.accounts.id) {
        setAuthMsg("Google script load nahi ho payi. Email ya WhatsApp use karein.", true);
        return;
      }
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: handleGoogleCredential,
        ux_mode: "popup"
      });
      // Render official Google button fallback in slot + trigger One Tap prompt immediately
      var slot = $("authGoogleSlot");
      if (slot) {
        slot.hidden = false;
        slot.innerHTML = "";
        try {
          window.google.accounts.id.renderButton(slot, {
            theme: "outline", size: "medium", shape: "pill", width: 240, text: "continue_with"
          });
        } catch (e) {}
      }
      try {
        window.google.accounts.id.prompt(function (notif) {
          if (notif && (notif.isNotDisplayed() || notif.isSkippedMoment())) {
            setAuthMsg("Neeche Google button par tap karke sign in karein.", false);
          }
        });
      } catch (e) {}
    });
  }

  /* ==================== 3. REVERSE WHATSAPP OTP / 24-HR FREE WINDOW ==================== */
  function startReverseWhatsApp(phoneRaw, context) {
    var phone = cleanPhone(phoneRaw);
    stopWaPoll();
    auth.waPollContext = context || "drawer";
    if (context === "drawer") setAuthMsg("", false);

    var waBtnEl = context === "drawer" ? $("authWaBtn") : $("chkUnlockWaBtn");
    var waBtnOrig = waBtnEl ? waBtnEl.innerHTML : "";
    if (waBtnEl) { waBtnEl.disabled = true; waBtnEl.textContent = "Opening..."; }

    // Synchronously pre-open tab inside click gesture so mobile & desktop browsers never block WhatsApp launch!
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

        // Collapse Email bar if open
        if ($("authAltRow")) $("authAltRow").classList.remove("is-email-open");
        if ($("authEmailExpand")) $("authEmailExpand").hidden = true;

        if (context === "checkout") {
          $("chkUnlockVerifyWrap").hidden = false;
          $("chkUnlockWaRow").hidden = false;
          $("chkUnlockOtpRow").hidden = true;
          $("chkUnlockHint").textContent = "Send key " + keyText + " on WhatsApp — saved addresses will unlock automatically.";
          $("chkUnlockWaCode").textContent = keyText;
          $("chkUnlockWaLink").href = d.wa_url;
        } else {
          $("authWaVerifyBox").hidden = false;
          $("authOtpBox").hidden = true;
          $("authWaCodeVal").textContent = keyText;
          $("authWaOpenLink").href = d.wa_url;
          $("authWaStatusTxt").textContent = "Waiting for WhatsApp Confirmation...";
        }

        // Redirect pre-opened tab straight to WhatsApp with luxury pre-filled English message!
        if (waWin && !waWin.closed) {
          try { waWin.location.href = d.wa_url; } catch (e) {}
        }

        // Poll every 2s (up to 3 minutes) for instant automatic Sanctuary unlock!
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

  /* ==================== 4. EMAIL OTP (CRISP NAMASTE EMAIL) & 4-BOX OTP VERIFY ==================== */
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
      if (context === "drawer") setAuthMsg("Valid email address daalein.", true);
      else toast("Valid email address daalein.");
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
          throw new Error((res.d && res.d.error) || "OTP bhejne mein dikkat aayi.");
        }
        var d = res.d;
        auth.pendingOtpChannel = "email";
        auth.pendingOtpIdentifier = d.email || email || phone;

        if (context === "checkout") {
          $("chkUnlockVerifyWrap").hidden = false;
          $("chkUnlockWaRow").hidden = true;
          $("chkUnlockOtpRow").hidden = false;
          $("chkUnlockHint").textContent = d.provider_missing
            ? (d.message || "Email API key setup pending.")
            : ("4-digit OTP sent to " + (auth.chkIdentityInfo && auth.chkIdentityInfo.maskedEmail ? auth.chkIdentityInfo.maskedEmail : "your email"));
          if (d.demo_otp) $("chkUnlockOtpInput").value = d.demo_otp;
          else $("chkUnlockOtpInput").value = "";
          $("chkUnlockOtpInput").focus();
        } else {
          $("authWaVerifyBox").hidden = true;
          if (d.provider_missing && !d.demo_otp) {
            $("authOtpBox").hidden = true;
            setAuthMsg("Email OTP is almost ready — add BREVO_API_KEY & EMAIL_FROM in Cloudflare settings.", true);
            return;
          }
          $("authOtpBox").hidden = false;
          $("authOtpTargetTxt").textContent = "Verification key sent to " + (d.email || email);
          clearOtpInputs();
          if (d.demo_otp) {
            var ds = String(d.demo_otp).split("");
            document.querySelectorAll("#authOtpDigits .dt-otp-digit").forEach(function (inp, i) { inp.value = ds[i] || ""; });
            setAuthMsg(d.message || "", false);
          } else {
            toast("Verification key sent to your email.");
          }
          startResendCountdown();
        }
      })
      .catch(function (err) {
        if (context === "drawer") setAuthMsg(err.message || "Email OTP error.", true);
        else toast(err.message || "Email OTP error.");
      })
      .finally(function () {
        if (sendBtn && context === "drawer") { sendBtn.disabled = false; sendBtn.textContent = "Send OTP"; }
      });
  }

  function submitVerifyOtp(codeRaw, context) {
    var code = String(codeRaw || "").replace(/\D/g, "").slice(0, 4);
    if (code.length !== 4) {
      if (context === "drawer") setAuthMsg("4-digit OTP code daalein.", true);
      else toast("4-digit OTP code daalein.");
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
          throw new Error((res.d && res.d.error) || "Invalid OTP.");
        }
        stopWaPoll();
        setAuthMsg("", false);
        $("authOtpBox").hidden = true;
        $("authWaVerifyBox").hidden = true;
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

  /* ==================== 5. LOGGED-IN 3-TAB ACCOUNT HUB ==================== */
  function setAccountTab(tab) {
    auth.activeTab = tab;
    document.querySelectorAll("#accTabsBar [data-acc-tab]").forEach(function (b) {
      var on = b.getAttribute("data-acc-tab") === tab;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-selected", String(on));
    });
    $("accPanelOrders").hidden = tab !== "orders";
    $("accPanelAddresses").hidden = tab !== "addresses";
    $("accPanelProfile").hidden = tab !== "profile";
    if (tab === "orders") fetchAccountOrders();
  }

  function fetchAccountOrders() {
    if (!auth.loggedIn) return;
    fetch("/api/account/orders", { credentials: "same-origin", cache: "no-cache" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (d && d.ok && Array.isArray(d.orders)) {
          auth.orders = d.orders;
          renderAccountOrders();
        }
      })
      .catch(function () {});
  }

  function renderAccountOrders() {
    var wrap = $("accountOrdersList");
    if (!wrap) return;
    var st = bridge().getState ? bridge().getState() : { myOrders: [] };
    var list = auth.orders.length ? auth.orders : (st.myOrders || []);

    if (!list.length) {
      wrap.innerHTML = '<div class="acc-empty-box">No orders placed yet. Your fresh Ayurvedic orders will appear here with live tracking.</div>';
      return;
    }

    var steps = ["pending", "confirmed", "packed", "dispatched", "delivered"];
    wrap.innerHTML = "";

    list.forEach(function (o) {
      var status = (o.order_status || "pending").toLowerCase();
      var curIdx = Math.max(0, steps.indexOf(status));
      var stepper = status === "cancelled"
        ? '<div class="acc-ord-awb" style="color:#9B2C2C;">Order Cancelled</div>'
        : '<div class="track-stepper">' + steps.map(function (s, idx) {
            return '<span class="track-step' + (idx <= curIdx ? ' is-done' : '') + '">' + esc(s.slice(0, 4).toUpperCase()) + '</span>';
          }).join("") + '</div>';

      var itemsLine = Array.isArray(o.items) && o.items.length
        ? o.items.map(function (it) { return esc(it.product_name) + ' (' + esc(it.variant_label) + ') ×' + esc(it.qty); }).join("<br>")
        : esc(o.itemsText || "Dharatatva Order");

      var card = document.createElement("div");
      card.className = "acc-ord-card";
      card.innerHTML =
        '<div class="acc-ord-top">' +
          '<div><span class="acc-ord-id">' + esc(o.id) + '</span><span class="acc-ord-date">' + esc(String(o.created_at || o.date || "").slice(0, 16)) + '</span></div>' +
          '<div><div class="acc-ord-total">' + esc(fmtPrice(o.total_amount || o.total)) + '</div><span class="acc-ord-status">' + esc(status) + '</span></div>' +
        '</div>' +
        stepper +
        '<div class="acc-ord-items">' + itemsLine + '</div>' +
        (o.awb_number
          ? '<div class="acc-ord-awb"><span>' + esc(o.courier_name || "Courier") + ' · AWB: <strong>' + esc(o.awb_number) + '</strong></span><button type="button" class="acc-mini-btn" data-copy-awb="' + esc(o.awb_number) + '">Copy</button></div>'
          : '') +
        '<div class="acc-ord-foot">' +
          '<button type="button" class="acc-mini-btn" data-track-oid="' + esc(o.id) + '">Track</button>' +
          (Array.isArray(o.items) && o.items.length ? '<button type="button" class="acc-mini-btn is-primary" data-reorder-oid="' + esc(o.id) + '">Reorder</button>' : '') +
        '</div>';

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
          var ph = (auth.account && auth.account.phone) || (st.profile && st.profile.phone) || "";
          if (bridge().openInfoSheet) bridge().openInfoSheet("track", o.id, ph);
        });
      }
      var roBtn = card.querySelector("[data-reorder-oid]");
      if (roBtn) {
        roBtn.addEventListener("click", function () {
          var catalog = bridge().getProducts ? bridge().getProducts() : [];
          var added = 0;
          (o.items || []).forEach(function (it) {
            var prod = catalog.find(function (p) { return p.id === it.product_id || p.name === it.product_name; });
            if (prod && bridge().addToCart) {
              bridge().addToCart(prod, it.variant_label, it.unit_price || prod.price, it.qty || 1, { openDrawer: false });
              added += 1;
            }
          });
          if (added > 0 && bridge().openCartDrawer) {
            if (bridge().closeUserMenu) bridge().closeUserMenu();
            bridge().openCartDrawer();
            toast("Added " + added + " item(s) to cart!");
          } else {
            toast("Products unavailable right now.");
          }
        });
      }
      wrap.appendChild(card);
    });
  }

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

    if (auth.loggedIn && auth.account) {
      var a = auth.account;
      var firstName = (a.name || "").trim().split(/\s+/)[0] || "Member";
      $("accountNameLabel").textContent = "Namaste, " + firstName;
      $("accountSubLabel").textContent = [a.phone ? ("+91 " + a.phone) : "", a.email || ""].filter(Boolean).join(" · ") || "Verified Account";
      var av = $("accAvatarBadge");
      if (av) {
        if (a.avatar_url) av.innerHTML = '<img src="' + esc(a.avatar_url) + '" alt="" />';
        else av.textContent = initialsOf(a.name || a.phone || "DT");
      }
      $("accountNameInput").value = a.name || "";
      $("accountPhoneInput").value = a.phone || "";
      $("accountEmailInput").value = a.email || "";
      $("accountDobInput").value = a.dob || "";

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

    // Logged-In with Saved Addresses -> Collapse manual address inputs & show Bill-Style Slider!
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

    // "+ Add New Address" Slide Card at End of Track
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

  /* ==================== 7. POST-ORDER ZERO-FRICTION AUTO-ACCOUNT & ADDRESS SAVE ==================== */
  function syncOrderToCustomerAccount(orderRecord) {
    if (!orderRecord || !orderRecord.id || !orderRecord.phone) return;
    var stateVal = ($("chkState") && $("chkState").value.trim()) || "";
    var emailVal = ($("chkEmail") && $("chkEmail").value.trim()) || "";

    // Always mirror locally on device too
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
        }
      })
      .catch(function () {});
  }

  /* ==================== 8. BIND ALL EVENTS ==================== */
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
    // Guest Drawer: Google Login
    if ($("authGoogleBtn")) {
      $("authGoogleBtn").addEventListener("click", startGoogleLogin);
    }

    // Guest Drawer: In-Place Expanding Email Tile (Smoothly covers Google & expands 100% width!)
    function setEmailRowExpanded(open) {
      if ($("authAltRow")) $("authAltRow").classList.toggle("is-email-open", open);
      if ($("authEmailExpand")) $("authEmailExpand").hidden = !open;
      if ($("authEmailToggleBtn")) $("authEmailToggleBtn").setAttribute("aria-expanded", String(open));
      if (open) {
        stopWaPoll();
        $("authWaVerifyBox").hidden = true;
        if ($("authGoogleSlot")) $("authGoogleSlot").hidden = true;
        setAuthMsg("", false);
        if ($("authEmailInput")) setTimeout(function () { $("authEmailInput").focus(); }, 60);
      } else {
        $("authOtpBox").hidden = true;
        setAuthMsg("", false);
      }
    }

    if ($("authEmailToggleBtn")) {
      $("authEmailToggleBtn").addEventListener("click", function () {
        setEmailRowExpanded(true);
      });
    }
    if ($("authEmailCollapseBtn")) {
      $("authEmailCollapseBtn").addEventListener("click", function () {
        setEmailRowExpanded(false);
      });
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

    // Logged-In Account Hub Tabs & Logout
    document.querySelectorAll("#accTabsBar [data-acc-tab]").forEach(function (btn) {
      btn.addEventListener("click", function () { setAccountTab(btn.getAttribute("data-acc-tab")); });
    });
    if ($("authLogoutBtn")) {
      $("authLogoutBtn").addEventListener("click", function () {
        fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" })
          .finally(function () {
            auth.orders = [];
            applySessionData(null, []);
            toast("Logged out safely.");
          });
      });
    }

    // Account Hub: Address Book Form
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
          toast("Address, City aur 6-digit Pincode sahi daalein.");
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

    // Account Hub: Profile Form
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

    // Checkout Inline Unlock Buttons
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
    // Cross-tab instant login sync + refresh when switching back from WhatsApp!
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
      if (auth.loggedIn && auth.activeTab === "orders") fetchAccountOrders();
    },
    onCheckoutOpen: function () {
      ensureInit();
      auth.chkForceManual = false;
      auth.chkUnlockDismissed = false;
      if (auth.loggedIn && auth.account) {
        if (auth.account.name && $("chkName") && !$("chkName").value) $("chkName").value = auth.account.name;
        if (auth.account.phone && $("chkPhone") && !$("chkPhone").value) $("chkPhone").value = auth.account.phone;
        if (auth.account.email && $("chkEmail") && !$("chkEmail").value) $("chkEmail").value = auth.account.email;
      }
      renderCheckoutAddressArea();
      if (!auth.loggedIn && cleanPhone($("chkPhone") && $("chkPhone").value)) {
        checkReturningCustomerOnCheckout();
      }
    },
    onOrderPlaced: syncOrderToCustomerAccount,
    renderAccountDrawer: renderAccountDrawer
  };

  // CRITICAL FIX (v46.1): defer scripts run after readyState="interactive", so step1.js ran init()
  // BEFORE customer-auth.js executed. Self-initialize immediately so all Auth & Checkout buttons bind!
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", ensureInit);
  } else {
    ensureInit();
  }
})();
