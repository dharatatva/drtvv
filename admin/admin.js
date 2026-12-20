/**
 * Dharatatva — Responsive Mobile & Desktop Admin Panel Controller
 * Works natively with Cloudflare Pages Functions (/api/admin/*) + D1 + R2.
 * Includes safe HTML escaping, R2 image/video uploader, GST Invoice + 4"x6" Courier Label printer,
 * 1-click WhatsApp dispatch & 25-day refill reminders, and Local UI Preview fallback when opened offline.
 */
(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);

  const state = {
    demoMode: false,
    activeTab: "dashboard",
    catFilter: "all",
    ordStatus: "all",
    products: [],
    orders: [],
    customers: [],
    coupons: [],
    settings: {
      brand_name: "Dharatatva",
      whatsapp_phone: "919800000000",
      cod_fee: "40",
      online_discount: "0",
      cod_enabled: "1",
      show_coupon_on_checkout: "1",
      free_shipping_min: "499",
      shipping_fee: "50",
      sender_address: "Dharatatva Apothecary, Bicholi Mardana, Indore, MP - 452016",
      gstin: "URP / Composition",
    },
  };

  let toastTimer = null;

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

  function showToast(msg) {
    const el = $("adminToast");
    el.textContent = msg;
    el.classList.add("is-show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("is-show"), 2400);
  }

  async function api(url, opts = {}) {
    const res = await fetch(url, {
      credentials: "same-origin",
      ...opts,
    });
    const text = await res.text();
    let data;
    try { data = JSON.parse(text); } catch { data = { ok: false, error: `HTTP ${res.status}` }; }
    if (!res.ok) {
      if (res.status === 401) showLoginGate();
      throw new Error(data.error || `Request failed (${res.status})`);
    }
    return data;
  }

  function showLoginGate() {
    $("adminShell").hidden = true;
    $("loginGate").hidden = false;
  }

  function showAdminShell() {
    $("loginGate").hidden = true;
    $("adminShell").hidden = false;
    const label = state.demoMode ? "Local Preview" : "Cloudflare D1 Live";
    $("modeBadge").textContent = label;
    $("mobileModePill").textContent = state.demoMode ? "Preview" : "D1 Live";
  }

  /* ==================== TAB NAVIGATION ==================== */
  function setTab(tabName) {
    state.activeTab = tabName;
    const titles = {
      dashboard: "Dashboard",
      products: "Products & Stock",
      orders: "Orders & Dispatch",
      customers: "Customers & Refills",
      coupons: "Coupons & Settings",
    };
    $("pageTitle").textContent = titles[tabName] || "Admin";
    document.querySelectorAll(".tab-panel").forEach((p) => {
      p.hidden = p.id !== `tab-${tabName}`;
    });
    document.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.getAttribute("data-tab") === tabName);
    });
    loadActiveTab();
  }

  async function loadActiveTab() {
    if (state.demoMode) {
      renderDemoAll();
      return;
    }
    try {
      if (state.activeTab === "dashboard") await loadDashboard();
      else if (state.activeTab === "products") await loadProducts();
      else if (state.activeTab === "orders") await loadOrders();
      else if (state.activeTab === "customers") await loadCustomers();
      else if (state.activeTab === "coupons") await loadCouponsAndSettings();
    } catch (err) {
      showToast(err.message);
    }
  }

  /* ==================== 1. DASHBOARD ==================== */
  async function loadDashboard() {
    const data = await api("/api/admin/dashboard");
    if (data.settings) state.settings = { ...state.settings, ...data.settings };
    renderDashboard(data.kpi || {}, data.low_stock || [], data.refill_due || [], data.recent_orders || []);
  }

  function renderDashboard(kpi, lowStock, refillDue, recentOrders) {
    $("kpiTodayRev").textContent = fmtMoney(kpi.today_revenue);
    $("kpiTotalRev").textContent = fmtMoney(kpi.total_revenue);
    $("kpiOpenOrders").textContent = String(kpi.open_orders || 0);
    $("kpiActiveProds").textContent = String(kpi.active_products || 0);

    $("lowStockCount").textContent = String(lowStock.length);
    $("dashLowStock").innerHTML = lowStock.length
      ? lowStock.map((p) => `
          <div class="list-row">
            <div><strong>${esc(p.name)}</strong><small>${esc(p.category_id.toUpperCase())} · Threshold: ${esc(p.low_stock_threshold)}</small></div>
            <span class="stock-pill stock-low">${esc(p.stock_qty)} left</span>
          </div>`).join("")
      : '<div class="empty-msg">Saare products mein sufficient stock hai.</div>';

    $("refillDueCount").textContent = String(refillDue.length);
    $("dashRefillDue").innerHTML = refillDue.length
      ? refillDue.map((c) => `
          <div class="list-row">
            <div><strong>${esc(c.name || "Customer")}</strong><small>+91 ${esc(c.phone)} · ${esc(c.total_orders)} orders</small></div>
            <button type="button" class="btn-secondary btn-sm" data-wa-refill="${esc(c.phone)}" data-wa-name="${esc(c.name)}">WhatsApp</button>
          </div>`).join("")
      : '<div class="empty-msg">Abhi 25+ din purana koi refill due nahi hai.</div>';

    $("dashRecentOrders").innerHTML = recentOrders.length
      ? recentOrders.map((o) => `
          <div class="list-row">
            <div><strong>${esc(o.id)} · ${esc(o.customer_name)}</strong><small>+91 ${esc(o.customer_phone)} · ${esc(o.payment_mode)} (${esc(o.payment_status)})</small></div>
            <div><strong>${fmtMoney(o.total_amount)}</strong><small style="display:block;text-align:right;text-transform:uppercase;">${esc(o.order_status)}</small></div>
          </div>`).join("")
      : '<div class="empty-msg">Abhi koi order receive nahi hua hai.</div>';

    bindRefillButtons($("dashRefillDue"));
  }

  /* ==================== 2. PRODUCTS MANAGER ==================== */
  async function loadProducts() {
    const data = await api("/api/admin/products");
    state.products = data.products || [];
    renderProducts();
  }

  function renderProducts() {
    const q = ($("prodSearchInput").value || "").trim().toLowerCase();
    const list = state.products.filter((p) => {
      if (state.catFilter !== "all" && p.category_id !== state.catFilter) return false;
      if (q && !`${p.name} ${p.id} ${p.batch_no || ""}`.toLowerCase().includes(q)) return false;
      return true;
    });

    const wrap = $("productsList");
    if (!list.length) {
      wrap.innerHTML = '<div class="empty-msg">Koi matching product nahi mila.</div>';
      return;
    }

    wrap.innerHTML = list.map((p) => {
      const imgSrc = p.image ? (p.image.startsWith("http") || p.image.startsWith("/") ? p.image : `../${p.image}`) : "../assets/logo.svg";
      const low = Number(p.stock_qty) <= Number(p.low_stock_threshold || 10);
      return `
        <div class="prod-card">
          <img src="${esc(imgSrc)}" alt="" />
          <div class="prod-card-info">
            <strong>${esc(p.name)}</strong>
            <div class="prod-card-meta">
              <span>${fmtMoney(p.price)} <s>${fmtMoney(p.mrp)}</s></span>
              <span>${esc((p.category_id || "").toUpperCase())}</span>
              <span class="stock-pill ${low ? "stock-low" : "stock-ok"}">Stock: ${esc(p.stock_qty)}</span>
            </div>
            <div class="prod-card-meta">
              <span>Batch: ${esc(p.batch_no || "—")}</span>
              <span>Variants: ${esc((p.variants || []).length)}</span>
              <span>${p.is_active ? "Live" : "Hidden"}</span>
            </div>
          </div>
          <button type="button" class="btn-secondary btn-sm" data-edit-prod="${esc(p.id)}">Edit</button>
        </div>`;
    }).join("");

    wrap.querySelectorAll("[data-edit-prod]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const prod = state.products.find((x) => x.id === btn.getAttribute("data-edit-prod"));
        if (prod) openProductModal(prod);
      });
    });
  }

  function addVariantRow(v = {}) {
    const row = document.createElement("div");
    row.className = "var-row";
    row.innerHTML = `
      <input type="text" class="input-ctrl v-label" placeholder="e.g. 200 ml" value="${esc(v.label || "")}" />
      <input type="number" class="input-ctrl v-price" placeholder="Price" min="1" value="${esc(v.price || "")}" />
      <input type="number" class="input-ctrl v-mrp" placeholder="MRP" min="1" value="${esc(v.mrp || "")}" />
      <input type="number" class="input-ctrl v-stock" placeholder="Stock" min="0" value="${esc(v.stock_qty !== undefined ? v.stock_qty : 50)}" />
      <button type="button" class="icon-close-btn v-del" title="Remove">✕</button>
    `;
    row.querySelector(".v-del").addEventListener("click", () => row.remove());
    $("variantsEditorList").appendChild(row);
  }

  function openProductModal(prod = null) {
    $("prodModalTitle").textContent = prod ? `Edit: ${prod.name}` : "Add New Product";
    $("pfId").value = prod ? prod.id : "";
    $("pfCat").value = prod ? prod.category_id : "men";
    $("pfName").value = prod ? prod.name : "";
    $("pfT1").value = prod ? (prod.title_part1 || "") : "";
    $("pfT2").value = prod ? (prod.title_part2 || "") : "";
    $("pfPrice").value = prod ? prod.price : "";
    $("pfMrp").value = prod ? prod.mrp : "";
    $("pfSize").value = prod ? (prod.size_label || "") : "100 ml";
    $("pfStock").value = prod ? prod.stock_qty : 50;
    $("pfBatch").value = prod ? (prod.batch_no || "") : "";
    $("pfMfg").value = prod ? (prod.mfg_date || "") : "2026-12";
    $("pfExp").value = prod ? (prod.exp_date || "") : "2028-05";
    $("pfGst").value = prod ? (prod.gst_rate ?? 12) : 12;
    $("pfHsn").value = prod ? (prod.hsn_code || "30049011") : "30049011";
    $("pfImage").value = prod ? (prod.image || "") : "";
    $("pfGallery").value = prod ? (prod.gallery || []).join("\n") : "";
    $("pfVideo").value = prod ? (prod.video_url || "") : "";
    $("pfStory").value = prod ? (prod.story || "") : "";
    $("pfHerbs").value = prod ? (prod.herbs || []).join(", ") : "";
    $("pfActive").checked = prod ? Boolean(prod.is_active) : true;
    $("pfFeatured").checked = prod ? Boolean(prod.featured) : false;
    $("deleteProdBtn").hidden = !prod;

    updateImgPreview($("pfImage").value);
    $("variantsEditorList").innerHTML = "";
    if (prod && prod.variants && prod.variants.length) {
      prod.variants.forEach((v) => addVariantRow(v));
    }

    $("prodModalScrim").hidden = false;
    $("prodModal").hidden = false;
  }

  function closeProductModal() {
    $("prodModalScrim").hidden = true;
    $("prodModal").hidden = true;
  }

  function updateImgPreview(val) {
    const src = val ? (val.startsWith("http") || val.startsWith("/") ? val : `../${val}`) : "../assets/logo.svg";
    $("pfImgPreview").src = src;
  }

  async function uploadToR2(file, folder) {
    if (state.demoMode) {
      showToast("R2 upload Cloudflare deploy ke baad live chalega");
      return null;
    }
    $("uploadStatusTxt").textContent = `Uploading ${file.name}...`;
    const fd = new FormData();
    fd.append("file", file);
    fd.append("folder", folder);
    try {
      const res = await api("/api/admin/upload", { method: "POST", body: fd });
      $("uploadStatusTxt").textContent = `Uploaded: ${res.key}`;
      showToast("Cloudflare R2 par upload ho gaya!");
      return res.url;
    } catch (err) {
      $("uploadStatusTxt").textContent = err.message;
      showToast(err.message);
      return null;
    }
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

    const payload = {
      id: $("pfId").value.trim() || undefined,
      category_id: $("pfCat").value,
      name: $("pfName").value.trim(),
      title_part1: $("pfT1").value.trim(),
      title_part2: $("pfT2").value.trim(),
      price: Number.parseInt($("pfPrice").value, 10),
      mrp: Number.parseInt($("pfMrp").value, 10),
      size_label: $("pfSize").value.trim(),
      stock_qty: Number.parseInt($("pfStock").value, 10) || 0,
      batch_no: $("pfBatch").value.trim(),
      mfg_date: $("pfMfg").value.trim(),
      exp_date: $("pfExp").value.trim(),
      gst_rate: Number.parseInt($("pfGst").value, 10) || 12,
      hsn_code: $("pfHsn").value.trim() || "30049011",
      image: $("pfImage").value.trim(),
      gallery: $("pfGallery").value.split("\n").map((s) => s.trim()).filter(Boolean),
      video_url: $("pfVideo").value.trim(),
      story: $("pfStory").value.trim(),
      herbs: $("pfHerbs").value.split(",").map((s) => s.trim()).filter(Boolean),
      is_active: $("pfActive").checked,
      featured: $("pfFeatured").checked,
      variants,
    };

    if (state.demoMode) {
      const existingIdx = state.products.findIndex((p) => p.id === payload.id);
      if (existingIdx >= 0) state.products[existingIdx] = { ...state.products[existingIdx], ...payload };
      else state.products.unshift({ ...payload, id: `demo-${Date.now()}`, low_stock_threshold: 10 });
      closeProductModal();
      renderProducts();
      showToast("Preview mode mein product update hua");
      return;
    }

    try {
      await api("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      closeProductModal();
      showToast("Product D1 database mein save ho gaya!");
      await loadProducts();
    } catch (err) {
      showToast(err.message);
    }
  }

  async function handleDeleteProduct() {
    const id = $("pfId").value.trim();
    if (!id || !window.confirm("Kya aap is product ko permanently delete karna chahte hain?")) return;
    if (state.demoMode) {
      state.products = state.products.filter((p) => p.id !== id);
      closeProductModal();
      renderProducts();
      showToast("Preview mode mein delete hua");
      return;
    }
    try {
      await api(`/api/admin/products?id=${encodeURIComponent(id)}`, { method: "DELETE" });
      closeProductModal();
      showToast("Product delete ho gaya");
      await loadProducts();
    } catch (err) {
      showToast(err.message);
    }
  }

  /* ==================== 3. ORDERS, WHATSAPP, GST INVOICE & 4"x6" LABEL ==================== */
  async function loadOrders() {
    const q = encodeURIComponent(($("ordSearchInput").value || "").trim());
    const data = await api(`/api/admin/orders?status=${encodeURIComponent(state.ordStatus)}&q=${q}`);
    state.orders = data.orders || [];
    renderOrders();
  }

  function renderOrders() {
    const wrap = $("ordersList");
    if (!state.orders.length) {
      wrap.innerHTML = '<div class="empty-msg">Is filter mein koi order nahi hai.</div>';
      return;
    }

    const statuses = ["pending", "confirmed", "packed", "dispatched", "delivered", "cancelled"];
    wrap.innerHTML = state.orders.map((o) => {
      const itemsHtml = (o.items || [])
        .map((it) => `${esc(it.product_name)} (${esc(it.variant_label)}) × ${esc(it.qty)} — ${fmtMoney(it.line_total)}`)
        .join("<br>");
      return `
        <div class="order-card" data-oid="${esc(o.id)}">
          <div class="order-top">
            <div>
              <span class="order-id">${esc(o.id)}</span>
              <small style="display:block;color:var(--ink-muted);">${esc(o.created_at || "")}</small>
            </div>
            <div class="order-badges">
              <span class="st-pill st-${esc(o.payment_status)}">${esc(o.payment_mode)} · ${esc(o.payment_status)}</span>
              <span class="st-pill st-${esc(o.order_status)}">${esc(o.order_status)}</span>
              <strong style="font-size:15px;">${fmtMoney(o.total_amount)}</strong>
            </div>
          </div>

          <div class="order-body">
            <div><strong>${esc(o.customer_name)}</strong> · +91 ${esc(o.customer_phone)}</div>
            <div>${esc(o.address_line)}, ${esc(o.city)}, ${esc(o.state)} - <strong>${esc(o.pincode)}</strong></div>
            <div class="order-items-box">${itemsHtml || "No line items"}</div>
          </div>

          <div class="order-controls">
            <div>
              <label class="field-label">Order Status</label>
              <select class="input-ctrl oc-status">
                ${statuses.map((s) => `<option value="${s}" ${o.order_status === s ? "selected" : ""}>${s.toUpperCase()}</option>`).join("")}
              </select>
            </div>
            <div>
              <label class="field-label">Payment</label>
              <select class="input-ctrl oc-pay">
                ${["pending", "paid", "failed", "refunded"].map((s) => `<option value="${s}" ${o.payment_status === s ? "selected" : ""}>${s.toUpperCase()}</option>`).join("")}
              </select>
            </div>
            <div>
              <label class="field-label">Courier</label>
              <input type="text" class="input-ctrl oc-courier" placeholder="Delhivery / DTDC" value="${esc(o.courier_name || "")}" />
            </div>
            <div>
              <label class="field-label">AWB / Tracking</label>
              <input type="text" class="input-ctrl oc-awb" placeholder="AWB Number" value="${esc(o.awb_number || "")}" />
            </div>
          </div>

          <div class="order-actions">
            <button type="button" class="btn-primary btn-sm oc-save">Update Order</button>
            <button type="button" class="btn-secondary btn-sm oc-wa">WhatsApp Update</button>
            <button type="button" class="btn-ghost btn-sm oc-label">Print 4&quot;×6&quot; Label</button>
            <button type="button" class="btn-ghost btn-sm oc-inv">Print Invoice</button>
          </div>
        </div>`;
    }).join("");

    wrap.querySelectorAll(".order-card").forEach((card) => {
      const oid = card.getAttribute("data-oid");
      const orderObj = state.orders.find((x) => x.id === oid);

      card.querySelector(".oc-save").addEventListener("click", async () => {
        const patch = {
          id: oid,
          order_status: card.querySelector(".oc-status").value,
          payment_status: card.querySelector(".oc-pay").value,
          courier_name: card.querySelector(".oc-courier").value.trim(),
          awb_number: card.querySelector(".oc-awb").value.trim(),
        };
        if (state.demoMode) {
          Object.assign(orderObj, patch);
          renderOrders();
          showToast("Preview order updated");
          return;
        }
        try {
          await api("/api/admin/orders", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(patch),
          });
          showToast(`Order ${oid} updated!`);
          await loadOrders();
        } catch (err) { showToast(err.message); }
      });

      card.querySelector(".oc-wa").addEventListener("click", () => {
        const st = card.querySelector(".oc-status").value.toUpperCase();
        const cour = card.querySelector(".oc-courier").value.trim();
        const awb = card.querySelector(".oc-awb").value.trim();
        let msg = `Namaste ${orderObj.customer_name}! Aapka Dharatatva Order ${oid} abhi ${st} hai.`;
        if (awb) msg += ` Courier: ${cour || "Partner"} | Tracking AWB: ${awb}.`;
        msg += " Dhanyavaad — Dharatatva Apothecary.";
        window.open(`https://wa.me/91${orderObj.customer_phone}?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
      });

      card.querySelector(".oc-label").addEventListener("click", () => printShippingLabel(orderObj));
      card.querySelector(".oc-inv").addEventListener("click", () => printInvoice(orderObj));
    });
  }

  function printShippingLabel(o) {
    const w = window.open("", "_blank", "width=460,height=680");
    if (!w) return;
    const itemLines = (o.items || []).map((i) => `${esc(i.product_name)} (${esc(i.variant_label)}) × ${esc(i.qty)}`).join("<br>");
    w.document.write(`<!doctype html><html><head><title>Label ${esc(o.id)}</title><style>
      @page { size: 4in 6in; margin: 0.18in; }
      body { font-family: Arial, sans-serif; color: #111; margin: 0; padding: 10px; }
      .box { border: 2px solid #111; padding: 12px; height: 5.4in; display: flex; flex-direction: column; justify-content: space-between; }
      .row { border-bottom: 1px solid #333; padding-bottom: 8px; margin-bottom: 8px; }
      .big { font-size: 17px; font-weight: 800; }
      .tag { display: inline-block; padding: 4px 10px; background: #111; color: #fff; font-weight: 800; font-size: 13px; }
      small { color: #444; font-size: 11px; }
    </style></head><body><div class="box">
      <div>
        <div class="row" style="display:flex;justify-content:space-between;align-items:center;">
          <div><div class="big">DHARATATVA</div><small>Elements of Earth</small></div>
          <span class="tag">${esc(o.payment_mode === "COD" ? `COD ₹${o.total_amount}` : "PREPAID")}</span>
        </div>
        <div class="row">
          <small>DELIVER TO:</small>
          <div class="big">${esc(o.customer_name)}</div>
          <div>${esc(o.address_line)}</div>
          <div>${esc(o.city)}, ${esc(o.state)} — <strong>${esc(o.pincode)}</strong></div>
          <div><strong>Phone: +91 ${esc(o.customer_phone)}</strong></div>
        </div>
        <div class="row">
          <small>ORDER: ${esc(o.id)} ${o.awb_number ? `| AWB: ${esc(o.awb_number)}` : ""}</small>
          <div style="margin-top:4px;font-size:12px;">${itemLines}</div>
        </div>
      </div>
      <div>
        <small>RETURN / SENDER ADDRESS:</small>
        <div style="font-size:11.5px;margin-top:2px;">${esc(state.settings.sender_address)}</div>
      </div>
    </div><script>window.print();<\/script></body></html>`);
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
      body { font-family: Arial, sans-serif; padding: 28px; color: #222; }
      h1 { margin: 0 0 4px 0; font-family: Georgia, serif; letter-spacing: 2px; }
      table { width: 100%; border-collapse: collapse; margin-top: 18px; font-size: 13px; }
      th, td { border: 1px solid #ccc; padding: 8px; text-align: left; }
      th { background: #f4eddf; }
      .totals { margin-top: 16px; text-align: right; font-size: 14px; line-height: 1.7; }
    </style></head><body>
      <h1>DHARATATVA</h1>
      <div>${esc(state.settings.sender_address)} | Tax Info: ${esc(state.settings.gstin)}</div>
      <hr style="margin:14px 0;" />
      <div style="display:flex;justify-content:space-between;font-size:13px;">
        <div><strong>Bill To:</strong><br>${esc(o.customer_name)}<br>${esc(o.address_line)}, ${esc(o.city)}, ${esc(o.state)} - ${esc(o.pincode)}<br>+91 ${esc(o.customer_phone)}</div>
        <div style="text-align:right;"><strong>Invoice #:</strong> ${esc(o.id)}<br><strong>Date:</strong> ${esc(o.created_at || "")}<br><strong>Payment:</strong> ${esc(o.payment_mode)} (${esc(o.payment_status)})</div>
      </div>
      <table><thead><tr><th>#</th><th>Item</th><th>HSN</th><th>GST</th><th>Qty</th><th>Rate</th><th>Amount</th></tr></thead><tbody>${rows}</tbody></table>
      <div class="totals">
        <div>Subtotal: ${fmtMoney(o.subtotal)}</div>
        ${o.discount ? `<div>Discount (${esc(o.coupon_code)}): -${fmtMoney(o.discount)}</div>` : ""}
        <div>Shipping &amp; Handling: ${fmtMoney(o.shipping_fee)}</div>
        <div style="font-size:18px;font-weight:800;">Grand Total (Incl. GST): ${fmtMoney(o.total_amount)}</div>
      </div>
      <script>window.print();<\/script>
    </body></html>`);
    w.document.close();
  }

  /* ==================== 4. CUSTOMERS & REFILL CRM ==================== */
  async function loadCustomers() {
    const q = encodeURIComponent(($("custSearchInput").value || "").trim());
    const data = await api(`/api/admin/customers?q=${q}`);
    state.customers = data.customers || [];
    renderCustomers();
  }

  function renderCustomers() {
    const wrap = $("customersList");
    if (!state.customers.length) {
      wrap.innerHTML = '<div class="empty-msg">Abhi koi customer record nahi hai.</div>';
      return;
    }
    wrap.innerHTML = state.customers.map((c) => {
      const days = Number(c.days_since_order || 0);
      const due = days >= 25;
      return `
        <div class="list-row">
          <div>
            <strong>${esc(c.name || "Customer")} · +91 ${esc(c.phone)}</strong>
            <small>${esc(c.last_city || "")} ${esc(c.last_pincode || "")} · Orders: ${esc(c.total_orders)} · Spent: ${fmtMoney(c.total_spent)} · ${days}d ago</small>
          </div>
          <div style="display:flex;align-items:center;gap:6px;">
            ${due ? '<span class="stock-pill stock-low">Refill Due</span>' : ""}
            <button type="button" class="btn-secondary btn-sm" data-wa-refill="${esc(c.phone)}" data-wa-name="${esc(c.name)}">WhatsApp</button>
          </div>
        </div>`;
    }).join("");
    bindRefillButtons(wrap);
  }

  function bindRefillButtons(root) {
    root.querySelectorAll("[data-wa-refill]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const phone = btn.getAttribute("data-wa-refill");
        const name = btn.getAttribute("data-wa-name") || "";
        const msg = `Namaste ${name}! Aapka Dharatatva herbal pack khatam hone wala hoga. Fresh batch ready hai — direct order ke liye reply karein ya store visit karein!`;
        window.open(`https://wa.me/91${phone}?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
        if (!state.demoMode) {
          try {
            await api("/api/admin/customers", {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ phone }),
            });
          } catch {}
        }
      });
    });
  }

  /* ==================== 5. COUPONS & SETTINGS ==================== */
  async function loadCouponsAndSettings() {
    const data = await api("/api/admin/coupons");
    state.coupons = data.coupons || [];
    state.settings = { ...state.settings, ...(data.settings || {}) };
    renderCouponsAndSettings();
  }

  function renderCouponsAndSettings() {
    $("couponsList").innerHTML = state.coupons.length
      ? state.coupons.map((c) => `
          <div class="list-row">
            <div>
              <strong>${esc(c.code)}</strong>
              <small>${c.type === "percent" ? `${esc(c.value)}% off` : `${fmtMoney(c.value)} flat`} · Min ${fmtMoney(c.min_order)}</small>
            </div>
            <button type="button" class="btn-danger btn-sm" data-del-cp="${esc(c.code)}">Delete</button>
          </div>`).join("")
      : '<div class="empty-msg">Koi coupon nahi bana hai.</div>';

    $("couponsList").querySelectorAll("[data-del-cp]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const code = btn.getAttribute("data-del-cp");
        if (state.demoMode) {
          state.coupons = state.coupons.filter((x) => x.code !== code);
          renderCouponsAndSettings();
          return;
        }
        try {
          await api(`/api/admin/coupons?code=${encodeURIComponent(code)}`, { method: "DELETE" });
          showToast("Coupon deleted");
          await loadCouponsAndSettings();
        } catch (err) { showToast(err.message); }
      });
    });

    $("setWa").value = state.settings.whatsapp_phone || "";
    $("setShowCoupon").value = String(state.settings.show_coupon_on_checkout ?? "1") === "0" ? "0" : "1";
    $("setCodEnabled").value = String(state.settings.cod_enabled ?? "1") === "0" ? "0" : "1";
    $("setOnlineDisc").value = state.settings.online_discount || "0";
    $("setCodFee").value = state.settings.cod_fee || "40";
    $("setFreeShip").value = state.settings.free_shipping_min || "499";
    $("setShipFee").value = state.settings.shipping_fee || "50";
    $("setGstin").value = state.settings.gstin || "";
    $("setAddr").value = state.settings.sender_address || "";
  }

  /* ==================== LOCAL PREVIEW FALLBACK (WHEN NOT YET ON CLOUDFLARE) ==================== */
  function initDemoData() {
    state.demoMode = true;
    state.products = [
      { id: "men-01", category_id: "men", name: "Neem & Vetiver Face Wash", title_part1: "Neem &", title_part2: "Vetiver", price: 349, mrp: 420, size_label: "100 ml", stock_qty: 42, low_stock_threshold: 10, batch_no: "DT26-MEN01", is_active: 1, featured: 1, image: "assets/images/prod-men-01.webp", variants: [{ label: "100 ml", price: 349, mrp: 420, stock_qty: 42 }, { label: "200 ml", price: 599, mrp: 720, stock_qty: 18 }] },
      { id: "women-03", category_id: "women", name: "Hibiscus Multi-Herb Hair Oil", title_part1: "Hibiscus", title_part2: "Hair Oil", price: 549, mrp: 660, size_label: "100 ml", stock_qty: 6, low_stock_threshold: 10, batch_no: "DT26-WOM03", is_active: 1, featured: 1, image: "assets/images/prod-women-03.webp", variants: [] },
      { id: "health-01", category_id: "health", name: "Herb-O-Care Granular Churna", title_part1: "Herb-O-Care", title_part2: "Churna", price: 699, mrp: 849, size_label: "200 g", stock_qty: 8, low_stock_threshold: 10, batch_no: "DT26-HLT01", is_active: 1, featured: 1, image: "assets/images/prod-health-01.webp", variants: [] },
    ];
    state.orders = [
      { id: "DT-261218-4821", customer_name: "Ananya Mehta", customer_phone: "9826012345", address_line: "42 Vijay Nagar", city: "Indore", state: "MP", pincode: "452010", subtotal: 1248, discount: 100, shipping_fee: 0, total_amount: 1148, coupon_code: "EARTH10", payment_mode: "UPI", payment_status: "paid", order_status: "confirmed", courier_name: "Delhivery", awb_number: "", created_at: "2026-12-18 14:20", items: [{ product_name: "Hibiscus Multi-Herb Hair Oil", variant_label: "100 ml", unit_price: 549, qty: 1, line_total: 549 }, { product_name: "Herb-O-Care Granular Churna", variant_label: "200 g", unit_price: 699, qty: 1, line_total: 699 }] },
    ];
    state.customers = [
      { phone: "9826012345", name: "Ananya Mehta", last_city: "Indore", last_pincode: "452010", total_orders: 3, total_spent: 2890, days_since_order: 28 },
    ];
    state.coupons = [
      { code: "EARTH10", type: "percent", value: 10, min_order: 499, max_discount: 200 },
      { code: "UPI50", type: "flat", value: 50, min_order: 399, max_discount: 50 },
    ];
  }

  function renderDemoAll() {
    renderDashboard(
      { today_revenue: 1148, total_revenue: 2890, open_orders: 1, active_products: state.products.length },
      state.products.filter((p) => p.stock_qty <= p.low_stock_threshold),
      state.customers.filter((c) => c.days_since_order >= 25),
      state.orders
    );
    renderProducts();
    renderOrders();
    renderCustomers();
    renderCouponsAndSettings();
  }

  /* ==================== INIT ==================== */
  async function boot() {
    // Wire login form
    $("loginForm").addEventListener("submit", async (ev) => {
      ev.preventDefault();
      $("loginError").hidden = true;
      $("loginSubmitBtn").disabled = true;
      try {
        await api("/api/admin/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ password: $("adminPassInput").value }),
        });
        state.demoMode = false;
        showAdminShell();
        setTab("dashboard");
      } catch (err) {
        $("loginError").textContent = err.message;
        $("loginError").hidden = false;
      } finally {
        $("loginSubmitBtn").disabled = false;
      }
    });

    $("enterDemoBtn").addEventListener("click", () => {
      initDemoData();
      showAdminShell();
      setTab("dashboard");
    });

    $("logoutBtn").addEventListener("click", async () => {
      if (!state.demoMode) {
        try { await api("/api/admin/logout", { method: "POST" }); } catch {}
      }
      state.demoMode = false;
      $("adminPassInput").value = "";
      showLoginGate();
    });

    // Tab switches
    document.querySelectorAll("[data-tab]").forEach((b) => {
      b.addEventListener("click", () => setTab(b.getAttribute("data-tab")));
    });
    document.querySelectorAll("[data-jump-tab]").forEach((b) => {
      b.addEventListener("click", () => setTab(b.getAttribute("data-jump-tab")));
    });

    $("refreshBtn").addEventListener("click", () => { loadActiveTab(); showToast("Refreshed"); });
    $("quickAddProdBtn").addEventListener("click", () => openProductModal(null));

    // Product search & filters
    $("prodSearchInput").addEventListener("input", renderProducts);
    $("prodCatChips").querySelectorAll(".chip-btn").forEach((b) => {
      b.addEventListener("click", () => {
        state.catFilter = b.getAttribute("data-cat");
        $("prodCatChips").querySelectorAll(".chip-btn").forEach((x) => x.classList.toggle("is-active", x === b));
        renderProducts();
      });
    });

    // Order search & filters
    let ordTimer = null;
    $("ordSearchInput").addEventListener("input", () => {
      clearTimeout(ordTimer);
      ordTimer = setTimeout(() => { if (state.demoMode) renderOrders(); else loadOrders(); }, 250);
    });
    $("ordStatusChips").querySelectorAll(".chip-btn").forEach((b) => {
      b.addEventListener("click", () => {
        state.ordStatus = b.getAttribute("data-status");
        $("ordStatusChips").querySelectorAll(".chip-btn").forEach((x) => x.classList.toggle("is-active", x === b));
        if (state.demoMode) renderOrders(); else loadOrders();
      });
    });

    // Customer search
    let custTimer = null;
    $("custSearchInput").addEventListener("input", () => {
      clearTimeout(custTimer);
      custTimer = setTimeout(() => { if (state.demoMode) renderCustomers(); else loadCustomers(); }, 250);
    });

    // Product Modal
    $("closeProdModalBtn").addEventListener("click", closeProductModal);
    $("cancelProdBtn").addEventListener("click", closeProductModal);
    $("prodModalScrim").addEventListener("click", closeProductModal);
    $("addVariantRowBtn").addEventListener("click", () => addVariantRow());
    $("pfImage").addEventListener("input", () => updateImgPreview($("pfImage").value.trim()));
    $("prodForm").addEventListener("submit", handleSaveProduct);
    $("deleteProdBtn").addEventListener("click", handleDeleteProduct);

    // R2 Direct Uploads
    $("uploadMainFile").addEventListener("change", async (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      const url = await uploadToR2(f, "products");
      if (url) { $("pfImage").value = url; updateImgPreview(url); }
      e.target.value = "";
    });
    $("uploadGalFile").addEventListener("change", async (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      const url = await uploadToR2(f, "gallery");
      if (url) {
        const cur = $("pfGallery").value.trim();
        $("pfGallery").value = cur ? `${cur}\n${url}` : url;
      }
      e.target.value = "";
    });
    $("uploadVideoFile").addEventListener("change", async (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      const url = await uploadToR2(f, "reels");
      if (url) $("pfVideo").value = url;
      e.target.value = "";
    });

    // Coupon & Settings Forms
    $("couponForm").addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const body = {
        code: $("cpCode").value.trim().toUpperCase(),
        type: $("cpType").value,
        value: Number.parseInt($("cpVal").value, 10),
        min_order: Number.parseInt($("cpMin").value, 10) || 0,
        max_discount: Number.parseInt($("cpMax").value, 10) || 0,
      };
      if (state.demoMode) {
        state.coupons.unshift(body);
        $("cpCode").value = "";
        renderCouponsAndSettings();
        showToast("Preview coupon saved");
        return;
      }
      try {
        await api("/api/admin/coupons", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
        $("cpCode").value = "";
        showToast("Coupon saved!");
        await loadCouponsAndSettings();
      } catch (err) { showToast(err.message); }
    });

    $("settingsForm").addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const settings = {
        whatsapp_phone: $("setWa").value.trim(),
        show_coupon_on_checkout: $("setShowCoupon").value,
        cod_enabled: $("setCodEnabled").value,
        online_discount: $("setOnlineDisc").value.trim() || "0",
        cod_fee: $("setCodFee").value.trim() || "0",
        free_shipping_min: $("setFreeShip").value.trim(),
        shipping_fee: $("setShipFee").value.trim(),
        gstin: $("setGstin").value.trim(),
        sender_address: $("setAddr").value.trim(),
      };
      if (state.demoMode) {
        state.settings = { ...state.settings, ...settings };
        showToast("Preview settings saved");
        return;
      }
      try {
        await api("/api/admin/coupons", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ settings }) });
        showToast("Store settings saved!");
      } catch (err) { showToast(err.message); }
    });

    // Check existing session on Cloudflare Pages
    try {
      const res = await fetch("/api/admin/session", { credentials: "same-origin" });
      if (res.status === 404) {
        $("demoNoticeBox").hidden = false;
        showLoginGate();
        return;
      }
      const data = await res.json();
      if (data.authenticated) {
        showAdminShell();
        setTab("dashboard");
      } else {
        showLoginGate();
      }
    } catch {
      $("demoNoticeBox").hidden = false;
      showLoginGate();
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
