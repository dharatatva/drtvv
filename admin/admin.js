/**
 * Dharatatva Admin Controller — v36 Sweet & Simple Reference Reset
 * - 2-Tier Curved Shrinking/Expanding Capsule Navigation
 * - 100% Reference-Matched Voice Tasks & Reminders (Continuous Speech + Hinglish/English Date/Time Auto-Parse + Undo Snackbar)
 * - Segregated Tabbed Settings Sheet (Checkout | Coupons | Pages) + Dedicated Edit Store Profile Sheet
 * - Minimal COD & Coupon Switches (Auto Red Pincode Unserviceable Message on Storefront)
 * - Compact + Expense Sheet, 3-Col Product Grid + Quick Sheet + Slide-to-Delete, One-Screen Order Command
 */
(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);

  const ICONS = {
    data: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"></rect><rect x="14" y="3" width="7" height="7" rx="1"></rect><rect x="14" y="14" width="7" height="7" rx="1"></rect><rect x="3" y="14" width="7" height="7" rx="1"></rect></svg>',
    products: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"></path><polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline><line x1="12" y1="22.08" x2="12" y2="12"></line></svg>',
    newOrd: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"></circle><polyline points="12 7 12 12 15 14"></polyline></svg>',
    shipped: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M14 17H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h9v12Z"></path><path d="M14 9h4l3 3v4a1 1 0 0 1-1 1h-1"></path><circle cx="7.5" cy="17.5" r="2"></circle><circle cx="16.5" cy="17.5" r="2"></circle></svg>',
    allOrd: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><line x1="8" y1="6" x2="21" y2="6"></line><line x1="8" y1="12" x2="21" y2="12"></line><line x1="8" y1="18" x2="21" y2="18"></line><line x1="3" y1="6" x2="3.01" y2="6"></line><line x1="3" y1="12" x2="3.01" y2="12"></line><line x1="3" y1="18" x2="3.01" y2="18"></line></svg>',
    overview: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="20" x2="18" y2="10"></line><line x1="12" y1="20" x2="12" y2="4"></line><line x1="6" y1="20" x2="6" y2="14"></line></svg>',
    customers: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M22 21v-2a4 4 0 0 0-3-3.87"></path></svg>',
    expenses: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="6" width="20" height="12" rx="3"></rect><circle cx="12" cy="12" r="2"></circle></svg>'
  };

  const SUB_TABS = {
    shop: [
      { id: "data", label: "Data", icon: ICONS.data },
      { id: "products", label: "Product", icon: ICONS.products }
    ],
    orders: [
      { id: "new", label: "New", icon: ICONS.newOrd },
      { id: "shipped", label: "Shipped", icon: ICONS.shipped },
      { id: "all", label: "All", icon: ICONS.allOrd }
    ],
    sales: [
      { id: "overview", label: "Overview", icon: ICONS.overview },
      { id: "customers", label: "Customers", icon: ICONS.customers },
      { id: "expenses", label: "Expenses", icon: ICONS.expenses }
    ]
  };

  const CURVE_X = { shop: "22%", orders: "50%", sales: "78%" };

  const state = {
    demoMode: false,
    noR2Mode: false,
    mainTab: "shop",
    subTab: { shop: "data", orders: "new", sales: "overview" },
    settingsTab: "checkout",
    cmsPageKey: "about",
    expCat: "Packaging",
    prodCatFilter: "all",
    salesRange: "7d",
    salesMode: "all",
    quickProdId: "",
    taskDraftDate: "",
    taskDraftTime: "",
    products: [],
    orders: [],
    customers: [],
    coupons: [],
    tasks: [],
    expenses: [],
    pages: {},
    settings: {
      brand_name: "Dharatatva",
      whatsapp_phone: "919800000000",
      care_email: "care@dharatatva.com",
      sanctum_hours: "Mon–Sat · 9:30 AM – 6:30 PM",
      cod_enabled: "1",
      show_coupon_on_checkout: "1",
      online_discount: "0",
      cod_fee: "40",
      free_shipping_min: "499",
      shipping_fee: "50",
      gstin: "URP",
      sender_address: "Dharatatva Apothecary, Bicholi Mardana, Indore, MP - 452016",
      ambient_audio_url: "",
      pages_json: "{}"
    },
    kpi: {},
    lowStock: [],
    refillDue: [],
    toastTimer: null,
    undoTimer: null,
    undoFn: null,
    mediaRecorder: null,
    recChunks: [],
    recTimer: null,
    recSecs: 0,
    speechRec: null,
    speechBaseText: ""
  };

  function haptic(ms = 10) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch {} }

  function esc(str) {
    return String(str === null || str === undefined ? "" : str)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function fmtMoney(n) { return "₹" + Number(n || 0).toLocaleString("en-IN"); }
  function fmtSize(b) { return !b ? "0 KB" : b >= 1048576 ? (b / 1048576).toFixed(2) + " MB" : Math.round(b / 1024) + " KB"; }
  function slugify(s) { return String(s || "asset").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 32) || "asset"; }
  function dateIso(offsetDays = 0) {
    const d = new Date(Date.now() + offsetDays * 86400000);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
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
    }, 5200);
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

  /* ==================== SMART VOICE & NATURAL LANGUAGE DATE/TIME PARSER (Reference 00:16 - 00:42!) ==================== */
  function parseSmartSchedule(rawText) {
    const low = String(rawText || "").toLowerCase();
    let foundDate = null;
    let foundTime = null;

    if (/\b(parso|day after tomorrow)\b/.test(low)) foundDate = dateIso(2);
    else if (/\b(kal|tomorrow)\b/.test(low)) foundDate = dateIso(1);
    else if (/\b(aaj|today)\b/.test(low)) foundDate = dateIso(0);

    // Match patterns like "sham 8:30 baje", "subah 9 baje", "5:15 pm", "8:30 baje", "raat 10 baje", "at 6 pm"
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
          else if (!hasMorning && hh >= 1 && hh <= 7) hh += 12; // Natural daytime/evening default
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
    if (!SR) {
      showToast("Voice typing browser mein supported nahi — keyboard mic use karein.");
      return;
    }
    if (state.speechRec) {
      haptic(8);
      stopTaskVoice();
      return;
    }

    haptic(10);
    const rec = new SR();
    rec.lang = "en-IN";
    rec.continuous = true;
    rec.interimResults = true;
    state.speechRec = rec;
    state.speechBaseText = ($("taskInput").value || "").trim();

    $("taskVoiceBtn").classList.add("is-listening");
    $("taskInputBox").classList.add("is-listening");
    $("taskInput").placeholder = "Listening... speak task or reminder";

    rec.onresult = (ev) => {
      let spoken = "";
      for (let i = 0; i < ev.results.length; i++) {
        spoken += ev.results[i][0].transcript;
      }
      const combined = state.speechBaseText ? `${state.speechBaseText} ${spoken.trim()}` : spoken.trim();
      $("taskInput").value = combined;

      const parsed = parseSmartSchedule(combined);
      if (parsed.date) state.taskDraftDate = parsed.date;
      if (parsed.time) state.taskDraftTime = parsed.time;
      updateTaskChipsUI();
    };

    rec.onerror = () => {
      stopTaskVoice();
      showToast("Voice capture ruk gaya — dobara mic tap karein.");
    };
    rec.onend = () => {
      stopTaskVoice();
    };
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
    const finalDate = state.taskDraftDate || parsed.date || dateIso(0);
    const finalTime = state.taskDraftTime || parsed.time || "";

    state.tasks.unshift({
      id: Date.now().toString(36),
      text: txt,
      date: finalDate,
      time: finalTime,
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
        haptic(10);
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

  async function toggleMicRecording() {
    const btn = $("micRecordBtn");
    if (state.mediaRecorder && state.mediaRecorder.state === "recording") {
      state.mediaRecorder.stop();
      clearInterval(state.recTimer);
      btn.textContent = "🎙 Record";
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === "undefined") {
      showToast("Mic recording unsupported — MP3 upload karein.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      const mime = MediaRecorder.isTypeSupported("audio/mp4") ? "audio/mp4" : MediaRecorder.isTypeSupported("audio/webm;codecs=opus") ? "audio/webm;codecs=opus" : "";
      const mr = mime ? new MediaRecorder(stream, { mimeType: mime, audioBitsPerSecond: 48000 }) : new MediaRecorder(stream);
      state.mediaRecorder = mr; state.recChunks = []; state.recSecs = 0;
      mr.ondataavailable = (ev) => { if (ev.data && ev.data.size > 0) state.recChunks.push(ev.data); };
      mr.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const ext = (mr.mimeType || "").includes("mp4") ? "m4a" : "webm";
        const blob = new Blob(state.recChunks, { type: mr.mimeType || "audio/webm" });
        const recFile = new File([blob], `${slugify($("pfName").value || "product")}-voice.${ext}`, { type: blob.type });
        $("pfAudioPreview").src = URL.createObjectURL(blob);
        $("pfAudioPreview").hidden = false;
        const url = await processAndStoreMedia(recFile, "audio", false);
        if (url) $("pfAudio").value = url;
      };
      mr.start();
      btn.textContent = "■ Stop (0s)";
      state.recTimer = setInterval(() => {
        state.recSecs += 1;
        btn.textContent = `■ Stop (${state.recSecs}s)`;
        if (state.recSecs >= 60 && mr.state === "recording") mr.stop();
      }, 1000);
    } catch { showToast("Mic permission denied."); }
  }

  /* ==================== 2-TIER CURVED SHRINKING/EXPANDING NAVIGATION ==================== */
  function showLoginGate() { $("loginGate").hidden = false; $("adminShell").hidden = true; }
  function showAdminShell() {
    $("loginGate").hidden = true;
    $("adminShell").hidden = false;
    $("headerSubLbl").textContent = state.demoMode ? "▸ Preview Mode" : "▸ My Profile";
  }

  function renderSubNav(animatePop = false) {
    const subs = SUB_TABS[state.mainTab] || [];
    const curSub = state.subTab[state.mainTab];
    const pill = $("subNavPill");
    pill.style.setProperty("--curve-x", CURVE_X[state.mainTab] || "50%");

    if (animatePop) {
      pill.style.animation = "none";
      void pill.offsetWidth;
      pill.style.animation = "";
    }

    pill.innerHTML = subs.map((s) =>
      `<button type="button" class="sub-nav-btn ${s.id === curSub ? "is-active" : ""}" data-sub="${s.id}" aria-label="${esc(s.label)}">
        ${s.icon}<span class="sn-lbl">${esc(s.label)}</span>
      </button>`
    ).join("");

    pill.querySelectorAll("[data-sub]").forEach((btn) => {
      btn.addEventListener("click", () => {
        haptic(8);
        state.subTab[state.mainTab] = btn.getAttribute("data-sub");
        syncVisibleView(false);
      });
    });
  }

  function syncVisibleView(mainSwitched = false) {
    const mt = state.mainTab;
    const st = state.subTab[mt];

    document.querySelectorAll("[data-main-tab]").forEach((b) => {
      b.classList.toggle("is-active", b.getAttribute("data-main-tab") === mt);
    });
    renderSubNav(mainSwitched);

    const activeViewId = mt === "orders" ? "view-orders" : `view-${mt}-${st}`;
    document.querySelectorAll(".view-panel").forEach((v) => { v.hidden = v.id !== activeViewId; });

    // Seamless olive header tint on hero views, flat ivory on Product/Orders lists!
    const hasHero = activeViewId === "view-shop-data" || mt === "sales";
    $("adminShell").classList.toggle("is-flat-hdr", !hasHero);

    $("fabAddProduct").hidden = !(mt === "shop" && st === "products");
    $("adminScrollStage").scrollTop = 0;

    if (mt === "shop" && st === "data") renderShopData();
    else if (mt === "shop" && st === "products") renderProductsGrid();
    else if (mt === "orders") renderOrders();
    else if (mt === "sales" && st === "overview") renderSalesOverview();
    else if (mt === "sales" && st === "customers") renderCustomers();
    else if (mt === "sales" && st === "expenses") renderExpenses();
  }

  async function refreshAllLiveData(showFeedback = false) {
    if (state.demoMode) {
      syncVisibleView(false);
      if (showFeedback) showToast("Refreshed (Preview)");
      return;
    }
    const rbtn = $("refreshBtn");
    rbtn.classList.add("is-spinning");
    try {
      const [dashRes, prodRes, ordRes, custRes, setRes] = await Promise.all([
        api("/api/admin/dashboard").catch(() => ({ kpi: {}, lowStock: [], refillDue: [] })),
        api("/api/admin/products").catch(() => ({ products: [] })),
        api("/api/admin/orders?status=all").catch(() => ({ orders: [] })),
        api("/api/admin/customers").catch(() => ({ customers: [] })),
        api("/api/admin/coupons").catch(() => ({ coupons: [], settings: {} }))
      ]);

      state.kpi = dashRes.kpi || {};
      state.lowStock = dashRes.lowStock || [];
      state.refillDue = dashRes.refillDue || [];
      state.products = prodRes.products || [];
      state.orders = ordRes.orders || [];
      state.customers = custRes.customers || [];
      state.coupons = setRes.coupons || [];
      state.settings = Object.assign({}, state.settings, setRes.settings || {});

      try { state.pages = JSON.parse(state.settings.pages_json || "{}") || {}; } catch { state.pages = {}; }
      try {
        const rt = JSON.parse(state.settings.admin_tasks_json || "[]");
        if (Array.isArray(rt)) state.tasks = rt;
      } catch {}
      try {
        const re = JSON.parse(state.settings.admin_expenses_json || "[]");
        if (Array.isArray(re)) state.expenses = re;
      } catch {}

      updatePendingCounts();
      syncVisibleView(false);
      if (showFeedback) showToast("Synced live!");
    } catch (err) {
      showToast(err.message || "Refresh failed");
    } finally {
      rbtn.classList.remove("is-spinning");
    }
  }

  function updatePendingCounts() {
    const pend = state.orders.filter((o) => o.order_status === "pending" || o.order_status === "confirmed").length;
    $("navPendingBadge").hidden = pend <= 0;
    $("navPendingBadge").textContent = String(pend);
    $("hdrPendingNum").textContent = String(pend);
    $("kpiPendingNum").textContent = String(pend);
  }

  /* ==================== VIEW A: SHOP -> DATA ==================== */
  function renderShopData() {
    updatePendingCounts();
    updateLiveClock();

    const todayStr = dateIso(0);
    const validOrders = state.orders.filter((o) => o.order_status !== "cancelled");
    const todayOrders = validOrders.filter((o) => String(o.created_at || "").slice(0, 10) === todayStr);
    const todayRev = todayOrders.reduce((s, o) => s + (Number(o.total_amount) || 0), 0);

    const upiTotal = validOrders.filter((o) => o.payment_mode === "UPI").reduce((s, o) => s + (Number(o.total_amount) || 0), 0);
    const codTotal = validOrders.filter((o) => o.payment_mode === "COD").reduce((s, o) => s + (Number(o.total_amount) || 0), 0);
    const sumPay = Math.max(1, upiTotal + codTotal);

    const monthRev = state.kpi.monthRevenue ?? validOrders.reduce((s, o) => s + (Number(o.total_amount) || 0), 0);
    const activeProdCnt = state.products.filter((p) => p.is_active).length;
    const lowStockList = state.products.filter((p) => Number(p.stock_qty) <= 10);

    $("kpiTodayRev").textContent = fmtMoney(state.kpi.todayRevenue ?? todayRev);
    $("kpiTodayCnt").textContent = String(state.kpi.todayOrders ?? todayOrders.length);
    $("kpiUpiTotal").textContent = fmtMoney(upiTotal);
    $("kpiCodTotal").textContent = fmtMoney(codTotal);
    $("splitUpiBar").style.width = `${Math.round((upiTotal / sumPay) * 100)}%`;
    $("splitCodBar").style.width = `${Math.round((codTotal / sumPay) * 100)}%`;
    $("kpiMonthRev").textContent = fmtMoney(monthRev);
    $("kpiProdCnt").textContent = String(activeProdCnt);
    $("kpiLowStockCnt").textContent = String(lowStockList.length);

    // Compact Expenses strip
    const todayExps = state.expenses.filter((e) => e.date === todayStr);
    const todayExpSum = todayExps.reduce((s, e) => s + (Number(e.amount) || 0), 0);
    $("todayExpSummary").textContent = todayExps.length
      ? `${fmtMoney(todayExpSum)} · ${todayExps.length} item${todayExps.length > 1 ? "s" : ""} today`
      : "₹0 · No expenses yet.";

    renderTasksList();

    // Low Stock & Refill Alerts
    const refills = state.refillDue.length ? state.refillDue : state.customers.slice(0, 3);
    const alertsHtml = [];
    lowStockList.slice(0, 3).forEach((p) => {
      alertsHtml.push(`
        <div class="simple-row">
          <div><strong>Low Stock: ${esc(p.name)}</strong><small>Only ${esc(p.stock_qty)} left</small></div>
          <button type="button" class="btn-soft btn-xs" data-open-qp="${esc(p.id)}">Restock</button>
        </div>`);
    });
    refills.slice(0, 3).forEach((c) => {
      alertsHtml.push(`
        <div class="simple-row">
          <div><strong>Refill: ${esc(c.name || "Customer")}</strong><small>+91 ${esc(c.phone)} · ${esc(c.last_city || "India")}</small></div>
          <button type="button" class="btn-wa btn-xs" data-wa-refill="${esc(c.phone)}" data-wa-name="${esc(c.name || "")}">WA</button>
        </div>`);
    });

    $("dashAlertsCard").hidden = !alertsHtml.length;
    $("kpiRefillCnt").textContent = String(alertsHtml.length);
    const alWrap = $("dashAlertsList");
    alWrap.innerHTML = alertsHtml.join("");
    alWrap.querySelectorAll("[data-open-qp]").forEach((b) => {
      b.addEventListener("click", () => openQuickProdSheet(b.getAttribute("data-open-qp")));
    });
    bindWaRefillButtons(alWrap);
  }

  /* ==================== EXPENSES SHEET & LEDGER ==================== */
  function saveExpenses() {
    saveLocal("dt_admin_expenses", state.expenses);
    syncSettingPatch({ admin_expenses_json: JSON.stringify(state.expenses.slice(0, 120)) });
  }

  function openExpenseSheet() {
    haptic(8);
    $("expTitle").value = "";
    $("expAmount").value = "";
    $("expenseBackdrop").hidden = false;
    setTimeout(() => $("expTitle").focus(), 60);
  }

  function closeExpenseSheet() { $("expenseBackdrop").hidden = true; }

  function renderExpenses() {
    const total = state.expenses.reduce((s, e) => s + (Number(e.amount) || 0), 0);
    $("expGrandTotal").textContent = fmtMoney(total);
    const wrap = $("expensesList");
    if (!state.expenses.length) {
      wrap.innerHTML = '<div class="empty-msg">Abhi koi expense record nahi hai.</div>';
      return;
    }
    wrap.innerHTML = state.expenses.map((e) => `
      <div class="simple-row">
        <div><strong>${esc(e.title)}</strong><small>${esc(e.category || "Daily")} · ${esc(e.date || "")}</small></div>
        <div style="display:flex;align-items:center;gap:8px;">
          <strong>${fmtMoney(e.amount)}</strong>
          <button type="button" class="task-x-btn" data-del-exp="${esc(e.id)}" aria-label="Delete">×</button>
        </div>
      </div>`).join("");

    wrap.querySelectorAll("[data-del-exp]").forEach((btn) => {
      btn.addEventListener("click", () => {
        haptic(10);
        const id = btn.getAttribute("data-del-exp");
        const idx = state.expenses.findIndex((x) => x.id === id);
        if (idx < 0) return;
        const removed = state.expenses.splice(idx, 1)[0];
        saveExpenses();
        renderExpenses();
        renderShopData();
        showUndoSnackbar(`Deleted: '${removed.title.slice(0, 26)}'`, () => {
          state.expenses.splice(idx, 0, removed);
          saveExpenses();
          renderExpenses();
          renderShopData();
        });
      });
    });
  }

  /* ==================== VIEW B: PRODUCT LIST & QUICK SHEET ==================== */
  function renderProductsGrid() {
    const lowCnt = state.products.filter((p) => Number(p.stock_qty) <= 10).length;
    $("prodCountPill").textContent = String(state.products.length);
    $("lowFilterChip").textContent = `● Low (${lowCnt})`;

    const q = ($("prodSearchInput").value || "").trim().toLowerCase();
    const list = state.products.filter((p) => {
      if (state.prodCatFilter === "low" && Number(p.stock_qty) > 10) return false;
      else if (state.prodCatFilter !== "all" && state.prodCatFilter !== "low" && p.category_id !== state.prodCatFilter) return false;
      if (q && !`${p.name} ${p.id} ${p.batch_no || ""}`.toLowerCase().includes(q)) return false;
      return true;
    });

    const wrap = $("productsGrid");
    if (!list.length) {
      wrap.innerHTML = '<div class="empty-msg" style="grid-column:1/-1;">Koi product nahi mila.</div>';
      return;
    }

    wrap.innerHTML = list.map((p) => {
      const low = Number(p.stock_qty) <= 10;
      return `
        <button type="button" class="prod-tile ${p.is_active ? "" : "is-hidden"}" data-tile-pid="${esc(p.id)}">
          <div class="prod-tile-media">
            <img src="${esc(p.image || "../assets/logo.svg")}" alt="${esc(p.name)}" loading="lazy" />
            <span class="tile-low-dot ${low ? "is-low" : ""}">${esc(p.stock_qty)}</span>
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
    $("qpImg").src = p.image || "../assets/logo.svg";
    $("qpName").textContent = p.name;
    $("qpMeta").textContent = `${(p.category_id || "men").toUpperCase()} · ${p.size_label || ""} · Batch ${p.batch_no || "—"}`;
    $("qpPrice").value = p.price;
    $("qpStock").value = p.stock_qty;
    $("qpActive").checked = Boolean(p.is_active);
    $("qpDeleteSlider").value = "0";
    $("quickProdBackdrop").hidden = false;
  }

  function closeQuickProdSheet() { $("quickProdBackdrop").hidden = true; state.quickProdId = ""; }

  async function saveQuickProdChanges() {
    const p = state.products.find((x) => x.id === state.quickProdId);
    if (!p) return;
    const price = Math.max(1, Number.parseInt($("qpPrice").value, 10) || p.price);
    const stock_qty = Math.max(0, Number.parseInt($("qpStock").value, 10) || 0);
    const is_active = $("qpActive").checked;

    if (state.demoMode) {
      p.price = price; p.stock_qty = stock_qty; p.is_active = is_active ? 1 : 0;
      closeQuickProdSheet(); renderProductsGrid(); renderShopData();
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
      closeQuickProdSheet(); renderProductsGrid(); renderShopData();
      showToast("Product updated live!");
    } catch (err) { showToast(err.message); }
  }

  async function deleteProductById(pid) {
    if (!pid) return;
    haptic(20);
    if (state.demoMode) {
      state.products = state.products.filter((x) => x.id !== pid);
      closeQuickProdSheet(); renderProductsGrid();
      showToast("Deleted (Preview)");
      return;
    }
    try {
      await api(`/api/admin/products?id=${encodeURIComponent(pid)}`, { method: "DELETE" });
      state.products = state.products.filter((x) => x.id !== pid);
      closeQuickProdSheet(); renderProductsGrid();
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
    row.querySelector("button").addEventListener("click", () => row.remove());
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
    row.querySelector("button").addEventListener("click", () => row.remove());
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
    row.querySelector("button").addEventListener("click", () => row.remove());
    $("reviewsEditorList").appendChild(row);
  }

  function updateImgPreview(val) {
    const box = $("pfImgPreview");
    box.innerHTML = val ? `<img src="${esc(val)}" alt="" onerror="this.parentNode.textContent='Path set'" />` : "No photo";
  }

  function openProductModal(prod = null, isClone = false) {
    closeQuickProdSheet();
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
    if ($("pfAudio").value) $("pfAudioPreview").src = $("pfAudio").value;
    $("pfStory").value = (prod && prod.story) || "";
    $("pfHerbs").value = (prod && Array.isArray(prod.herbs) ? prod.herbs : []).join(", ");
    $("pfActive").checked = prod ? Boolean(prod.is_active) : true;
    $("pfFeatured").checked = prod ? Boolean(prod.featured) : false;

    const det = (prod && prod.details && typeof prod.details === "object") ? prod.details : {};
    $("pfSolWord").value = det.solutionWord || "";
    $("pfRitualSteps").value = Array.isArray(det.steps) ? det.steps.map((s) => (typeof s === "string" ? s : s.label)).join(", ") : "";
    $("pfBenefits").value = Array.isArray(det.benefits) ? det.benefits.map((b) => (typeof b === "string" ? b : b.text)).join("\n") : "";
    $("pfRitualTip").value = det.ritualTip || "";

    $("variantsEditorList").innerHTML = "";
    (prod && Array.isArray(prod.variants) ? prod.variants : []).forEach(addVariantRow);
    $("faqsEditorList").innerHTML = "";
    (prod && Array.isArray(prod.faqs) ? prod.faqs : []).forEach(addFaqRow);
    $("reviewsEditorList").innerHTML = "";
    (prod && Array.isArray(prod.reviews) ? prod.reviews : []).forEach(addReviewRow);

    $("uploadStatusTxt").textContent = "Auto WebP";
    $("prodModalBackdrop").hidden = false;
  }

  function closeProductModal() {
    if (state.mediaRecorder && state.mediaRecorder.state === "recording") state.mediaRecorder.stop();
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
      closeProductModal(); renderProductsGrid(); showToast("Product saved (Preview)");
      return;
    }

    try {
      await api("/api/admin/products", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      closeProductModal();
      await refreshAllLiveData(false);
      showToast("Product live on storefront!");
    } catch (err) { showToast(err.message); }
  }

  /* ==================== VIEW C: ORDERS ==================== */
  function nextOrderStep(cur) {
    if (cur === "pending") return { next: "confirmed", label: "✓ Confirm" };
    if (cur === "confirmed") return { next: "packed", label: "📦 Packed" };
    if (cur === "packed") return { next: "dispatched", label: "🚚 Dispatched" };
    if (cur === "dispatched") return { next: "delivered", label: "✅ Delivered" };
    return null;
  }

  function openWaMessage(phone, msg) {
    const p = String(phone || "").replace(/\D/g, "").slice(-10);
    window.open(`https://wa.me/91${p}?text=${encodeURIComponent(msg)}`, "_blank", "noopener,noreferrer");
  }

  function renderOrders() {
    const sub = state.subTab.orders;
    const q = ($("ordSearchInput").value || "").trim().toLowerCase();
    const list = state.orders.filter((o) => {
      if (sub === "new" && !(o.order_status === "pending" || o.order_status === "confirmed")) return false;
      if (sub === "shipped" && !(o.order_status === "packed" || o.order_status === "dispatched")) return false;
      if (q && !`${o.id} ${o.customer_name} ${o.customer_phone} ${o.city} ${o.pincode} ${o.awb_number || ""}`.toLowerCase().includes(q)) return false;
      return true;
    });

    const wrap = $("ordersList");
    if (!list.length) {
      wrap.innerHTML = `<div class="empty-msg">No orders in ${esc(sub.toUpperCase())}.</div>`;
      return;
    }

    const flowSteps = ["confirmed", "packed", "dispatched", "delivered"];
    wrap.innerHTML = list.map((o) => {
      const itemsHtml = (o.items || []).map((it) => `• ${esc(it.product_name)} (${esc(it.variant_label)}) ×${esc(it.qty)} — <strong>${fmtMoney(it.line_total)}</strong>`).join("<br>");
      const curIdx = flowSteps.indexOf(o.order_status);
      const nextAct = nextOrderStep(o.order_status);
      return `
        <article class="order-card" data-oid="${esc(o.id)}">
          <div class="order-top">
            <div><span class="order-id">${esc(o.id)}</span><small style="display:block;font-size:10.5px;color:var(--ink-muted);">${esc(o.created_at || "")}</small></div>
            <div class="order-badges">
              <span class="st-pill st-${esc(o.payment_status)}">${esc(o.payment_mode)} · ${esc(o.payment_status)}</span>
              <span class="st-pill st-${esc(o.order_status)}">${esc(o.order_status)}</span>
              <strong style="font-size:15px;">${fmtMoney(o.total_amount)}</strong>
            </div>
          </div>

          <div class="order-stepper">
            ${flowSteps.map((s, idx) => `<span class="order-step-pill ${idx <= curIdx ? "is-done" : ""}">${esc(s)}</span>`).join("")}
          </div>

          <div style="font-size:12px;color:var(--ink-soft);">
            <div><strong>${esc(o.customer_name)}</strong> · +91 ${esc(o.customer_phone)}</div>
            <div>${esc(o.address_line)}, ${esc(o.city)} - <strong>${esc(o.pincode)}</strong></div>
          </div>
          <div class="order-items-box">${itemsHtml || "No items"}</div>

          <div class="pair-grid">
            <div class="ln-field"><input type="text" class="ln-input ord-courier" list="courierDatalist" placeholder="Courier" value="${esc(o.courier_name || "")}" /><span class="ln-bar"></span></div>
            <div class="ln-field"><input type="text" class="ln-input ord-awb" placeholder="AWB / Tracking" value="${esc(o.awb_number || "")}" /><span class="ln-bar"></span></div>
          </div>

          <div class="order-action-strip">
            ${nextAct ? `<button type="button" class="btn-dark btn-xs act-next" data-next="${nextAct.next}">${nextAct.label}</button>` : ""}
            <button type="button" class="btn-soft btn-xs act-save">Save AWB</button>
            <button type="button" class="btn-wa btn-xs act-wa-confirm">WA Confirm</button>
            <button type="button" class="btn-wa btn-xs act-wa-dispatch">WA Track</button>
            ${o.payment_mode === "COD" && o.order_status !== "delivered" && o.order_status !== "cancelled" ? '<button type="button" class="btn-soft btn-xs act-cod-upi">Offer UPI</button>' : ""}
            <button type="button" class="btn-ghost btn-xs act-label">4×6 Label</button>
            <button type="button" class="btn-ghost btn-xs act-invoice">Invoice</button>
          </div>

          ${o.order_status !== "cancelled" && o.order_status !== "delivered" ? `
            <div class="slide-danger-wrap" style="height:34px;">
              <span class="slide-danger-label" style="font-size:10.5px;">Slide to Cancel &amp; Restore Stock →</span>
              <input type="range" class="slide-danger-range act-cancel-slider" min="0" max="100" value="0" />
            </div>` : ""}
        </article>`;
    }).join("") + `<datalist id="courierDatalist"><option value="Delhivery"></option><option value="DTDC"></option><option value="India Post"></option><option value="BlueDart"></option><option value="Shiprocket"></option></datalist>`;

    wrap.querySelectorAll(".order-card").forEach((card) => {
      const oid = card.getAttribute("data-oid");
      const o = state.orders.find((x) => x.id === oid);
      if (!o) return;

      const patchOrd = async (overrideStatus) => {
        const payload = {
          id: oid,
          order_status: overrideStatus || o.order_status,
          courier_name: card.querySelector(".ord-courier").value.trim(),
          awb_number: card.querySelector(".ord-awb").value.trim()
        };
        haptic(10);
        if (state.demoMode) { Object.assign(o, payload); updatePendingCounts(); renderOrders(); showToast(`${oid} updated (Preview)`); return; }
        try {
          await api("/api/admin/orders", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
          Object.assign(o, payload); updatePendingCounts(); renderOrders(); showToast(`${oid} -> ${payload.order_status.toUpperCase()}`);
        } catch (err) { showToast(err.message); }
      };

      const nb = card.querySelector(".act-next");
      if (nb) nb.addEventListener("click", () => patchOrd(nb.getAttribute("data-next")));
      card.querySelector(".act-save").addEventListener("click", () => patchOrd(null));

      const trackLink = `${window.location.origin}/#info-track`;
      card.querySelector(".act-wa-confirm").addEventListener("click", () => {
        const lines = (o.items || []).map((i) => `• ${i.product_name} (${i.variant_label}) ×${i.qty}`).join("\n");
        openWaMessage(o.customer_phone, `Namaste ${o.customer_name} ji 🌿\nAapka Dharatatva order *${o.id}* confirm ho gaya hai!\n\n${lines}\nTotal: *${fmtMoney(o.total_amount)}* (${o.payment_mode})\n\nTrack: ${trackLink}`);
      });
      card.querySelector(".act-wa-dispatch").addEventListener("click", () => {
        const cour = card.querySelector(".ord-courier").value.trim() || o.courier_name || "Courier Partner";
        const awb = card.querySelector(".ord-awb").value.trim() || o.awb_number || "Updating soon";
        openWaMessage(o.customer_phone, `Namaste ${o.customer_name} ji 🌿\nAapka Dharatatva order *${o.id}* dispatch ho gaya hai!\n\nCourier: *${cour}*\nAWB: *${awb}*\nTrack: ${trackLink}`);
      });
      const codBtn = card.querySelector(".act-cod-upi");
      if (codBtn) {
        codBtn.addEventListener("click", () => {
          const saveAmt = Number(state.settings.online_discount) || 30;
          openWaMessage(o.customer_phone, `Namaste ${o.customer_name} ji 🌿\nAapke COD order *${o.id}* (${fmtMoney(o.total_amount)}) ko UPI prepaid karne par *₹${saveAmt} instant savings* + fast dispatch milega. UPI QR ke liye reply karein!`);
        });
      }
      card.querySelector(".act-label").addEventListener("click", () => printShippingLabel(o));
      card.querySelector(".act-invoice").addEventListener("click", () => printInvoice(o));
      const cs = card.querySelector(".act-cancel-slider");
      if (cs) cs.addEventListener("change", () => { if (Number(cs.value) >= 90) patchOrd("cancelled"); else cs.value = "0"; });
    });
  }

  /* ==================== VIEW D & E: SALES OVERVIEW & CUSTOMERS ==================== */
  function renderSalesOverview() {
    const now = Date.now(), todayStr = dateIso(0);
    const filtered = state.orders.filter((o) => {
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

    const invWrap = $("salesInvoiceList");
    invWrap.innerHTML = filtered.length
      ? filtered.slice(0, 40).map((o) => `
          <div class="simple-row">
            <div>
              <strong>${fmtMoney(o.total_amount)}</strong> <span style="font-size:11px;color:var(--ink-muted);">#${esc(o.id)} · ${esc(o.payment_mode)}</span>
              <small>${esc(o.customer_name)} · ${esc(o.city || "")} · ${esc(String(o.created_at || "").slice(0, 10))}</small>
            </div>
            <button type="button" class="btn-soft btn-xs" data-print-inv="${esc(o.id)}">PDF</button>
          </div>`).join("")
      : '<div class="empty-msg">No invoices in this period.</div>';

    invWrap.querySelectorAll("[data-print-inv]").forEach((b) => {
      b.addEventListener("click", () => {
        const ord = state.orders.find((x) => x.id === b.getAttribute("data-print-inv"));
        if (ord) printInvoice(ord);
      });
    });
  }

  function bindWaRefillButtons(root) {
    if (!root) return;
    root.querySelectorAll("[data-wa-refill]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const ph = btn.getAttribute("data-wa-refill"), nm = btn.getAttribute("data-wa-name") || "";
        openWaMessage(ph, `Namaste ${nm ? nm + " ji " : ""}🌿\nUmeed hai aapka pichhla Dharatatva batch pasand aaya hoga! Naya fresh small-batch ready hai — refill ke liye yahan dekhein: ${window.location.origin}`);
      });
    });
  }

  function renderCustomers() {
    const q = ($("custSearchInput").value || "").trim().toLowerCase();
    const list = state.customers.filter((c) => !q || `${c.name} ${c.phone} ${c.last_city}`.toLowerCase().includes(q));
    const billed = state.customers.reduce((s, c) => s + (Number(c.total_spent) || 0), 0);
    $("custTotalPill").textContent = String(state.customers.length);
    $("custTotalBilled").textContent = fmtMoney(billed);
    $("custRefillCnt").textContent = String(state.refillDue.length);

    const wrap = $("customersList");
    wrap.innerHTML = list.length
      ? list.map((c) => `
          <div class="simple-row">
            <div><strong>${esc(c.name || "Customer")}</strong><small>+91 ${esc(c.phone)} · ${esc(c.last_city || "India")} · ${esc(c.total_orders || 1)} orders · ${fmtMoney(c.total_spent || 0)}</small></div>
            <button type="button" class="btn-wa btn-xs" data-wa-refill="${esc(c.phone)}" data-wa-name="${esc(c.name || "")}">WA Refill</button>
          </div>`).join("")
      : '<div class="empty-msg">No customers found.</div>';
    bindWaRefillButtons(wrap);
  }

  /* ==================== SEGREGATED TABBED SETTINGS & STORE PROFILE SHEETS ==================== */
  function setSettingsTab(tab) {
    state.settingsTab = tab;
    $("settingsSegTabs").querySelectorAll("[data-stab]").forEach((b) => {
      b.classList.toggle("is-active", b.getAttribute("data-stab") === tab);
    });
    ["checkout", "coupons", "pages"].forEach((k) => {
      $(`stab-${k}`).hidden = k !== tab;
    });
  }

  function openSettingsSheet() {
    haptic(8);
    const s = state.settings;
    $("profSummaryLine").textContent = `${s.whatsapp_phone || "WhatsApp"} · ${s.care_email || "care@dharatatva.com"}`;
    $("setCodEnabled").checked = String(s.cod_enabled ?? "1") !== "0";
    $("setShowCoupon").checked = String(s.show_coupon_on_checkout ?? "1") !== "0";
    $("setCodFee").value = s.cod_fee || "40";
    $("setOnlineDisc").value = s.online_discount || "0";
    $("setFreeShip").value = s.free_shipping_min || "499";
    $("setShipFee").value = s.shipping_fee || "50";
    $("setAmbientAudio").value = s.ambient_audio_url || "";
    $("ambientAudioPreview").hidden = !$("setAmbientAudio").value;
    if ($("setAmbientAudio").value) $("ambientAudioPreview").src = $("setAmbientAudio").value;

    renderCouponsList();
    fillCmsEditorForKey(state.cmsPageKey);
    setSettingsTab(state.settingsTab);
    $("settingsBackdrop").hidden = false;
  }

  function closeSettingsSheet() { $("settingsBackdrop").hidden = true; }

  function openProfileEditSheet() {
    haptic(8);
    const s = state.settings;
    $("setWa").value = s.whatsapp_phone || "";
    $("setCareEmail").value = s.care_email || "care@dharatatva.com";
    $("setSanctumHours").value = s.sanctum_hours || "Mon–Sat · 9:30 AM – 6:30 PM";
    $("setGstin").value = s.gstin || "URP";
    $("setAddr").value = s.sender_address || "";
    $("profileBackdrop").hidden = false;
  }

  function closeProfileEditSheet() { $("profileBackdrop").hidden = true; }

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

  function fillCmsEditorForKey(key) {
    state.cmsPageKey = key;
    $("cmsPageChips").querySelectorAll("[data-cmspg]").forEach((b) => {
      b.classList.toggle("is-active", b.getAttribute("data-cmspg") === key);
    });
    const pg = state.pages[key] || {};
    $("cmsHeroTitle").value = pg.heroTitle || "";
    $("cmsChips").value = Array.isArray(pg.chips) ? pg.chips.join(", ") : "";
    $("cmsHeroBody").value = pg.heroBody || "";
    $("cmsCalloutTitle").value = pg.calloutTitle || "";
    $("cmsCalloutText").value = pg.calloutText || "";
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
    w.document.write(`<!doctype html><html><head><title>Invoice ${esc(o.id)}</title><style>body{font-family:Arial,sans-serif;padding:28px;color:#1B2118}h1{margin:0 0 4px 0;font-family:Georgia,serif;letter-spacing:2px}table{width:100%;border-collapse:collapse;margin-top:18px;font-size:13px}th,td{border:1px solid #bbb;padding:8px;text-align:left}th{background:#DCE2C8}.totals{margin-top:16px;text-align:right;font-size:14px;line-height:1.7}</style></head><body><h1>DHARATATVA</h1><div>${esc(state.settings.sender_address)} | GST: ${esc(state.settings.gstin || "URP")}</div><hr style="margin:14px 0;"/><div style="display:flex;justify-content:space-between;font-size:13px;"><div><strong>Bill To:</strong><br>${esc(o.customer_name)}<br>${esc(o.address_line)}, ${esc(o.city)} - ${esc(o.pincode)}<br>+91 ${esc(o.customer_phone)}</div><div style="text-align:right;"><strong>Invoice #:</strong> ${esc(o.id)}<br><strong>Date:</strong> ${esc(o.created_at || "")}<br><strong>Payment:</strong> ${esc(o.payment_mode)} (${esc(o.payment_status)})</div></div><table><thead><tr><th>#</th><th>Product</th><th>HSN</th><th>GST</th><th>Qty</th><th>Rate</th><th>Total</th></tr></thead><tbody>${rows}</tbody></table><div class="totals"><div>Subtotal: ${fmtMoney(o.subtotal)}</div>${Number(o.discount) > 0 ? `<div>Discount: -${fmtMoney(o.discount)}</div>` : ""}<div>Shipping: ${Number(o.shipping_fee) > 0 ? fmtMoney(o.shipping_fee) : "FREE"}</div><div style="font-size:18px;font-weight:700;margin-top:4px;">Grand Total: ${fmtMoney(o.total_amount)}</div></div><script>window.onload=function(){window.print();};</script></body></html>`);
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
      { id: "men-neem-fw", category_id: "men", name: "Neem & Vetiver Face Wash", price: 349, mrp: 420, size_label: "100 ml", stock_qty: 42, batch_no: "DT26-01", gst_rate: 12, hsn_code: "30049011", image: "../assets/images/neem-facewash.webp", gallery: [], video_url: "", audio_url: "", story: "Clarifying neem & cooling khus root.", herbs: ["Neem Leaf", "Vetiver Root"], is_active: 1, featured: 1, variants: [], faqs: [], reviews: [] },
      { id: "men-kokum-moist", category_id: "men", name: "Kokum & Sandalwood Moisturizer", price: 449, mrp: 540, size_label: "100 g", stock_qty: 7, batch_no: "DT26-02", gst_rate: 12, hsn_code: "30049011", image: "../assets/images/kokum-moisturizer.webp", gallery: [], video_url: "", audio_url: "", story: "Raw cold-pressed kokum butter.", herbs: ["Kokum Butter", "Sandalwood"], is_active: 1, featured: 1, variants: [], faqs: [], reviews: [] },
      { id: "health-herbocare", category_id: "health", name: "Herb-O-Care Granules", price: 549, mrp: 650, size_label: "200 g", stock_qty: 28, batch_no: "DT26-03", gst_rate: 12, hsn_code: "30049011", image: "../assets/images/herbocare.webp", gallery: [], video_url: "", audio_url: "", story: "23-herb dark granular wellness churna.", herbs: ["Ashwagandha", "Triphala"], is_active: 1, featured: 1, variants: [], faqs: [], reviews: [] }
    ];
    state.orders = [
      { id: "DT-261220-4821", customer_name: "Ananya Verma", customer_phone: "9826012345", address_line: "42 Vijay Nagar", city: "Indore", state: "MP", pincode: "452010", subtotal: 848, discount: 0, shipping_fee: 0, total_amount: 848, payment_mode: "UPI", payment_status: "paid", order_status: "pending", courier_name: "", awb_number: "", created_at: `${dateIso(0)} 14:15`, items: [{ product_name: "Kokum & Sandalwood Moisturizer", variant_label: "100 g", unit_price: 449, qty: 1, line_total: 449 }] }
    ];
    state.customers = [{ name: "Ananya Verma", phone: "9826012345", last_city: "Indore", total_orders: 3, total_spent: 2490 }];
    state.coupons = [{ code: "EARTH10", type: "percent", value: 10, min_order: 499, max_discount: 200 }];
    state.tasks = loadLocal("dt_admin_tasks", []);
    state.expenses = loadLocal("dt_admin_expenses", []);
  }

  /* ==================== BOOT & EVENT BINDING ==================== */
  async function boot() {
    state.tasks = loadLocal("dt_admin_tasks", []);
    state.expenses = loadLocal("dt_admin_expenses", []);
    updateLiveClock();
    setInterval(updateLiveClock, 30000);
    updateTaskChipsUI();

    // Main 3-Tab Shrinking/Expanding Capsule
    document.querySelectorAll("[data-main-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        haptic(8);
        const next = btn.getAttribute("data-main-tab");
        const switched = next !== state.mainTab;
        state.mainTab = next;
        syncVisibleView(switched);
      });
    });

    // Header Actions
    $("openSettingsTrigger").addEventListener("click", openSettingsSheet);
    $("closeSettingsBtn").addEventListener("click", closeSettingsSheet);
    $("settingsBackdrop").addEventListener("click", (e) => { if (e.target === $("settingsBackdrop")) closeSettingsSheet(); });
    $("refreshBtn").addEventListener("click", () => { haptic(8); refreshAllLiveData(true); });
    const jumpOrders = () => { haptic(8); state.mainTab = "orders"; state.subTab.orders = "new"; syncVisibleView(true); };
    $("hdrOrdersBtn").addEventListener("click", jumpOrders);
    $("dashPendingPill").addEventListener("click", jumpOrders);

    // Undo Snackbar
    $("undoActionBtn").addEventListener("click", () => {
      haptic(10);
      if (typeof state.undoFn === "function") state.undoFn();
      $("undoSnackbar").classList.remove("is-show");
      state.undoFn = null;
    });

    // Reference Tasks & Voice Reminders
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

    // Expenses Sheet
    $("openAddExpBtn").addEventListener("click", openExpenseSheet);
    $("openAddExpBtn2").addEventListener("click", openExpenseSheet);
    $("closeExpenseBtn").addEventListener("click", closeExpenseSheet);
    $("expenseBackdrop").addEventListener("click", (e) => { if (e.target === $("expenseBackdrop")) closeExpenseSheet(); });
    $("expCatChips").querySelectorAll("[data-ecat]").forEach((b) => {
      b.addEventListener("click", () => {
        state.expCat = b.getAttribute("data-ecat");
        $("expCatChips").querySelectorAll("[data-ecat]").forEach((x) => x.classList.toggle("is-active", x === b));
      });
    });
    $("expenseForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const title = $("expTitle").value.trim();
      const amt = Math.max(1, Number.parseInt($("expAmount").value, 10) || 0);
      if (!title || !amt) return;
      haptic(8);
      state.expenses.unshift({ id: Date.now().toString(36), title, amount: amt, category: state.expCat, date: dateIso(0) });
      saveExpenses();
      closeExpenseSheet();
      renderShopData();
      renderExpenses();
      showToast(`Expense ${fmtMoney(amt)} added`);
    });

    // Segregated Settings Tabs & Store Profile Edit Sheet
    $("settingsSegTabs").querySelectorAll("[data-stab]").forEach((b) => {
      b.addEventListener("click", () => { haptic(6); setSettingsTab(b.getAttribute("data-stab")); });
    });
    $("openProfileEditBtn").addEventListener("click", openProfileEditSheet);
    $("closeProfileBtn").addEventListener("click", closeProfileEditSheet);
    $("profileBackdrop").addEventListener("click", (e) => { if (e.target === $("profileBackdrop")) closeProfileEditSheet(); });

    $("uploadAmbientAudio").addEventListener("change", async (e) => {
      const f = e.target.files && e.target.files[0]; if (!f) return;
      const url = await processAndStoreMedia(f, "audio", false);
      if (url) { $("setAmbientAudio").value = url; $("ambientAudioPreview").src = URL.createObjectURL(f); $("ambientAudioPreview").hidden = false; }
      e.target.value = "";
    });

    $("settingsForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      haptic(10);
      const settings = {
        cod_enabled: $("setCodEnabled").checked ? "1" : "0",
        show_coupon_on_checkout: $("setShowCoupon").checked ? "1" : "0",
        cod_fee: $("setCodFee").value,
        online_discount: $("setOnlineDisc").value,
        free_shipping_min: $("setFreeShip").value,
        shipping_fee: $("setShipFee").value,
        ambient_audio_url: $("setAmbientAudio").value.trim()
      };
      await syncSettingPatch(settings);
      showToast("Checkout settings saved live!");
    });

    $("profileForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      haptic(10);
      const settings = {
        whatsapp_phone: $("setWa").value.trim().replace(/\D/g, ""),
        care_email: $("setCareEmail").value.trim(),
        sanctum_hours: $("setSanctumHours").value.trim(),
        gstin: $("setGstin").value.trim(),
        sender_address: $("setAddr").value.trim()
      };
      await syncSettingPatch(settings);
      $("profSummaryLine").textContent = `${settings.whatsapp_phone || "WhatsApp"} · ${settings.care_email || "care@dharatatva.com"}`;
      closeProfileEditSheet();
      showToast("Store profile updated!");
    });

    $("couponForm").addEventListener("submit", async (e) => {
      e.preventDefault();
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
        $("cpCode").value = ""; renderCouponsList(); showToast(`Saved ${payload.code}`);
        return;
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

    $("cmsPageChips").querySelectorAll("[data-cmspg]").forEach((b) => {
      b.addEventListener("click", () => { haptic(6); fillCmsEditorForKey(b.getAttribute("data-cmspg")); });
    });
    $("cmsPageForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const key = state.cmsPageKey;
      const chips = $("cmsChips").value.split(",").map((s) => s.trim()).filter(Boolean);
      const entry = {};
      if ($("cmsHeroTitle").value.trim()) entry.heroTitle = $("cmsHeroTitle").value.trim();
      if ($("cmsHeroBody").value.trim()) entry.heroBody = $("cmsHeroBody").value.trim();
      if (chips.length) entry.chips = chips;
      if ($("cmsCalloutTitle").value.trim()) entry.calloutTitle = $("cmsCalloutTitle").value.trim();
      if ($("cmsCalloutText").value.trim()) entry.calloutText = $("cmsCalloutText").value.trim();
      state.pages[key] = entry;
      await syncSettingPatch({ pages_json: JSON.stringify(state.pages) });
      showToast(`"${key}" page updated live!`);
    });

    // Products Grid, Quick Sheet & Full Modal
    $("prodSearchInput").addEventListener("input", renderProductsGrid);
    $("noR2ModeToggle").addEventListener("change", () => {
      state.noR2Mode = $("noR2ModeToggle").checked;
      showToast(state.noR2Mode ? "Zero-R2 Export ON" : "Cloudflare R2 ON");
    });
    $("prodCatFilter").querySelectorAll("[data-pcat]").forEach((b) => {
      b.addEventListener("click", () => {
        state.prodCatFilter = b.getAttribute("data-pcat");
        $("prodCatFilter").querySelectorAll("[data-pcat]").forEach((x) => x.classList.toggle("is-active", x === b));
        renderProductsGrid();
      });
    });
    $("fabAddProduct").addEventListener("click", () => { haptic(10); openProductModal(null, false); });

    $("closeQuickProdBtn").addEventListener("click", closeQuickProdSheet);
    $("quickProdBackdrop").addEventListener("click", (e) => { if (e.target === $("quickProdBackdrop")) closeQuickProdSheet(); });
    $("qpStockDec").addEventListener("click", () => { $("qpStock").value = Math.max(0, (Number($("qpStock").value) || 0) - 1); });
    $("qpStockInc").addEventListener("click", () => { $("qpStock").value = (Number($("qpStock").value) || 0) + 1; });
    $("qpSaveBtn").addEventListener("click", saveQuickProdChanges);
    $("qpFullEditBtn").addEventListener("click", () => { const p = state.products.find((x) => x.id === state.quickProdId); if (p) openProductModal(p, false); });
    $("qpCloneBtn").addEventListener("click", () => { const p = state.products.find((x) => x.id === state.quickProdId); if (p) openProductModal(p, true); });
    $("qpDeleteSlider").addEventListener("change", () => { if (Number($("qpDeleteSlider").value) >= 90) deleteProductById(state.quickProdId); else $("qpDeleteSlider").value = "0"; });

    $("closeProdModalBtn").addEventListener("click", closeProductModal);
    $("cancelProdBtn").addEventListener("click", closeProductModal);
    $("prodModalBackdrop").addEventListener("click", (e) => { if (e.target === $("prodModalBackdrop")) closeProductModal(); });
    $("prodForm").addEventListener("submit", handleSaveProduct);
    $("pfImage").addEventListener("input", () => updateImgPreview($("pfImage").value.trim()));
    $("pfAudio").addEventListener("input", () => { const u = $("pfAudio").value.trim(); $("pfAudioPreview").hidden = !u; if (u) $("pfAudioPreview").src = u; });
    $("uploadMainFile").addEventListener("change", async (e) => { const f = e.target.files[0]; if (!f) return; const u = await processAndStoreMedia(f, "products", true); if (u) { $("pfImage").value = u; updateImgPreview(u); } e.target.value = ""; });
    $("uploadGalFile").addEventListener("change", async (e) => { const f = e.target.files[0]; if (!f) return; const u = await processAndStoreMedia(f, "gallery", true); if (u) { const c = $("pfGallery").value.trim(); $("pfGallery").value = c ? `${c}\n${u}` : u; } e.target.value = ""; });
    $("uploadVideoFile").addEventListener("change", async (e) => { const f = e.target.files[0]; if (!f) return; const u = await processAndStoreMedia(f, "reels", false); if (u) $("pfVideo").value = u; e.target.value = ""; });
    $("uploadAudioFile").addEventListener("change", async (e) => { const f = e.target.files[0]; if (!f) return; const u = await processAndStoreMedia(f, "audio", false); if (u) { $("pfAudio").value = u; $("pfAudioPreview").src = URL.createObjectURL(f); $("pfAudioPreview").hidden = false; } e.target.value = ""; });
    $("micRecordBtn").addEventListener("click", toggleMicRecording);
    $("addVariantRowBtn").addEventListener("click", () => addVariantRow({}));
    $("presetLiquidBtn").addEventListener("click", () => { const b = Number($("pfPrice").value) || 349, m = Number($("pfMrp").value) || Math.round(b * 1.2); addVariantRow({ label: "100 ml", price: b, mrp: m, stock_qty: 40 }); addVariantRow({ label: "200 ml", price: Math.round(b * 1.8), mrp: Math.round(m * 1.85), stock_qty: 30 }); });
    $("presetJarBtn").addEventListener("click", () => { const b = Number($("pfPrice").value) || 449, m = Number($("pfMrp").value) || Math.round(b * 1.2); addVariantRow({ label: "100 g", price: b, mrp: m, stock_qty: 40 }); addVariantRow({ label: "200 g", price: Math.round(b * 1.78), mrp: Math.round(m * 1.82), stock_qty: 30 }); });
    $("addFaqRowBtn").addEventListener("click", () => addFaqRow({}));
    $("addRevRowBtn").addEventListener("click", () => addReviewRow({}));

    // Orders & Sales Filters + Exports
    $("ordSearchInput").addEventListener("input", renderOrders);
    $("custSearchInput").addEventListener("input", renderCustomers);
    $("salesRangeChips").querySelectorAll("[data-srange]").forEach((b) => {
      b.addEventListener("click", () => {
        state.salesRange = b.getAttribute("data-srange");
        $("salesRangeChips").querySelectorAll("[data-srange]").forEach((x) => x.classList.toggle("is-active", x === b));
        renderSalesOverview();
      });
    });
    $("salesModeChips").querySelectorAll("[data-smode]").forEach((b) => {
      b.addEventListener("click", () => {
        state.salesMode = b.getAttribute("data-smode");
        $("salesModeChips").querySelectorAll("[data-smode]").forEach((x) => x.classList.toggle("is-active", x === b));
        renderSalesOverview();
      });
    });
    $("exportOrdersCsvBtn").addEventListener("click", () => {
      exportCsv(`dharatatva-orders-${dateIso(0)}.csv`, ["Order ID", "Date", "Customer", "Phone", "City", "Pincode", "Payment", "Status", "Total", "Courier", "AWB"],
        state.orders.map((o) => [o.id, o.created_at, o.customer_name, o.customer_phone, o.city, o.pincode, o.payment_mode, o.order_status, o.total_amount, o.courier_name, o.awb_number]));
    });
    $("exportCustCsvBtn").addEventListener("click", () => {
      exportCsv(`dharatatva-customers-${dateIso(0)}.csv`, ["Name", "Phone", "City", "Orders", "Spent"],
        state.customers.map((c) => [c.name, c.phone, c.last_city, c.total_orders, c.total_spent]));
    });
    $("backupJsonBtn").addEventListener("click", () => {
      const dump = { exportedAt: new Date().toISOString(), settings: state.settings, products: state.products, orders: state.orders, customers: state.customers, coupons: state.coupons, tasks: state.tasks, expenses: state.expenses };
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
      initDemoData(); showAdminShell(); syncVisibleView(true); showToast("Preview open!");
    });
    $("logoutBtn").addEventListener("click", async () => {
      haptic(10);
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
