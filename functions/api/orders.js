import { jsonResponse, cleanText, cleanInt, syncOrderToGoogleSheet } from "../_lib/auth.js";

async function notifyTelegramNewOrder(env, info) {
  if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID) return;
  const text = [
    `🌿 *New Dharatatva Order!*`,
    `Order ID: \`${info.orderId}\``,
    `Customer: ${info.customerName} (+91 ${info.customerPhone})`,
    `Payment: ${info.paymentMode} · *₹${info.totalAmount}*`,
    `Address: ${info.address}`,
    `Items: ${info.items}`,
  ].join("\n");
  try {
    await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: env.TELEGRAM_CHAT_ID,
        text,
        parse_mode: "Markdown",
      }),
    });
  } catch {}
}

function makeOrderId() {
  const d = new Date();
  const ymd = `${String(d.getFullYear()).slice(-2)}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  const rnd = Math.floor(1000 + Math.random() * 9000);
  return `DT-${ymd}-${rnd}`;
}

// GET /api/orders?order_id=DT-...&phone=9876543210  (Safe privacy-preserving public order tracking)
export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const orderId = cleanText(url.searchParams.get("order_id"), 40).toUpperCase();
  const phone = cleanText(url.searchParams.get("phone"), 20).replace(/\D/g, "").slice(-10);

  if (!orderId || phone.length !== 10) {
    return jsonResponse({ ok: false, error: "Order ID aur 10-digit mobile number dono zaroori hain." }, 400);
  }

  const order = await env.DB.prepare(
    "SELECT id, customer_name, total_amount, payment_mode, payment_status, order_status, courier_name, awb_number, created_at, updated_at FROM orders WHERE id = ? AND customer_phone = ?"
  ).bind(orderId, phone).first();

  if (!order) {
    return jsonResponse({ ok: false, error: "Is Order ID aur mobile number par koi order nahi mila." }, 404);
  }

  const itemsRes = await env.DB.prepare(
    "SELECT product_name, variant_label, qty, line_total FROM order_items WHERE order_id = ?"
  ).bind(order.id).all();

  return jsonResponse({ ok: true, order, items: itemsRes.results || [] });
}

// POST /api/orders  (Tamper-proof server-side price, stock & coupon verification)
export async function onRequestPost(context) {
  const { request, env } = context;
  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ ok: false, error: "Invalid JSON body" }, 400);
  }

  const rawItems = Array.isArray(body.items) ? body.items : [];
  if (!rawItems.length || rawItems.length > 30) {
    return jsonResponse({ ok: false, error: "Cart khali hai ya valid items nahi hain." }, 400);
  }

  const customerName = cleanText(body.customer_name, 100);
  const customerPhone = cleanText(body.customer_phone, 20).replace(/\D/g, "").slice(-10);
  const customerEmail = cleanText(body.customer_email, 120);
  const addressLine = cleanText(body.address_line, 300);
  const city = cleanText(body.city, 80);
  const stateName = cleanText(body.state, 80);
  const pincode = cleanText(body.pincode, 10).replace(/\D/g, "");
  const paymentMode = body.payment_mode === "UPI" ? "UPI" : "COD";
  const couponCode = cleanText(body.coupon_code, 30).toUpperCase();

  if (!customerName || customerPhone.length !== 10 || !addressLine || pincode.length !== 6) {
    return jsonResponse({ ok: false, error: "Naam, 10-digit mobile, address aur 6-digit pincode sahi daalein." }, 400);
  }

  // Load store shipping / COD fee settings
  const settingsRes = await env.DB.prepare("SELECT key, value FROM settings").all();
  const cfg = {};
  for (const row of settingsRes.results || []) cfg[row.key] = row.value;
  const codEnabled = String(cfg.cod_enabled ?? "1").trim() !== "0";
  const showCouponOnCheckout = String(cfg.show_coupon_on_checkout ?? "1").trim() !== "0";
  const onlineDiscountAmt = cleanInt(cfg.online_discount, 0, 0, 5000);
  const codFee = cleanInt(cfg.cod_fee, 40, 0, 500);
  const freeShipMin = cleanInt(cfg.free_shipping_min, 499, 0, 50000);
  const baseShipping = cleanInt(cfg.shipping_fee, 50, 0, 500);

  if (paymentMode === "COD" && !codEnabled) {
    return jsonResponse({
      ok: false,
      error: `Pincode ${pincode} par Cash on Delivery abhi temporarily unavailable hai. Kripya UPI / Online se order place karein.`,
    }, 400);
  }

  // Verify every item's LIVE price & stock directly from D1 (NEVER trust browser price!)
  const verifiedItems = [];
  let subtotal = 0;

  for (const item of rawItems) {
    const pid = cleanText(item.product_id || item.id, 60);
    const vLabel = cleanText(item.variant_label || item.size, 60);
    const qty = cleanInt(item.qty, 0, 1, 20);
    if (!pid || qty < 1) {
      return jsonResponse({ ok: false, error: "Invalid product item in cart." }, 400);
    }

    const prod = await env.DB.prepare(
      "SELECT id, name, price, size_label, stock_qty, hsn_code, gst_rate, is_active FROM products WHERE id = ?"
    ).bind(pid).first();

    if (!prod || !prod.is_active) {
      return jsonResponse({ ok: false, error: `Product unavailable: ${pid}` }, 400);
    }

    let unitPrice = prod.price;
    let chosenLabel = prod.size_label;
    let variantId = null;
    let availStock = prod.stock_qty;

    if (vLabel) {
      const variant = await env.DB.prepare(
        "SELECT id, label, price, stock_qty FROM product_variants WHERE product_id = ? AND label = ?"
      ).bind(pid, vLabel).first();
      if (variant) {
        unitPrice = variant.price;
        chosenLabel = variant.label;
        variantId = variant.id;
        availStock = variant.stock_qty;
      }
    }

    if (availStock < qty) {
      return jsonResponse({
        ok: false,
        error: `${prod.name} (${chosenLabel}) ka sirf ${availStock} stock bacha hai.`,
      }, 409);
    }

    const lineTotal = unitPrice * qty;
    subtotal += lineTotal;
    verifiedItems.push({
      product_id: prod.id,
      product_name: prod.name,
      variant_id: variantId,
      variant_label: chosenLabel,
      unit_price: unitPrice,
      qty,
      line_total: lineTotal,
      hsn_code: prod.hsn_code || "30049011",
      gst_rate: prod.gst_rate || 12,
    });
  }

  // Server-side coupon calculation (honors Admin show_coupon_on_checkout flag)
  let discount = 0;
  let appliedCoupon = "";
  if (showCouponOnCheckout && couponCode) {
    const cp = await env.DB.prepare(
      "SELECT * FROM coupons WHERE code = ? AND is_active = 1"
    ).bind(couponCode).first();
    if (cp && subtotal >= cp.min_order) {
      const notExpired = !cp.expires_at || new Date(cp.expires_at) > new Date();
      if (notExpired) {
        appliedCoupon = cp.code;
        if (cp.type === "percent") {
          discount = Math.round((subtotal * cp.value) / 100);
          if (cp.max_discount > 0) discount = Math.min(discount, cp.max_discount);
        } else {
          discount = Math.min(subtotal, cp.value);
        }
      }
    }
  }

  // Apply Admin-configured instant Online / UPI discount when paymentMode === 'UPI'
  const onlineDiscount = (paymentMode === "UPI" && onlineDiscountAmt > 0)
    ? Math.min(Math.max(0, subtotal - discount), onlineDiscountAmt)
    : 0;
  discount += onlineDiscount;

  const netSubtotal = Math.max(0, subtotal - discount);
  let shippingFee = netSubtotal >= freeShipMin ? 0 : baseShipping;
  if (paymentMode === "COD") shippingFee += codFee;
  const totalAmount = netSubtotal + shippingFee;

  const orderId = makeOrderId();
  let razorpayOrderId = "";

  // Optional Razorpay Order Creation when paymentMode === 'UPI' and keys are configured
  if (paymentMode === "UPI" && env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET) {
    const authToken = btoa(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`);
    const rpRes = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Basic ${authToken}`,
      },
      body: JSON.stringify({
        amount: totalAmount * 100, // paise
        currency: "INR",
        receipt: orderId,
        notes: { phone: customerPhone, customer: customerName },
      }),
    });
    if (!rpRes.ok) {
      return jsonResponse({ ok: false, error: "Payment gateway order creation failed. Please retry." }, 502);
    }
    const rpData = await rpRes.json();
    razorpayOrderId = rpData.id || "";
  }

  // Atomic batch write: Order + Items + Stock decrement + Customer upsert
  const stmts = [
    env.DB.prepare(
      `INSERT INTO orders (
        id, customer_name, customer_phone, customer_email, address_line, city, state, pincode,
        subtotal, discount, shipping_fee, total_amount, coupon_code,
        payment_mode, payment_status, razorpay_order_id, order_status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?)`
    ).bind(
      orderId, customerName, customerPhone, customerEmail, addressLine, city, stateName, pincode,
      subtotal, discount, shippingFee, totalAmount, appliedCoupon,
      paymentMode, razorpayOrderId, paymentMode === "COD" ? "confirmed" : "pending"
    ),
  ];

  for (const vi of verifiedItems) {
    stmts.push(
      env.DB.prepare(
        `INSERT INTO order_items (order_id, product_id, product_name, variant_label, unit_price, qty, line_total, hsn_code, gst_rate)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).bind(orderId, vi.product_id, vi.product_name, vi.variant_label, vi.unit_price, vi.qty, vi.line_total, vi.hsn_code, vi.gst_rate)
    );
    if (vi.variant_id) {
      stmts.push(
        env.DB.prepare(
          "UPDATE product_variants SET stock_qty = MAX(0, stock_qty - ?) WHERE id = ?"
        ).bind(vi.qty, vi.variant_id)
      );
    } else {
      stmts.push(
        env.DB.prepare(
          "UPDATE products SET stock_qty = MAX(0, stock_qty - ?), updated_at = datetime('now') WHERE id = ?"
        ).bind(vi.qty, vi.product_id)
      );
    }
  }

  stmts.push(
    env.DB.prepare(
      `INSERT INTO customers (phone, name, email, last_address, last_city, last_state, last_pincode, total_orders, total_spent, last_order_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, datetime('now'), datetime('now'))
       ON CONFLICT(phone) DO UPDATE SET
         name = excluded.name,
         email = CASE WHEN excluded.email != '' THEN excluded.email ELSE customers.email END,
         last_address = excluded.last_address,
         last_city = excluded.last_city,
         last_state = excluded.last_state,
         last_pincode = excluded.last_pincode,
         total_orders = customers.total_orders + 1,
         total_spent = customers.total_spent + excluded.total_spent,
         last_order_at = datetime('now'),
         updated_at = datetime('now')`
    ).bind(customerPhone, customerName, customerEmail, addressLine, city, stateName, pincode, totalAmount)
  );

  await env.DB.batch(stmts);

  // Optional non-blocking Telegram Instant Phone Alert!
  if (env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHAT_ID && typeof context.waitUntil === "function") {
    context.waitUntil(
      notifyTelegramNewOrder(env, {
        orderId,
        customerName,
        customerPhone,
        address: `${addressLine}, ${city}, ${stateName} - ${pincode}`,
        paymentMode,
        totalAmount,
        items: verifiedItems.map((i) => `${i.product_name} (${i.variant_label}) ×${i.qty}`).join(", "),
      })
    );
  }

  // Optional non-blocking Google Sheet auto-backup!
  if (env.GOOGLE_SHEET_WEBHOOK_URL && typeof context.waitUntil === "function") {
    context.waitUntil(
      syncOrderToGoogleSheet(env, {
        orderId,
        date: new Date().toISOString(),
        customerName,
        customerPhone,
        address: `${addressLine}, ${city}, ${stateName} - ${pincode}`,
        paymentMode,
        totalAmount,
        items: verifiedItems.map((i) => `${i.product_name} (${i.variant_label}) x${i.qty}`).join("; "),
      })
    );
  }

  return jsonResponse({
    ok: true,
    order_id: orderId,
    subtotal,
    discount,
    shipping_fee: shippingFee,
    total_amount: totalAmount,
    payment_mode: paymentMode,
    razorpay_order_id: razorpayOrderId,
    razorpay_key_id: env.RAZORPAY_KEY_ID || "",
  }, 201);
}
