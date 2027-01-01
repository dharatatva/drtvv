/**
 * Dharatatva Admin Controller — v39 Command Center
 * - Clickable Order Pipeline 3x2 Glass Grid + All Top Hero KPIs Interactive
 * - Strict Real-World Sequential Order Workflow (Pending -> Confirm -> Pack -> AWB/Ship -> Delivered)
 * - Auto-Bunched Customer Directory by Phone (Order Count upfront, Tap -> Ledger Sheet + Address + Regular Items + Call/WA + .csv/.vcf)
 * - In-App Retail Invoice Preview Modal + 4x6 Label + WhatsApp Bill Share
 * - Product-wise & City-wise Sales Analytics with Unique Users, Orders, Revenue & CSV Export
 * - Glassmorphic Swipe-to-Delete / Swipe-to-Clone + Mobile Voice Tasks & Reminders
 */
(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);

  const ICONS = {
    data: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"></rect><rect x="14" y="3" width="7" height="7" rx="1"></rect><rect x="14" y="14" width="7" height="7" rx="1"></rect><rect x="3" y="14" width="7" height="7" rx="1"></rect></svg>',
    products: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"></path><polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline><line x1="12" y1="22.08" x2="12" y2="12"></line></svg>',
    newOrd: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"></circle><polyline points="12 7 12 12 15 14"></polyline></svg>',
    shipped: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M14 17H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h9v12Z"></path><path d="M14 9h4l3 3v4a1 1 0 0 1-1 1h-1"></path><circle cx="7.5" cy="17.5" r="2"></circle><circle cx="16.5" cy="17.5" r="2"></circle></svg>',
    allOrd: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><line x1="8" y1="6" x2="21" y2="6"></line><line x1="8" y1="12" x2="21" y2="12"></line><line x1="8" y1="18" x2="21" y2="18"></line><line x1="3" y1="6" x2="3.01" y2="6"></line><line x1="3" y1="12" x2="3.01" y2="12"></line><line x1="3" y1="18" x2="3.01" y2="18"></line></svg>',
    overview: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="20" x2="18" y2="10"></line><line x1="12" y1="20" x2="12" y2="4"></line><line x1="6" y1="20" x2="6" y2="14"></line></svg>',
    customers: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M22 21v-2a4 4 0 0 0-3-3.87"></path></svg>',
    call: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path></svg>',
    wa: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path></svg>'
  };

  const SUB_TABS = {
    shop: [
      { id: "data", label: "Data", icon: ICONS.data },
      { id: "products", label: "Product", icon: ICONS.products }
    ],
    orders: [
      { id: "new", label: "Active", icon: ICONS.newOrd },
      { id: "shipped", label: "Shipped", icon: ICONS.shipped },
      { id: "all", label: "All", icon: ICONS.allOrd }
    ],
    sales: [
      { id: "overview", label: "Overview", icon: ICONS.overview },
      { id: "customers", label: "Customers", icon: ICONS.customers }
    ]
  };

  const SUB_SHIFT = { shop: "-34px", orders: "0px", sales: "34px" };
  const CURVE_X = { shop: "32%", orders: "50%", sales: "68%" };

  const state = {
    demoMode: false,
    noR2Mode: false,
    mainTab: "shop",
    subTab: { shop: "data", orders: "new", sales: "overview" },
    ordStageFilter: "all",
    salesSubView: "invoices",
    custCityFilter: "all",
    custRadarFilter: "all",
    selectedOrderIds: {},
    expandedOrderIds: {},
    handoverCourier: "DTDC",
    claims: [],
    manifests: [],
    abandoned: [],
    scanStream: null,
    scanRaf: null,
    scanTargetInput: null,
    settingsTab: "checkout",
    prodCatFilter: "all",
    salesRange: "7d",
    salesMode: "all",
    quickProdId: "",
    activeCustPhone: "",
    activeInvoiceId: "",
    taskDraftDate: "",
    taskDraftTime: "",
    products: [],
    orders: [],
    customers: [],
    coupons: [],
    tasks: [],
    settings: {
      brand_name: "Dharatatva",
      whatsapp_phone: "919800000000",
      care_email: "care@dharatatva.in",
      sanctum_hours: "Mon–Sat · 9:30 AM – 6:30 PM",
      cod_enabled: "1",
      show_coupon_on_checkout: "1",
      online_discount: "0",
      cod_fee: "40",
      free_shipping_min: "499",
      shipping_fee: "50",
      loyalty_spend_unit: "100",
      loyalty_pts_per_unit: "1",
      default_transit_days: "4",
      claim_window_hours: "48",
      wa_auto_detail_delay_sec: "18",
      gstin: "URP",
      sender_address: "Dharatatva Apothecary, Bicholi Mardana, Indore, MP - 452016",
      ambient_audio_url: "",
      paper_theme_mode: "auto",
      google_client_id: "",
      whatsapp_auth_number: ""
    },
    kpi: {},
    lowStock: [],
    refillDue: [],
    toastTimer: null,
    undoTimer: null,
    undoFn: null,
    speechRec: null,
    speechBaseText: ""
  };

  function haptic(ms = 12) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch {} }

  function esc(str) {
    return String(str === null || str === undefined ? "" : str)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function normPhone(p) {
    return String(p || "").replace(/\D/g, "").slice(-10);
  }

  function titleCase(s) {
    return String(s || "").trim().replace(/\w\S*/g, (t) => t.charAt(0).toUpperCase() + t.slice(1).toLowerCase());
  }

  function initialsOf(name) {
    const parts = String(name || "DT").trim().split(/\s+/);
    return ((parts[0] ? parts[0][0] : "") + (parts[1] ? parts[1][0] : (parts[0] && parts[0][1] ? parts[0][1] : ""))).toUpperCase() || "DT";
  }

  function resolveAssetSrc(raw) {
    const u = String(raw || "").trim();
    if (!u) return "../assets/logo.svg";
    if (/^(https?:\/\/|\/|data:|blob:|\.\.\/)/i.test(u)) return u;
    return "../" + u.replace(/^\.\//, "");
  }

  function nudgeSheet(panelId) {
    const el = $(panelId);
    if (!el) return;
    haptic(6);
    el.classList.remove("is-nudge");
    void el.offsetWidth;
    el.classList.add("is-nudge");
  }

  function fmtMoney(n) { return "₹" + Number(n || 0).toLocaleString("en-IN"); }
  function fmtSize(b) { return !b ? "0 KB" : b >= 1048576 ? (b / 1048576).toFixed(2) + " MB" : Math.round(b / 1024) + " KB"; }
  function slugify(s) { return String(s || "asset").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 32) || "asset"; }
  function dateIso(offsetDays = 0) {
    const d = new Date(Date.now() + offsetDays * 86400000);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  function fmtTime12(hhmm) {
    if (!hhmm || !hhmm.includes(":")) return "";
    const parts = hhmm.split(":");
    let h = Number.parseInt(parts[0], 10);
    const m = String(parts[1] || "00").padStart(2, "0");
    if (Number.isNaN(h)) return "";
    const ampm = h >= 12 ? "PM" : "AM";
    h = h % 12 || 12;
    return `${h}:${m} ${ampm}`;
  }

  function fmtDateLabel(iso) {
    if (!iso || iso === dateIso(0)) return "Today";
    if (iso === dateIso(1)) return "Tomorrow";
    const d = new Date(iso + "T00:00:00");
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  }

  function showToast(msg) {
    const el = $("adminToast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("is-show");
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => el.classList.remove("is-show"), 2300);
  }

  function showUndoSnackbar(msg, undoCallback) {
    const bar = $("undoSnackbar");
    $("undoText").textContent = msg;
    state.undoFn = undoCallback;
    bar.classList.add("is-show");
    clearTimeout(state.undoTimer);
    state.undoTimer = setTimeout(() => {
      bar.classList.remove("is-show");
      state.undoFn = null;
    }, 10000);
  }

  function triggerLocalDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  async function api(url, opts = {}) {
    const res = await fetch(url, { credentials: "same-origin", ...opts });
    const data = await res.json().catch(() => ({ ok: false, error: `HTTP ${res.status}` }));
    if (res.status === 401 && !url.includes("/api/admin/login")) {
      showLoginGate();
      throw new Error("Session expired.");
    }
    if (!res.ok || !data.ok) {
      const err = new Error(data.error || `Request failed (${res.status})`);
      err.payload = data;
      throw err;
    }
    return data;
  }

  function saveLocal(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
  function loadLocal(k, fb) { try { const r = localStorage.getItem(k); return r ? JSON.parse(r) : fb; } catch { return fb; } }

  async function syncSettingPatch(patchObj) {
    Object.assign(state.settings, patchObj);
    if (state.demoMode) return;
    try {
      await api("/api/admin/coupons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ settings: patchObj })
      });
    } catch {}
  }

  /* ==================== AUTO-BUNCHED CUSTOMER ENGINE (Same Phone -> Single Customer Ledger!) ==================== */
  function buildCustomerBunches() {
    const map = new Map();

    // Seed from server customers first
    (state.customers || []).forEach((c) => {
      const ph = normPhone(c.phone);
      if (!ph) return;
      map.set(ph, {
        phone: ph,
        name: c.name || "Customer",
        city: titleCase(c.last_city || ""),
        pincode: c.last_pincode || "",
        address: c.last_address || "",
        orders: [],
        validSpent: 0,
        serverSpent: Number(c.total_spent) || 0,
        serverCount: Number(c.total_orders) || 0,
        itemCounts: {},
        lastDate: ""
      });
    });

    // Bunch every order by normalized 10-digit phone number
    const sortedOrders = [...state.orders].sort((a, b) => String(b.created_at || "").localeCompare(String(a.created_at || "")));
    sortedOrders.forEach((o) => {
      const ph = normPhone(o.customer_phone);
      if (!ph) return;
      if (!map.has(ph)) {
        map.set(ph, {
          phone: ph,
          name: o.customer_name || "Customer",
          city: titleCase(o.city || ""),
          pincode: o.pincode || "",
          address: o.address_line || "",
          orders: [],
          validSpent: 0,
          serverSpent: 0,
          serverCount: 0,
          itemCounts: {},
          lastDate: ""
        });
      }
      const b = map.get(ph);
      b.orders.push(o);
      if (!b.lastDate && o.created_at) b.lastDate = o.created_at;
      if (!b.name || b.name === "Customer") b.name = o.customer_name || b.name;
      if (!b.address && o.address_line) b.address = o.address_line;
      if (!b.city && o.city) b.city = titleCase(o.city);
      if (!b.pincode && o.pincode) b.pincode = o.pincode;

      if (o.order_status !== "cancelled") {
        b.validSpent += Number(o.total_amount) || 0;
        (o.items || []).forEach((it) => {
          const nm = it.product_name || "Item";
          b.itemCounts[nm] = (b.itemCounts[nm] || 0) + (Number(it.qty) || 1);
        });
      }
    });

    const list = Array.from(map.values()).map((b) => {
      b.orderCount = Math.max(b.orders.length, b.serverCount);
      b.totalSpent = b.orders.length ? b.validSpent : b.serverSpent;
      b.regularItems = Object.entries(b.itemCounts)
        .sort((x, y) => y[1] - x[1])
        .map(([name, qty]) => ({ name, qty }));
      return b;
    });

    list.sort((a, b) => (b.orderCount - a.orderCount) || (b.totalSpent - a.totalSpent));
    return list;
  }

  function getCustomerOrderCountMap() {
    const m = {};
    state.orders.forEach((o) => {
      const ph = normPhone(o.customer_phone);
      if (ph) m[ph] = (m[ph] || 0) + 1;
    });
    return m;
  }

  /* ==================== INSTANT MOBILE VOICE TASKS & AUTO DATE/TIME PARSER ==================== */
  function parseSmartSchedule(rawText) {
    const low = String(rawText || "").toLowerCase();
    let foundDate = null;
    let foundTime = null;

    if (/\b(parso|day after tomorrow)\b/.test(low)) foundDate = dateIso(2);
    else if (/\b(kal|tomorrow)\b/.test(low)) foundDate = dateIso(1);
    else if (/\b(aaj|today)\b/.test(low)) foundDate = dateIso(0);

    const hasEvening = /\b(sham|shaam|evening|raat|night|pm)\b/.test(low);
    const hasAfternoon = /\b(dopahar|afternoon)\b/.test(low);
    const hasMorning = /\b(subah|morning|savere|am)\b/.test(low);

    let m = low.match(/\b(\d{1,2})[:.](\d{2})\s*(am|pm)?\b/);
    if (!m) m = low.match(/\b(\d{1,2})\s*(am|pm)\b/);
    if (!m) m = low.match(/\b(\d{1,2})(?:[:.](\d{2}))?\s*baje\b/);

    if (m) {
      let hh = Number.parseInt(m[1], 10);
      let mm = 0;
      let mer = "";
      if (m.length === 4 && m[2] && /^\d{2}$/.test(m[2])) {
        mm = Number.parseInt(m[2], 10);
        mer = (m[3] || "").toLowerCase();
      } else if (m[2] && /^(am|pm)$/i.test(m[2])) {
        mer = m[2].toLowerCase();
      } else if (m[2] && /^\d{2}$/.test(m[2])) {
        mm = Number.parseInt(m[2], 10);
      }

      if (hh >= 1 && hh <= 23 && mm >= 0 && mm <= 59) {
        if (mer === "pm" && hh < 12) hh += 12;
        else if (mer === "am" && hh === 12) hh = 0;
        else if (!mer) {
          if ((hasEvening || hasAfternoon) && hh < 12) hh += 12;
          else if (hasMorning && hh === 12) hh = 0;
          else if (!hasMorning && hh >= 1 && hh <= 7) hh += 12;
        }
        foundTime = `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
      }
    }
    return { date: foundDate, time: foundTime };
  }

  function updateTaskChipsUI() {
    const hasText = Boolean(($("taskInput").value || "").trim());
    $("taskSaveBtn").classList.toggle("is-ready", hasText);

    const dLbl = fmtDateLabel(state.taskDraftDate || dateIso(0));
    $("taskDateLbl").textContent = dLbl;
    $("taskDateChip").classList.toggle("is-set", Boolean(state.taskDraftDate && state.taskDraftDate !== dateIso(0)));
    $("taskDateInput").value = state.taskDraftDate || dateIso(0);

    const tLbl = state.taskDraftTime ? fmtTime12(state.taskDraftTime) : "Time";
    $("taskTimeLbl").textContent = tLbl;
    $("taskTimeChip").classList.toggle("is-set", Boolean(state.taskDraftTime));
    $("taskTimeInput").value = state.taskDraftTime || "";
  }

  function updateLiveClock() {
    const el = $("taskLiveClock");
    if (!el) return;
    const now = new Date();
    const dayPart = now.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
    const timePart = now.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false });
    el.textContent = `${dayPart} · ${timePart}`;
  }

  function stopTaskVoice() {
    if (state.speechRec) {
      try { state.speechRec.stop(); } catch {}
      state.speechRec = null;
    }
    $("taskVoiceBtn").classList.remove("is-listening");
    $("taskInputBox").classList.remove("is-listening");
    $("taskInput").placeholder = "Write or speak a task (e.g. Call Sharma at 5 PM)...";
  }

  function toggleTaskVoice() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { showToast("Voice typing unsupported — keyboard mic use karein."); return; }
    if (state.speechRec) { haptic(8); stopTaskVoice(); return; }

    haptic(10);
    const rec = new SR();
    rec.lang = "en-IN";
    rec.continuous = false;
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    state.speechRec = rec;
    state.speechBaseText = ($("taskInput").value || "").trim();

    $("taskVoiceBtn").classList.add("is-listening");
    $("taskInputBox").classList.add("is-listening");
    $("taskInput").placeholder = "Listening... bolna shuru karein";

    rec.onresult = (ev) => {
      let spoken = "";
      for (let i = 0; i < ev.results.length; i++) spoken += ev.results[i][0].transcript;
      const combined = state.speechBaseText ? `${state.speechBaseText} ${spoken.trim()}` : spoken.trim();
      $("taskInput").value = combined;
      const parsed = parseSmartSchedule(combined);
      if (parsed.date) state.taskDraftDate = parsed.date;
      if (parsed.time) state.taskDraftTime = parsed.time;
      updateTaskChipsUI();
    };
    rec.onerror = (ev) => {
      stopTaskVoice();
      if (ev && ev.error === "not-allowed") showToast("Browser site settings mein Mic 'Allow' karein.");
    };
    rec.onend = () => stopTaskVoice();
    try { rec.start(); } catch { stopTaskVoice(); }
  }

  function saveTasks() {
    saveLocal("dt_admin_tasks", state.tasks);
    syncSettingPatch({ admin_tasks_json: JSON.stringify(state.tasks.slice(0, 60)) });
  }

  function addTaskFromComposer() {
    if (state.speechRec) stopTaskVoice();
    const txt = ($("taskInput").value || "").trim();
    if (!txt) return;
    haptic(10);
    const parsed = parseSmartSchedule(txt);
    state.tasks.unshift({
      id: Date.now().toString(36),
      text: txt,
      date: state.taskDraftDate || parsed.date || dateIso(0),
      time: state.taskDraftTime || parsed.time || "",
      done: false
    });
    $("taskInput").value = "";
    state.taskDraftDate = "";
    state.taskDraftTime = "";
    updateTaskChipsUI();
    saveTasks();
    renderTasksList();
  }

  function renderTasksList() {
    const openCnt = state.tasks.filter((t) => !t.done).length;
    const badge = $("taskDueBadge");
    badge.hidden = openCnt <= 0;
    badge.textContent = `${openCnt} due`;

    const wrap = $("tasksList");
    if (!state.tasks.length) {
      wrap.innerHTML = '<div class="empty-msg">No pending tasks — type or speak above to add a reminder.</div>';
      return;
    }

    wrap.innerHTML = state.tasks.slice(0, 15).map((tk) => {
      const dStr = tk.date && tk.date !== dateIso(0) ? fmtDateLabel(tk.date) : "";
      const tStr = tk.time ? fmtTime12(tk.time) : "";
      let pillTxt = "";
      if (dStr && tStr) pillTxt = `📅 ${dStr} · ${tStr}`;
      else if (tStr) pillTxt = `🕒 ${tStr}`;
      else if (dStr) pillTxt = `📅 ${dStr}`;

      return `
        <div class="task-row ${tk.done ? "is-done" : ""}" data-tid="${esc(tk.id)}">
          <button type="button" class="task-check-btn" aria-label="Toggle task">✓</button>
          <div class="task-body">
            <span class="task-txt">${esc(tk.text)}</span>
            ${pillTxt ? `<span class="task-due-tag">${esc(pillTxt)}</span>` : ""}
          </div>
          <button type="button" class="task-x-btn" aria-label="Delete task">×</button>
        </div>`;
    }).join("");

    wrap.querySelectorAll(".task-row").forEach((row) => {
      const id = row.getAttribute("data-tid");
      row.querySelector(".task-check-btn").addEventListener("click", () => {
        haptic(8);
        const item = state.tasks.find((x) => x.id === id);
        if (item) item.done = !item.done;
        saveTasks();
        renderTasksList();
      });
      row.querySelector(".task-x-btn").addEventListener("click", () => {
        haptic(14);
        const idx = state.tasks.findIndex((x) => x.id === id);
        if (idx < 0) return;
        const removed = state.tasks.splice(idx, 1)[0];
        saveTasks();
        renderTasksList();
        showUndoSnackbar(`Deleted: '${removed.text.slice(0, 28)}'`, () => {
          state.tasks.splice(idx, 0, removed);
          saveTasks();
          renderTasksList();
        });
      });
    });
  }

  /* ==================== AUTO-WEBP & ZERO-R2 HYBRID MEDIA ENGINE ==================== */
  function convertImageToWebP(file, maxW = 1080, quality = 0.82) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const objUrl = URL.createObjectURL(file);
      img.onload = () => {
        try {
          let w = img.naturalWidth || 800, h = img.naturalHeight || 800;
          if (w > maxW) { h = Math.round(h * (maxW / w)); w = maxW; }
          const c = document.createElement("canvas");
          c.width = w; c.height = h;
          c.getContext("2d").drawImage(img, 0, 0, w, h);
          c.toBlob((blob) => {
            URL.revokeObjectURL(objUrl);
            if (!blob) return reject(new Error("WebP failed"));
            const base = slugify(($("pfName") && $("pfName").value) || file.name.replace(/\.[^.]+$/, ""));
            resolve(new File([blob], `${base}-${Date.now().toString(36).slice(-3)}.webp`, { type: "image/webp" }));
          }, "image/webp", quality);
        } catch (err) { URL.revokeObjectURL(objUrl); reject(err); }
      };
      img.onerror = () => { URL.revokeObjectURL(objUrl); reject(new Error("Image load failed")); };
      img.src = objUrl;
    });
  }

  async function processAndStoreMedia(file, folder, isImage = false) {
    const statusEl = $("uploadStatusTxt");
    let finalFile = file;
    if (isImage) {
      if (statusEl) statusEl.textContent = "Converting -> WebP...";
      try {
        finalFile = await convertImageToWebP(file, 1080, 0.82);
        if (statusEl) statusEl.textContent = `WebP: ${fmtSize(finalFile.size)}`;
      } catch { finalFile = file; }
    }

    const localFolder = folder === "audio" ? "assets/audio" : folder === "reels" ? "assets/videos" : "assets/images";
    const safeExt = (finalFile.name.split(".").pop() || (isImage ? "webp" : "mp3")).toLowerCase();
    const cleanName = `${folder === "audio" ? "voice-" : folder === "reels" ? "reel-" : "prod-"}${slugify(finalFile.name.replace(/\.[^.]+$/, ""))}.${safeExt}`;

    const exportLocally = (reason) => {
      triggerLocalDownload(finalFile, cleanName);
      if (statusEl) statusEl.textContent = `${reason}: ${cleanName}`;
      showToast(`Saved ${cleanName} — drop into ${localFolder}/`);
      return `${localFolder}/${cleanName}`;
    };

    if (state.demoMode || state.noR2Mode) return exportLocally("Zero-R2");

    const fd = new FormData();
    fd.append("file", finalFile);
    fd.append("folder", folder);
    try {
      const res = await api("/api/admin/upload", { method: "POST", body: fd });
      if (statusEl) statusEl.textContent = `R2: ${fmtSize(finalFile.size)}`;
      showToast(`Uploaded (${fmtSize(finalFile.size)})`);
      return res.url;
    } catch (err) {
      if (err.payload && err.payload.r2_missing) {
        state.noR2Mode = true;
        if ($("noR2ModeToggle")) $("noR2ModeToggle").checked = true;
        return exportLocally("R2 Off");
      }
      showToast(err.message);
      return null;
    }
  }

  /* ==================== NAVIGATION & JUMP ROUTER ==================== */
  function showLoginGate() { $("loginGate").hidden = false; $("adminShell").hidden = true; }
  function showAdminShell() {
    $("loginGate").hidden = true;
    $("adminShell").hidden = false;
    $("headerSubLbl").textContent = state.demoMode ? "▸ Preview Mode" : "▸ My Profile";
  }

  function renderSubNav() {
    const subs = SUB_TABS[state.mainTab] || [];
    const curSub = state.subTab[state.mainTab];
    const pill = $("subNavPill");
    pill.style.setProperty("--sub-shift", SUB_SHIFT[state.mainTab] || "0px");
    pill.style.setProperty("--curve-x", CURVE_X[state.mainTab] || "50%");

    const curveSvg = `
      <svg class="sub-curve-svg" viewBox="0 0 44 10" fill="none" aria-hidden="true">
        <path d="M0 0 C12 0, 16 9.5, 22 9.5 C28 9.5, 32 0, 44 0 Z" fill="rgba(255,255,255,0.96)"></path>
      </svg>`;

    pill.innerHTML = subs.map((s) =>
      `<button type="button" class="sub-nav-btn ${s.id === curSub ? "is-active" : ""}" data-sub="${s.id}" aria-label="${esc(s.label)}">
        ${s.icon}<span class="sn-lbl">${esc(s.label)}</span>
      </button>`
    ).join("") + curveSvg;

    pill.querySelectorAll("[data-sub]").forEach((btn) => {
      btn.addEventListener("click", () => {
        haptic(8);
        const sub = btn.getAttribute("data-sub");
        state.subTab[state.mainTab] = sub;
        if (state.mainTab === "orders") {
          state.ordStageFilter = sub === "new" ? "active" : sub === "shipped" ? "dispatched" : "all";
        }
        syncVisibleView();
      });
    });
  }

  function jumpToStage(stage) {
    haptic(8);
    state.mainTab = "orders";
    if (stage === "pending" || stage === "confirmed" || stage === "packed") {
      state.subTab.orders = "new";
      state.ordStageFilter = stage;
    } else if (stage === "dispatched") {
      state.subTab.orders = "shipped";
      state.ordStageFilter = "dispatched";
    } else {
      state.subTab.orders = "all";
      state.ordStageFilter = stage;
    }
    syncVisibleView();
  }

  function handleQuickJump(target) {
    haptic(8);
    if (target === "sales-today") {
      state.mainTab = "sales"; state.subTab.sales = "overview"; state.salesRange = "today"; state.salesSubView = "invoices";
    } else if (target === "sales-30d") {
      state.mainTab = "sales"; state.subTab.sales = "overview"; state.salesRange = "30d"; state.salesSubView = "invoices";
    } else if (target === "sales-upi") {
      state.mainTab = "sales"; state.subTab.sales = "overview"; state.salesMode = "UPI"; state.salesSubView = "invoices";
    } else if (target === "sales-cod") {
      state.mainTab = "sales"; state.subTab.sales = "overview"; state.salesMode = "COD"; state.salesSubView = "invoices";
    } else if (target === "sales-products") {
      state.mainTab = "sales"; state.subTab.sales = "overview"; state.salesRange = "all"; state.salesSubView = "products";
    } else if (target === "sales-cities") {
      state.mainTab = "sales"; state.subTab.sales = "overview"; state.salesRange = "all"; state.salesSubView = "cities";
    } else if (target === "customers") {
      state.mainTab = "sales"; state.subTab.sales = "customers";
    } else if (target === "products-all") {
      state.mainTab = "shop"; state.subTab.shop = "products"; state.prodCatFilter = "all";
    } else if (target === "products-low") {
      state.mainTab = "shop"; state.subTab.shop = "products"; state.prodCatFilter = "low";
    } else if (target === "ord-delivered") {
      jumpToStage("delivered"); return;
    } else if (target === "ord-all") {
      jumpToStage("all"); return;
    }
    syncVisibleView();
  }

  function syncVisibleView() {
    const mt = state.mainTab;
    const st = state.subTab[mt];

    document.querySelectorAll("[data-main-tab]").forEach((b) => {
      b.classList.toggle("is-active", b.getAttribute("data-main-tab") === mt);
    });
    renderSubNav();

    const activeViewId = mt === "orders" ? "view-orders" : `view-${mt}-${st}`;
    document.querySelectorAll(".view-panel").forEach((v) => { v.hidden = v.id !== activeViewId; });

    const hasHero = activeViewId === "view-shop-data" || mt === "sales";
    $("adminShell").classList.toggle("is-flat-hdr", !hasHero);

    $("fabAddProduct").hidden = !(mt === "shop" && st === "products");
    $("adminScrollStage").scrollTop = 0;

    if (mt === "shop" && st === "data") renderShopData();
    else if (mt === "shop" && st === "products") renderProductsGrid();
    else if (mt === "orders") renderOrders();
    else if (mt === "sales" && st === "overview") renderSalesOverview();
    else if (mt === "sales" && st === "customers") renderCustomers();
  }

  async function refreshAllLiveData(showFeedback = false) {
    if (state.demoMode) {
      syncVisibleView();
      if (showFeedback) showToast("Refreshed (Preview)");
      return;
    }
    const rbtn = $("refreshBtn");
    rbtn.classList.add("is-spinning");
    try {
      const [dashRes, prodRes, ordRes, custRes, setRes, clmRes, mnfRes, abnRes] = await Promise.all([
        api("/api/admin/dashboard").catch(() => ({ kpi: {}, lowStock: [], refillDue: [] })),
        api("/api/admin/products").catch(() => ({ products: [] })),
        api("/api/admin/orders?status=all").catch(() => ({ orders: [] })),
        api("/api/admin/customers").catch(() => ({ customers: [] })),
        api("/api/admin/coupons").catch(() => ({ coupons: [], settings: {} })),
        api("/api/admin/claims").catch(() => ({ claims: [] })),
        api("/api/admin/manifests").catch(() => ({ manifests: [] })),
        api("/api/admin/abandoned").catch(() => ({ abandoned: [] }))
      ]);

      state.kpi = dashRes.kpi || {};
      state.lowStock = dashRes.lowStock || [];
      state.refillDue = dashRes.refillDue || [];
      state.products = prodRes.products || [];
      state.orders = ordRes.orders || [];
      state.customers = custRes.customers || [];
      state.coupons = setRes.coupons || [];
      state.claims = clmRes.claims || [];
      state.manifests = mnfRes.manifests || [];
      state.abandoned = abnRes.abandoned || [];
      state.settings = Object.assign({}, state.settings, setRes.settings || {});

      try {
        const rt = JSON.parse(state.settings.admin_tasks_json || "[]");
        if (Array.isArray(rt)) state.tasks = rt;
      } catch {}

      updatePendingCounts();
      syncVisibleView();
      if (showFeedback) showToast("Synced live!");
    } catch (err) {
      showToast(err.message || "Refresh failed");
    } finally {
      rbtn.classList.remove("is-spinning");
    }
  }

  function getProductExpiryInfo(p) {
    const raw = String((p && p.exp_date) || "").trim();
    if (!raw) return { expiringSoon: false, expired: false, daysLeft: 9999 };
    const m = raw.match(/^(\d{4})-(\d{2})(?:-(\d{2}))?$/);
    if (!m) return { expiringSoon: false, expired: false, daysLeft: 9999 };
    const y = Number(m[1]), mo = Number(m[2]), d = m[3] ? Number(m[3]) : 28;
    const expTs = Date.UTC(y, mo - 1, d);
    const daysLeft = Math.floor((expTs - Date.now()) / 86400000);
    return { expiringSoon: daysLeft <= 60, expired: daysLeft < 0, daysLeft };
  }

  function updatePendingCounts() {
    const newCnt = state.orders.filter((o) => o.order_status === "pending").length;
    const packCnt = state.orders.filter((o) => o.order_status === "confirmed").length;
    const shipCnt = state.orders.filter((o) => o.order_status === "packed").length;
    const delayCnt = state.orders.filter((o) => isOrderDelayed(o) || o.ndr_flag).length;
    const claimCnt = (state.claims || []).filter((c) => c.status === "open").length;
    const stockExpCnt = (state.products || []).filter((p) => Number(p.stock_qty) <= 10 || getProductExpiryInfo(p).expiringSoon).length;

    const activeCnt = newCnt + packCnt + shipCnt + claimCnt;
    $("navPendingBadge").hidden = activeCnt <= 0;
    $("navPendingBadge").textContent = String(activeCnt);
    $("hdrPendingNum").textContent = String(activeCnt);
    $("kpiPendingNum").textContent = String(activeCnt);

    // Sync V81 Morning Action Center Strip
    if ($("actNewCnt")) $("actNewCnt").textContent = String(newCnt);
    if ($("actPackCnt")) $("actPackCnt").textContent = String(packCnt);
    if ($("actDelayCnt")) {
      $("actDelayCnt").textContent = String(delayCnt);
      $("actDelayCnt").parentElement.classList.toggle("is-alert", delayCnt > 0);
    }
    if ($("actClaimCnt")) {
      $("actClaimCnt").textContent = String(claimCnt);
      $("actClaimCnt").parentElement.classList.toggle("is-alert", claimCnt > 0);
    }
    if ($("actStockCnt")) {
      $("actStockCnt").textContent = String(stockExpCnt);
      $("actStockCnt").parentElement.classList.toggle("is-warn", stockExpCnt > 0);
    }
  }

  /* ==================== VIEW A: SHOP -> DATA + CLICKABLE ORDER PIPELINE GRID ==================== */
  function renderShopData() {
    updatePendingCounts();
    updateLiveClock();

    const todayStr = dateIso(0);
    const validOrders = state.orders.filter((o) => o.order_status !== "cancelled");
    const todayOrders = validOrders.filter((o) => String(o.created_at || "").slice(0, 10) === todayStr);
    const todayRev = todayOrders.reduce((s, o) => s + (Number(o.total_amount) || 0), 0);

    const cnts = { pending: 0, confirmed: 0, packed: 0, dispatched: 0, delivered: 0, cancelled: 0 };
    state.orders.forEach((o) => {
      if (o.order_status === "out_for_delivery") cnts.dispatched += 1;
      else if (cnts[o.order_status] !== undefined) cnts[o.order_status] += 1;
    });

    const upiTotal = validOrders.filter((o) => o.payment_mode === "UPI").reduce((s, o) => s + (Number(o.total_amount) || 0), 0);
    const codTotal = validOrders.filter((o) => o.payment_mode === "COD").reduce((s, o) => s + (Number(o.total_amount) || 0), 0);
    const sumPay = Math.max(1, upiTotal + codTotal);

    const monthRev = state.kpi.monthRevenue ?? validOrders.reduce((s, o) => s + (Number(o.total_amount) || 0), 0);
    const activeProdCnt = state.products.filter((p) => p.is_active).length;
    const lowStockList = state.products.filter((p) => Number(p.stock_qty) <= 10);
    const bunches = buildCustomerBunches();

    $("kpiTodayRev").textContent = fmtMoney(state.kpi.todayRevenue ?? todayRev);
    $("kpiTodayCnt").textContent = String(state.kpi.todayOrders ?? todayOrders.length);
    $("kpiUpiTotal").textContent = fmtMoney(upiTotal);
    $("kpiCodTotal").textContent = fmtMoney(codTotal);
    $("splitUpiBar").style.width = `${Math.round((upiTotal / sumPay) * 100)}%`;
    $("splitCodBar").style.width = `${Math.round((codTotal / sumPay) * 100)}%`;
    $("kpiMonthRev").textContent = fmtMoney(monthRev);
    $("kpiUsersCnt").textContent = String(bunches.length);
    $("kpiFulfilledCnt").textContent = String(cnts.delivered);
    $("kpiProdCnt").innerHTML = `<span>${activeProdCnt}</span><span class="tri-denom">/ ${state.products.length}</span>`;
    $("kpiLowStockCnt").textContent = String(lowStockList.length);
    $("kpiAllOrdersCnt").textContent = String(validOrders.length);

    // Update 3x2 Order Pipeline Clickable Grid
    const pipeMap = [
      ["pipePending", cnts.pending],
      ["pipeConfirmed", cnts.confirmed],
      ["pipePacked", cnts.packed],
      ["pipeDispatched", cnts.dispatched],
      ["pipeDelivered", cnts.delivered],
      ["pipeCancelled", cnts.cancelled]
    ];
    pipeMap.forEach(([id, val]) => {
      const el = $(id);
      if (!el) return;
      el.textContent = String(val);
      const tile = el.closest(".pipe-tile");
      if (tile) tile.classList.toggle("has-count", val > 0);
    });

    renderTasksList();

    const alertsHtml = [];
    lowStockList.slice(0, 3).forEach((p) => {
      alertsHtml.push(`
        <div class="simple-row">
          <div><strong>Low Stock: ${esc(p.name)}</strong><small>Only ${esc(p.stock_qty)} left</small></div>
          <button type="button" class="btn-soft btn-xs" data-open-qp="${esc(p.id)}">Restock</button>
        </div>`);
    });
    bunches.slice(0, 3).forEach((c) => {
      alertsHtml.push(`
        <div class="simple-row">
          <button type="button" style="text-align:left;flex:1;min-width:0;" data-open-cust="${esc(c.phone)}">
            <strong>${esc(c.name)} (${c.orderCount} ${c.orderCount === 1 ? "order" : "orders"})</strong>
            <small>+91 ${esc(c.phone)} · ${esc(c.city || "India")}</small>
          </button>
          <div class="icon-contact-pair">
            <a href="tel:+91${esc(c.phone)}" class="ico-circle-btn is-call" aria-label="Call">${ICONS.call}</a>
            <button type="button" class="ico-circle-btn is-wa" data-wa-refill="${esc(c.phone)}" data-wa-name="${esc(c.name)}" aria-label="WhatsApp">${ICONS.wa}</button>
          </div>
        </div>`);
    });

    $("dashAlertsCard").hidden = !alertsHtml.length;
    $("kpiRefillCnt").textContent = String(alertsHtml.length);
    const alWrap = $("dashAlertsList");
    alWrap.innerHTML = alertsHtml.join("");
    alWrap.querySelectorAll("[data-open-qp]").forEach((b) => {
      b.addEventListener("click", () => openQuickProdSheet(b.getAttribute("data-open-qp")));
    });
    alWrap.querySelectorAll("[data-open-cust]").forEach((b) => {
      b.addEventListener("click", () => openCustomerDetailSheet(b.getAttribute("data-open-cust")));
    });
    bindWaRefillButtons(alWrap);
  }

  /* ==================== VIEW B: PRODUCT LIST ==================== */
  function renderProductsGrid() {
    const lowCnt = state.products.filter((p) => Number(p.stock_qty) <= 10).length;
    $("prodCountPill").textContent = String(state.products.length);
    $("lowFilterChip").textContent = `● Low (${lowCnt})`;

    $("prodCatFilter").querySelectorAll("[data-pcat]").forEach((b) => {
      b.classList.toggle("is-active", b.getAttribute("data-pcat") === state.prodCatFilter);
    });

    const list = state.products.filter((p) => {
      if (state.prodCatFilter === "low") return Number(p.stock_qty) <= 10 || getProductExpiryInfo(p).expiringSoon;
      if (state.prodCatFilter !== "all" && p.category_id !== state.prodCatFilter) return false;
      return true;
    });

    const wrap = $("productsGrid");
    if (!list.length) {
      wrap.innerHTML = '<div class="empty-msg" style="grid-column:1/-1;">Koi product nahi mila.</div>';
      return;
    }

    wrap.innerHTML = list.map((p) => {
      const low = Number(p.stock_qty) <= 10;
      const exp = getProductExpiryInfo(p);
      const expPill = exp.expired
        ? '<span class="v81-exp-pill is-expired">EXPIRED</span>'
        : (exp.expiringSoon ? `<span class="v81-exp-pill">Exp ${exp.daysLeft}d</span>` : "");
      return `
        <button type="button" class="prod-tile ${p.is_active ? "" : "is-hidden"}" data-tile-pid="${esc(p.id)}">
          <div class="prod-tile-media">
            <img src="${esc(resolveAssetSrc(p.image))}" alt="${esc(p.name)}" loading="lazy" />
            <span class="tile-low-dot ${low ? "is-low" : ""}">${esc(p.stock_qty)}</span>
            ${expPill}
          </div>
          <div class="prod-tile-foot">
            <span class="prod-tile-name">${esc(p.name)}</span>
            <span class="prod-tile-price">${fmtMoney(p.price)}</span>
          </div>
        </button>`;
    }).join("");

    wrap.querySelectorAll("[data-tile-pid]").forEach((tile) => {
      tile.addEventListener("click", () => {
        haptic(8);
        openQuickProdSheet(tile.getAttribute("data-tile-pid"));
      });
    });
  }

  function openQuickProdSheet(pid) {
    const p = state.products.find((x) => x.id === pid);
    if (!p) return;
    state.quickProdId = pid;
    $("qpImg").src = resolveAssetSrc(p.image);
    $("qpName").textContent = p.name;
    $("qpMeta").textContent = `${(p.category_id || "men").toUpperCase()} · ${p.size_label || ""} · Batch ${p.batch_no || "—"}`;
    $("qpPrice").value = p.price;
    $("qpStock").value = p.stock_qty;
    $("qpActive").checked = Boolean(p.is_active);
    $("qpDeleteSlider").value = "0";
    $("qpCloneSlider").value = "0";
    $("quickProdBackdrop").hidden = false;
  }

  function closeQuickProdSheet(withHaptic = false) {
    if (withHaptic) haptic(18);
    $("quickProdBackdrop").hidden = true;
    state.quickProdId = "";
  }

  async function saveQuickProdChanges() {
    const p = state.products.find((x) => x.id === state.quickProdId);
    if (!p) return;
    const price = Math.max(1, Number.parseInt($("qpPrice").value, 10) || p.price);
    const stock_qty = Math.max(0, Number.parseInt($("qpStock").value, 10) || 0);
    const is_active = $("qpActive").checked;

    if (state.demoMode) {
      p.price = price; p.stock_qty = stock_qty; p.is_active = is_active ? 1 : 0;
      closeQuickProdSheet(false); renderProductsGrid(); renderShopData();
      showToast("Updated (Preview)");
      return;
    }
    try {
      await api("/api/admin/products", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: p.id, price, stock_qty, is_active })
      });
      p.price = price; p.stock_qty = stock_qty; p.is_active = is_active ? 1 : 0;
      closeQuickProdSheet(false); renderProductsGrid(); renderShopData();
      showToast("Product updated live!");
    } catch (err) { showToast(err.message); }
  }

  async function deleteProductById(pid) {
    if (!pid) return;
    haptic(22);
    if (state.demoMode) {
      state.products = state.products.filter((x) => x.id !== pid);
      closeQuickProdSheet(false); renderProductsGrid();
      showToast("Deleted (Preview)");
      return;
    }
    try {
      await api(`/api/admin/products?id=${encodeURIComponent(pid)}`, { method: "DELETE" });
      state.products = state.products.filter((x) => x.id !== pid);
      closeQuickProdSheet(false); renderProductsGrid();
      showToast("Product deleted");
    } catch (err) { showToast(err.message); }
  }

  /* ==================== FULL PRODUCT EDITOR ==================== */
  function addVariantRow(v = {}) {
    const row = document.createElement("div");
    row.className = "var-row";
    row.innerHTML = `
      <div class="ln-field"><input type="text" class="ln-input v-label" placeholder="100 ml" value="${esc(v.label || "")}" /><span class="ln-bar"></span></div>
      <div class="ln-field"><input type="number" class="ln-input v-price" placeholder="₹ Price" value="${esc(v.price || "")}" /><span class="ln-bar"></span></div>
      <div class="ln-field"><input type="number" class="ln-input v-mrp" placeholder="₹ MRP" value="${esc(v.mrp || "")}" /><span class="ln-bar"></span></div>
      <div class="ln-field"><input type="number" class="ln-input v-stock" placeholder="Qty" value="${esc(v.stock_qty ?? 40)}" /><span class="ln-bar"></span></div>
      <button type="button" class="task-x-btn">×</button>`;
    row.querySelector("button").addEventListener("click", () => { haptic(12); row.remove(); });
    $("variantsEditorList").appendChild(row);
  }

  function addFaqRow(f = {}) {
    const row = document.createElement("div");
    row.className = "builder-row";
    row.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:5px;">
        <div class="ln-field"><input type="text" class="ln-input f-q" placeholder="Question" value="${esc(f.q || "")}" /><span class="ln-bar"></span></div>
        <div class="ln-field is-textarea"><textarea class="ln-input f-a" rows="2" placeholder="Answer">${esc(f.a || "")}</textarea><span class="ln-bar"></span></div>
      </div>
      <button type="button" class="task-x-btn">×</button>`;
    row.querySelector("button").addEventListener("click", () => { haptic(12); row.remove(); });
    $("faqsEditorList").appendChild(row);
  }

  function addReviewRow(r = {}) {
    const row = document.createElement("div");
    row.className = "builder-row";
    const img0 = Array.isArray(r.images) && r.images[0] ? r.images[0] : (r.image || "");
    row.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:5px;">
        <div class="pair-grid-3">
          <div class="ln-field"><input type="text" class="ln-input r-author" placeholder="Name" value="${esc(r.author || "")}" /><span class="ln-bar"></span></div>
          <div class="ln-field"><input type="text" class="ln-input r-city" placeholder="City" value="${esc(r.city || "Indore")}" /><span class="ln-bar"></span></div>
          <div class="ln-field"><input type="number" class="ln-input r-rating" min="1" max="5" value="${esc(r.rating || 5)}" /><span class="ln-bar"></span></div>
        </div>
        <div class="ln-field is-textarea"><textarea class="ln-input r-text" rows="2" placeholder="Review">${esc(r.text || "")}</textarea><span class="ln-bar"></span></div>
        <div class="ln-field"><input type="text" class="ln-input r-img" placeholder="Optional photo URL" value="${esc(img0)}" /><span class="ln-bar"></span></div>
      </div>
      <button type="button" class="task-x-btn">×</button>`;
    row.querySelector("button").addEventListener("click", () => { haptic(12); row.remove(); });
    $("reviewsEditorList").appendChild(row);
  }

  function updateImgPreview(val) {
    const box = $("pfImgPreview");
    const v = String(val || "").trim();
    box.innerHTML = v ? `<img src="${esc(resolveAssetSrc(v))}" alt="" onerror="this.parentNode.textContent='No preview'" />` : "No photo";
  }

  function openProductModal(prod = null, isClone = false) {
    closeQuickProdSheet(false);
    $("prodModalTitle").textContent = !prod ? "Add Product" : isClone ? "Clone Product" : "Edit Product";
    $("pfId").value = (prod && !isClone) ? (prod.id || "") : "";
    $("pfCat").value = (prod && prod.category_id) || "men";
    $("pfName").value = prod ? (isClone ? `${prod.name} (Copy)` : prod.name) : "";
    $("pfPrice").value = prod ? prod.price : "";
    $("pfMrp").value = prod ? prod.mrp : "";
    $("pfSize").value = (prod && prod.size_label) || "100 ml";
    $("pfStock").value = prod ? (prod.stock_qty ?? 50) : 50;
    $("pfBatch").value = (prod && prod.batch_no) || "DT26-01";
    $("pfMfg").value = (prod && prod.mfg_date) || "2026-12";
    $("pfExp").value = (prod && prod.exp_date) || "2028-05";
    $("pfGst").value = (prod && prod.gst_rate) || 12;
    $("pfHsn").value = (prod && prod.hsn_code) || "30049011";
    $("pfImage").value = (prod && prod.image) || "";
    updateImgPreview($("pfImage").value);
    $("pfGallery").value = (prod && Array.isArray(prod.gallery) ? prod.gallery : []).join("\n");
    $("pfVideo").value = (prod && prod.video_url) || "";
    $("pfAudio").value = (prod && prod.audio_url) || "";
    $("pfAudioPreview").hidden = !$("pfAudio").value;
    if ($("pfAudio").value) $("pfAudioPreview").src = resolveAssetSrc($("pfAudio").value);
    $("pfStory").value = (prod && prod.story) || "";
    $("pfHerbs").value = (prod && Array.isArray(prod.herbs) ? prod.herbs : []).join(", ");
    $("pfActive").checked = prod ? Boolean(prod.is_active) : true;
    $("pfFeatured").checked = prod ? Boolean(prod.featured) : false;

    const det = (prod && prod.details && typeof prod.details === "object") ? prod.details : {};
    $("pfSolWord").value = det.solutionWord || "";
    if ($("pfUsageDays")) $("pfUsageDays").value = (det.usageDays && Number(det.usageDays) >= 5) ? det.usageDays : 30;
    if ($("pfRefillAlertDays")) $("pfRefillAlertDays").value = (det.refillAlertDays && Number(det.refillAlertDays) >= 1) ? det.refillAlertDays : 5;
    if ($("pfShareImage")) $("pfShareImage").value = det.shareImage || "";
    $("pfRitualSteps").value = Array.isArray(det.steps) ? det.steps.map((s) => (typeof s === "string" ? s : s.label)).join(", ") : "";
    $("pfBenefits").value = Array.isArray(det.benefits) ? det.benefits.map((b) => (typeof b === "string" ? b : b.text)).join("\n") : "";
    $("pfRitualTip").value = det.ritualTip || "";
    if ($("pfHeroUsps")) {
      $("pfHeroUsps").value = Array.isArray(det.heroUsps) ? det.heroUsps.join(", ") : "";
    }

    $("variantsEditorList").innerHTML = "";
    (prod && Array.isArray(prod.variants) ? prod.variants : []).forEach(addVariantRow);
    $("faqsEditorList").innerHTML = "";
    (prod && Array.isArray(prod.faqs) ? prod.faqs : []).forEach(addFaqRow);
    $("reviewsEditorList").innerHTML = "";
    (prod && Array.isArray(prod.reviews) ? prod.reviews : []).forEach(addReviewRow);

    $("uploadStatusTxt").textContent = "Auto WebP";
    $("prodModalBackdrop").hidden = false;
  }

  function closeProductModal(withHaptic = false) {
    if (withHaptic) haptic(18);
    $("prodModalBackdrop").hidden = true;
  }

  async function handleSaveProduct(ev) {
    ev.preventDefault();
    const variants = [];
    $("variantsEditorList").querySelectorAll(".var-row").forEach((r) => {
      const label = r.querySelector(".v-label").value.trim();
      const price = Number.parseInt(r.querySelector(".v-price").value, 10);
      const mrp = Number.parseInt(r.querySelector(".v-mrp").value, 10) || price;
      const stock_qty = Number.parseInt(r.querySelector(".v-stock").value, 10) || 0;
      if (label && price > 0) variants.push({ label, price, mrp, stock_qty });
    });

    const faqs = [];
    $("faqsEditorList").querySelectorAll(".builder-row").forEach((r) => {
      const q = r.querySelector(".f-q").value.trim(), a = r.querySelector(".f-a").value.trim();
      if (q && a) faqs.push({ q, a });
    });

    const reviews = [];
    $("reviewsEditorList").querySelectorAll(".builder-row").forEach((r) => {
      const text = r.querySelector(".r-text").value.trim();
      if (!text) return;
      const img = r.querySelector(".r-img").value.trim();
      reviews.push({
        author: r.querySelector(".r-author").value.trim() || "Verified Buyer",
        city: r.querySelector(".r-city").value.trim() || "India",
        rating: Math.min(5, Math.max(1, Number.parseInt(r.querySelector(".r-rating").value, 10) || 5)),
        date: "Dec 2026", text, images: img ? [img] : []
      });
    });

    const details = {};
    if ($("pfSolWord").value.trim()) details.solutionWord = $("pfSolWord").value.trim().toUpperCase();
    const benLines = $("pfBenefits").value.split("\n").map((s) => s.trim()).filter(Boolean);
    if (benLines.length) details.benefits = benLines;
    const stepItems = $("pfRitualSteps").value.split(",").map((s) => s.trim()).filter(Boolean);
    if (stepItems.length) details.steps = stepItems;
    if ($("pfRitualTip").value.trim()) details.ritualTip = $("pfRitualTip").value.trim();
    if ($("pfHeroUsps")) {
      const uspItems = $("pfHeroUsps").value.split(/[,\n]+/).map((s) => s.trim()).filter(Boolean).slice(0, 4);
      if (uspItems.length) details.heroUsps = uspItems;
    }
    const uDays = $("pfUsageDays") ? Number.parseInt($("pfUsageDays").value, 10) : 30;
    if (uDays && uDays >= 5 && uDays <= 365) details.usageDays = uDays;
    const aDays = $("pfRefillAlertDays") ? Number.parseInt($("pfRefillAlertDays").value, 10) : 5;
    if (aDays && aDays >= 1 && aDays <= 60) details.refillAlertDays = aDays;
    if ($("pfShareImage") && $("pfShareImage").value.trim()) details.shareImage = $("pfShareImage").value.trim();

    const payload = {
      id: $("pfId").value.trim() || undefined,
      category_id: $("pfCat").value,
      name: $("pfName").value.trim(),
      price: Number.parseInt($("pfPrice").value, 10),
      mrp: Number.parseInt($("pfMrp").value, 10),
      size_label: $("pfSize").value.trim() || "100 ml",
      stock_qty: Number.parseInt($("pfStock").value, 10) || 0,
      batch_no: $("pfBatch").value.trim() || "DT26-01",
      mfg_date: $("pfMfg").value.trim(),
      exp_date: $("pfExp").value.trim(),
      gst_rate: Number.parseInt($("pfGst").value, 10) || 12,
      hsn_code: $("pfHsn").value.trim() || "30049011",
      image: $("pfImage").value.trim(),
      gallery: $("pfGallery").value.split("\n").map((s) => s.trim()).filter(Boolean),
      video_url: $("pfVideo").value.trim(),
      audio_url: $("pfAudio").value.trim(),
      story: $("pfStory").value.trim(),
      herbs: $("pfHerbs").value.split(",").map((s) => s.trim()).filter(Boolean),
      details, faqs, reviews, variants,
      is_active: $("pfActive").checked,
      featured: $("pfFeatured").checked
    };

    if (state.demoMode) {
      const id = payload.id || `${slugify(payload.name)}-${Date.now().toString(36).slice(-3)}`;
      const rec = { ...payload, id, is_active: payload.is_active ? 1 : 0, featured: payload.featured ? 1 : 0 };
      const idx = state.products.findIndex((x) => x.id === id);
      if (idx >= 0) state.products[idx] = rec; else state.products.unshift(rec);
      closeProductModal(false); renderProductsGrid(); showToast("Product saved (Preview)");
      return;
    }

    try {
      await api("/api/admin/products", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      closeProductModal(false);
      await refreshAllLiveData(false);
      showToast("Product live on storefront!");
    } catch (err) { showToast(err.message); }
  }

  /* ==================== VIEW C: STRICT SEQUENTIAL ORDER FULFILLMENT ==================== */
  function openWaMessage(phone, msg) {
    const p = normPhone(phone);
    window.open(`https://wa.me/91${p}?text=${encodeURIComponent(msg)}`, "_blank", "noopener,noreferrer");
  }

  function buildAdminTrackUrl(courierRaw, awbRaw) {
    const c = String(courierRaw || "").toLowerCase().trim();
    const awb = encodeURIComponent(String(awbRaw || "").trim());
    if (!awb) return "";
    if (c.includes("dtdc")) return `https://www.dtdc.in/tracking/tracking_results.asp?strCnno=${awb}`;
    if (c.includes("delhivery")) return `https://www.delhivery.com/track-v2/package/${awb}`;
    if (c.includes("bluedart") || c.includes("blue dart")) return `https://www.bluedart.com/tracking?trackFor=0&trackNo=${awb}`;
    if (c.includes("xpressbees") || c.includes("xpress")) return `https://www.xpressbees.com/shipment/tracking?awbNo=${awb}`;
    if (c.includes("shiprocket")) return `https://shiprocket.co/tracking/${awb}`;
    if (c.includes("india post") || c.includes("speed post") || c.includes("indiapost")) return "https://www.indiapost.gov.in/_layouts/15/dop.portal.tracking/trackconsignment.aspx";
    if (c.includes("ecom")) return `https://ecomexpress.in/tracking/?awb_field=${awb}`;
    if (c.includes("shadowfax")) return `https://tracker.shadowfax.in/#/track/${awb}`;
    if (c.includes("ekart")) return `https://ekartlogistics.com/shipmenttrack/${awb}`;
    return `https://t.17track.net/en#nums=${awb}`;
  }

  function isOrderDelayed(o) {
    if (!o) return false;
    const st = String(o.order_status || "").toLowerCase();
    if (st !== "dispatched" && st !== "out_for_delivery") return false;
    const today = dateIso(0);
    if (o.expected_delivery_at && String(o.expected_delivery_at).slice(0, 10) < today) return true;
    const disp = o.dispatched_at || o.updated_at || o.created_at || "";
    if (!disp) return false;
    const ts = Date.parse(String(disp).replace(" ", "T") + (String(disp).includes("Z") ? "" : "Z"));
    const maxDays = Math.max(2, Number(state.settings.default_transit_days) || 4);
    return Number.isFinite(ts) && ((Date.now() - ts) / 86400000) > maxDays;
  }

  function buildLockedWaText(stage, o) {
    const nm = String(o.customer_name || "Patron").trim().split(/\s+/)[0] || "Patron";
    const items = (o.items || []).map((i) => `• ${i.product_name}${i.variant_label ? ` (${i.variant_label})` : ""} ×${i.qty || 1}`).join("\n");
    const payLbl = o.payment_mode === "COD" ? "COD" : "UPI Paid";
    const courier = o.courier_name || "Courier Partner";
    const awb = o.awb_number || "";
    const trk = awb ? buildAdminTrackUrl(courier, awb) : "https://drtvv.pages.dev/#account";
    if (stage === "confirmed") {
      return `🌿 *Order Confirmed · #${o.id}*\n\n🙏 *Namasté, ${nm} ji!*\n_Your pure, small-batch ritual is now reserved for you._\n\n🛍️ *Your Selection:*\n${items}\n\n💳 *Total:* *${fmtMoney(o.total_amount)}* · _${payLbl}_\n⏳ *Dispatch:* Freshly packed within *24–48 hrs*\n\n_Thank you for choosing nature._\n*Dharatatva* 🌿`;
    }
    if (stage === "packed") {
      return `📦 *Freshly Packed · #${o.id}*\n\n🙏 *Namasté, ${nm} ji!*\nYour formulations passed our purity check and are *safely sealed* for travel ✨\n\n🚚 *Courier pickup is lined up* — _we'll share your live tracking link the moment it leaves our Indore apothecary._\n\n*Dharatatva* 🌿`;
    }
    if (stage === "dispatched") {
      return `🚚 *On Its Way · #${o.id}*\n\n🙏 *Namasté, ${nm} ji!*\n_Your Dharatatva parcel has left our apothecary and is heading home to you._ 🌿\n\n📦 *Courier:* ${courier}\n🔖 *AWB:* \`${awb || "Updating"}\`\n🔗 *Track Live:* ${trk}\n\n_Need any help with delivery? Just reply right here_ 💚\n*Dharatatva* 🌿`;
    }
    if (stage === "out_for_delivery") {
      return `🛵 *Out for Delivery Today · #${o.id}*\n\n🙏 *Namasté, ${nm} ji!*\n_Your Dharatatva parcel is arriving at your doorstep today._ 🌿\n\n📦 *Courier:* ${courier}\n${awb ? `🔖 *AWB:* \`${awb}\`\n` : ""}🔗 *Track Live:* ${trk}\n\n_Please keep your phone reachable for the delivery partner_ 💚\n*Dharatatva* 🌿`;
    }
    return `🪔 *Delivered · #${o.id}*\n\n🙏 *Namasté, ${nm} ji!*\n_Your parcel has arrived — may it bring calm & purity to your daily ritual._ 🌿\n\n✨ *Prana Points* from this order are now active in your Profile.\n💧 *Freshness Tip:* _Store away from direct moisture & sunlight._\n\n_Need usage tips or support? Just reply here anytime_ 💚\n*Dharatatva* 🌿 _Elements of Earth_`;
  }

  function printBatchPicklist(ordersList) {
    const map = {};
    ordersList.forEach((o) => {
      (o.items || []).forEach((it) => {
        const key = `${it.product_name} (${it.variant_label || "Std"})`;
        map[key] = (map[key] || 0) + (Number(it.qty) || 1);
      });
    });
    const rows = Object.entries(map).sort((a, b) => b[1] - a[1])
      .map(([k, q], idx) => `<tr><td>${idx + 1}</td><td><strong>${esc(k)}</strong></td><td style="text-align:right;font-size:17px;font-weight:800;">×${q}</td></tr>`).join("");
    const w = window.open("", "_blank", "width=520,height=700");
    if (!w) return;
    w.document.write(`<!doctype html><html><head><title>Picklist · ${ordersList.length} Orders</title><style>body{font-family:Arial,sans-serif;padding:18px;color:#111}h2{margin:0 0 4px}small{color:#555}table{width:100%;border-collapse:collapse;margin-top:14px}td,th{border-bottom:1px solid #ccc;padding:9px 6px;text-align:left;font-size:13px}</style></head><body><h2>DHARATATVA · Batch Picklist</h2><small>${ordersList.length} Orders · ${dateIso(0)} · IDs: ${ordersList.map((x) => x.id).join(", ")}</small><table><thead><tr><th>#</th><th>Product &amp; Size</th><th style="text-align:right;">Total Qty</th></tr></thead><tbody>${rows}</tbody></table><script>window.onload=function(){window.print();};</script></body></html>`);
    w.document.close();
  }

  function printBatchLabels(ordersList) {
    const w = window.open("", "_blank", "width=480,height=720");
    if (!w) return;
    const pages = ordersList.map((o) => {
      const items = (o.items || []).map((i) => `${esc(i.product_name)} (${esc(i.variant_label || "")}) ×${esc(i.qty || 1)}`).join("<br>");
      return `<div class="page"><div class="box"><div class="top"><span class="brand">DHARATATVA</span><span class="cod">${esc(o.payment_mode)} ${o.payment_mode === "COD" ? fmtMoney(o.total_amount) : "PREPAID"}</span></div><div class="sec"><strong>SHIP TO:</strong><br><strong style="font-size:16px;">${esc(o.customer_name)}</strong><br>${esc(o.address_line)}<br>${esc(o.city)}, ${esc(o.state || "")}<div class="pin">PIN: ${esc(o.pincode)}</div><strong>Ph: +91 ${esc(o.customer_phone)}</strong></div><div class="sec"><strong>ORDER: ${esc(o.id)}</strong>${o.is_replacement ? " · FREE REPLACEMENT" : ""}${o.awb_number ? `<br>Courier: ${esc(o.courier_name || "")} · AWB: ${esc(o.awb_number)}` : ""}</div><div class="sec"><strong>ITEMS:</strong><br>${items}</div><div style="padding-top:8px;font-size:11px;"><strong>FROM:</strong> ${esc(state.settings.sender_address)}</div></div></div>`;
    }).join("");
    w.document.write(`<!doctype html><html><head><title>Batch Labels (${ordersList.length})</title><style>@page{size:4in 6in;margin:5mm}body{font-family:Arial,sans-serif;color:#111;margin:0}.page{page-break-after:always;padding:6px}.page:last-child{page-break-after:auto}.box{border:2px solid #111;padding:11px}.top{display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #111;padding-bottom:7px}.brand{font-family:Georgia,serif;font-size:19px;font-weight:700;letter-spacing:2px}.cod{font-size:14px;font-weight:800;padding:3px 9px;border:2px solid #111}.sec{padding:8px 0;border-bottom:1px dashed #666;font-size:12.5px;line-height:1.42}.pin{font-size:21px;font-weight:800;letter-spacing:2px;margin-top:4px}</style></head><body>${pages}<script>window.onload=function(){window.print();};</script></body></html>`);
    w.document.close();
  }

  function printBatchInvoices(ordersList) {
    const w = window.open("", "_blank", "width=800,height=920");
    if (!w) return;
    const sheets = ordersList.map((o) => {
      const rows = (o.items || []).map((i, idx) => `<tr><td>${idx + 1}</td><td>${esc(i.product_name)} (${esc(i.variant_label || "")})</td><td>${esc(i.qty || 1)}</td><td style="text-align:right;">${fmtMoney(i.line_total || ((Number(i.unit_price) || 0) * (Number(i.qty) || 1)))}</td></tr>`).join("");
      return `<div class="sheet"><div class="hd"><div><strong style="font-family:Georgia,serif;font-size:20px;letter-spacing:2px;">DHARATATVA</strong><br><small>${esc(state.settings.sender_address)} · GSTIN: ${esc(state.settings.gstin || "URP")}</small></div><div style="text-align:right;"><strong>TAX INVOICE</strong><br>#${esc(o.id)} · ${esc(String(o.created_at || "").slice(0, 10))}</div></div><p style="font-size:13px;"><strong>Bill / Ship To:</strong> ${esc(o.customer_name)} (+91 ${esc(o.customer_phone)})<br>${esc(o.address_line)}, ${esc(o.city)} - ${esc(o.pincode)}</p><table><thead><tr><th>#</th><th>Item</th><th>Qty</th><th style="text-align:right;">Amount</th></tr></thead><tbody>${rows}</tbody></table><div class="tot">Subtotal: ${fmtMoney(o.subtotal ?? o.total_amount)} ${Number(o.discount) > 0 ? ` · Discount: -${fmtMoney(o.discount)}` : ""} · Shipping: ${Number(o.shipping_fee) > 0 ? fmtMoney(o.shipping_fee) : "FREE"}<br><strong style="font-size:16px;">Grand Total (${esc(o.payment_mode)}): ${fmtMoney(o.total_amount)}</strong></div></div>`;
    }).join("");
    w.document.write(`<!doctype html><html><head><title>Batch Invoices (${ordersList.length})</title><style>body{font-family:Arial,sans-serif;color:#111;margin:0}.sheet{page-break-after:always;padding:24px;border-bottom:1px dashed #ccc}.sheet:last-child{page-break-after:auto;border:none}.hd{display:flex;justify-content:space-between;border-bottom:2px solid #111;padding-bottom:10px}table{width:100%;border-collapse:collapse;margin-top:12px}th,td{border-bottom:1px solid #ddd;padding:7px 6px;text-align:left;font-size:12.5px}.tot{text-align:right;margin-top:12px;font-size:13px;line-height:1.6}</style></head><body>${sheets}<script>window.onload=function(){window.print();};</script></body></html>`);
    w.document.close();
  }

  function printManifestSheet(m) {
    const rows = (m.awb_list || []).map((x, idx) => `<tr><td>${idx + 1}</td><td><strong>${esc(x.order_id)}</strong></td><td>${esc(x.customer_name)}</td><td>${esc(x.city)}</td><td><code>${esc(x.awb || "—")}</code></td></tr>`).join("");
    const w = window.open("", "_blank", "width=760,height=820");
    if (!w) return;
    w.document.write(`<!doctype html><html><head><title>Manifest ${esc(m.id)}</title><style>body{font-family:Arial,sans-serif;padding:22px;color:#111}table{width:100%;border-collapse:collapse;margin-top:14px}th,td{border:1px solid #333;padding:7px 8px;font-size:12.5px;text-align:left}.sig{margin-top:34px;display:flex;justify-content:space-between;font-size:13px}</style></head><body><h2>DHARATATVA · Courier Handover Manifest</h2><p><strong>Manifest:</strong> ${esc(m.id)} · <strong>Courier:</strong> ${esc(m.courier_name)} · <strong>Parcels:</strong> ${m.parcel_count} · <strong>Date:</strong> ${esc(String(m.created_at || "").slice(0, 16))}${m.pickup_person ? ` · <strong>Pickup:</strong> ${esc(m.pickup_person)}` : ""}</p><table><thead><tr><th>#</th><th>Order ID</th><th>Customer</th><th>City</th><th>AWB / Tracking</th></tr></thead><tbody>${rows}</tbody></table><div class="sig"><div>Dispatched By: ___________________</div><div>Courier Pickup Sign: ___________________</div></div><script>window.onload=function(){window.print();};</script></body></html>`);
    w.document.close();
  }

  function openManifestsSheet() {
    const body = $("manifestsListBody");
    const sum = $("manifestsSummaryTxt");
    if (!body) return;
    const byCourier = {};
    (state.manifests || []).forEach((m) => {
      byCourier[m.courier_name] = (byCourier[m.courier_name] || 0) + (Number(m.parcel_count) || 0);
    });
    const summaryStr = Object.entries(byCourier).map(([k, v]) => `${k}: ${v} parcels`).join(" · ") || "No handovers logged yet";
    if (sum) sum.textContent = summaryStr;

    if (!state.manifests || !state.manifests.length) {
      body.innerHTML = '<div class="empty-msg">Abhi tak koi courier handover manifest nahi bana hai. To Ship tab se batch handover karein.</div>';
    } else {
      body.innerHTML = state.manifests.map((m, idx) => `
        <div class="v80-mnf-card">
          <div class="card-head">
            <div><strong>${esc(m.courier_name)} · ${m.parcel_count} ${m.parcel_count === 1 ? "Parcel" : "Parcels"}</strong><br><small style="color:var(--ink-muted);">${esc(m.id)} · ${esc(String(m.created_at || "").slice(0, 16))}${m.pickup_person ? ` · Pickup: ${esc(m.pickup_person)}` : ""}</small></div>
            <button type="button" class="btn-soft btn-xs act-print-mnf" data-midx="${idx}">Print</button>
          </div>
          <div style="font-size:11.5px;color:#354438;">${(m.awb_list || []).map((x) => `#${esc(x.order_id)}${x.awb ? ` (<code>${esc(x.awb)}</code>)` : ""}`).join(" · ")}</div>
        </div>
      `).join("");
      body.querySelectorAll(".act-print-mnf").forEach((b) => {
        b.addEventListener("click", () => {
          const m = state.manifests[Number(b.getAttribute("data-midx"))];
          if (m) printManifestSheet(m);
        });
      });
    }
    $("manifestsBackdrop").hidden = false;
  }

  function getWaRemainingMeta(o) {
    if (!o) return { state: "idle", shortTxt: "⚪ No WA", longTxt: "⚪ Waiting for customer WhatsApp tap" };
    const raw = o.wa_window_until || "";
    const iso = raw ? (raw.includes("T") ? raw : raw.replace(" ", "T") + "Z") : "";
    const ts = iso ? Date.parse(iso) : NaN;
    const diffMs = Number.isFinite(ts) ? (ts - Date.now()) : -1;
    if (o.wa_window_active && diffMs > 0) {
      const totalMins = Math.max(1, Math.floor(diffMs / 60000));
      const hrs = Math.floor(totalMins / 60);
      const mins = totalMins % 60;
      const shortTxt = hrs >= 1 ? `🟢 WA ${hrs}h` : `🟢 WA ${mins}m`;
      const longTxt = `🟢 24h Free Session Active · ${hrs}h ${mins}m left`;
      return { state: "live", shortTxt, longTxt };
    }
    if (o.wa_window_ever || (Array.isArray(o.wa_logs) && o.wa_logs.length > 0)) {
      return { state: "exp", shortTxt: "🔴 WA Exp", longTxt: "🔴 24h Free Session Expired" };
    }
    return { state: "idle", shortTxt: "⚪ No WA", longTxt: "⚪ Waiting for customer WhatsApp tap" };
  }

  function fmtWaLogTime(raw) {
    if (!raw) return "";
    const s = String(raw).trim();
    const iso = s.includes("T") ? s : s.replace(" ", "T") + "Z";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return s.slice(11, 16);
    try {
      return d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Kolkata" });
    } catch {
      return s.slice(11, 16);
    }
  }

  function renderOrderWaLogStrip(o) {
    const meta = getWaRemainingMeta(o);
    const logs = Array.isArray(o.wa_logs) ? o.wa_logs : [];
    const byType = {};
    logs.forEach((lg) => {
      const k = String(lg.event_type || "").toLowerCase();
      if (!byType[k] || lg.status === "sent") byType[k] = lg;
    });

    const checklist = [
      { key: "invoice_pdf", lbl: "Invoice PDF" },
      { key: "order_details", lbl: "Details" },
      { key: "confirmed", lbl: "Confirmed" },
      { key: "packed", lbl: "Packed" },
      { key: "dispatched", lbl: "Shipped" },
      { key: "delivered", lbl: "Delivered" }
    ];

    const pillsHtml = checklist.map((item) => {
      const rec = byType[item.key];
      if (rec && rec.status === "sent") {
        const tm = fmtWaLogTime(rec.created_at);
        const modeTag = (item.key === "invoice_pdf" && rec.detail === "text_fallback") ? " txt" : "";
        return `<span class="v107-wa-pill is-sent">✓ ${item.lbl}${modeTag}${tm ? ` (${tm})` : ""}</span>`;
      }
      if (rec && rec.status === "failed") {
        return `<span class="v107-wa-pill is-fail">✕ ${item.lbl}</span>`;
      }
      return `<span class="v107-wa-pill">○ ${item.lbl}</span>`;
    }).join("");

    const resendLabel = meta.state === "live" ? "↻ Resend Invoice" : "Send on WA";
    return `
      <div class="v107-wa-log-box">
        <div class="v107-wa-log-head">
          <span class="v107-wa-status-txt is-${meta.state}">${meta.longTxt}</span>
          <button type="button" class="v107-resend-btn act-resend-wa-inv">${resendLabel}</button>
        </div>
        <div class="v107-wa-pills">${pillsHtml}</div>
      </div>`;
  }

  function fmtShortOrdDate(raw) {
    if (!raw) return "";
    const s = String(raw).trim();
    const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return s.slice(0, 6);
    const mos = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
    const mo = mos[Math.max(0, Math.min(11, Number(m[2]) - 1))] || m[2];
    return `${Number(m[3])} ${mo}`;
  }

  function renderOrderDotTimeline(o) {
    if (o.order_status === "cancelled") {
      return `<div class="v101-mono" style="font-size:10.5px;font-weight:700;color:#A1271C;padding-top:6px;">✕ ORDER CANCELLED · ${esc(fmtShortOrdDate(o.created_at))}</div>`;
    }
    const steps = [
      { k: "pending", lbl: "New", dt: o.created_at },
      { k: "confirmed", lbl: "Conf", dt: o.confirmed_at },
      { k: "packed", lbl: "Pack", dt: o.batch_printed_at || o.packed_at },
      { k: "dispatched", lbl: "Ship", dt: o.dispatched_at },
      { k: "out_for_delivery", lbl: "OFD", dt: "" },
      { k: "delivered", lbl: "Done", dt: o.delivered_at }
    ];
    const curIdx = steps.findIndex((s) => s.k === o.order_status);
    return `<div class="v101-dot-timeline">${steps.map((s, idx) => {
      const done = curIdx > idx;
      const now = curIdx === idx;
      const cls = done ? "is-done" : now ? "is-now" : "";
      const dateTxt = (done || now) ? fmtShortOrdDate(s.dt) : "";
      const conn = idx < steps.length - 1 ? `<span class="v101-tl-conn ${curIdx > idx ? "is-done" : ""}"></span>` : "";
      return `<div class="v101-tl-node ${cls}"><span class="v101-tl-dot"></span><span class="v101-tl-lbl">${s.lbl}</span><span class="v101-tl-date">${esc(dateTxt)}</span></div>${conn}`;
    }).join("")}</div>`;
  }

  function renderOrderStageBody(o) {
    const st = o.order_status;
    const delayed = isOrderDelayed(o);
    const trkUrl = o.awb_number ? buildAdminTrackUrl(o.courier_name, o.awb_number) : "";

    if (st === "pending") {
      return `
        <div class="v101-act-bar">
          <button type="button" class="btn-dark act-next" data-next="confirmed">✓ Confirm</button>
          ${o.payment_mode === "COD" ? '<button type="button" class="btn-soft act-cod-upi">Offer UPI</button>' : ""}
          <button type="button" class="btn-soft act-invoice">Invoice</button>
          <button type="button" class="v101-cancel-btn act-cancel-tap">Cancel</button>
        </div>`;
    }

    if (st === "confirmed") {
      return `
        <div class="v101-act-bar">
          <button type="button" class="btn-dark act-next" data-next="packed">📦 Mark Packed</button>
          <button type="button" class="btn-soft act-label">4×6 Label</button>
          <button type="button" class="btn-soft act-invoice">Invoice</button>
          <button type="button" class="btn-wa act-wa-confirm">WA</button>
          <button type="button" class="v101-cancel-btn act-cancel-tap">Cancel</button>
        </div>`;
    }

    if (st === "packed") {
      return `
        <div class="pair-grid" style="margin-top:2px;">
          <div class="ln-field"><input type="text" class="ln-input ord-courier" list="courierDatalist" placeholder="Courier (DTDC / Delhivery)" value="${esc(o.courier_name || state.handoverCourier || "")}" /><span class="ln-bar"></span></div>
          <div class="v81-awb-row"><div class="ln-field"><input type="text" class="ln-input ord-awb" placeholder="AWB / Tracking No." value="${esc(o.awb_number || "")}" /><span class="ln-bar"></span></div><button type="button" class="v81-scan-btn act-scan-awb" title="Scan barcode">📷</button></div>
        </div>
        <div class="v101-act-bar">
          <button type="button" class="btn-dark act-ship-now">🚚 Save &amp; Ship</button>
          <button type="button" class="btn-soft act-label">4×6 Label</button>
          <button type="button" class="btn-soft act-invoice">Invoice</button>
          <button type="button" class="v101-cancel-btn act-cancel-tap">Cancel</button>
        </div>`;
    }

    if (st === "dispatched") {
      return `
        <div class="ord-awb-saved">
          <span class="v101-mono" style="font-size:11px;">🚚 <strong>${esc(o.courier_name || "Courier")}</strong> · AWB: <strong>${esc(o.awb_number || "Pending")}</strong>${delayed ? ' · <b style="color:#A61E16;">OVERDUE</b>' : ""}</span>
          <div style="display:flex;gap:5px;">
            ${trkUrl ? `<a href="${esc(trkUrl)}" target="_blank" rel="noopener" class="btn-soft btn-xs" style="text-decoration:none;">Live ↗</a>` : ""}
            <button type="button" class="btn-soft btn-xs act-toggle-awb">Edit</button>
          </div>
        </div>
        <div class="pair-grid awb-edit-drawer" hidden>
          <div class="ln-field"><input type="text" class="ln-input ord-courier" list="courierDatalist" placeholder="Courier" value="${esc(o.courier_name || "")}" /><span class="ln-bar"></span></div>
          <div class="v81-awb-row"><div class="ln-field"><input type="text" class="ln-input ord-awb" placeholder="AWB No." value="${esc(o.awb_number || "")}" /><span class="ln-bar"></span></div><button type="button" class="v81-scan-btn act-scan-awb" title="Scan barcode">📷</button></div>
          <button type="button" class="btn-soft btn-xs act-save-awb" style="grid-column:1/-1;">Save Updated AWB</button>
        </div>
        <div class="v101-act-bar">
          <button type="button" class="btn-dark act-next" data-next="delivered">✅ Delivered</button>
          <button type="button" class="btn-soft act-next" data-next="out_for_delivery">OFD</button>
          <button type="button" class="btn-soft act-toggle-ndr" style="${o.ndr_flag ? 'background:#FCE4E2;color:#981B14;' : ''}">${o.ndr_flag ? "⚠ NDR" : "NDR"}</button>
          <button type="button" class="btn-wa act-wa-dispatch">WA</button>
        </div>`;
    }

    if (st === "out_for_delivery") {
      return `
        <div class="ord-awb-saved">
          <span class="v101-mono" style="font-size:11px;">🛵 ${esc(o.courier_name || "Courier")} · AWB: <strong>${esc(o.awb_number || "—")}</strong></span>
          ${trkUrl ? `<a href="${esc(trkUrl)}" target="_blank" rel="noopener" class="btn-soft btn-xs" style="text-decoration:none;">Live ↗</a>` : ""}
        </div>
        <div class="v101-act-bar">
          <button type="button" class="btn-dark act-next" data-next="delivered">✅ Mark Delivered</button>
          <button type="button" class="btn-soft act-toggle-ndr" style="${o.ndr_flag ? 'background:#FCE4E2;color:#981B14;' : ''}">${o.ndr_flag ? "⚠ NDR" : "NDR"}</button>
          <button type="button" class="btn-wa act-wa-ofd">WA OFD</button>
        </div>`;
    }

    if (st === "delivered") {
      return `
        <div class="v101-act-bar">
          <button type="button" class="btn-soft act-invoice">Invoice</button>
          <button type="button" class="btn-wa act-wa-feedback">WA Delivered / Refill</button>
        </div>`;
    }

    return `<div class="v101-act-bar"><button type="button" class="btn-soft act-invoice">Invoice</button></div>`;
  }

  function stopAwbScanner() {
    if (state.scanRaf) { cancelAnimationFrame(state.scanRaf); state.scanRaf = null; }
    if (state.scanStream) {
      try { state.scanStream.getTracks().forEach((t) => t.stop()); } catch {}
      state.scanStream = null;
    }
    state.scanTargetInput = null;
    if ($("awbScanVideo")) $("awbScanVideo").srcObject = null;
    if ($("awbScanBackdrop")) $("awbScanBackdrop").hidden = true;
  }

  async function openAwbScannerForInput(targetInput) {
    if (!targetInput) return;
    if (!("BarcodeDetector" in window)) {
      showToast("Camera barcode scan Android Chrome par supported hai — AWB manually type karein.");
      targetInput.focus();
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showToast("Camera access available nahi hai.");
      return;
    }
    state.scanTargetInput = targetInput;
    if ($("awbScanStatus")) $("awbScanStatus").textContent = "Point camera steadily at AWB barcode...";
    $("awbScanBackdrop").hidden = false;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
      state.scanStream = stream;
      const vid = $("awbScanVideo");
      vid.srcObject = stream;
      await vid.play();

      const detector = new window.BarcodeDetector({ formats: ["code_128", "code_39", "ean_13", "qr_code", "codabar", "itf"] });
      const tick = async () => {
        if (!state.scanStream) return;
        try {
          if (vid.readyState >= 2) {
            const codes = await detector.detect(vid);
            if (codes && codes.length && codes[0].rawValue) {
              const val = String(codes[0].rawValue).trim();
              if (val.length >= 5) {
                haptic(25);
                if (state.scanTargetInput) {
                  state.scanTargetInput.value = val;
                  state.scanTargetInput.dispatchEvent(new Event("input", { bubbles: true }));
                }
                stopAwbScanner();
                showToast(`Scanned AWB: ${val}`);
                return;
              }
            }
          }
        } catch {}
        state.scanRaf = requestAnimationFrame(tick);
      };
      state.scanRaf = requestAnimationFrame(tick);
    } catch (err) {
      stopAwbScanner();
      showToast("Camera permission denied or unavailable.");
    }
  }

  function renderAbandonedQueue() {
    const wrap = $("ordAbandonedList");
    if (!wrap) return;
    const list = state.abandoned || [];
    if (!list.length) {
      wrap.innerHTML = '<div class="empty-msg">Abhi koi incomplete / abandoned checkout nahi hai.</div>';
      return;
    }
    wrap.innerHTML = list.map((ab) => {
      const itemTxt = (ab.items || []).map((i) => `• ${esc(i.name)}${i.size ? ` (${esc(i.size)})` : ""} ×${esc(i.qty || 1)}`).join("<br>");
      return `
        <div class="v80-claim-card" data-abph="${esc(ab.phone)}">
          <div class="card-head">
            <div>
              <strong>${esc(ab.name || "Guest")} · +91 ${esc(ab.phone)}</strong><br>
              <small style="color:var(--ink-muted);">${esc([ab.city, ab.pincode].filter(Boolean).join(" - ") || "India")} · ${esc(String(ab.updated_at || "").slice(0, 16))}</small>
            </div>
            <strong style="color:#164C2E;">${fmtMoney(ab.total_amount)}</strong>
          </div>
          <div style="font-size:12px;color:#273429;line-height:1.45;">${itemTxt}</div>
          <div class="ord-seq-primary-row">
            <button type="button" class="btn-dark btn-xs act-ab-wa" style="flex:1;">💚 Recover on WhatsApp</button>
            <a href="tel:+91${esc(ab.phone)}" class="btn-soft btn-xs" style="text-decoration:none;">Call</a>
            <button type="button" class="btn-ghost btn-xs act-ab-dismiss">Dismiss</button>
          </div>
        </div>`;
    }).join("");

    wrap.querySelectorAll(".v80-claim-card").forEach((card) => {
      const ph = card.getAttribute("data-abph");
      const ab = list.find((x) => x.phone === ph);
      if (!ab) return;
      const waBtn = card.querySelector(".act-ab-wa");
      if (waBtn) waBtn.addEventListener("click", () => {
        const fn = String(ab.name || "Patron").split(/\s+/)[0] || "Patron";
        const firstProd = (ab.items && ab.items[0] && ab.items[0].name) || "your Dharatatva ritual";
        openWaMessage(ab.phone, `🙏 *Namasté, ${fn} ji!*\n\nWe noticed you left *${firstProd}* in your Dharatatva bag 🌿\n_Did you face any issue at checkout, or need help choosing? Just reply here — happy to assist!_ 💚\n\n👉 ${window.location.origin}`);
      });
      const disBtn = card.querySelector(".act-ab-dismiss");
      if (disBtn) disBtn.addEventListener("click", async () => {
        haptic(8);
        try {
          await api(`/api/admin/abandoned?phone=${encodeURIComponent(ph)}`, { method: "DELETE" });
          state.abandoned = (state.abandoned || []).filter((x) => x.phone !== ph);
          renderOrders();
          showToast("Dismissed");
        } catch (err) { showToast(err.message); }
      });
    });
  }

  function renderClaimsQueue() {
    const wrap = $("ordClaimsList");
    if (!wrap) return;
    const list = state.claims || [];
    if (!list.length) {
      wrap.innerHTML = '<div class="empty-msg">Koi damage / leakage claim nahi hai. Delivered orders ke claims yahan dikhenge.</div>';
      return;
    }
    wrap.innerHTML = list.map((c) => {
      const photosHtml = (c.photos || []).map((src) => `<img src="${esc(src)}" alt="Claim photo" onclick="window.open(this.src,'_blank')" />`).join("");
      const isOpen = c.status === "open";
      const badge = isOpen
        ? '<span class="v80-badge is-overdue">OPEN CLAIM</span>'
        : `<span class="v80-badge is-wa">${esc(String(c.resolution || c.status).toUpperCase())}${c.replacement_order_id ? " · #" + esc(c.replacement_order_id) : ""}</span>`;
      return `
        <div class="v80-claim-card" data-cid="${esc(c.id)}">
          <div class="card-head">
            <div>
              <strong>#${esc(c.order_id)} · ${esc(c.reason)}</strong><br>
              <small style="color:var(--ink-muted);">${esc(c.customer_name)} (+91 ${esc(c.customer_phone)}) · ${esc(String(c.created_at || "").slice(0, 16))}</small>
            </div>
            ${badge}
          </div>
          <div class="v80-claim-meta">
            <span>🚚 Courier: <strong>${esc(c.courier_name || "N/A")}</strong></span>
            <span>🧪 Batch: <strong>${esc(c.batch_nos || "N/A")}</strong></span>
          </div>
          ${c.note ? `<div style="font-size:12px;color:#273429;background:rgba(45,64,48,0.06);padding:7px 9px;border-radius:10px;">"${esc(c.note)}"</div>` : ""}
          ${photosHtml ? `<div class="v80-claim-photos">${photosHtml}</div>` : ""}
          ${isOpen ? `
            <div class="ln-field"><input type="text" class="ln-input claim-ref-input" placeholder="UPI Refund Ref or Admin Note (optional)" /><span class="ln-bar"></span></div>
            <div class="ord-seq-primary-row">
              <button type="button" class="btn-dark btn-xs act-claim-res" data-res="replacement" style="flex:1;">📦 Free Replacement (₹0)</button>
              <button type="button" class="btn-soft btn-xs act-claim-res" data-res="refund">💸 Mark Refunded</button>
              <button type="button" class="btn-ghost btn-xs act-claim-res" data-res="closed">Close</button>
            </div>
          ` : (c.refund_ref || c.admin_note ? `<small style="color:var(--ink-muted);">Note: ${esc([c.refund_ref ? "Ref: " + c.refund_ref : "", c.admin_note].filter(Boolean).join(" · "))}</small>` : "")}
        </div>`;
    }).join("");

    wrap.querySelectorAll(".v80-claim-card").forEach((card) => {
      const cid = card.getAttribute("data-cid");
      card.querySelectorAll(".act-claim-res").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const resType = btn.getAttribute("data-res");
          const inp = card.querySelector(".claim-ref-input");
          const txt = inp ? inp.value.trim() : "";
          btn.disabled = true;
          haptic(12);
          try {
            const out = await api("/api/admin/claims", {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                id: cid,
                resolution: resType,
                refund_ref: resType === "refund" ? txt : "",
                admin_note: resType !== "refund" ? txt : ""
              })
            });
            showToast(resType === "replacement" && out.replacement_order_id ? `Replacement #${out.replacement_order_id} created in To Pack!` : `Claim marked ${resType}!`);
            await refreshAllLiveData(false);
          } catch (err) {
            showToast(err.message || "Failed to update claim");
            btn.disabled = false;
          }
        });
      });
    });
  }

  function renderOrderBatchBar(visibleList, sf) {
    const bar = $("ordBatchBar");
    if (!bar) return;
    if ((sf !== "confirmed" && sf !== "packed") || !visibleList.length) {
      bar.hidden = true;
      bar.innerHTML = "";
      return;
    }

    const selIds = visibleList.filter((o) => state.selectedOrderIds[o.id]).map((o) => o.id);
    const allChecked = visibleList.length > 0 && selIds.length === visibleList.length;

    if (sf === "confirmed") {
      bar.hidden = false;
      bar.innerHTML = `
        <div class="v80-batch-row">
          <label class="v80-chk-lbl"><input type="checkbox" id="batchSelectAllChk" ${allChecked ? "checked" : ""} /> <span>Select All (${selIds.length}/${visibleList.length})</span></label>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button type="button" id="batchPicklistBtn" class="btn-soft btn-xs">📋 Picklist</button>
            <button type="button" id="batchInvBtn" class="btn-soft btn-xs">Invoices</button>
            <button type="button" id="batchFreezePrintBtn" class="btn-dark btn-xs">🖨 Freeze &amp; Print Labels</button>
          </div>
        </div>`;

      $("batchSelectAllChk").addEventListener("change", (e) => {
        visibleList.forEach((o) => { state.selectedOrderIds[o.id] = e.target.checked; });
        renderOrders();
      });
      const getPicked = () => {
        const chosen = visibleList.filter((o) => state.selectedOrderIds[o.id]);
        return chosen.length ? chosen : visibleList;
      };
      $("batchPicklistBtn").addEventListener("click", () => printBatchPicklist(getPicked()));
      $("batchInvBtn").addEventListener("click", () => printBatchInvoices(getPicked()));
      $("batchFreezePrintBtn").addEventListener("click", async () => {
        const chosen = getPicked();
        if (!chosen.length) return;
        printBatchLabels(chosen);
        haptic(14);
        if (state.demoMode) {
          chosen.forEach((o) => { o.order_status = "packed"; delete state.selectedOrderIds[o.id]; });
          updatePendingCounts(); renderOrders();
          showToast(`${chosen.length} orders frozen & packed!`);
          return;
        }
        try {
          const r = await api("/api/admin/orders", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "bulk_pack", order_ids: chosen.map((x) => x.id) })
          });
          chosen.forEach((o) => { o.order_status = "packed"; o.batch_printed_at = dateIso(0); delete state.selectedOrderIds[o.id]; });
          updatePendingCounts(); renderOrders();
          showToast(`${r.updated || chosen.length} Frozen & Packed · ${r.wa_sent || 0} WA · ${r.email_sent || 0} Email`);
        } catch (err) { showToast(err.message); }
      });
      return;
    }

    if (sf === "packed") {
      const couriers = ["DTDC", "Delhivery", "BlueDart", "Xpressbees", "India Post"];
      bar.hidden = false;
      bar.innerHTML = `
        <div class="v80-batch-row">
          <label class="v80-chk-lbl"><input type="checkbox" id="batchSelectAllChk" ${allChecked ? "checked" : ""} /> <span>Handover (${selIds.length}/${visibleList.length})</span></label>
          <button type="button" id="batchHandoverBtn" class="btn-dark btn-xs">🚚 Handover to ${esc(state.handoverCourier)}</button>
        </div>
        <div class="v80-courier-chips" id="batchCourierChips">
          ${couriers.map((c) => `<button type="button" class="v80-courier-chip ${state.handoverCourier === c ? "is-active" : ""}" data-hc="${esc(c)}">${esc(c)}</button>`).join("")}
        </div>
        <div class="pair-grid">
          <div class="ln-field"><input type="text" id="batchPickupPerson" class="ln-input" placeholder="Pickup boy name (optional)" /><span class="ln-bar"></span></div>
          <div class="ln-field"><input type="number" id="batchTransitDays" class="ln-input" min="1" max="20" value="${esc(state.settings.default_transit_days || 4)}" placeholder="Transit days" /><span class="ln-bar"></span></div>
        </div>`;

      $("batchSelectAllChk").addEventListener("change", (e) => {
        visibleList.forEach((o) => { state.selectedOrderIds[o.id] = e.target.checked; });
        renderOrders();
      });
      $("batchCourierChips").querySelectorAll("[data-hc]").forEach((cb) => {
        cb.addEventListener("click", () => {
          haptic(6);
          state.handoverCourier = cb.getAttribute("data-hc");
          renderOrders();
        });
      });
      $("batchHandoverBtn").addEventListener("click", async () => {
        const chosen = visibleList.filter((o) => state.selectedOrderIds[o.id]);
        if (!chosen.length) { showToast("Tick at least 1 packed parcel to hand over!"); return; }
        const entries = chosen.map((o) => {
          const cardEl = $("ordersList").querySelector(`.order-card[data-oid="${o.id}"]`);
          const awbEl = cardEl && cardEl.querySelector(".ord-awb");
          return { id: o.id, awb_number: awbEl ? awbEl.value.trim() : (o.awb_number || "") };
        });
        const pickupPerson = ($("batchPickupPerson") && $("batchPickupPerson").value.trim()) || "";
        const transitDays = Number(($("batchTransitDays") && $("batchTransitDays").value) || state.settings.default_transit_days || 4);
        haptic(14);
        try {
          const r = await api("/api/admin/orders", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "bulk_handover", courier_name: state.handoverCourier, pickup_person: pickupPerson, transit_days: transitDays, orders: entries })
          });
          chosen.forEach((o) => delete state.selectedOrderIds[o.id]);
          showToast(`Manifest ${r.manifest_id}: ${r.shipped_count} shipped (${state.handoverCourier}) · ${r.wa_sent || 0} WA`);
          await refreshAllLiveData(false);
        } catch (err) { showToast(err.message); }
      });
    }
  }

  function renderOrders() {
    const sub = state.subTab.orders;
    const sf = state.ordStageFilter;
    const q = ($("ordSearchInput").value || "").trim().toLowerCase();

    const openClaimsCnt = (state.claims || []).filter((c) => c.status === "open").length;
    const abnCnt = (state.abandoned || []).length;
    const stageCounts = {
      all: state.orders.length, pending: 0, confirmed: 0, packed: 0,
      dispatched: 0, out_for_delivery: 0, delayed: 0, delivered: 0,
      claims: openClaimsCnt, abandoned: abnCnt, cancelled: 0
    };
    state.orders.forEach((o) => {
      if (stageCounts[o.order_status] !== undefined) stageCounts[o.order_status] += 1;
      if (isOrderDelayed(o)) stageCounts.delayed += 1;
    });

    const labels = {
      all: "All", pending: "New", confirmed: "To Pack", packed: "To Ship",
      dispatched: "In Transit", out_for_delivery: "OFD", delayed: "Delayed",
      delivered: "Delivered", claims: "Claims", abandoned: "Incomplete", cancelled: "Cancelled"
    };
    $("ordStageChips").querySelectorAll("[data-ostage]").forEach((b) => {
      const k = b.getAttribute("data-ostage");
      b.textContent = `${labels[k]} (${stageCounts[k] || 0})`;
      const isAct = (sf === "active" && k === "all" && sub === "new") ? false : (sf === k);
      b.classList.toggle("is-active", isAct);
    });

    // Claims Mode
    if (sf === "claims") {
      if ($("ordBatchBar")) $("ordBatchBar").hidden = true;
      if ($("ordersList")) $("ordersList").hidden = true;
      if ($("ordAbandonedList")) $("ordAbandonedList").hidden = true;
      if ($("ordClaimsList")) { $("ordClaimsList").hidden = false; renderClaimsQueue(); }
      return;
    }
    // Incomplete / Abandoned Checkouts Mode
    if (sf === "abandoned") {
      if ($("ordBatchBar")) $("ordBatchBar").hidden = true;
      if ($("ordersList")) $("ordersList").hidden = true;
      if ($("ordClaimsList")) $("ordClaimsList").hidden = true;
      if ($("ordAbandonedList")) { $("ordAbandonedList").hidden = false; renderAbandonedQueue(); }
      return;
    }
    if ($("ordClaimsList")) $("ordClaimsList").hidden = true;
    if ($("ordAbandonedList")) $("ordAbandonedList").hidden = true;
    if ($("ordersList")) $("ordersList").hidden = false;

    const list = state.orders.filter((o) => {
      if (sf === "active") {
        if (!(o.order_status === "pending" || o.order_status === "confirmed" || o.order_status === "packed")) return false;
      } else if (sf === "delayed") {
        if (!isOrderDelayed(o)) return false;
      } else if (sf !== "all") {
        if (o.order_status !== sf) return false;
      }
      if (q) {
        const itemsTxt = (o.items || []).map((i) => i.product_name).join(" ");
        const hay = `${o.id} ${o.customer_name} ${o.customer_phone} ${o.city} ${o.pincode} ${o.address_line} ${o.courier_name || ""} ${o.awb_number || ""} ${itemsTxt}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    renderOrderBatchBar(list, sf);

    const wrap = $("ordersList");
    if (!list.length) {
      wrap.innerHTML = `<div class="empty-msg">Is stage mein abhi koi order nahi hai.</div>`;
      return;
    }

    const countMap = getCustomerOrderCountMap();
    const showCheck = (sf === "confirmed" || sf === "packed");

    wrap.innerHTML = list.map((o) => {
      const ph = normPhone(o.customer_phone);
      const custCnt = countMap[ph] || 1;
      const isExp = Boolean(state.expandedOrderIds[o.id]);
      const itemCnt = (o.items || []).reduce((s, it) => s + (Number(it.qty) || 1), 0);
      const itemsHtml = (o.items || []).map((it) =>
        `• ${esc(it.product_name)} (${esc(it.variant_label || "")}) ×${esc(it.qty || 1)} — <strong class="v101-mono">${fmtMoney(it.line_total)}</strong>`
      ).join("<br>");

      const alertTag = isOrderDelayed(o)
        ? '<span class="v101-mini-tag is-danger">LATE</span>'
        : o.ndr_flag ? '<span class="v101-mini-tag is-danger">NDR</span>'
        : o.is_replacement ? '<span class="v101-mini-tag">REPL</span>' : "";

      const shortDate = fmtShortOrdDate(o.created_at);
      const shortTime = String(o.created_at || "").slice(11, 16);

      return `
        <article class="order-card is-v101-compact ${isExp ? "is-expanded" : ""}" data-oid="${esc(o.id)}">
          <div class="v101-ord-summary act-toggle-ord" role="button" tabindex="0" aria-expanded="${isExp ? "true" : "false"}">
            <div class="v101-ord-left">
              ${showCheck ? `<input type="checkbox" class="ord-batch-chk" data-chk-oid="${esc(o.id)}" ${state.selectedOrderIds[o.id] ? "checked" : ""} />` : ""}
              <span class="v101-st-dot is-${esc(o.order_status)}" aria-hidden="true"></span>
              <div style="min-width:0;flex:1;">
                <div class="v101-ord-idline">
                  <strong>${esc(o.id)}</strong>
                  <span class="v101-ord-dt">${esc(shortDate)}${shortTime ? " · " + esc(shortTime) : ""}</span>
                  <span class="v107-wa-chip is-${getWaRemainingMeta(o).state}">${getWaRemainingMeta(o).shortTxt}</span>
                  ${alertTag}
                </div>
                <div class="v101-ord-subline">${esc(o.customer_name)} · ${itemCnt} ${itemCnt === 1 ? "item" : "items"}${o.city ? " · " + esc(titleCase(o.city)) : ""}</div>
              </div>
            </div>
            <div class="v101-ord-right">
              <div class="v101-ord-amtcol">
                <div class="v101-ord-amt">${fmtMoney(o.total_amount)}</div>
                <div class="v101-ord-tags">
                  <span class="v101-mini-tag ${o.payment_mode === "COD" ? "is-cod" : "is-upi"}">${esc(o.payment_mode)}</span>
                  <span class="v101-mini-tag">${esc(o.order_status.replace(/_/g, " "))}</span>
                </div>
              </div>
              <span class="v101-chev" aria-hidden="true">▾</span>
            </div>
          </div>

          <div class="v101-ord-detail" ${isExp ? "" : "hidden"}>
            ${renderOrderDotTimeline(o)}

            <div class="v101-detail-meta">
              <button type="button" class="ord-cust-link" data-open-cust="${esc(ph)}" style="padding:0;">
                <strong style="font-size:12.5px;">${esc(o.customer_name)}</strong>
                <span class="badge b-soft">${custCnt} ${custCnt === 1 ? "order" : "orders"} ▸</span>
              </button>
              <div class="icon-contact-pair">
                <a href="tel:+91${esc(ph)}" class="ico-circle-btn is-call" style="width:28px;height:28px;" aria-label="Call">${ICONS.call}</a>
                <button type="button" class="ico-circle-btn is-wa act-wa-direct" style="width:28px;height:28px;" aria-label="WhatsApp">${ICONS.wa}</button>
              </div>
            </div>

            <div class="v101-detail-addr">${esc(o.address_line)}, ${esc(o.city)}${o.state ? ", " + esc(o.state) : ""} — <strong class="v101-mono">${esc(o.pincode)}</strong></div>
            <div class="v101-detail-items">${itemsHtml}</div>

            ${renderOrderWaLogStrip(o)}

            ${renderOrderStageBody(o)}
          </div>
        </article>`;
    }).join("");

    wrap.querySelectorAll(".order-card").forEach((card) => {
      const oid = card.getAttribute("data-oid");
      const o = state.orders.find((x) => x.id === oid);
      if (!o) return;

      const sumBtn = card.querySelector(".act-toggle-ord");
      const detailEl = card.querySelector(".v101-ord-detail");
      if (sumBtn && detailEl) {
        sumBtn.addEventListener("click", (ev) => {
          if (ev.target && ev.target.closest && ev.target.closest("input, button, a")) return;
          haptic(6);
          const next = !Boolean(state.expandedOrderIds[oid]);
          if (next) state.expandedOrderIds[oid] = true;
          else delete state.expandedOrderIds[oid];
          card.classList.toggle("is-expanded", next);
          detailEl.hidden = !next;
          sumBtn.setAttribute("aria-expanded", String(next));
        });
      }

      const chk = card.querySelector("[data-chk-oid]");
      if (chk) chk.addEventListener("change", (ev) => {
        ev.stopPropagation();
        state.selectedOrderIds[oid] = chk.checked;
        renderOrderBatchBar(list, sf);
      });

      const cl = card.querySelector("[data-open-cust]");
      if (cl) cl.addEventListener("click", () => openCustomerDetailSheet(cl.getAttribute("data-open-cust")));

      const waDir = card.querySelector(".act-wa-direct");
      if (waDir) waDir.addEventListener("click", () => openWaMessage(o.customer_phone, buildLockedWaText(o.order_status, o)));

      const patchOrd = async (overrideStatus, customCourier, customAwb, extraFields = {}) => {
        const prevSnapshot = {
          order_status: o.order_status,
          courier_name: o.courier_name || "",
          awb_number: o.awb_number || "",
          ndr_flag: o.ndr_flag || 0
        };
        const cIn = card.querySelector(".ord-courier");
        const aIn = card.querySelector(".ord-awb");
        const payload = Object.assign({
          id: oid,
          order_status: overrideStatus || o.order_status,
          courier_name: customCourier !== undefined ? customCourier : (cIn ? cIn.value.trim() : (o.courier_name || "")),
          awb_number: customAwb !== undefined ? customAwb : (aIn ? aIn.value.trim() : (o.awb_number || ""))
        }, extraFields);

        haptic(12);
        if (state.demoMode) {
          Object.assign(o, payload);
          updatePendingCounts(); renderOrders();
          showToast(`${oid} -> ${payload.order_status.toUpperCase()}`);
          return;
        }
        try {
          const resp = await api("/api/admin/orders", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
          if (resp && resp.order) Object.assign(o, resp.order);
          else Object.assign(o, payload);
          updatePendingCounts(); renderOrders();

          const nt = resp && resp.notify;
          const noteParts = [`${oid} → ${payload.order_status.replace(/_/g, " ").toUpperCase()}`];
          if (nt && nt.wa_sent) noteParts.push("🟢 Free WA sent");
          if (nt && nt.email_sent) noteParts.push("✉️ Email sent");

          if (overrideStatus && overrideStatus !== prevSnapshot.order_status) {
            showUndoSnackbar(noteParts.join(" · "), async () => {
              await api("/api/admin/orders", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ id: oid, order_status: prevSnapshot.order_status, courier_name: prevSnapshot.courier_name, awb_number: prevSnapshot.awb_number, undo: true, auto_notify: false })
              });
              Object.assign(o, prevSnapshot);
              updatePendingCounts(); renderOrders();
              showToast(`Reverted ${oid} to ${prevSnapshot.order_status}`);
            });
          } else {
            showToast(noteParts.join(" · "));
          }
        } catch (err) { showToast(err.message); }
      };

      card.querySelectorAll(".act-next").forEach((nb) => nb.addEventListener("click", () => patchOrd(nb.getAttribute("data-next"))));

      card.querySelectorAll(".act-scan-awb").forEach((sb) => {
        sb.addEventListener("click", () => {
          const inp = sb.parentElement && sb.parentElement.querySelector(".ord-awb");
          if (inp) openAwbScannerForInput(inp);
        });
      });
      const shipBtn = card.querySelector(".act-ship-now");
      if (shipBtn) shipBtn.addEventListener("click", () => patchOrd("dispatched"));

      const togAwb = card.querySelector(".act-toggle-awb");
      const awbDrawer = card.querySelector(".awb-edit-drawer");
      if (togAwb && awbDrawer) togAwb.addEventListener("click", () => { awbDrawer.hidden = !awbDrawer.hidden; });

      const saveAwb = card.querySelector(".act-save-awb");
      if (saveAwb) saveAwb.addEventListener("click", () => patchOrd(null));

      const ndrBtn = card.querySelector(".act-toggle-ndr");
      if (ndrBtn) ndrBtn.addEventListener("click", () => patchOrd(null, undefined, undefined, { ndr_flag: o.ndr_flag ? 0 : 1 }));

      const waConf = card.querySelector(".act-wa-confirm");
      if (waConf) waConf.addEventListener("click", () => openWaMessage(o.customer_phone, buildLockedWaText("confirmed", o)));
      const waDisp = card.querySelector(".act-wa-dispatch");
      if (waDisp) waDisp.addEventListener("click", () => openWaMessage(o.customer_phone, buildLockedWaText("dispatched", o)));
      const waOfd = card.querySelector(".act-wa-ofd");
      if (waOfd) waOfd.addEventListener("click", () => openWaMessage(o.customer_phone, buildLockedWaText("out_for_delivery", o)));
      const waFeed = card.querySelector(".act-wa-feedback");
      if (waFeed) waFeed.addEventListener("click", () => openWaMessage(o.customer_phone, buildLockedWaText("delivered", o)));

      const codBtn = card.querySelector(".act-cod-upi");
      if (codBtn) codBtn.addEventListener("click", () => {
        const saveAmt = Number(state.settings.online_discount) || 25;
        openWaMessage(o.customer_phone, `🙏 *Namasté, ${String(o.customer_name || "").split(" ")[0]} ji!*\n\nConvert your COD order *#${o.id}* (${fmtMoney(o.total_amount)}) to UPI Prepaid for *₹${saveAmt} instant savings* + priority dispatch 🌿\n_Reply here for UPI QR_ 💚`);
      });

      const lblBtn = card.querySelector(".act-label");
      if (lblBtn) lblBtn.addEventListener("click", () => printShippingLabel(o));
      const invBtn = card.querySelector(".act-invoice");
      if (invBtn) invBtn.addEventListener("click", () => openInvoicePreviewSheet(o.id));

      const resendWaBtn = card.querySelector(".act-resend-wa-inv");
      if (resendWaBtn) {
        resendWaBtn.addEventListener("click", async () => {
          const meta = getWaRemainingMeta(o);
          haptic(10);
          if (meta.state !== "live" || state.demoMode) {
            const itemsTxt = (o.items || []).map((it) => `• ${it.product_name}${it.variant_label ? ` (${it.variant_label})` : ""} x${it.qty || 1} — ${fmtMoney(it.line_total)}`).join("\n");
            openWaMessage(o.customer_phone, `🧾 *DHARATATVA · ORDER INVOICE*\nOrder ID: *#${o.id}*\n\n${itemsTxt}\n\n💳 ${o.payment_mode} · Total *${fmtMoney(o.total_amount)}*\n📍 ${o.address_line}, ${o.city} - ${o.pincode}`);
            return;
          }
          resendWaBtn.disabled = true;
          resendWaBtn.textContent = "Sending...";
          try {
            const resp = await api("/api/admin/orders", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ action: "resend_wa_invoice", order_id: o.id })
            });
            if (resp && Array.isArray(resp.wa_logs)) o.wa_logs = resp.wa_logs;
            renderOrders();
            showToast(resp && resp.mode === "pdf" ? `PDF Invoice sent to ${o.customer_name} via free 24h WA!` : `Invoice sent via free 24h WA!`);
          } catch (err) {
            resendWaBtn.disabled = false;
            resendWaBtn.textContent = "↻ Resend Invoice";
            showToast(err.message || "WhatsApp invoice send failed");
          }
        });
      }

      // Safe 2-Tap Cancel (Zero accidental cancellations, zero giant maroon slider bar!)
      const cancelBtn = card.querySelector(".act-cancel-tap");
      if (cancelBtn) {
        let armTimer = null;
        cancelBtn.addEventListener("click", () => {
          if (cancelBtn.classList.contains("is-armed")) {
            clearTimeout(armTimer);
            patchOrd("cancelled");
          } else {
            haptic(10);
            cancelBtn.classList.add("is-armed");
            cancelBtn.textContent = "Confirm Cancel?";
            armTimer = setTimeout(() => {
              cancelBtn.classList.remove("is-armed");
              cancelBtn.textContent = "Cancel";
            }, 4000);
          }
        });
      }
    });
  }

  /* ==================== VIEW D: SALES OVERVIEW (Invoices | Product-wise | City-wise) ==================== */
  function getSalesFilteredOrders() {
    const now = Date.now(), todayStr = dateIso(0);
    return state.orders.filter((o) => {
      if (o.order_status === "cancelled") return false;
      if (state.salesMode !== "all" && o.payment_mode !== state.salesMode) return false;
      const dStr = String(o.created_at || "").slice(0, 10);
      if (state.salesRange === "today") return dStr === todayStr;
      if (state.salesRange === "7d" || state.salesRange === "30d") {
        const dt = new Date(dStr).getTime();
        if (!dt) return true;
        return (now - dt) <= (state.salesRange === "7d" ? 7 : 30) * 86400000;
      }
      return true;
    });
  }

  function computeProductAnalytics(orders) {
    const map = new Map();
    orders.forEach((o) => {
      const ph = normPhone(o.customer_phone);
      const seenInOrder = new Set();
      (o.items || []).forEach((it) => {
        const key = it.product_name || "Unknown Product";
        if (!map.has(key)) map.set(key, { name: key, qty: 0, orders: 0, users: new Set(), revenue: 0 });
        const rec = map.get(key);
        rec.qty += Number(it.qty) || 1;
        rec.revenue += Number(it.line_total) || (Number(it.unit_price) * (Number(it.qty) || 1)) || 0;
        if (!seenInOrder.has(key)) { rec.orders += 1; seenInOrder.add(key); }
        if (ph) rec.users.add(ph);
      });
    });
    return Array.from(map.values())
      .map((r) => ({ name: r.name, qty: r.qty, orders: r.orders, users: r.users.size, revenue: r.revenue }))
      .sort((a, b) => b.revenue - a.revenue || b.qty - a.qty);
  }

  function computeCityAnalytics(orders) {
    const map = new Map();
    orders.forEach((o) => {
      const city = titleCase(o.city || "Other") || "Other";
      const ph = normPhone(o.customer_phone);
      if (!map.has(city)) map.set(city, { city, orders: 0, users: new Set(), revenue: 0 });
      const rec = map.get(city);
      rec.orders += 1;
      rec.revenue += Number(o.total_amount) || 0;
      if (ph) rec.users.add(ph);
    });
    return Array.from(map.values())
      .map((r) => ({ city: r.city, orders: r.orders, users: r.users.size, revenue: r.revenue }))
      .sort((a, b) => b.revenue - a.revenue || b.orders - a.orders);
  }

  function renderSalesOverview() {
    $("salesRangeChips").querySelectorAll("[data-srange]").forEach((b) => {
      b.classList.toggle("is-active", b.getAttribute("data-srange") === state.salesRange);
    });
    $("salesModeChips").querySelectorAll("[data-smode]").forEach((b) => {
      b.classList.toggle("is-active", b.getAttribute("data-smode") === state.salesMode);
    });
    $("salesAnalyticsTabs").querySelectorAll("[data-sview]").forEach((b) => {
      b.classList.toggle("is-active", b.getAttribute("data-sview") === state.salesSubView);
    });
    ["invoices", "products", "cities"].forEach((k) => { $(`sview-${k}`).hidden = k !== state.salesSubView; });

    const filtered = getSalesFilteredOrders();
    const totalSum = filtered.reduce((s, o) => s + (Number(o.total_amount) || 0), 0);
    const avgBill = filtered.length ? Math.round(totalSum / filtered.length) : 0;
    $("salesRangeTotal").textContent = fmtMoney(totalSum);
    $("salesAvgBill").textContent = fmtMoney(avgBill);
    $("salesInvCount").textContent = String(filtered.length);
    $("salesRangeLabel").textContent = state.salesRange === "today" ? "Today" : state.salesRange === "7d" ? "Last 7 days" : state.salesRange === "30d" ? "Last 30 days" : "All time";

    const days = [];
    for (let i = 6; i >= 0; i--) {
      const iso = dateIso(-i);
      const d = new Date(iso + "T00:00:00");
      const lbl = i === 0 ? "Today" : d.toLocaleDateString("en-IN", { weekday: "short" }).slice(0, 3);
      const val = state.orders
        .filter((o) => o.order_status !== "cancelled" && String(o.created_at || "").slice(0, 10) === iso && (state.salesMode === "all" || o.payment_mode === state.salesMode))
        .reduce((s, o) => s + (Number(o.total_amount) || 0), 0);
      days.push({ lbl, val, isToday: i === 0 });
    }
    const maxV = Math.max(100, ...days.map((d) => d.val));
    $("salesTrendChart").innerHTML = days.map((d) => `
      <div class="trend-col ${d.isToday ? "is-today" : ""}">
        <span class="trend-bar" style="height:${Math.max(8, Math.round((d.val / maxV) * 84))}%"></span>
        <span class="trend-day">${esc(d.lbl)}</span>
      </div>`).join("");

    // 1. Invoices List (Tap any invoice -> In-App Retail Invoice Preview Modal!)
    const invWrap = $("salesInvoiceList");
    invWrap.innerHTML = filtered.length
      ? filtered.slice(0, 50).map((o) => `
          <div class="simple-row">
            <button type="button" style="text-align:left;flex:1;min-width:0;" data-open-inv="${esc(o.id)}">
              <strong>${fmtMoney(o.total_amount)}</strong> <span style="font-size:11px;color:var(--ink-muted);">#${esc(o.id)} · ${esc(o.payment_mode)}</span>
              <small>${esc(o.customer_name)} · ${esc(titleCase(o.city || ""))} · ${esc(String(o.created_at || "").slice(0, 10))}</small>
            </button>
            <button type="button" class="btn-soft btn-xs" data-open-inv="${esc(o.id)}">Bill</button>
          </div>`).join("")
      : '<div class="empty-msg">No invoices in this period.</div>';

    invWrap.querySelectorAll("[data-open-inv]").forEach((b) => {
      b.addEventListener("click", () => openInvoicePreviewSheet(b.getAttribute("data-open-inv")));
    });

    // 2. Product-wise Analytics
    const prods = computeProductAnalytics(filtered);
    const maxP = Math.max(1, ...prods.map((p) => p.revenue));
    $("salesProductBreakdown").innerHTML = prods.length
      ? prods.map((p) => `
          <div class="bd-row">
            <div class="bd-top"><strong>${esc(p.name)}</strong><span>${fmtMoney(p.revenue)}</span></div>
            <div class="bd-meta"><span>${p.qty} units sold · ${p.orders} ${p.orders === 1 ? "order" : "orders"}</span><span>${p.users} ${p.users === 1 ? "user" : "users"}</span></div>
            <div class="bd-bar-track"><div class="bd-bar-fill" style="width:${Math.max(6, Math.round((p.revenue / maxP) * 100))}%"></div></div>
          </div>`).join("")
      : '<div class="empty-msg">No product sales in this period.</div>';

    // 3. City-wise Analytics (Tap city -> filters Customers directory to that city!)
    const cities = computeCityAnalytics(filtered);
    const maxC = Math.max(1, ...cities.map((c) => c.revenue));
    const cWrap = $("salesCityBreakdown");
    cWrap.innerHTML = cities.length
      ? cities.map((c) => `
          <button type="button" class="bd-row" data-filter-city="${esc(c.city)}">
            <div class="bd-top"><strong>📍 ${esc(c.city)}</strong><span>${fmtMoney(c.revenue)}</span></div>
            <div class="bd-meta"><span>${c.orders} ${c.orders === 1 ? "order" : "orders"}</span><span>${c.users} ${c.users === 1 ? "user" : "users"} ▸</span></div>
            <div class="bd-bar-track"><div class="bd-bar-fill" style="width:${Math.max(6, Math.round((c.revenue / maxC) * 100))}%"></div></div>
          </button>`).join("")
      : '<div class="empty-msg">No city data in this period.</div>';

    cWrap.querySelectorAll("[data-filter-city]").forEach((b) => {
      b.addEventListener("click", () => {
        haptic(8);
        state.custCityFilter = b.getAttribute("data-filter-city");
        state.subTab.sales = "customers";
        syncVisibleView();
      });
    });
  }

  /* ==================== VIEW E: AUTO-BUNCHED CUSTOMERS + LEDGER SHEET + .VCF/.CSV ==================== */
  function bindWaRefillButtons(root) {
    if (!root) return;
    root.querySelectorAll("[data-wa-refill]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const ph = btn.getAttribute("data-wa-refill");
        const nm = String(btn.getAttribute("data-wa-name") || "").trim().split(/\s+/)[0] || "";
        const prod = String(btn.getAttribute("data-wa-prod") || "").trim();
        const msg = prod
          ? `🙏 *Namasté${nm ? ", " + nm + " ji" : ""}!*\n\nYour *${prod}* must be running low by now 🌿\n_Our fresh preservative-free small batch is ready — reorder in 1 tap whenever you're ready:_\n👉 ${window.location.origin}\n\n*Dharatatva* 🌿`
          : `🙏 *Namasté${nm ? ", " + nm + " ji" : ""}!*\n\n_Our fresh preservative-free small batch is ready at Dharatatva._ 🌿\n👉 ${window.location.origin}`;
        openWaMessage(ph, msg);
      });
    });
  }

  function computeCustomerRetentionMap() {
    const prodMeta = {};
    (state.products || []).forEach((p) => {
      const det = (p.details && typeof p.details === "object") ? p.details : {};
      prodMeta[p.id] = {
        usageDays: (det.usageDays && Number(det.usageDays) >= 5) ? Number(det.usageDays) : 30,
        alertDays: (det.refillAlertDays && Number(det.refillAlertDays) >= 1) ? Number(det.refillAlertDays) : 5
      };
    });

    const latestByPhoneProd = {};
    (state.orders || []).forEach((o) => {
      const st = String(o.order_status || "").toLowerCase();
      if (st === "cancelled") return;
      const ph = normPhone(o.customer_phone);
      if (!ph) return;
      (o.items || []).forEach((it) => {
        const key = `${ph}::${it.product_id || it.product_name}`;
        if (!latestByPhoneProd[key]) latestByPhoneProd[key] = { o, it, st };
      });
    });

    const nowMs = Date.now();
    const byPhone = {};
    Object.values(latestByPhoneProd).forEach(({ o, it, st }) => {
      if (st !== "delivered") return;
      const ph = normPhone(o.customer_phone);
      const refStr = o.delivered_at || o.updated_at || o.created_at || "";
      const ts = refStr ? Date.parse(String(refStr).replace(" ", "T") + (String(refStr).includes("Z") ? "" : "Z")) : 0;
      if (!ts || isNaN(ts)) return;
      const pm = prodMeta[it.product_id] || { usageDays: 30, alertDays: 5 };
      const supplyDays = pm.usageDays * Math.max(1, Number(it.qty) || 1);
      const elapsed = Math.floor((nowMs - ts) / 86400000);
      const rem = supplyDays - elapsed; // negative => overdue days!
      const overdueDays = rem < 0 ? Math.abs(rem) : 0;
      const isDue = rem <= pm.alertDays && rem >= 0;

      const cur = byPhone[ph];
      const score = overdueDays > 0 ? (1000 + overdueDays) : (isDue ? (500 - rem) : -1);
      if (score >= 0 && (!cur || score > cur.score)) {
        byPhone[ph] = { score, productName: it.product_name, remainingDays: rem, overdueDays, isDue };
      }
    });
    return byPhone;
  }

  function renderCustomers() {
    const allBunches = buildCustomerBunches();
    const retMap = computeCustomerRetentionMap();
    allBunches.forEach((c) => { c.retention = retMap[c.phone] || null; });

    const billed = allBunches.reduce((s, c) => s + (Number(c.totalSpent) || 0), 0);
    const repeatCnt = allBunches.filter((c) => c.orderCount >= 2).length;
    $("custTotalPill").textContent = String(allBunches.length);
    $("custTotalBilled").textContent = fmtMoney(billed);
    $("custRepeatCnt").textContent = String(repeatCnt);

    // Retention Radar Chip Counts
    const radarWrap = $("custRadarChips");
    if (radarWrap) {
      const rCounts = {
        all: allBunches.length,
        due: allBunches.filter((c) => c.retention && (c.retention.isDue || (c.retention.overdueDays > 0 && c.retention.overdueDays < 7))).length,
        silent7: allBunches.filter((c) => c.retention && c.retention.overdueDays >= 7).length,
        silent15: allBunches.filter((c) => c.retention && c.retention.overdueDays >= 15).length,
        silent30: allBunches.filter((c) => c.retention && c.retention.overdueDays >= 30).length
      };
      const rLbls = { all: "All Users", due: "Due Soon", silent7: "Silent 7d+", silent15: "Silent 15d+", silent30: "Silent 30d+" };
      radarWrap.querySelectorAll("[data-cradar]").forEach((b) => {
        const k = b.getAttribute("data-cradar");
        b.textContent = `${rLbls[k]} (${rCounts[k] || 0})`;
        b.classList.toggle("is-active", state.custRadarFilter === k);
      });
    }

    const cityCounts = {};
    allBunches.forEach((c) => {
      const ct = c.city || "Other";
      cityCounts[ct] = (cityCounts[ct] || 0) + 1;
    });
    const cityEntries = Object.entries(cityCounts).sort((a, b) => b[1] - a[1]);
    const chipWrap = $("custCityChips");
    chipWrap.innerHTML =
      `<button type="button" class="f-chip ${state.custCityFilter === "all" ? "is-active" : ""}" data-ccity="all">All Cities (${allBunches.length})</button>` +
      cityEntries.map(([ct, cnt]) =>
        `<button type="button" class="f-chip ${state.custCityFilter === ct ? "is-active" : ""}" data-ccity="${esc(ct)}">${esc(ct)} (${cnt})</button>`
      ).join("");

    chipWrap.querySelectorAll("[data-ccity]").forEach((b) => {
      b.addEventListener("click", () => {
        haptic(6);
        state.custCityFilter = b.getAttribute("data-ccity");
        renderCustomers();
      });
    });

    const q = ($("custSearchInput").value || "").trim().toLowerCase();
    const list = allBunches.filter((c) => {
      if (state.custRadarFilter === "due" && !(c.retention && (c.retention.isDue || (c.retention.overdueDays > 0 && c.retention.overdueDays < 7)))) return false;
      if (state.custRadarFilter === "silent7" && !(c.retention && c.retention.overdueDays >= 7)) return false;
      if (state.custRadarFilter === "silent15" && !(c.retention && c.retention.overdueDays >= 15)) return false;
      if (state.custRadarFilter === "silent30" && !(c.retention && c.retention.overdueDays >= 30)) return false;
      if (state.custCityFilter !== "all" && (c.city || "Other") !== state.custCityFilter) return false;
      if (q) {
        const prodsTxt = c.regularItems.map((i) => i.name).join(" ");
        const hay = `${c.name} ${c.phone} ${c.city} ${c.pincode} ${c.address} ${prodsTxt}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const wrap = $("customersList");
    if (!list.length) {
      wrap.innerHTML = '<div class="empty-msg">Is filter mein abhi koi customer nahi hai.</div>';
      return;
    }

    wrap.innerHTML = list.map((c) => {
      const r = c.retention;
      const retTag = r
        ? (r.overdueDays > 0
            ? `<span class="v80-badge is-silent">Silent · ${r.overdueDays}d overdue (${esc(r.productName)})</span>`
            : `<span class="v80-badge is-ofd">Refill due in ~${r.remainingDays}d (${esc(r.productName)})</span>`)
        : "";
      return `
      <div class="cust-bunch-card">
        <button type="button" class="cust-bunch-main" data-open-cust="${esc(c.phone)}">
          <span class="cust-avatar-ring">${esc(initialsOf(c.name))}</span>
          <div class="cust-bunch-copy">
            <div class="cust-bunch-top">
              <strong>${esc(c.name)}</strong>
              <span class="badge b-soft">${c.orderCount} ${c.orderCount === 1 ? "Order" : "Orders"}</span>
            </div>
            <span class="cust-bunch-sub">+91 ${esc(c.phone)} · <strong>${fmtMoney(c.totalSpent)}</strong> · ${esc(c.city || "India")}</span>
            ${retTag ? `<div style="margin-top:3px;">${retTag}</div>` : ""}
            ${c.address ? `<span class="cust-bunch-addr">${esc(c.address)}${c.pincode ? " - " + esc(c.pincode) : ""}</span>` : ""}
          </div>
        </button>
        <div class="icon-contact-pair">
          <a href="tel:+91${esc(c.phone)}" class="ico-circle-btn is-call" aria-label="Call ${esc(c.name)}">${ICONS.call}</a>
          <button type="button" class="ico-circle-btn is-wa" data-wa-refill="${esc(c.phone)}" data-wa-name="${esc(c.name)}" data-wa-prod="${esc((r && r.productName) || "")}" aria-label="WhatsApp ${esc(c.name)}">${ICONS.wa}</button>
        </div>
      </div>`;
    }).join("");

    wrap.querySelectorAll("[data-open-cust]").forEach((b) => {
      b.addEventListener("click", () => {
        haptic(8);
        openCustomerDetailSheet(b.getAttribute("data-open-cust"));
      });
    });
    bindWaRefillButtons(wrap);
  }

  function openCustomerDetailSheet(phone) {
    const ph = normPhone(phone);
    const bunch = buildCustomerBunches().find((c) => c.phone === ph);
    if (!bunch) return;
    state.activeCustPhone = ph;

    $("cdName").textContent = bunch.name;
    $("cdPhoneSub").textContent = `+91 ${bunch.phone}${bunch.city ? " · " + bunch.city : ""}`;
    $("cdTotalSpent").textContent = fmtMoney(bunch.totalSpent);
    $("cdOrderCountBadge").textContent = `${bunch.orderCount} ${bunch.orderCount === 1 ? "Order" : "Orders"}`;
    $("cdLastSeen").textContent = bunch.lastDate ? `Last: ${String(bunch.lastDate).slice(0, 10)}` : "";
    $("cdAddressBox").innerHTML = bunch.address
      ? `<strong>Address:</strong> ${esc(bunch.address)}${bunch.city ? ", " + esc(bunch.city) : ""}${bunch.pincode ? " - <strong>" + esc(bunch.pincode) + "</strong>" : ""}`
      : "No saved address on file yet.";

    $("cdCallLink").href = `tel:+91${bunch.phone}`;

    // Regular Items Chips
    if (bunch.regularItems.length) {
      $("cdRegularItemsWrap").hidden = false;
      $("cdRegularChips").innerHTML = bunch.regularItems.map((it) =>
        `<span class="reg-item-chip">${esc(it.name)}${it.qty > 1 ? ` ×${it.qty}` : ""}</span>`
      ).join("");
    } else {
      $("cdRegularItemsWrap").hidden = true;
    }

    // Complete Order History Bunch
    $("cdHistCountLbl").textContent = `${bunch.orders.length} ${bunch.orders.length === 1 ? "record" : "records"}`;
    const listWrap = $("cdOrdersList");
    if (!bunch.orders.length) {
      listWrap.innerHTML = '<div class="empty-msg">No itemized orders synced yet.</div>';
    } else {
      listWrap.innerHTML = bunch.orders.map((o) => {
        const itemsLine = (o.items || []).map((i) => `${esc(i.product_name)} (${esc(i.variant_label)}) ×${i.qty}`).join(" · ");
        return `
          <div class="cd-order-row">
            <div class="cd-order-head">
              <div>
                <strong style="font-size:13px;">${esc(o.id)}</strong>
                <small style="display:block;font-size:10.5px;color:var(--ink-muted);">${esc(o.created_at || "")}</small>
              </div>
              <div style="text-align:right;">
                <strong style="font-size:14.5px;">${fmtMoney(o.total_amount)}</strong>
                <div style="margin-top:2px;"><span class="st-pill st-${esc(o.order_status)}">${esc(o.order_status)}</span></div>
              </div>
            </div>
            <div class="cd-order-items">${itemsLine || "Order details"}</div>
            <div class="cd-order-foot">
              <span class="v101-mono" style="font-size:10.5px;font-weight:600;color:var(--ink-muted);">${esc(o.payment_mode)} · ${esc(titleCase(o.city || ""))}</span>
              <div style="display:inline-flex;align-items:center;gap:6px;">
                ${(o.order_status === "confirmed" || o.order_status === "packed" || o.order_status === "dispatched" || o.order_status === "out_for_delivery") ? `<button type="button" class="btn-soft btn-xs" data-cd-lbl="${esc(o.id)}">4×6 Label</button>` : ""}
                <button type="button" class="btn-soft btn-xs" data-cd-inv="${esc(o.id)}">Invoice</button>
              </div>
            </div>
          </div>`;
      }).join("");

      listWrap.querySelectorAll("[data-cd-inv]").forEach((b) => {
        b.addEventListener("click", () => openInvoicePreviewSheet(b.getAttribute("data-cd-inv")));
      });
      listWrap.querySelectorAll("[data-cd-lbl]").forEach((b) => {
        b.addEventListener("click", () => {
          const ord = bunch.orders.find((x) => x.id === b.getAttribute("data-cd-lbl"));
          if (ord) printShippingLabel(ord);
        });
      });
    }

    $("custDetailBackdrop").hidden = false;
  }

  function closeCustomerDetailSheet(withHaptic = false) {
    if (withHaptic) haptic(18);
    $("custDetailBackdrop").hidden = true;
    state.activeCustPhone = "";
  }

  function exportVcfContacts(customersList, filename) {
    if (!customersList.length) { showToast("No customers to export."); return; }
    const cards = customersList.map((c) => [
      "BEGIN:VCARD",
      "VERSION:3.0",
      `FN:${c.name} (Dharatatva)`,
      `TEL;TYPE=CELL:+91${c.phone}`,
      c.address ? `ADR;TYPE=HOME:;;${c.address.replace(/;/g, ",")};${c.city || ""};;${c.pincode || ""};India` : "",
      `NOTE:Orders: ${c.orderCount} | Total: Rs.${c.totalSpent}`,
      "END:VCARD"
    ].filter(Boolean).join("\r\n"));
    triggerLocalDownload(new Blob([cards.join("\r\n")], { type: "text/vcard;charset=utf-8" }), filename);
    showToast(`Exported ${filename}`);
  }

  /* ==================== IN-APP RETAIL INVOICE PREVIEW SHEET ==================== */
  function openInvoicePreviewSheet(orderId) {
    const o = state.orders.find((x) => x.id === orderId);
    if (!o) return;
    haptic(8);
    state.activeInvoiceId = orderId;

    $("invPayBadge").textContent = `${o.payment_mode} · ${o.payment_status}`;
    $("invPayBadge").className = `st-pill st-${o.payment_status}`;

    const rowsHtml = (o.items || []).map((i) => `
      <tr>
        <td><strong>${esc(i.product_name)}</strong><br><small style="color:var(--ink-muted);">${esc(i.variant_label)}</small></td>
        <td>${esc(i.qty)}</td>
        <td>${fmtMoney(i.unit_price)}</td>
        <td><strong>${fmtMoney(i.line_total)}</strong></td>
      </tr>`).join("");

    $("invoiceReceiptBox").innerHTML = `
      <div class="inv-head-center">
        <strong>DHARATATVA</strong>
        <small>ORDER #${esc(o.id)} · ${esc(o.created_at || "")}</small>
        <small>To: <strong>${esc(o.customer_name)}</strong> (+91 ${esc(normPhone(o.customer_phone))})</small>
        <small>${esc(o.address_line)}, ${esc(titleCase(o.city || ""))} - ${esc(o.pincode)}</small>
      </div>
      <table class="inv-table">
        <thead><tr><th>Item</th><th>Qty</th><th>Rate</th><th>Total</th></tr></thead>
        <tbody>${rowsHtml}</tbody>
      </table>
      <div class="inv-totals-foot">
        <div class="inv-tot-line"><span>Subtotal</span><span>${fmtMoney(o.subtotal || o.total_amount)}</span></div>
        ${Number(o.discount) > 0 ? `<div class="inv-tot-line" style="color:var(--wa);"><span>Discount</span><span>-${fmtMoney(o.discount)}</span></div>` : ""}
        <div class="inv-tot-line"><span>Shipping</span><span>${Number(o.shipping_fee) > 0 ? fmtMoney(o.shipping_fee) : "FREE"}</span></div>
        <div class="inv-grand-line"><span>GRAND TOTAL</span><span>${fmtMoney(o.total_amount)}</span></div>
      </div>`;

    $("invoiceBackdrop").hidden = false;
  }

  function closeInvoicePreviewSheet(withHaptic = false) {
    if (withHaptic) haptic(18);
    $("invoiceBackdrop").hidden = true;
    state.activeInvoiceId = "";
  }

  /* ==================== 2-TAB COLLAPSIBLE SETTINGS & STORE PROFILE SHEETS ==================== */
  function syncCodCollapseUI() {
    const on = $("setCodEnabled").checked;
    $("codSettingsBody").hidden = !on;
    $("codOffNote").hidden = on;
    $("codStateHint").textContent = on ? "ON — COD fee niche edit karein" : "OFF — Auto red Not Serviceable";
  }

  function syncCouponCollapseUI() {
    const on = $("setShowCoupon").checked;
    $("couponSettingsBody").hidden = !on;
    $("couponOffNote").hidden = on;
    $("couponStateHint").textContent = on ? "ON — Neeche coupons manage karein" : "OFF — Checkout par coupon hidden";
  }

  function setSettingsTab(tab) {
    state.settingsTab = tab;
    $("settingsSegTabs").querySelectorAll("[data-stab]").forEach((b) => {
      b.classList.toggle("is-active", b.getAttribute("data-stab") === tab);
    });
    ["checkout", "coupons", "theme"].forEach((k) => { $(`stab-${k}`).hidden = k !== tab; });
  }


  /* ==================== STOREFRONT PAPER THEME MANAGER (Backend D1 Sync) ==================== */
  const ADMIN_THEME_OPTIONS = [
    { key: "normal", short: "Normal", label: "Classic Mineral", color: "#EAE3D5", desc: "Muted antique embossed parchment (Fixed — day-wise OFF)" },
    { key: "mon", short: "Mon", label: "Chandan Ash", color: "#EEEDE8", desc: "Somvaar · Light Stone-Muted Chandan Ivory" },
    { key: "tue", short: "Tue", label: "Geru Clay", color: "#EBD9CD", desc: "Mangalvaar · Light Dusty Terracotta-Ash" },
    { key: "wed", short: "Wed", label: "Neem Sage", color: "#DBE3D4", desc: "Budhvaar · Light Muted Botanical Sage" },
    { key: "thu", short: "Thu", label: "Haldi Sand", color: "#EEE3C3", desc: "Guruvaar · Light Dusty Haldi Parchment" },
    { key: "fri", short: "Fri", label: "Gulab Ash", color: "#ECDCE0", desc: "Shukravaar · Light Muted Rose-Lotus Ash" },
    { key: "sat", short: "Sat", label: "Aparajita", color: "#D8E0E8", desc: "Shanivaar · Light Dusty Mineral Indigo-Slate" },
    { key: "sun", short: "Sun", label: "Jatamansi", color: "#E4DFEA", desc: "Ravivaar · Light Muted Herbal Lavender-Ash" }
  ];

  function getTodayThemeKey() {
    return ["sun", "mon", "tue", "wed", "thu", "fri", "sat"][new Date().getDay()] || "thu";
  }

  function renderAdminThemeControl() {
    const mode = String(state.settings.paper_theme_mode || "auto").toLowerCase();
    const isAuto = mode === "auto";
    const resolvedKey = isAuto ? getTodayThemeKey() : mode;
    const activeOpt = ADMIN_THEME_OPTIONS.find((x) => x.key === resolvedKey) || ADMIN_THEME_OPTIONS[0];

    $("setAutoDayTheme").checked = isAuto;
    $("themeAutoHint").textContent = isAuto
      ? `ON — Har din auto change (Aaj: ${activeOpt.label})`
      : (mode === "normal" ? "OFF — Normal Classic paper fixed hai" : `OFF — Fixed on ${activeOpt.short} (${activeOpt.label})`);

    $("themeLivePreviewCard").style.backgroundColor = activeOpt.color;
    $("themeActiveBadge").textContent = isAuto ? "7-DAY AUTO · LIVE" : (mode === "normal" ? "NORMAL · FIXED" : `${activeOpt.short.toUpperCase()} · FIXED`);
    $("themeActiveTitle").textContent = isAuto ? `7-Day Auto (Today: ${activeOpt.label})` : activeOpt.label;
    $("themeActiveDesc").textContent = isAuto
      ? "Storefront har din automatically naye botanical paper mein shift hoga."
      : activeOpt.desc;
    $("themePreviewStoreLink").href = `../index.html?preview_day=${encodeURIComponent(mode)}`;
    $("themeResetAutoBtn").classList.toggle("btn-dark", isAuto);
    $("themeResetAutoBtn").classList.toggle("btn-soft", !isAuto);

    const grid = $("adminThemeGrid");
    grid.innerHTML = ADMIN_THEME_OPTIONS.map((opt) => {
      const selected = !isAuto && mode === opt.key;
      return `
        <button type="button" class="adm-theme-tile ${selected ? "is-selected" : ""}" data-theme-pick="${esc(opt.key)}">
          <span class="adm-theme-dot" style="background:${esc(opt.color)};"></span>
          <strong>${esc(opt.short)}</strong>
          <small>${esc(opt.label)}</small>
        </button>`;
    }).join("");

    grid.querySelectorAll("[data-theme-pick]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        haptic(10);
        const pick = btn.getAttribute("data-theme-pick");
        await applyAdminPaperTheme(pick);
      });
    });
  }

  async function applyAdminPaperTheme(mode) {
    const clean = String(mode || "auto").toLowerCase();
    state.settings.paper_theme_mode = clean;
    try { localStorage.setItem("dt_server_theme", clean); } catch {}
    renderAdminThemeControl();
    await syncSettingPatch({ paper_theme_mode: clean });
    const opt = ADMIN_THEME_OPTIONS.find((x) => x.key === clean);
    showToast(clean === "auto" ? "Live Theme: 7-Day Auto Rotation ON" : `Live Theme: ${opt ? opt.label : clean}`);
  }

  function openSettingsSheet() {
    haptic(8);
    const s = state.settings;
    $("profSummaryLine").textContent = `${s.whatsapp_phone || "WhatsApp"} · ${s.care_email || "care@dharatatva.in"}`;
    $("setCodEnabled").checked = String(s.cod_enabled ?? "1") !== "0";
    $("setShowCoupon").checked = String(s.show_coupon_on_checkout ?? "1") !== "0";
    $("setCodFee").value = s.cod_fee || "40";
    $("setOnlineDisc").value = s.online_discount || "0";
    $("setFreeShip").value = s.free_shipping_min || "499";
    $("setShipFee").value = s.shipping_fee || "50";
    if ($("setLoyaltySpendUnit")) $("setLoyaltySpendUnit").value = s.loyalty_spend_unit || "100";
    if ($("setLoyaltyPtsPerUnit")) $("setLoyaltyPtsPerUnit").value = s.loyalty_pts_per_unit ?? "1";
    if ($("setTransitDays")) $("setTransitDays").value = s.default_transit_days || "4";
    if ($("setClaimWinHrs")) $("setClaimWinHrs").value = s.claim_window_hours || "48";
    if ($("setWaDetailDelay")) $("setWaDetailDelay").value = s.wa_auto_detail_delay_sec || "18";
    if ($("loyaltyRulePreview")) {
      $("loyaltyRulePreview").textContent = `₹${s.loyalty_spend_unit || "100"} = ${s.loyalty_pts_per_unit ?? "1"} Pt`;
    }
    $("setAmbientAudio").value = s.ambient_audio_url || "";
    $("ambientAudioPreview").hidden = !$("setAmbientAudio").value;
    if ($("setAmbientAudio").value) $("ambientAudioPreview").src = resolveAssetSrc($("setAmbientAudio").value);

    syncCodCollapseUI();
    syncCouponCollapseUI();
    renderCouponsList();
    renderAdminThemeControl();
    setSettingsTab(state.settingsTab);
    $("settingsBackdrop").hidden = false;
  }

  function closeSettingsSheet(withHaptic = false) {
    if (withHaptic) haptic(18);
    $("settingsBackdrop").hidden = true;
  }

  function openProfileEditSheet() {
    haptic(8);
    const s = state.settings;
    $("setWa").value = s.whatsapp_phone || "";
    $("setCareEmail").value = s.care_email || "care@dharatatva.in";
    $("setSanctumHours").value = s.sanctum_hours || "Mon–Sat · 9:30 AM – 6:30 PM";
    $("setGstin").value = s.gstin || "URP";
    $("setAddr").value = s.sender_address || "";
    $("setGoogleClientId").value = s.google_client_id || "";
    $("setWaAuthPhone").value = s.whatsapp_auth_number || "";
    $("profileBackdrop").hidden = false;
  }

  function closeProfileEditSheet(withHaptic = false) {
    if (withHaptic) haptic(18);
    $("profileBackdrop").hidden = true;
  }

  function renderCouponsList() {
    const wrap = $("couponsList");
    wrap.innerHTML = state.coupons.length
      ? state.coupons.map((c) => `
          <div class="simple-row">
            <div><strong>${esc(c.code)}</strong> · ${c.type === "percent" ? `${esc(c.value)}% OFF` : `${fmtMoney(c.value)} OFF`}<small>Min ${fmtMoney(c.min_order || 0)} · Max ${fmtMoney(c.max_discount || 0)}</small></div>
            <button type="button" class="btn-danger btn-xs" data-del-cp="${esc(c.code)}">Del</button>
          </div>`).join("")
      : '<div class="empty-msg">No coupons yet.</div>';

    wrap.querySelectorAll("[data-del-cp]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        haptic(14);
        const code = btn.getAttribute("data-del-cp");
        if (state.demoMode) { state.coupons = state.coupons.filter((x) => x.code !== code); renderCouponsList(); showToast(`Deleted ${code}`); return; }
        try {
          await api(`/api/admin/coupons?code=${encodeURIComponent(code)}`, { method: "DELETE" });
          state.coupons = state.coupons.filter((x) => x.code !== code);
          renderCouponsList();
          showToast(`Coupon ${code} deleted`);
        } catch (err) { showToast(err.message); }
      });
    });
  }

  /* ==================== PRINT 4x6 LABEL, GST INVOICE & CSV ==================== */
  function printShippingLabel(o) {
    const w = window.open("", "_blank", "width=460,height=680");
    if (!w) return;
    const items = (o.items || []).map((i) => `${esc(i.product_name)} (${esc(i.variant_label)}) ×${esc(i.qty)}`).join("<br>");
    w.document.write(`<!doctype html><html><head><title>Label ${esc(o.id)}</title><style>@page{size:4in 6in;margin:6mm}body{font-family:Arial,sans-serif;color:#111;margin:0;padding:10px}.box{border:2px solid #111;padding:12px}.top{display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #111;padding-bottom:8px}.brand{font-family:Georgia,serif;font-size:20px;font-weight:700;letter-spacing:2px}.cod{font-size:15px;font-weight:800;padding:4px 10px;border:2px solid #111}.sec{padding:10px 0;border-bottom:1px dashed #666;font-size:13px;line-height:1.45}.pin{font-size:22px;font-weight:800;letter-spacing:2px;margin-top:4px}</style></head><body><div class="box"><div class="top"><span class="brand">DHARATATVA</span><span class="cod">${esc(o.payment_mode)} ${o.payment_mode === "COD" ? fmtMoney(o.total_amount) : "PREPAID"}</span></div><div class="sec"><strong>SHIP TO:</strong><br><strong style="font-size:16px;">${esc(o.customer_name)}</strong><br>${esc(o.address_line)}<br>${esc(o.city)}, ${esc(o.state || "")}<div class="pin">PIN: ${esc(o.pincode)}</div><strong>Ph: +91 ${esc(o.customer_phone)}</strong></div><div class="sec"><strong>ORDER: ${esc(o.id)}</strong>${o.awb_number ? `<br>Courier: ${esc(o.courier_name || "")} · AWB: ${esc(o.awb_number)}` : ""}</div><div class="sec"><strong>ITEMS:</strong><br>${items}</div><div style="padding-top:8px;font-size:11px;"><strong>FROM:</strong> ${esc(state.settings.sender_address)}</div></div><script>window.onload=function(){window.print();};</script></body></html>`);
    w.document.close();
  }

  function printInvoice(o) {
    const w = window.open("", "_blank", "width=780,height=920");
    if (!w) return;
    const rows = (o.items || []).map((i, idx) => `<tr><td>${idx + 1}</td><td>${esc(i.product_name)} (${esc(i.variant_label)})</td><td>${esc(i.hsn_code || "30049011")}</td><td>${esc(i.gst_rate || 12)}%</td><td>${esc(i.qty)}</td><td>${fmtMoney(i.unit_price)}</td><td>${fmtMoney(i.line_total)}</td></tr>`).join("");
    w.document.write(`<!doctype html><html><head><title>Invoice ${esc(o.id)}</title><style>body{font-family:Arial,sans-serif;padding:28px;color:#1B2118}h1{margin:0 0 4px 0;font-family:Georgia,serif;letter-spacing:2px}table{width:100%;border-collapse:collapse;margin-top:18px;font-size:13px}th,td{border:1px solid #bbb;padding:8px;text-align:left}th{background:#DCE2C8}.totals{margin-top:16px;text-align:right;font-size:14px;line-height:1.7}</style></head><body><h1>DHARATATVA</h1><div>${esc(state.settings.sender_address)} | GST: ${esc(state.settings.gstin || "URP")}</div><hr style="margin:14px 0;"/><div style="display:flex;justify-content:space-between;font-size:13px;"><div><strong>Bill To:</strong><br>${esc(o.customer_name)}<br>${esc(o.address_line)}, ${esc(o.city)} - ${esc(o.pincode)}<br>+91 ${esc(o.customer_phone)}</div><div style="text-align:right;"><strong>Invoice #:</strong> ${esc(o.id)}<br><strong>Date:</strong> ${esc(o.created_at || "")}<br><strong>Payment:</strong> ${esc(o.payment_mode)} (${esc(o.payment_status)})</div></div><table><thead><tr><th>#</th><th>Product</th><th>HSN</th><th>GST</th><th>Qty</th><th>Rate</th><th>Total</th></tr></thead><tbody>${rows}</tbody></table><div class="totals"><div>Subtotal: ${fmtMoney(o.subtotal || o.total_amount)}</div>${Number(o.discount) > 0 ? `<div>Discount: -${fmtMoney(o.discount)}</div>` : ""}<div>Shipping: ${Number(o.shipping_fee) > 0 ? fmtMoney(o.shipping_fee) : "FREE"}</div><div style="font-size:18px;font-weight:700;margin-top:4px;">Grand Total: ${fmtMoney(o.total_amount)}</div></div><script>window.onload=function(){window.print();};</script></body></html>`);
    w.document.close();
  }

  function exportCsv(filename, headers, rows) {
    const escCsv = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const lines = [headers.map(escCsv).join(",")].concat(rows.map((r) => r.map(escCsv).join(",")));
    triggerLocalDownload(new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" }), filename);
    showToast(`Exported ${filename}`);
  }

  /* ==================== DEMO DATA ==================== */
  function initDemoData() {
    state.products = [
      { id: "men-neem-fw", category_id: "men", name: "Neem & Vetiver Face Wash", price: 349, mrp: 420, size_label: "100 ml", stock_qty: 42, batch_no: "DT26-01", gst_rate: 12, hsn_code: "30049011", image: "assets/images/prod-men-01.webp", gallery: [], video_url: "", audio_url: "", story: "Clarifying neem & cooling khus root.", herbs: ["Neem Leaf", "Vetiver Root"], is_active: 1, featured: 1, variants: [], faqs: [], reviews: [] },
      { id: "men-kokum-moist", category_id: "men", name: "Kokum & Sandalwood Moisturizer", price: 449, mrp: 540, size_label: "100 g", stock_qty: 7, batch_no: "DT26-02", gst_rate: 12, hsn_code: "30049011", image: "assets/images/prod-men-02.webp", gallery: [], video_url: "", audio_url: "", story: "Raw cold-pressed kokum butter.", herbs: ["Kokum Butter", "Sandalwood"], is_active: 1, featured: 1, variants: [], faqs: [], reviews: [] },
      { id: "health-herbocare", category_id: "health", name: "Herb-O-Care Granules", price: 549, mrp: 650, size_label: "200 g", stock_qty: 28, batch_no: "DT26-03", gst_rate: 12, hsn_code: "30049011", image: "assets/images/prod-health-01.webp", gallery: [], video_url: "", audio_url: "", story: "23-herb dark granular wellness churna.", herbs: ["Ashwagandha", "Triphala"], is_active: 1, featured: 1, variants: [], faqs: [], reviews: [] }
    ];
    state.orders = [
      { id: "DT-261221-1420", customer_name: "Dipesh Singh", customer_phone: "7610111610", address_line: "12-B Shreeji Valley, Bicholi Mardana", city: "Indore", state: "MP", pincode: "452010", subtotal: 549, discount: 0, shipping_fee: 0, total_amount: 549, payment_mode: "UPI", payment_status: "paid", order_status: "pending", courier_name: "", awb_number: "", created_at: `${dateIso(0)} 01:15`, items: [{ product_name: "Herb-O-Care Granules", variant_label: "200 g", unit_price: 549, qty: 1, line_total: 549 }] },
      { id: "DT-261220-1416", customer_name: "Dipesh Singh", customer_phone: "7610111610", address_line: "12-B Shreeji Valley, Bicholi Mardana", city: "Indore", state: "MP", pincode: "452010", subtotal: 758, discount: 25, shipping_fee: 0, total_amount: 733, payment_mode: "UPI", payment_status: "paid", order_status: "confirmed", courier_name: "", awb_number: "", created_at: `${dateIso(-1)} 19:54`, items: [{ product_name: "Neem & Vetiver Face Wash", variant_label: "100 ml", unit_price: 349, qty: 1, line_total: 349 }, { product_name: "Kokum & Sandalwood Moisturizer", variant_label: "100 g", unit_price: 449, qty: 1, line_total: 449 }] },
      { id: "DT-261219-4821", customer_name: "Ananya Verma", customer_phone: "9826012345", address_line: "42 Arera Colony", city: "Bhopal", state: "MP", pincode: "462016", subtotal: 848, discount: 0, shipping_fee: 0, total_amount: 848, payment_mode: "COD", payment_status: "pending", order_status: "packed", courier_name: "", awb_number: "", created_at: `${dateIso(-2)} 14:15`, items: [{ product_name: "Kokum & Sandalwood Moisturizer", variant_label: "100 g", unit_price: 449, qty: 2, line_total: 898 }] }
    ];
    state.customers = [];
    state.coupons = [{ code: "EARTH10", type: "percent", value: 10, min_order: 499, max_discount: 200 }];
    state.tasks = loadLocal("dt_admin_tasks", []);
  }

  /* ==================== BOOT & EVENT BINDING ==================== */
  async function boot() {
    state.tasks = loadLocal("dt_admin_tasks", []);
    updateLiveClock();
    setInterval(updateLiveClock, 30000);
    updateTaskChipsUI();

    // Main 3-Tab Bottom Capsule
    document.querySelectorAll("[data-main-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        haptic(8);
        state.mainTab = btn.getAttribute("data-main-tab");
        if (state.mainTab === "orders" && state.subTab.orders === "new") state.ordStageFilter = "active";
        syncVisibleView();
      });
    });

    // Clickable Hero Metrics, Pipeline 3x2 Tiles & Quick Jump Pills
    $("heroTodaySalesBtn").addEventListener("click", () => handleQuickJump("sales-today"));
    $("heroTodayOrdBtn").addEventListener("click", () => handleQuickJump("sales-today"));
    $("heroUpiBtn").addEventListener("click", () => handleQuickJump("sales-upi"));
    $("heroCodBtn").addEventListener("click", () => handleQuickJump("sales-cod"));
    $("hdrOrdersBtn").addEventListener("click", () => { haptic(8); state.mainTab = "orders"; state.subTab.orders = "new"; state.ordStageFilter = "active"; syncVisibleView(); });
    $("dashPendingPill").addEventListener("click", () => { haptic(8); state.mainTab = "orders"; state.subTab.orders = "new"; state.ordStageFilter = "active"; syncVisibleView(); });

    document.querySelectorAll("[data-jump]").forEach((el) => {
      el.addEventListener("click", () => handleQuickJump(el.getAttribute("data-jump")));
    });
    document.querySelectorAll("[data-pipe-stage]").forEach((tile) => {
      tile.addEventListener("click", () => jumpToStage(tile.getAttribute("data-pipe-stage")));
    });

    // Header Actions
    $("openSettingsTrigger").addEventListener("click", openSettingsSheet);
    $("closeSettingsBtn").addEventListener("click", () => closeSettingsSheet(true));
    $("settingsBackdrop").addEventListener("click", (e) => { if (e.target === $("settingsBackdrop")) nudgeSheet("settingsPanel"); });
    $("refreshBtn").addEventListener("click", () => { haptic(8); refreshAllLiveData(true); });

    // Customer Detail Ledger Sheet & Invoice Preview Sheet (Backdrop Locked + Haptic Close!)
    $("closeCustDetailBtn").addEventListener("click", () => closeCustomerDetailSheet(true));
    $("custDetailBackdrop").addEventListener("click", (e) => { if (e.target === $("custDetailBackdrop")) nudgeSheet("custDetailPanel"); });
    $("cdWaBtn").addEventListener("click", () => {
      const b = buildCustomerBunches().find((x) => x.phone === state.activeCustPhone);
      if (b) openWaMessage(b.phone, `Namaste ${b.name} ji 🌿\nDharatatva se aapse judne ke liye dhanyavaad!`);
    });
    $("cdExportCsvBtn").addEventListener("click", () => {
      const b = buildCustomerBunches().find((x) => x.phone === state.activeCustPhone);
      if (!b) return;
      exportCsv(`customer-${slugify(b.name)}-${b.phone}.csv`,
        ["Order ID", "Date", "Status", "Payment", "Total", "Items", "Address", "City", "Pincode"],
        b.orders.map((o) => [
          o.id, o.created_at, o.order_status, o.payment_mode, o.total_amount,
          (o.items || []).map((i) => `${i.product_name} (${i.variant_label}) x${i.qty}`).join("; "),
          o.address_line, o.city, o.pincode
        ]));
    });
    $("cdExportVcfBtn").addEventListener("click", () => {
      const b = buildCustomerBunches().find((x) => x.phone === state.activeCustPhone);
      if (b) exportVcfContacts([b], `${slugify(b.name)}-${b.phone}.vcf`);
    });

    $("closeInvoiceBtn").addEventListener("click", () => closeInvoicePreviewSheet(true));
    $("invoiceBackdrop").addEventListener("click", (e) => { if (e.target === $("invoiceBackdrop")) nudgeSheet("invoicePanel"); });
    $("invPrintBtn").addEventListener("click", () => {
      const o = state.orders.find((x) => x.id === state.activeInvoiceId);
      if (o) printInvoice(o);
    });
    $("invLabelBtn").addEventListener("click", () => {
      const o = state.orders.find((x) => x.id === state.activeInvoiceId);
      if (o) printShippingLabel(o);
    });
    $("invWaSendBtn").addEventListener("click", () => {
      const o = state.orders.find((x) => x.id === state.activeInvoiceId);
      if (!o) return;
      const lines = (o.items || []).map((i) => `• ${i.product_name} (${i.variant_label}) ×${i.qty} = ${fmtMoney(i.line_total)}`).join("\n");
      openWaMessage(o.customer_phone, `*DHARATATVA — Order Bill*\nOrder: *${o.id}*\n\n${lines}\n\n*Grand Total: ${fmtMoney(o.total_amount)}* (${o.payment_mode})\nDhanyavaad ${o.customer_name} ji 🌿`);
    });

    // Undo Snackbar
    $("undoActionBtn").addEventListener("click", () => {
      haptic(10);
      if (typeof state.undoFn === "function") state.undoFn();
      $("undoSnackbar").classList.remove("is-show");
      state.undoFn = null;
    });

    // Tasks & Instant Voice Reminders
    $("taskInput").addEventListener("input", () => {
      const parsed = parseSmartSchedule($("taskInput").value);
      if (parsed.date && !state.taskDraftDate) state.taskDraftDate = parsed.date;
      if (parsed.time && !state.taskDraftTime) state.taskDraftTime = parsed.time;
      updateTaskChipsUI();
    });
    $("taskInput").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); addTaskFromComposer(); } });
    $("taskVoiceBtn").addEventListener("click", toggleTaskVoice);
    $("taskSaveBtn").addEventListener("click", addTaskFromComposer);
    $("taskDateInput").addEventListener("change", () => { state.taskDraftDate = $("taskDateInput").value; updateTaskChipsUI(); });
    $("taskTimeInput").addEventListener("change", () => { state.taskDraftTime = $("taskTimeInput").value; updateTaskChipsUI(); });

    // Settings & Profile
    $("settingsSegTabs").querySelectorAll("[data-stab]").forEach((b) => {
      b.addEventListener("click", () => { haptic(6); setSettingsTab(b.getAttribute("data-stab")); });
    });
    $("setCodEnabled").addEventListener("change", async () => {
      haptic(10); syncCodCollapseUI();
      const on = $("setCodEnabled").checked;
      await syncSettingPatch({ cod_enabled: on ? "1" : "0" });
      showToast(on ? "COD Enabled" : "COD Disabled (Red pincode notice active)");
    });
    $("setShowCoupon").addEventListener("change", async () => {
      haptic(10); syncCouponCollapseUI();
      const on = $("setShowCoupon").checked;
      await syncSettingPatch({ show_coupon_on_checkout: on ? "1" : "0" });
      showToast(on ? "Coupons Enabled on Checkout" : "Coupons Hidden on Checkout");
    });
    $("setAutoDayTheme").addEventListener("change", async () => {
      haptic(10);
      await applyAdminPaperTheme($("setAutoDayTheme").checked ? "auto" : "normal");
    });
    $("themeResetAutoBtn").addEventListener("click", async () => {
      haptic(10);
      await applyAdminPaperTheme("auto");
    });

    $("openProfileEditBtn").addEventListener("click", openProfileEditSheet);
    $("closeProfileBtn").addEventListener("click", () => closeProfileEditSheet(true));
    $("profileBackdrop").addEventListener("click", (e) => { if (e.target === $("profileBackdrop")) nudgeSheet("profilePanel"); });

    $("uploadAmbientAudio").addEventListener("change", async (e) => {
      const f = e.target.files && e.target.files[0]; if (!f) return;
      const url = await processAndStoreMedia(f, "audio", false);
      if (url) { $("setAmbientAudio").value = url; $("ambientAudioPreview").src = URL.createObjectURL(f); $("ambientAudioPreview").hidden = false; }
      e.target.value = "";
    });
    $("settingsForm").addEventListener("submit", async (e) => {
      e.preventDefault(); haptic(12);
      await syncSettingPatch({
        cod_enabled: $("setCodEnabled").checked ? "1" : "0",
        cod_fee: $("setCodFee").value,
        online_discount: $("setOnlineDisc").value,
        free_shipping_min: $("setFreeShip").value,
        shipping_fee: $("setShipFee").value,
        loyalty_spend_unit: $("setLoyaltySpendUnit") ? String(Math.max(10, Number($("setLoyaltySpendUnit").value) || 100)) : "100",
        loyalty_pts_per_unit: $("setLoyaltyPtsPerUnit") ? String(Math.max(0, Number($("setLoyaltyPtsPerUnit").value) || 0)) : "1",
        default_transit_days: $("setTransitDays") ? String(Math.max(1, Math.min(20, Number($("setTransitDays").value) || 4))) : "4",
        claim_window_hours: $("setClaimWinHrs") ? String(Math.max(12, Math.min(720, Number($("setClaimWinHrs").value) || 48))) : "48",
        wa_auto_detail_delay_sec: $("setWaDetailDelay") ? String(Math.max(5, Math.min(25, Number($("setWaDetailDelay").value) || 18))) : "18",
        ambient_audio_url: $("setAmbientAudio").value.trim()
      });
      if ($("loyaltyRulePreview") && $("setLoyaltySpendUnit") && $("setLoyaltyPtsPerUnit")) {
        $("loyaltyRulePreview").textContent = `₹${$("setLoyaltySpendUnit").value || 100} = ${$("setLoyaltyPtsPerUnit").value || 0} Pt`;
      }
      showToast("Checkout settings saved live!");
    });
    $("profileForm").addEventListener("submit", async (e) => {
      e.preventDefault(); haptic(12);
      const settings = {
        whatsapp_phone: $("setWa").value.trim().replace(/\D/g, ""),
        care_email: $("setCareEmail").value.trim(),
        sanctum_hours: $("setSanctumHours").value.trim(),
        gstin: $("setGstin").value.trim(),
        sender_address: $("setAddr").value.trim(),
        google_client_id: $("setGoogleClientId").value.trim(),
        whatsapp_auth_number: $("setWaAuthPhone").value.trim().replace(/\D/g, "")
      };
      await syncSettingPatch(settings);
      $("profSummaryLine").textContent = `${settings.whatsapp_phone || "WhatsApp"} · ${settings.care_email || "care@dharatatva.in"}`;
      closeProfileEditSheet(false);
      showToast("Store profile updated!");
    });
    $("couponForm").addEventListener("submit", async (e) => {
      e.preventDefault(); haptic(10);
      const payload = {
        code: $("cpCode").value.trim().toUpperCase(),
        type: $("cpType").value,
        value: Number.parseInt($("cpVal").value, 10),
        min_order: Number.parseInt($("cpMin").value, 10) || 0,
        max_discount: Number.parseInt($("cpMax").value, 10) || 0
      };
      if (state.demoMode) {
        state.coupons = state.coupons.filter((c) => c.code !== payload.code);
        state.coupons.unshift(payload);
        $("cpCode").value = ""; renderCouponsList(); showToast(`Saved ${payload.code}`); return;
      }
      try {
        await api("/api/admin/coupons", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
        $("cpCode").value = "";
        const res = await api("/api/admin/coupons");
        state.coupons = res.coupons || [];
        renderCouponsList();
        showToast(`Coupon ${payload.code} active!`);
      } catch (err) { showToast(err.message); }
    });

    // Products Grid, Quick Sheet & Full Modal
    $("noR2ModeToggle").addEventListener("change", () => {
      state.noR2Mode = $("noR2ModeToggle").checked;
      showToast(state.noR2Mode ? "Zero-R2 Export ON" : "Cloudflare R2 ON");
    });
    $("prodCatFilter").querySelectorAll("[data-pcat]").forEach((b) => {
      b.addEventListener("click", () => { haptic(6); state.prodCatFilter = b.getAttribute("data-pcat"); renderProductsGrid(); });
    });
    $("fabAddProduct").addEventListener("click", () => { haptic(10); openProductModal(null, false); });

    $("closeQuickProdBtn").addEventListener("click", () => closeQuickProdSheet(true));
    $("quickProdBackdrop").addEventListener("click", (e) => { if (e.target === $("quickProdBackdrop")) nudgeSheet("quickProdPanel"); });
    $("qpStockDec").addEventListener("click", () => { $("qpStock").value = Math.max(0, (Number($("qpStock").value) || 0) - 1); });
    $("qpStockInc").addEventListener("click", () => { $("qpStock").value = (Number($("qpStock").value) || 0) + 1; });
    $("qpSaveBtn").addEventListener("click", saveQuickProdChanges);
    $("qpFullEditBtn").addEventListener("click", () => { const p = state.products.find((x) => x.id === state.quickProdId); if (p) openProductModal(p, false); });

    const handleCloneSwipe = () => {
      if (Number($("qpCloneSlider").value) >= 88) {
        haptic(18);
        const p = state.products.find((x) => x.id === state.quickProdId);
        $("qpCloneSlider").value = "0";
        if (p) openProductModal(p, true);
      } else $("qpCloneSlider").value = "0";
    };
    const handleDeleteSwipe = () => {
      if (Number($("qpDeleteSlider").value) >= 88) deleteProductById(state.quickProdId);
      else $("qpDeleteSlider").value = "0";
    };
    $("qpCloneSlider").addEventListener("change", handleCloneSwipe);
    $("qpCloneSlider").addEventListener("touchend", handleCloneSwipe);
    $("qpDeleteSlider").addEventListener("change", handleDeleteSwipe);
    $("qpDeleteSlider").addEventListener("touchend", handleDeleteSwipe);

    $("closeProdModalBtn").addEventListener("click", () => closeProductModal(true));
    $("cancelProdBtn").addEventListener("click", () => closeProductModal(true));
    $("prodModalBackdrop").addEventListener("click", (e) => { if (e.target === $("prodModalBackdrop")) nudgeSheet("prodModal"); });
    $("prodForm").addEventListener("submit", handleSaveProduct);
    $("pfImage").addEventListener("input", () => updateImgPreview($("pfImage").value.trim()));
    $("pfAudio").addEventListener("input", () => { const u = $("pfAudio").value.trim(); $("pfAudioPreview").hidden = !u; if (u) $("pfAudioPreview").src = resolveAssetSrc(u); });
    $("uploadMainFile").addEventListener("change", async (e) => { const f = e.target.files[0]; if (!f) return; const u = await processAndStoreMedia(f, "products", true); if (u) { $("pfImage").value = u; updateImgPreview(u); } e.target.value = ""; });
    $("uploadGalFile").addEventListener("change", async (e) => { const f = e.target.files[0]; if (!f) return; const u = await processAndStoreMedia(f, "gallery", true); if (u) { const c = $("pfGallery").value.trim(); $("pfGallery").value = c ? `${c}\n${u}` : u; } e.target.value = ""; });
    $("uploadVideoFile").addEventListener("change", async (e) => { const f = e.target.files[0]; if (!f) return; const u = await processAndStoreMedia(f, "reels", false); if (u) $("pfVideo").value = u; e.target.value = ""; });
    if ($("uploadShareFile")) $("uploadShareFile").addEventListener("change", async (e) => { const f = e.target.files[0]; if (!f) return; const u = await processAndStoreMedia(f, "share", true); if (u) { $("pfShareImage").value = u; showToast("Wide WhatsApp share banner ready!"); } e.target.value = ""; });
    $("uploadAudioFile").addEventListener("change", async (e) => { const f = e.target.files[0]; if (!f) return; const u = await processAndStoreMedia(f, "audio", false); if (u) { $("pfAudio").value = u; $("pfAudioPreview").src = URL.createObjectURL(f); $("pfAudioPreview").hidden = false; } e.target.value = ""; });
    $("addVariantRowBtn").addEventListener("click", () => addVariantRow({}));
    // V101: Variant presets removed — size variants are added manually via "+ Row".
    $("addFaqRowBtn").addEventListener("click", () => addFaqRow({}));
    $("addRevRowBtn").addEventListener("click", () => addReviewRow({}));

    // Orders Stage Filter Chips & Search
    $("ordSearchInput").addEventListener("input", renderOrders);
    $("ordStageChips").querySelectorAll("[data-ostage]").forEach((b) => {
      b.addEventListener("click", () => {
        haptic(6);
        state.ordStageFilter = b.getAttribute("data-ostage");
        renderOrders();
      });
    });
    if ($("openManifestsBtn")) $("openManifestsBtn").addEventListener("click", () => { haptic(8); openManifestsSheet(); });
    if ($("closeAwbScanBtn")) $("closeAwbScanBtn").addEventListener("click", stopAwbScanner);
    if ($("cancelAwbScanBtn")) $("cancelAwbScanBtn").addEventListener("click", stopAwbScanner);
    if ($("awbScanBackdrop")) $("awbScanBackdrop").addEventListener("click", (e) => { if (e.target === $("awbScanBackdrop")) stopAwbScanner(); });
    document.querySelectorAll("#v81ActionCenter [data-act-jump]").forEach((tile) => {
      tile.addEventListener("click", () => {
        const target = tile.getAttribute("data-act-jump");
        haptic(8);
        if (target === "stock") {
          state.mainTab = "shop"; state.subTab.shop = "products"; state.prodCatFilter = "low";
          syncVisibleView();
        } else {
          jumpToStage(target);
        }
      });
    });
    if ($("closeManifestsBtn")) $("closeManifestsBtn").addEventListener("click", () => { $("manifestsBackdrop").hidden = true; });
    if ($("manifestsBackdrop")) $("manifestsBackdrop").addEventListener("click", (e) => { if (e.target === $("manifestsBackdrop")) $("manifestsBackdrop").hidden = true; });
    if ($("custRadarChips")) {
      $("custRadarChips").querySelectorAll("[data-cradar]").forEach((b) => {
        b.addEventListener("click", () => {
          haptic(6);
          state.custRadarFilter = b.getAttribute("data-cradar");
          renderCustomers();
        });
      });
    }
    if ($("exportSilentCsvBtn")) {
      $("exportSilentCsvBtn").addEventListener("click", () => {
        const retMap = computeCustomerRetentionMap();
        const rows = buildCustomerBunches()
          .map((c) => Object.assign({}, c, { retention: retMap[c.phone] || null }))
          .filter((c) => c.retention && (c.retention.overdueDays > 0 || c.retention.isDue));
        if (!rows.length) { showToast("Abhi koi silent ya due customer nahi hai."); return; }
        exportCsv(`dharatatva-silent-refill-${dateIso(0)}.csv`,
          ["Name", "Phone", "City", "Last Product", "Status", "Overdue Days", "Orders", "Lifetime Spent"],
          rows.map((c) => [c.name, c.phone, c.city, c.retention.productName, c.retention.overdueDays > 0 ? "Silent Overdue" : "Due Soon", c.retention.overdueDays || 0, c.orderCount, c.totalSpent])
        );
      });
    }

    // Sales Filters, Analytics Tabs & CSV/VCF Exports
    $("custSearchInput").addEventListener("input", renderCustomers);
    $("salesRangeChips").querySelectorAll("[data-srange]").forEach((b) => {
      b.addEventListener("click", () => { state.salesRange = b.getAttribute("data-srange"); renderSalesOverview(); });
    });
    $("salesModeChips").querySelectorAll("[data-smode]").forEach((b) => {
      b.addEventListener("click", () => { state.salesMode = b.getAttribute("data-smode"); renderSalesOverview(); });
    });
    $("salesAnalyticsTabs").querySelectorAll("[data-sview]").forEach((b) => {
      b.addEventListener("click", () => { haptic(6); state.salesSubView = b.getAttribute("data-sview"); renderSalesOverview(); });
    });

    $("exportOrdersCsvBtn").addEventListener("click", () => {
      exportCsv(`dharatatva-orders-${dateIso(0)}.csv`,
        ["Order ID", "Date", "Customer", "Phone", "Address", "City", "Pincode", "Payment", "Status", "Total", "Courier", "AWB"],
        state.orders.map((o) => [o.id, o.created_at, o.customer_name, o.customer_phone, o.address_line, o.city, o.pincode, o.payment_mode, o.order_status, o.total_amount, o.courier_name, o.awb_number]));
    });
    $("exportCustCsvBtn").addEventListener("click", () => {
      const bunches = buildCustomerBunches();
      exportCsv(`dharatatva-customers-${dateIso(0)}.csv`,
        ["Name", "Phone", "City", "Pincode", "Address", "Order Count", "Lifetime Spent", "Regular Items"],
        bunches.map((c) => [c.name, c.phone, c.city, c.pincode, c.address, c.orderCount, c.totalSpent, c.regularItems.map((i) => `${i.name} x${i.qty}`).join("; ")]));
    });
    $("exportCustVcfBtn").addEventListener("click", () => {
      exportVcfContacts(buildCustomerBunches(), `dharatatva-customers-${dateIso(0)}.vcf`);
    });
    $("exportProdAnalyticsBtn").addEventListener("click", () => {
      const rows = computeProductAnalytics(getSalesFilteredOrders());
      exportCsv(`dharatatva-product-sales-${dateIso(0)}.csv`,
        ["Product", "Units Sold", "Orders", "Unique Users", "Revenue (INR)"],
        rows.map((r) => [r.name, r.qty, r.orders, r.users, r.revenue]));
    });
    $("exportCityAnalyticsBtn").addEventListener("click", () => {
      const rows = computeCityAnalytics(getSalesFilteredOrders());
      exportCsv(`dharatatva-city-sales-${dateIso(0)}.csv`,
        ["City", "Orders", "Unique Users", "Revenue (INR)"],
        rows.map((r) => [r.city, r.orders, r.users, r.revenue]));
    });
    $("backupJsonBtn").addEventListener("click", () => {
      const dump = { exportedAt: new Date().toISOString(), settings: state.settings, products: state.products, orders: state.orders, customers: buildCustomerBunches(), coupons: state.coupons, tasks: state.tasks };
      triggerLocalDownload(new Blob([JSON.stringify(dump, null, 2)], { type: "application/json" }), `dharatatva-backup-${dateIso(0)}.json`);
      showToast("Backup downloaded!");
    });

    // Login / Logout / Demo
    $("loginForm").addEventListener("submit", async (e) => {
      e.preventDefault(); $("loginError").hidden = true;
      try {
        await api("/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password: $("adminPassInput").value }) });
        state.demoMode = false; showAdminShell(); await refreshAllLiveData(false);
      } catch (err) { $("loginError").textContent = err.message || "Invalid password"; $("loginError").hidden = false; }
    });
    $("enterDemoBtn").addEventListener("click", () => {
      state.demoMode = true; state.noR2Mode = true; $("noR2ModeToggle").checked = true;
      initDemoData(); showAdminShell(); syncVisibleView(); showToast("Preview open!");
    });
    $("logoutBtn").addEventListener("click", async () => {
      haptic(14);
      if (!state.demoMode) { try { await api("/api/admin/logout", { method: "POST" }); } catch {} }
      state.demoMode = false; showLoginGate();
    });

    // Session Probe
    try {
      const res = await fetch("/api/admin/session", { credentials: "same-origin" });
      if (res.ok) {
        const d = await res.json();
        if (d && d.authenticated) { showAdminShell(); await refreshAllLiveData(false); return; }
      } else if (res.status === 404 || res.status === 405) { $("demoNoticeBox").hidden = false; }
    } catch { $("demoNoticeBox").hidden = false; }
    showLoginGate();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
