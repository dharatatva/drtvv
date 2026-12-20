/**
 * Dharatatva — One-Screen Admin Command Controller (v33 Full-Stack)
 * - Live Cloudflare D1 + R2 integration + Local Preview fallback
 * - Auto-WebP Browser Image Converter (any JPG/PNG/HEIC -> <=1080px WebP)
 * - Zero-R2 Hybrid Export Mode (auto-downloads optimized file + fills assets/ path!)
 * - Per-Product Voiceover Upload + Built-In Mic Recorder + Global Home Ambient Sound
 * - Inline Product Quick Edit (Price/Stock/Active) + 1-Click Clone + Visual FAQ & Review Builders
 * - One-Screen Order Command Centre (4-Step Flow · WA Confirm · WA Dispatch · COD->UPI · 4x6 Label · GST Invoice)
 * - CMS Pages Editor (About & 5 Policies) + CSV/JSON Backups
 */
(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);

  const state = {
    demoMode: false,
    noR2Mode: false,
    activeTab: "dashboard",
    prodCatFilter: "all",
    ordStatusFilter: "all",
    products: [],
    orders: [],
    customers: [],
    coupons: [],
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
    pages: {},
    toastTimer: null,
    mediaRecorder: null,
    recChunks: [],
    recTimer: null,
    recSecs: 0
  };

  function esc(str) {
    return String(str === null || str === undefined ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function fmtMoney(n) {
    return "₹" + Number(n || 0).toLocaleString("en-IN");
  }

  function fmtSize(bytes) {
    if (!bytes) return "0 KB";
    if (bytes >= 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(2) + " MB";
    return Math.round(bytes / 1024) + " KB";
  }

  function slugify(txt) {
    return String(txt || "asset")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 32) || "asset";
  }

  function showToast(msg) {
    const el = $("adminToast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("is-show");
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => el.classList.remove("is-show"), 2600);
  }

  function triggerLocalDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  async function api(url, opts = {}) {
    const res = await fetch(url, { credentials: "same-origin", ...opts });
    const data = await res.json().catch(() => ({ ok: false, error: `HTTP ${res.status}` }));
    if (res.status === 401 && !url.includes("/api/admin/login")) {
      showLoginGate();
      throw new Error("Session expired. Dobara sign in karein.");
    }
    if (!res.ok || !data.ok) {
      const err = new Error(data.error || `Request failed (${res.status})`);
      err.payload = data;
      throw err;
    }
    return data;
  }

  /* ==================== AUTO-WEBP CONVERTER & ZERO-R2 HYBRID MEDIA ENGINE ==================== */
  function convertImageToWebP(file, maxW = 1080, quality = 0.82) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const objUrl = URL.createObjectURL(file);
      img.onload = () => {
        try {
          let w = img.naturalWidth || 800;
          let h = img.naturalHeight || 800;
          if (w > maxW) {
            h = Math.round(h * (maxW / w));
            w = maxW;
          }
          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, w, h);
          canvas.toBlob((blob) => {
            URL.revokeObjectURL(objUrl);
            if (!blob) return reject(new Error("WebP conversion failed"));
            const base = slugify(($("pfName") && $("pfName").value) || file.name.replace(/\.[^.]+$/, ""));
            const outName = `${base}-${Date.now().toString(36).slice(-3)}.webp`;
            resolve(new File([blob], outName, { type: "image/webp" }));
          }, "image/webp", quality);
        } catch (err) {
          URL.revokeObjectURL(objUrl);
          reject(err);
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(objUrl);
        reject(new Error("Image load nahi ho payi"));
      };
      img.src = objUrl;
    });
  }

  async function processAndStoreMedia(file, folder, isImage = false) {
    const statusEl = $("uploadStatusTxt");
    let finalFile = file;

    if (isImage) {
      if (statusEl) statusEl.textContent = `Converting ${file.name} (${fmtSize(file.size)}) -> WebP...`;
      try {
        finalFile = await convertImageToWebP(file, 1080, 0.82);
        if (statusEl) statusEl.textContent = `WebP Ready: ${fmtSize(file.size)} -> ${fmtSize(finalFile.size)}`;
      } catch {
        finalFile = file;
      }
    }

    const localFolder = folder === "audio" ? "assets/audio" : folder === "reels" ? "assets/videos" : "assets/images";
    const safeExt = (finalFile.name.split(".").pop() || (isImage ? "webp" : "mp3")).toLowerCase();
    const cleanName = `${folder === "audio" ? "voice-" : folder === "reels" ? "reel-" : "prod-"}${slugify(finalFile.name.replace(/\.[^.]+$/, ""))}.${safeExt}`;

    const exportLocally = (reason) => {
      triggerLocalDownload(finalFile, cleanName);
      const relPath = `${localFolder}/${cleanName}`;
      if (statusEl) statusEl.textContent = `${reason} -> Saved ${cleanName} (${fmtSize(finalFile.size)})`;
      showToast(`Converted & downloaded ${cleanName} — drop into ${localFolder}/`);
      return relPath;
    };

    if (state.demoMode || state.noR2Mode) {
      return exportLocally("Zero-R2 Mode");
    }

    const fd = new FormData();
    fd.append("file", finalFile);
    fd.append("folder", folder);

    try {
      const res = await api("/api/admin/upload", { method: "POST", body: fd });
      if (statusEl) statusEl.textContent = `Uploaded to R2: ${res.key} (${fmtSize(finalFile.size)})`;
      showToast(`Uploaded to R2 (${fmtSize(finalFile.size)})`);
      return res.url;
    } catch (err) {
      if (err.payload && err.payload.r2_missing) {
        state.noR2Mode = true;
        if ($("noR2ModeToggle")) $("noR2ModeToggle").checked = true;
        return exportLocally("R2 Off -> Exported");
      }
      if (statusEl) statusEl.textContent = err.message;
      showToast(err.message);
      return null;
    }
  }

  /* ==================== BUILT-IN MIC VOICEOVER RECORDER ==================== */
  async function toggleMicRecording() {
    const btn = $("micRecordBtn");
    if (state.mediaRecorder && state.mediaRecorder.state === "recording") {
      state.mediaRecorder.stop();
      clearInterval(state.recTimer);
      btn.textContent = "🎙 Record Voice";
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === "undefined") {
      showToast("Mic recording is browser mein supported nahi hai — MP3/M4A file upload karein.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      const mime = MediaRecorder.isTypeSupported("audio/mp4")
        ? "audio/mp4"
        : MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
          ? "audio/webm;codecs=opus"
          : "";
      const mr = mime ? new MediaRecorder(stream, { mimeType: mime, audioBitsPerSecond: 48000 }) : new MediaRecorder(stream);
      state.mediaRecorder = mr;
      state.recChunks = [];
      state.recSecs = 0;

      mr.ondataavailable = (ev) => { if (ev.data && ev.data.size > 0) state.recChunks.push(ev.data); };
      mr.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const ext = (mr.mimeType || "").includes("mp4") ? "m4a" : "webm";
        const blob = new Blob(state.recChunks, { type: mr.mimeType || "audio/webm" });
        const base = slugify(($("pfName") && $("pfName").value) || "product");
        const recFile = new File([blob], `${base}-voice.${ext}`, { type: blob.type });
        const preview = $("pfAudioPreview");
        preview.src = URL.createObjectURL(blob);
        preview.hidden = false;
        const url = await processAndStoreMedia(recFile, "audio", false);
        if (url) $("pfAudio").value = url;
      };

      mr.start();
      btn.innerHTML = '<span class="rec-dot"></span> Stop (0s)';
      state.recTimer = setInterval(() => {
        state.recSecs += 1;
        btn.innerHTML = `<span class="rec-dot"></span> Stop (${state.recSecs}s)`;
        if (state.recSecs >= 60 && mr.state === "recording") mr.stop();
      }, 1000);
    } catch {
      showToast("Microphone permission denied.");
    }
  }

  /* ==================== AUTH & NAVIGATION ==================== */
  function showLoginGate() {
    $("loginGate").hidden = false;
    $("adminShell").hidden = true;
  }

  function showAdminShell() {
    $("loginGate").hidden = true;
    $("adminShell").hidden = false;
    $("modeBadge").textContent = state.demoMode ? "Local Preview Mode" : "Cloudflare D1 Live";
    $("topModePill").textContent = state.demoMode ? "PREVIEW" : "LIVE";
    $("topModePill").classList.toggle("is-demo", state.demoMode);
  }

  function updatePendingBadges() {
    const cnt = state.orders.filter((o) => o.order_status === "pending" || o.order_status === "confirmed").length;
    ["sidePendingBadge", "mobPendingBadge"].forEach((id) => {
      const el = $(id);
      if (!el) return;
      el.hidden = cnt <= 0;
      el.textContent = String(cnt);
    });
    const banner = $("dashPendingBanner");
    if (banner) {
      banner.hidden = cnt <= 0;
      $("dashPendingTxt").textContent = `${cnt} order${cnt === 1 ? "" : "s"} awaiting packing / dispatch`;
    }
  }

  function setTab(tabName) {
    state.activeTab = tabName;
    const titles = {
      dashboard: "Dashboard",
      products: "Products & Media",
      orders: "Order Command",
      customers: "Customers & Refill",
      store: "Store, Audio & Pages"
    };
    $("pageTitle").textContent = titles[tabName] || "Admin";
    document.querySelectorAll(".tab-panel").forEach((p) => { p.hidden = p.id !== `tab-${tabName}`; });
    document.querySelectorAll("[data-tab]").forEach((b) => {
      b.classList.toggle("is-active", b.getAttribute("data-tab") === tabName);
    });
    loadActiveTab();
  }

  async function loadActiveTab() {
    if (state.demoMode) {
      renderAll();
      return;
    }
    try {
      if (state.activeTab === "dashboard") {
        await Promise.all([loadDashboard(), loadOrders()]);
      } else if (state.activeTab === "products") {
        await loadProducts();
      } else if (state.activeTab === "orders") {
        await loadOrders();
      } else if (state.activeTab === "customers") {
        await loadCustomers();
      } else if (state.activeTab === "store") {
        await loadCouponsAndSettings();
      }
    } catch (err) {
      showToast(err.message || "Data load error");
    }
  }

  /* ==================== DASHBOARD ==================== */
  async function loadDashboard() {
    const res = await api("/api/admin/dashboard");
    renderDashboard(res.kpi || {}, res.lowStock || [], res.refillDue || [], res.recentOrders || []);
  }

  function renderDashboard(kpi, lowStock, refillDue, recentOrders) {
    $("kpiTodayRev").textContent = fmtMoney(kpi.todayRevenue || 0);
    $("kpiTodayCnt").textContent = `${kpi.todayOrders || 0} orders today`;
    $("kpiMonthRev").textContent = fmtMoney(kpi.monthRevenue || 0);
    $("kpiMonthCnt").textContent = `${kpi.monthOrders || 0} orders`;
    $("kpiProdCnt").textContent = String(kpi.activeProducts ?? state.products.filter((p) => p.is_active).length);
    $("kpiLowStockSub").textContent = `${lowStock.length} low stock`;
    $("kpiRefillCnt").textContent = String(refillDue.length);

    $("dashLowStockList").innerHTML = lowStock.length
      ? lowStock.map((p) => `
          <div class="simple-row">
            <div><strong>${esc(p.name)}</strong><small>Batch ${esc(p.batch_no || "—")} · Only ${esc(p.stock_qty)} left</small></div>
            <button type="button" class="btn-secondary btn-xs" data-jump-prod="${esc(p.id)}">Restock</button>
          </div>`).join("")
      : '<div class="empty-msg">Sabhi products mein stock healthy hai.</div>';

    $("dashRefillList").innerHTML = refillDue.length
      ? refillDue.map((c) => `
          <div class="simple-row">
            <div><strong>${esc(c.name || "Customer")}</strong><small>+91 ${esc(c.phone)} · ${esc(c.last_city || "India")} · ${esc(c.total_orders)} orders</small></div>
            <button type="button" class="btn-wa btn-xs" data-wa-refill="${esc(c.phone)}" data-wa-name="${esc(c.name || "")}">WhatsApp Refill</button>
          </div>`).join("")
      : '<div class="empty-msg">Abhi koi refill due customer nahi hai.</div>';

    $("dashRecentOrders").innerHTML = recentOrders.length
      ? recentOrders.map((o) => `
          <div class="simple-row">
            <div><strong>${esc(o.id)}</strong> · ${esc(o.customer_name)}<small>${esc(o.payment_mode)} · ${fmtMoney(o.total_amount)}</small></div>
            <span class="st-pill st-${esc(o.order_status)}">${esc(o.order_status)}</span>
          </div>`).join("")
      : '<div class="empty-msg">Abhi tak koi order nahi aaya hai.</div>';

    $("dashLowStockList").querySelectorAll("[data-jump-prod]").forEach((b) => {
      b.addEventListener("click", () => {
        setTab("products");
        const prod = state.products.find((p) => p.id === b.getAttribute("data-jump-prod"));
        if (prod) openProductModal(prod);
      });
    });
    bindWaRefillButtons($("dashRefillList"));
    updatePendingBadges();
  }

  /* ==================== PRODUCTS + INLINE QUICK EDIT + CLONE ==================== */
  async function loadProducts() {
    const res = await api("/api/admin/products");
    state.products = res.products || [];
    renderProducts();
  }

  function renderProducts() {
    const q = ($("prodSearchInput").value || "").trim().toLowerCase();
    const list = state.products.filter((p) => {
      if (state.prodCatFilter !== "all" && p.category_id !== state.prodCatFilter) return false;
      if (q && !`${p.name} ${p.id} ${p.batch_no || ""}`.toLowerCase().includes(q)) return false;
      return true;
    });

    const wrap = $("productsList");
    if (!list.length) {
      wrap.innerHTML = '<div class="empty-msg">Koi product nahi mila. Upar "+ Product" dabayein.</div>';
      return;
    }

    wrap.innerHTML = list.map((p) => {
      const hasVoice = Boolean(p.audio_url);
      const hasVid = Boolean(p.video_url);
      const low = Number(p.stock_qty) <= 10;
      return `
        <article class="prod-card ${p.is_active ? "" : "is-hidden"}" data-pid="${esc(p.id)}">
          <div class="prod-top">
            <img class="prod-thumb" src="${esc(p.image || "../assets/logo.svg")}" alt="" />
            <div class="prod-meta">
              <strong>${esc(p.name)}</strong>
              <div class="prod-badges">
                <span class="micro-tag">${esc((p.category_id || "men").toUpperCase())}</span>
                <span class="micro-tag">${esc(p.size_label || "")}</span>
                ${low ? `<span class="micro-tag is-warn">Low: ${esc(p.stock_qty)}</span>` : `<span class="micro-tag is-green">Stock: ${esc(p.stock_qty)}</span>`}
                ${hasVoice ? '<span class="micro-tag is-brass">🎙 Voice</span>' : ""}
                ${hasVid ? '<span class="micro-tag is-brass">🎬 Reel</span>' : ""}
                ${!p.is_active ? '<span class="micro-tag is-warn">Hidden</span>' : ""}
              </div>
            </div>
          </div>

          <div class="prod-inline-bar">
            <div class="inline-mini-field">
              <label>Price ₹</label>
              <input type="number" class="in-price" value="${esc(p.price)}" min="1" />
            </div>
            <div class="inline-mini-field">
              <label>Stock</label>
              <input type="number" class="in-stock" value="${esc(p.stock_qty)}" min="0" />
            </div>
            <button type="button" class="btn-primary btn-xs in-save-btn">Save</button>
          </div>

          <div class="prod-actions-row">
            <label style="font-size:11.5px;font-weight:700;display:inline-flex;align-items:center;gap:5px;cursor:pointer;">
              <input type="checkbox" class="in-active" ${p.is_active ? "checked" : ""} style="accent-color:var(--forest);" /> Live
            </label>
            <div class="upload-btn-row">
              <button type="button" class="btn-ghost btn-xs act-clone">Clone</button>
              <button type="button" class="btn-secondary btn-xs act-edit">Edit All</button>
            </div>
          </div>
        </article>`;
    }).join("");

    wrap.querySelectorAll(".prod-card").forEach((card) => {
      const pid = card.getAttribute("data-pid");
      const prod = state.products.find((x) => x.id === pid);
      if (!prod) return;

      const saveQuick = async () => {
        const nextPrice = Number.parseInt(card.querySelector(".in-price").value, 10) || prod.price;
        const nextStock = Math.max(0, Number.parseInt(card.querySelector(".in-stock").value, 10) || 0);
        const nextActive = card.querySelector(".in-active").checked;
        if (state.demoMode) {
          prod.price = nextPrice;
          prod.stock_qty = nextStock;
          prod.is_active = nextActive ? 1 : 0;
          renderProducts();
          showToast("Quick-saved (Local Preview)");
          return;
        }
        try {
          await api("/api/admin/products", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id: pid, price: nextPrice, stock_qty: nextStock, is_active: nextActive })
          });
          prod.price = nextPrice;
          prod.stock_qty = nextStock;
          prod.is_active = nextActive ? 1 : 0;
          renderProducts();
          showToast("Updated live!");
        } catch (err) {
          showToast(err.message);
        }
      };

      card.querySelector(".in-save-btn").addEventListener("click", saveQuick);
      card.querySelector(".in-active").addEventListener("change", saveQuick);
      card.querySelector(".act-edit").addEventListener("click", () => openProductModal(prod, false));
      card.querySelector(".act-clone").addEventListener("click", () => openProductModal(prod, true));
    });
  }

  /* ==================== PRODUCT MODAL BUILDERS (VARIANTS · FAQS · REVIEWS) ==================== */
  function addVariantRow(v = {}) {
    const row = document.createElement("div");
    row.className = "var-row";
    row.innerHTML = `
      <input type="text" class="input-ctrl v-label" placeholder="100 ml" value="${esc(v.label || "")}" />
      <input type="number" class="input-ctrl v-price" placeholder="Price" value="${esc(v.price || "")}" />
      <input type="number" class="input-ctrl v-mrp" placeholder="MRP" value="${esc(v.mrp || "")}" />
      <input type="number" class="input-ctrl v-stock" placeholder="Stock" value="${esc(v.stock_qty ?? 40)}" />
      <button type="button" class="btn-danger btn-xs">×</button>`;
    row.querySelector("button").addEventListener("click", () => row.remove());
    $("variantsEditorList").appendChild(row);
  }

  function addFaqRow(f = {}) {
    const row = document.createElement("div");
    row.className = "builder-row";
    row.innerHTML = `
      <div class="builder-fields">
        <input type="text" class="input-ctrl f-q" placeholder="Question (e.g. Roz use kar sakte hain?)" value="${esc(f.q || "")}" />
        <textarea class="input-ctrl f-a" rows="2" placeholder="Clear answer...">${esc(f.a || "")}</textarea>
      </div>
      <button type="button" class="btn-danger btn-xs">×</button>`;
    row.querySelector("button").addEventListener("click", () => row.remove());
    $("faqsEditorList").appendChild(row);
  }

  function addReviewRow(r = {}) {
    const row = document.createElement("div");
    row.className = "builder-row";
    const img0 = Array.isArray(r.images) && r.images[0] ? r.images[0] : (r.image || "");
    row.innerHTML = `
      <div class="builder-fields">
        <div class="form-grid-3">
          <input type="text" class="input-ctrl r-author" placeholder="Name (e.g. Ananya R.)" value="${esc(r.author || "")}" />
          <input type="text" class="input-ctrl r-city" placeholder="City (Indore)" value="${esc(r.city || "Indore")}" />
          <input type="number" class="input-ctrl r-rating" min="1" max="5" value="${esc(r.rating || 5)}" />
        </div>
        <textarea class="input-ctrl r-text" rows="2" placeholder="Customer review text...">${esc(r.text || "")}</textarea>
        <input type="text" class="input-ctrl r-img" placeholder="Optional customer photo path (assets/images/...)" value="${esc(img0)}" />
      </div>
      <button type="button" class="btn-danger btn-xs">×</button>`;
    row.querySelector("button").addEventListener("click", () => row.remove());
    $("reviewsEditorList").appendChild(row);
  }

  function updateImgPreview(val) {
    const box = $("pfImgPreview");
    if (!val) { box.innerHTML = "No photo"; return; }
    box.innerHTML = `<img src="${esc(val)}" alt="" onerror="this.parentNode.textContent='Path set'" />`;
  }

  function openProductModal(prod = null, isClone = false) {
    $("prodModalTitle").textContent = !prod ? "Add New Product" : isClone ? "Clone Product" : "Edit Product";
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
    if ($("pfAudio").value) {
      $("pfAudioPreview").src = $("pfAudio").value;
      $("pfAudioPreview").hidden = false;
    } else {
      $("pfAudioPreview").hidden = true;
    }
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

    $("deleteProdBtn").hidden = !prod || isClone;
    $("uploadStatusTxt").textContent = "Auto-converts photos to WebP";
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
      const q = r.querySelector(".f-q").value.trim();
      const a = r.querySelector(".f-a").value.trim();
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
        date: "Dec 2026",
        text,
        images: img ? [img] : []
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
      details,
      faqs,
      reviews,
      variants,
      is_active: $("pfActive").checked,
      featured: $("pfFeatured").checked
    };

    if (state.demoMode) {
      const id = payload.id || `${slugify(payload.name)}-${Date.now().toString(36).slice(-3)}`;
      const rec = { ...payload, id, is_active: payload.is_active ? 1 : 0, featured: payload.featured ? 1 : 0 };
      const idx = state.products.findIndex((x) => x.id === id);
      if (idx >= 0) state.products[idx] = rec;
      else state.products.unshift(rec);
      closeProductModal();
      renderProducts();
      showToast("Product saved (Local Preview)");
      return;
    }

    try {
      await api("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      closeProductModal();
      await loadProducts();
      showToast("Product saved & live on storefront!");
    } catch (err) {
      showToast(err.message);
    }
  }

  async function handleDeleteProduct() {
    const id = $("pfId").value.trim();
    if (!id || !confirm("Is product ko permanently delete karein?")) return;
    if (state.demoMode) {
      state.products = state.products.filter((p) => p.id !== id);
      closeProductModal();
      renderProducts();
      showToast("Deleted (Local Preview)");
      return;
    }
    try {
      await api(`/api/admin/products?id=${encodeURIComponent(id)}`, { method: "DELETE" });
      closeProductModal();
      await loadProducts();
      showToast("Product deleted");
    } catch (err) {
      showToast(err.message);
    }
  }

  /* ==================== ONE-SCREEN ORDER COMMAND CENTRE ==================== */
  async function loadOrders() {
    const st = state.ordStatusFilter;
    const q = ($("ordSearchInput").value || "").trim();
    const res = await api(`/api/admin/orders?status=${encodeURIComponent(st)}&q=${encodeURIComponent(q)}`);
    state.orders = res.orders || [];
    updatePendingBadges();
    renderOrders();
  }

  function nextOrderStep(cur) {
    if (cur === "pending") return { next: "confirmed", label: "✓ Confirm Order" };
    if (cur === "confirmed") return { next: "packed", label: "📦 Mark Packed" };
    if (cur === "packed") return { next: "dispatched", label: "🚚 Mark Dispatched" };
    if (cur === "dispatched") return { next: "delivered", label: "✅ Mark Delivered" };
    return null;
  }

  function buildTrackUrl(orderId) {
    return `${window.location.origin}/#info-track`;
  }

  function openWaMessage(phone, msg) {
    const p = String(phone || "").replace(/\D/g, "").slice(-10);
    window.open(`https://wa.me/91${p}?text=${encodeURIComponent(msg)}`, "_blank", "noopener,noreferrer");
  }

  function renderOrders() {
    const wrap = $("ordersList");
    const q = ($("ordSearchInput").value || "").trim().toLowerCase();
    const filtered = state.orders.filter((o) => {
      if (state.ordStatusFilter !== "all" && o.order_status !== state.ordStatusFilter) return false;
      if (q && !`${o.id} ${o.customer_name} ${o.customer_phone} ${o.city} ${o.pincode} ${o.awb_number || ""}`.toLowerCase().includes(q)) return false;
      return true;
    });

    if (!filtered.length) {
      wrap.innerHTML = '<div class="empty-msg">Is filter mein koi order nahi hai.</div>';
      return;
    }

    const flowSteps = ["confirmed", "packed", "dispatched", "delivered"];
    const statuses = ["pending", "confirmed", "packed", "dispatched", "delivered", "cancelled"];

    wrap.innerHTML = filtered.map((o) => {
      const itemsHtml = (o.items || [])
        .map((it) => `• ${esc(it.product_name)} (${esc(it.variant_label)}) × ${esc(it.qty)} — <strong>${fmtMoney(it.line_total)}</strong>`)
        .join("<br>");
      const curIdx = flowSteps.indexOf(o.order_status);
      const nextAction = nextOrderStep(o.order_status);

      return `
        <article class="order-card" data-oid="${esc(o.id)}">
          <div class="order-top">
            <div>
              <span class="order-id">${esc(o.id)}</span>
              <small style="display:block;color:var(--ink-muted);">${esc(o.created_at || "")}</small>
            </div>
            <div class="order-badges">
              <span class="st-pill st-${esc(o.payment_status)}">${esc(o.payment_mode)} · ${esc(o.payment_status)}</span>
              <span class="st-pill st-${esc(o.order_status)}">${esc(o.order_status)}</span>
              <strong style="font-family:var(--font-serif);font-size:17px;">${fmtMoney(o.total_amount)}</strong>
            </div>
          </div>

          <div class="order-stepper">
            ${flowSteps.map((st, idx) => `<span class="order-step-pill ${idx <= curIdx ? "is-done" : ""}">${esc(st)}</span>`).join("")}
          </div>

          <div class="order-body">
            <div><strong>${esc(o.customer_name)}</strong> · +91 ${esc(o.customer_phone)}</div>
            <div>${esc(o.address_line)}, ${esc(o.city)}, ${esc(o.state || "")} - <strong>${esc(o.pincode)}</strong></div>
            <div class="order-items-box">${itemsHtml || "No line items"}</div>
          </div>

          <div class="order-controls-grid">
            <select class="input-ctrl ord-status">
              ${statuses.map((s) => `<option value="${s}" ${o.order_status === s ? "selected" : ""}>Status: ${s.toUpperCase()}</option>`).join("")}
            </select>
            <select class="input-ctrl ord-pay">
              ${["pending", "paid", "failed", "refunded"].map((s) => `<option value="${s}" ${o.payment_status === s ? "selected" : ""}>Pay: ${s.toUpperCase()}</option>`).join("")}
            </select>
            <input type="text" class="input-ctrl ord-courier" list="courierDatalist" placeholder="Courier (Delhivery...)" value="${esc(o.courier_name || "")}" />
            <input type="text" class="input-ctrl ord-awb" placeholder="AWB / Tracking No." value="${esc(o.awb_number || "")}" />
          </div>

          <div class="order-action-strip">
            ${nextAction ? `<button type="button" class="btn-primary btn-xs act-next" data-next="${nextAction.next}">${nextAction.label}</button>` : ""}
            <button type="button" class="btn-secondary btn-xs act-save">Save Changes</button>
            <button type="button" class="btn-wa btn-xs act-wa-confirm">WA Confirm</button>
            <button type="button" class="btn-wa btn-xs act-wa-dispatch">WA Dispatch</button>
            ${o.payment_mode === "COD" && o.order_status !== "delivered" && o.order_status !== "cancelled"
              ? '<button type="button" class="btn-secondary btn-xs act-cod-upi">Offer UPI Disc</button>'
              : ""}
            <button type="button" class="btn-ghost btn-xs act-label">4×6 Label</button>
            <button type="button" class="btn-ghost btn-xs act-invoice">GST Invoice</button>
          </div>
        </article>`;
    }).join("") + `
      <datalist id="courierDatalist">
        <option value="Delhivery"></option>
        <option value="DTDC"></option>
        <option value="India Post"></option>
        <option value="BlueDart"></option>
        <option value="Shiprocket"></option>
      </datalist>`;

    wrap.querySelectorAll(".order-card").forEach((card) => {
      const oid = card.getAttribute("data-oid");
      const o = state.orders.find((x) => x.id === oid);
      if (!o) return;

      const patchOrder = async (overrideStatus) => {
        const payload = {
          id: oid,
          order_status: overrideStatus || card.querySelector(".ord-status").value,
          payment_status: card.querySelector(".ord-pay").value,
          courier_name: card.querySelector(".ord-courier").value.trim(),
          awb_number: card.querySelector(".ord-awb").value.trim()
        };
        if (state.demoMode) {
          Object.assign(o, payload);
          updatePendingBadges();
          renderOrders();
          showToast(`Order ${oid} -> ${payload.order_status.toUpperCase()} (Preview)`);
          return;
        }
        try {
          await api("/api/admin/orders", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
          });
          Object.assign(o, payload);
          updatePendingBadges();
          renderOrders();
          showToast(`Order ${oid} updated -> ${payload.order_status.toUpperCase()}`);
        } catch (err) {
          showToast(err.message);
        }
      };

      const nextBtn = card.querySelector(".act-next");
      if (nextBtn) nextBtn.addEventListener("click", () => patchOrder(nextBtn.getAttribute("data-next")));
      card.querySelector(".act-save").addEventListener("click", () => patchOrder(null));

      card.querySelector(".act-wa-confirm").addEventListener("click", () => {
        const itemLines = (o.items || []).map((i) => `• ${i.product_name} (${i.variant_label}) ×${i.qty}`).join("\n");
        openWaMessage(o.customer_phone,
          `Namaste ${o.customer_name} ji 🌿\nAapka Dharatatva order *${o.id}* confirm ho gaya hai!\n\n${itemLines}\nTotal: *${fmtMoney(o.total_amount)}* (${o.payment_mode})\n\nFresh small-batch dispatch 1–2 working days mein hoga.\nLive Track: ${buildTrackUrl(o.id)}`
        );
      });

      card.querySelector(".act-wa-dispatch").addEventListener("click", () => {
        const cour = card.querySelector(".ord-courier").value.trim() || o.courier_name || "Courier Partner";
        const awb = card.querySelector(".ord-awb").value.trim() || o.awb_number || "Updating soon";
        openWaMessage(o.customer_phone,
          `Namaste ${o.customer_name} ji 🌿\nAapka Dharatatva order *${o.id}* dispatch ho gaya hai!\n\nCourier: *${cour}*\nAWB / Tracking No: *${awb}*\nLive Status: ${buildTrackUrl(o.id)}`
        );
      });

      const codBtn = card.querySelector(".act-cod-upi");
      if (codBtn) {
        codBtn.addEventListener("click", () => {
          const saveAmt = Number(state.settings.online_discount) || 30;
          openWaMessage(o.customer_phone,
            `Namaste ${o.customer_name} ji 🌿\nAapke COD order *${o.id}* (${fmtMoney(o.total_amount)}) par agar aap UPI prepaid karna chahein toh aapko turant *₹${saveAmt} extra savings* + priority dispatch milega. Reply karein UPI QR ke liye!`
          );
        });
      }

      card.querySelector(".act-label").addEventListener("click", () => printShippingLabel(o));
      card.querySelector(".act-invoice").addEventListener("click", () => printInvoice(o));
    });
  }

  function printShippingLabel(o) {
    const w = window.open("", "_blank", "width=460,height=680");
    if (!w) return;
    const items = (o.items || []).map((i) => `${esc(i.product_name)} (${esc(i.variant_label)}) ×${esc(i.qty)}`).join("<br>");
    w.document.write(`<!doctype html><html><head><title>Label ${esc(o.id)}</title><style>
      @page { size: 4in 6in; margin: 6mm; }
      body { font-family: Arial, sans-serif; color: #111; margin: 0; padding: 10px; }
      .box { border: 2px solid #111; padding: 12px; }
      .top { display:flex; justify-content:space-between; align-items:center; border-bottom: 2px solid #111; padding-bottom: 8px; }
      .brand { font-family: Georgia, serif; font-size: 20px; font-weight: 700; letter-spacing: 2px; }
      .cod { font-size: 16px; font-weight: 800; padding: 4px 10px; border: 2px solid #111; }
      .sec { padding: 10px 0; border-bottom: 1px dashed #666; font-size: 13px; line-height: 1.45; }
      .pin { font-size: 22px; font-weight: 800; letter-spacing: 2px; margin-top: 4px; }
    </style></head><body>
      <div class="box">
        <div class="top"><span class="brand">DHARATATVA</span><span class="cod">${esc(o.payment_mode)} ${o.payment_mode === "COD" ? fmtMoney(o.total_amount) : "PREPAID"}</span></div>
        <div class="sec"><strong>SHIP TO:</strong><br><strong style="font-size:16px;">${esc(o.customer_name)}</strong><br>${esc(o.address_line)}<br>${esc(o.city)}, ${esc(o.state || "")}<div class="pin">PIN: ${esc(o.pincode)}</div><strong>Ph: +91 ${esc(o.customer_phone)}</strong></div>
        <div class="sec"><strong>ORDER: ${esc(o.id)}</strong>${o.awb_number ? `<br>Courier: ${esc(o.courier_name || "")} · AWB: ${esc(o.awb_number)}` : ""}</div>
        <div class="sec"><strong>ITEMS:</strong><br>${items}</div>
        <div style="padding-top:8px;font-size:11px;"><strong>FROM:</strong> ${esc(state.settings.sender_address)}</div>
      </div>
      <script>window.onload=function(){window.print();};</script>
    </body></html>`);
    w.document.close();
  }

  function printInvoice(o) {
    const w = window.open("", "_blank", "width=780,height=920");
    if (!w) return;
    const rows = (o.items || []).map((i, idx) => `
      <tr>
        <td>${idx + 1}</td>
        <td>${esc(i.product_name)} (${esc(i.variant_label)})</td>
        <td>${esc(i.hsn_code || "30049011")}</td>
        <td>${esc(i.gst_rate || 12)}%</td>
        <td>${esc(i.qty)}</td>
        <td>${fmtMoney(i.unit_price)}</td>
        <td>${fmtMoney(i.line_total)}</td>
      </tr>`).join("");
    w.document.write(`<!doctype html><html><head><title>Invoice ${esc(o.id)}</title><style>
      body { font-family: Arial, sans-serif; padding: 28px; color: #1C140C; }
      h1 { margin: 0 0 4px 0; font-family: Georgia, serif; letter-spacing: 2px; }
      table { width: 100%; border-collapse: collapse; margin-top: 18px; font-size: 13px; }
      th, td { border: 1px solid #bbb; padding: 8px; text-align: left; }
      th { background: #EAE0CC; }
      .totals { margin-top: 16px; text-align: right; font-size: 14px; line-height: 1.7; }
    </style></head><body>
      <h1>DHARATATVA</h1>
      <div>${esc(state.settings.sender_address)} | GST / Tax: ${esc(state.settings.gstin || "URP")}</div>
      <hr style="margin:14px 0;" />
      <div style="display:flex;justify-content:space-between;font-size:13px;">
        <div><strong>Bill To:</strong><br>${esc(o.customer_name)}<br>${esc(o.address_line)}, ${esc(o.city)}, ${esc(o.state || "")} - ${esc(o.pincode)}<br>+91 ${esc(o.customer_phone)}</div>
        <div style="text-align:right;"><strong>Invoice #:</strong> ${esc(o.id)}<br><strong>Date:</strong> ${esc(o.created_at || "")}<br><strong>Payment:</strong> ${esc(o.payment_mode)} (${esc(o.payment_status)})</div>
      </div>
      <table><thead><tr><th>#</th><th>Product</th><th>HSN</th><th>GST</th><th>Qty</th><th>Rate</th><th>Total</th></tr></thead><tbody>${rows}</tbody></table>
      <div class="totals">
        <div>Subtotal: ${fmtMoney(o.subtotal)}</div>
        ${Number(o.discount) > 0 ? `<div>Discount: -${fmtMoney(o.discount)}</div>` : ""}
        <div>Shipping: ${Number(o.shipping_fee) > 0 ? fmtMoney(o.shipping_fee) : "FREE"}</div>
        <div style="font-size:18px;font-weight:700;margin-top:4px;">Grand Total (Incl. GST): ${fmtMoney(o.total_amount)}</div>
      </div>
      <script>window.onload=function(){window.print();};</script>
    </body></html>`);
    w.document.close();
  }

  /* ==================== CUSTOMERS & REFILL ==================== */
  async function loadCustomers() {
    const res = await api("/api/admin/customers");
    state.customers = res.customers || [];
    renderCustomers();
  }

  function bindWaRefillButtons(root) {
    if (!root) return;
    root.querySelectorAll("[data-wa-refill]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const ph = btn.getAttribute("data-wa-refill");
        const nm = btn.getAttribute("data-wa-name") || "";
        openWaMessage(ph,
          `Namaste ${nm ? nm + " ji " : ""}🌿\nUmeed hai aapka pichhla Dharatatva batch aapko pasand aaya hoga! Naya fresh small-batch ready hai — refill order ke liye yahan dekhein: ${window.location.origin}`
        );
      });
    });
  }

  function renderCustomers() {
    const q = ($("custSearchInput").value || "").trim().toLowerCase();
    const list = state.customers.filter((c) => !q || `${c.name} ${c.phone} ${c.last_city}`.toLowerCase().includes(q));
    const wrap = $("customersList");
    wrap.innerHTML = list.length
      ? list.map((c) => `
          <div class="simple-row">
            <div>
              <strong>${esc(c.name || "Customer")}</strong> · +91 ${esc(c.phone)}
              <small>${esc(c.last_city || "India")} · ${esc(c.total_orders || 1)} orders · Total ${fmtMoney(c.total_spent || 0)}</small>
            </div>
            <button type="button" class="btn-wa btn-xs" data-wa-refill="${esc(c.phone)}" data-wa-name="${esc(c.name || "")}">WhatsApp Refill</button>
          </div>`).join("")
      : '<div class="empty-msg">Koi customer record nahi mila.</div>';
    bindWaRefillButtons(wrap);
  }

  /* ==================== STORE SETTINGS, COUPONS, GLOBAL SOUND & CMS PAGES ==================== */
  async function loadCouponsAndSettings() {
    const res = await api("/api/admin/coupons");
    state.coupons = res.coupons || [];
    state.settings = Object.assign({}, state.settings, res.settings || {});
    try { state.pages = JSON.parse(state.settings.pages_json || "{}") || {}; } catch { state.pages = {}; }
    renderStoreAndPages();
  }

  function fillCmsEditorForKey(key) {
    const pg = state.pages[key] || {};
    $("cmsHeroTitle").value = pg.heroTitle || "";
    $("cmsChips").value = Array.isArray(pg.chips) ? pg.chips.join(", ") : "";
    $("cmsHeroBody").value = pg.heroBody || "";
    $("cmsCalloutTitle").value = pg.calloutTitle || "";
    $("cmsCalloutText").value = pg.calloutText || "";
  }

  function renderStoreAndPages() {
    const s = state.settings;
    $("setWa").value = s.whatsapp_phone || "";
    $("setCareEmail").value = s.care_email || "care@dharatatva.com";
    $("setSanctumHours").value = s.sanctum_hours || "Mon–Sat · 9:30 AM – 6:30 PM";
    $("setGstin").value = s.gstin || "URP";
    $("setCodEnabled").value = String(s.cod_enabled ?? "1") === "0" ? "0" : "1";
    $("setShowCoupon").value = String(s.show_coupon_on_checkout ?? "1") === "0" ? "0" : "1";
    $("setOnlineDisc").value = s.online_discount || "0";
    $("setCodFee").value = s.cod_fee || "40";
    $("setFreeShip").value = s.free_shipping_min || "499";
    $("setShipFee").value = s.shipping_fee || "50";
    $("setAddr").value = s.sender_address || "";
    $("setAmbientAudio").value = s.ambient_audio_url || "";
    if ($("setAmbientAudio").value) {
      $("ambientAudioPreview").src = $("setAmbientAudio").value;
      $("ambientAudioPreview").hidden = false;
    } else {
      $("ambientAudioPreview").hidden = true;
    }

    const cpWrap = $("couponsList");
    cpWrap.innerHTML = state.coupons.length
      ? state.coupons.map((c) => `
          <div class="simple-row">
            <div>
              <strong>${esc(c.code)}</strong> · ${c.type === "percent" ? `${esc(c.value)}% OFF` : `${fmtMoney(c.value)} OFF`}
              <small>Min order ${fmtMoney(c.min_order || 0)} · Max discount ${fmtMoney(c.max_discount || 0)}</small>
            </div>
            <button type="button" class="btn-danger btn-xs" data-del-cp="${esc(c.code)}">Delete</button>
          </div>`).join("")
      : '<div class="empty-msg">Abhi koi coupon nahi bana hai.</div>';

    cpWrap.querySelectorAll("[data-del-cp]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const code = btn.getAttribute("data-del-cp");
        if (state.demoMode) {
          state.coupons = state.coupons.filter((x) => x.code !== code);
          renderStoreAndPages();
          showToast(`Deleted ${code} (Preview)`);
          return;
        }
        try {
          await api(`/api/admin/coupons?code=${encodeURIComponent(code)}`, { method: "DELETE" });
          await loadCouponsAndSettings();
          showToast(`Coupon ${code} deleted`);
        } catch (err) { showToast(err.message); }
      });
    });

    fillCmsEditorForKey($("cmsPageSelect").value || "about");
  }

  /* ==================== CSV & FULL JSON BACKUP EXPORTS ==================== */
  function exportCsv(filename, headers, rows) {
    const escCsv = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const lines = [headers.map(escCsv).join(",")].concat(rows.map((r) => r.map(escCsv).join(",")));
    triggerLocalDownload(new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" }), filename);
    showToast(`Exported ${filename}`);
  }

  /* ==================== LOCAL PREVIEW / DEMO DATA ==================== */
  function initDemoData() {
    state.products = [
      { id: "men-neem-fw", category_id: "men", name: "Neem & Vetiver Face Wash", price: 349, mrp: 420, size_label: "100 ml", stock_qty: 42, batch_no: "DT26-01", gst_rate: 12, hsn_code: "30049011", image: "../assets/images/neem-facewash.webp", gallery: [], video_url: "", audio_url: "", story: "Clarifying neem & cooling khus root cleanser.", herbs: ["Neem Leaf", "Vetiver Root", "Aloe Pulp"], is_active: 1, featured: 1, variants: [], faqs: [], reviews: [] },
      { id: "men-kokum-moist", category_id: "men", name: "Kokum & Sandalwood Moisturizer", price: 449, mrp: 540, size_label: "100 g", stock_qty: 8, batch_no: "DT26-02", gst_rate: 12, hsn_code: "30049011", image: "../assets/images/kokum-moisturizer.webp", gallery: [], video_url: "", audio_url: "", story: "Raw cold-pressed kokum butter & sandalwood hydrosol.", herbs: ["Kokum Butter", "Sandalwood", "Ashwagandha"], is_active: 1, featured: 1, variants: [{ label: "100 g", price: 449, mrp: 540, stock_qty: 8 }, { label: "200 g", price: 799, mrp: 980, stock_qty: 14 }], faqs: [], reviews: [] },
      { id: "health-herbocare", category_id: "health", name: "Herb-O-Care Granules", price: 549, mrp: 650, size_label: "200 g", stock_qty: 28, batch_no: "DT26-03", gst_rate: 12, hsn_code: "30049011", image: "../assets/images/herbocare.webp", gallery: [], video_url: "", audio_url: "", story: "23-herb dark granular Ayurvedic wellness churna.", herbs: ["Ashwagandha", "Triphala", "Tulsi"], is_active: 1, featured: 1, variants: [], faqs: [], reviews: [] }
    ];
    state.orders = [
      { id: "DT-261220-4821", customer_name: "Ananya Verma", customer_phone: "9826012345", address_line: "42 Vijay Nagar", city: "Indore", state: "MP", pincode: "452010", subtotal: 848, discount: 0, shipping_fee: 0, total_amount: 848, payment_mode: "UPI", payment_status: "paid", order_status: "pending", courier_name: "", awb_number: "", created_at: "2026-12-20 14:15", items: [{ product_name: "Kokum & Sandalwood Moisturizer", variant_label: "100 g", unit_price: 449, qty: 1, line_total: 449 }, { product_name: "Neem & Vetiver Face Wash", variant_label: "100 ml", unit_price: 399, qty: 1, line_total: 399 }] },
      { id: "DT-261219-3109", customer_name: "Rakesh Mehta", customer_phone: "9893098765", address_line: "18 Arera Colony", city: "Bhopal", state: "MP", pincode: "462016", subtotal: 549, discount: 0, shipping_fee: 40, total_amount: 589, payment_mode: "COD", payment_status: "pending", order_status: "confirmed", courier_name: "Delhivery", awb_number: "", created_at: "2026-12-19 18:40", items: [{ product_name: "Herb-O-Care Granules", variant_label: "200 g", unit_price: 549, qty: 1, line_total: 549 }] }
    ];
    state.customers = [
      { name: "Ananya Verma", phone: "9826012345", last_city: "Indore", total_orders: 3, total_spent: 2490 },
      { name: "Rakesh Mehta", phone: "9893098765", last_city: "Bhopal", total_orders: 2, total_spent: 1138 }
    ];
    state.coupons = [
      { code: "EARTH10", type: "percent", value: 10, min_order: 499, max_discount: 200 },
      { code: "UPI50", type: "flat", value: 50, min_order: 399, max_discount: 50 }
    ];
  }

  function renderAll() {
    renderDashboard(
      { todayRevenue: 848, todayOrders: 1, monthRevenue: 1437, monthOrders: 2, activeProducts: state.products.filter((p) => p.is_active).length },
      state.products.filter((p) => Number(p.stock_qty) <= 10),
      state.customers,
      state.orders.slice(0, 5)
    );
    renderProducts();
    renderOrders();
    renderCustomers();
    renderStoreAndPages();
  }

  /* ==================== BOOT & EVENTS ==================== */
  async function boot() {
    // Nav tabs
    document.querySelectorAll("[data-tab]").forEach((b) => {
      b.addEventListener("click", () => setTab(b.getAttribute("data-tab")));
    });
    $("dashJumpOrdersBtn").addEventListener("click", () => setTab("orders"));
    $("refreshBtn").addEventListener("click", () => { loadActiveTab(); showToast("Refreshed!"); });
    $("quickAddProdBtn").addEventListener("click", () => {
      if (state.activeTab !== "products") setTab("products");
      openProductModal(null, false);
    });
    $("noR2ModeToggle").addEventListener("change", () => {
      state.noR2Mode = $("noR2ModeToggle").checked;
      showToast(state.noR2Mode ? "Zero-R2 Export Mode ON" : "Cloudflare R2 Upload Mode ON");
    });

    // Filters & search
    $("prodSearchInput").addEventListener("input", renderProducts);
    $("prodCatFilter").querySelectorAll("[data-pcat]").forEach((b) => {
      b.addEventListener("click", () => {
        state.prodCatFilter = b.getAttribute("data-pcat");
        $("prodCatFilter").querySelectorAll("[data-pcat]").forEach((x) => x.classList.toggle("is-active", x === b));
        renderProducts();
      });
    });

    $("ordSearchInput").addEventListener("input", renderOrders);
    $("ordStatusFilter").querySelectorAll("[data-ost]").forEach((b) => {
      b.addEventListener("click", () => {
        state.ordStatusFilter = b.getAttribute("data-ost");
        $("ordStatusFilter").querySelectorAll("[data-ost]").forEach((x) => x.classList.toggle("is-active", x === b));
        if (state.demoMode) renderOrders();
        else loadOrders();
      });
    });
    $("custSearchInput").addEventListener("input", renderCustomers);

    // Product modal controls
    $("closeProdModalBtn").addEventListener("click", closeProductModal);
    $("cancelProdBtn").addEventListener("click", closeProductModal);
    $("prodForm").addEventListener("submit", handleSaveProduct);
    $("deleteProdBtn").addEventListener("click", handleDeleteProduct);
    $("pfImage").addEventListener("input", () => updateImgPreview($("pfImage").value.trim()));
    $("pfAudio").addEventListener("input", () => {
      const u = $("pfAudio").value.trim();
      $("pfAudioPreview").hidden = !u;
      if (u) $("pfAudioPreview").src = u;
    });

    $("uploadMainFile").addEventListener("change", async (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      const url = await processAndStoreMedia(f, "products", true);
      if (url) { $("pfImage").value = url; updateImgPreview(url); }
      e.target.value = "";
    });
    $("uploadGalFile").addEventListener("change", async (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      const url = await processAndStoreMedia(f, "gallery", true);
      if (url) {
        const cur = $("pfGallery").value.trim();
        $("pfGallery").value = cur ? `${cur}\n${url}` : url;
      }
      e.target.value = "";
    });
    $("uploadVideoFile").addEventListener("change", async (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      const url = await processAndStoreMedia(f, "reels", false);
      if (url) $("pfVideo").value = url;
      e.target.value = "";
    });
    $("uploadAudioFile").addEventListener("change", async (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      const url = await processAndStoreMedia(f, "audio", false);
      if (url) {
        $("pfAudio").value = url;
        $("pfAudioPreview").src = URL.createObjectURL(f);
        $("pfAudioPreview").hidden = false;
      }
      e.target.value = "";
    });
    $("micRecordBtn").addEventListener("click", toggleMicRecording);

    $("addVariantRowBtn").addEventListener("click", () => addVariantRow({}));
    $("presetLiquidBtn").addEventListener("click", () => {
      const base = Number.parseInt($("pfPrice").value, 10) || 349;
      const mrp = Number.parseInt($("pfMrp").value, 10) || Math.round(base * 1.2);
      addVariantRow({ label: "100 ml", price: base, mrp, stock_qty: 40 });
      addVariantRow({ label: "200 ml", price: Math.round(base * 1.8), mrp: Math.round(mrp * 1.85), stock_qty: 30 });
    });
    $("presetJarBtn").addEventListener("click", () => {
      const base = Number.parseInt($("pfPrice").value, 10) || 449;
      const mrp = Number.parseInt($("pfMrp").value, 10) || Math.round(base * 1.2);
      addVariantRow({ label: "100 g", price: base, mrp, stock_qty: 40 });
      addVariantRow({ label: "200 g", price: Math.round(base * 1.78), mrp: Math.round(mrp * 1.82), stock_qty: 30 });
    });
    $("addFaqRowBtn").addEventListener("click", () => addFaqRow({}));
    $("addRevRowBtn").addEventListener("click", () => addReviewRow({}));

    // Global Ambient Sound Upload
    $("uploadAmbientAudio").addEventListener("change", async (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      const url = await processAndStoreMedia(f, "audio", false);
      if (url) {
        $("setAmbientAudio").value = url;
        $("ambientAudioPreview").src = URL.createObjectURL(f);
        $("ambientAudioPreview").hidden = false;
      }
      e.target.value = "";
    });

    // Save Store Settings
    $("settingsForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const settings = {
        whatsapp_phone: $("setWa").value.trim().replace(/\D/g, ""),
        care_email: $("setCareEmail").value.trim(),
        sanctum_hours: $("setSanctumHours").value.trim(),
        gstin: $("setGstin").value.trim(),
        cod_enabled: $("setCodEnabled").value,
        show_coupon_on_checkout: $("setShowCoupon").value,
        online_discount: $("setOnlineDisc").value,
        cod_fee: $("setCodFee").value,
        free_shipping_min: $("setFreeShip").value,
        shipping_fee: $("setShipFee").value,
        sender_address: $("setAddr").value.trim(),
        ambient_audio_url: $("setAmbientAudio").value.trim()
      };
      Object.assign(state.settings, settings);
      if (state.demoMode) { showToast("Settings saved (Local Preview)"); return; }
      try {
        await api("/api/admin/coupons", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ settings })
        });
        showToast("Storefront settings live!");
      } catch (err) { showToast(err.message); }
    });

    // Coupons Form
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
        $("cpCode").value = "";
        renderStoreAndPages();
        showToast(`Coupon ${payload.code} saved (Preview)`);
        return;
      }
      try {
        await api("/api/admin/coupons", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });
        $("cpCode").value = "";
        await loadCouponsAndSettings();
        showToast(`Coupon ${payload.code} active!`);
      } catch (err) { showToast(err.message); }
    });

    // CMS Pages Editor
    $("cmsPageSelect").addEventListener("change", () => fillCmsEditorForKey($("cmsPageSelect").value));
    $("cmsPageForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const key = $("cmsPageSelect").value;
      const chips = $("cmsChips").value.split(",").map((s) => s.trim()).filter(Boolean);
      const entry = {};
      if ($("cmsHeroTitle").value.trim()) entry.heroTitle = $("cmsHeroTitle").value.trim();
      if ($("cmsHeroBody").value.trim()) entry.heroBody = $("cmsHeroBody").value.trim();
      if (chips.length) entry.chips = chips;
      if ($("cmsCalloutTitle").value.trim()) entry.calloutTitle = $("cmsCalloutTitle").value.trim();
      if ($("cmsCalloutText").value.trim()) entry.calloutText = $("cmsCalloutText").value.trim();

      state.pages[key] = entry;
      const pagesJson = JSON.stringify(state.pages);
      state.settings.pages_json = pagesJson;

      if (state.demoMode) { showToast(`Saved "${key}" page (Local Preview)`); return; }
      try {
        await api("/api/admin/coupons", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ settings: { pages_json: pagesJson } })
        });
        showToast(`"${key}" page updated live on storefront!`);
      } catch (err) { showToast(err.message); }
    });

    // Exports & Backups
    $("exportOrdersCsvBtn").addEventListener("click", () => {
      exportCsv(
        `dharatatva-orders-${new Date().toISOString().slice(0, 10)}.csv`,
        ["Order ID", "Date", "Customer", "Phone", "City", "Pincode", "Payment", "Pay Status", "Order Status", "Total", "Courier", "AWB"],
        state.orders.map((o) => [o.id, o.created_at, o.customer_name, o.customer_phone, o.city, o.pincode, o.payment_mode, o.payment_status, o.order_status, o.total_amount, o.courier_name, o.awb_number])
      );
    });
    $("exportCustCsvBtn").addEventListener("click", () => {
      exportCsv(
        `dharatatva-customers-${new Date().toISOString().slice(0, 10)}.csv`,
        ["Name", "Phone", "City", "Total Orders", "Total Spent"],
        state.customers.map((c) => [c.name, c.phone, c.last_city, c.total_orders, c.total_spent])
      );
    });
    $("backupJsonBtn").addEventListener("click", () => {
      const dump = { exportedAt: new Date().toISOString(), settings: state.settings, products: state.products, orders: state.orders, customers: state.customers, coupons: state.coupons };
      triggerLocalDownload(new Blob([JSON.stringify(dump, null, 2)], { type: "application/json" }), `dharatatva-backup-${new Date().toISOString().slice(0, 10)}.json`);
      showToast("Full JSON backup downloaded!");
    });

    // Login / Logout / Demo
    $("loginForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      $("loginError").hidden = true;
      try {
        await api("/api/admin/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ password: $("adminPassInput").value })
        });
        state.demoMode = false;
        showAdminShell();
        setTab("dashboard");
      } catch (err) {
        $("loginError").textContent = err.message || "Invalid password";
        $("loginError").hidden = false;
      }
    });

    $("enterDemoBtn").addEventListener("click", () => {
      state.demoMode = true;
      state.noR2Mode = true;
      $("noR2ModeToggle").checked = true;
      initDemoData();
      showAdminShell();
      setTab("dashboard");
      showToast("Local Preview open — Auto-WebP, Mic Voice & Order Flow test karein!");
    });

    $("logoutBtn").addEventListener("click", async () => {
      if (!state.demoMode) {
        try { await api("/api/admin/logout", { method: "POST" }); } catch {}
      }
      state.demoMode = false;
      showLoginGate();
    });

    // Session probe
    try {
      const res = await fetch("/api/admin/session", { credentials: "same-origin" });
      if (res.ok) {
        const d = await res.json();
        if (d && d.authenticated) {
          showAdminShell();
          setTab("dashboard");
          return;
        }
      } else if (res.status === 404 || res.status === 405) {
        $("demoNoticeBox").hidden = false;
      }
    } catch {
      $("demoNoticeBox").hidden = false;
    }
    showLoginGate();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
