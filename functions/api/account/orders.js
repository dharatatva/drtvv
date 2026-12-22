import {
  jsonRes, ensureAuthSchema, getAuthenticatedAccount, getCustomerLoyalty
} from "../../_lib/customer-auth.js";

function parseUsageDays(detailsJson) {
  try {
    const d = detailsJson ? JSON.parse(detailsJson) : null;
    const n = d && Number(d.usageDays);
    if (n && Number.isFinite(n) && n >= 5 && n <= 365) return Math.round(n);
  } catch {}
  return 30;
}

export async function onRequestGet({ request, env }) {
  if (!env.DB) return jsonRes({ ok: false, error: "DB missing" }, 500);
  await ensureAuthSchema(env.DB);
  const acc = await getAuthenticatedAccount(request, env);
  if (!acc) return jsonRes({ ok: false, error: "Not logged in" }, 401);

  let ords = [];
  if (acc.phone && acc.email) {
    const r = await env.DB.prepare(
      `SELECT * FROM orders
       WHERE customer_phone LIKE ? OR LOWER(COALESCE(customer_email, '')) = ?
       ORDER BY created_at DESC LIMIT 50`
    ).bind(`%${acc.phone}`, acc.email.toLowerCase()).all();
    ords = r.results || [];
  } else if (acc.phone) {
    const r = await env.DB.prepare(
      "SELECT * FROM orders WHERE customer_phone LIKE ? ORDER BY created_at DESC LIMIT 50"
    ).bind(`%${acc.phone}`).all();
    ords = r.results || [];
  } else if (acc.email) {
    const r = await env.DB.prepare(
      "SELECT * FROM orders WHERE LOWER(COALESCE(customer_email, '')) = ? ORDER BY created_at DESC LIMIT 50"
    ).bind(acc.email.toLowerCase()).all();
    ords = r.results || [];
  }

  const reviewedKeys = new Set();
  try {
    const rv = await env.DB.prepare(
      "SELECT order_id, product_id FROM product_reviews WHERE account_id = ?"
    ).bind(acc.id).all();
    for (const row of rv.results || []) {
      reviewedKeys.add(`${row.order_id || ""}::${row.product_id}`);
      reviewedKeys.add(`ANY::${row.product_id}`);
    }
  } catch {}

  let dismissedRefills = [];
  try {
    const dm = await env.DB.prepare(
      "SELECT dismiss_key FROM customer_refill_dismissals WHERE account_id = ?"
    ).bind(acc.id).all();
    dismissedRefills = (dm.results || []).map((r) => r.dismiss_key);
  } catch {}

  const loyalty = await getCustomerLoyalty(env.DB, acc);
  if (!ords.length) return jsonRes({ ok: true, orders: [], loyalty, dismissed_refills: dismissedRefills });

  const ids = ords.map((o) => o.id);
  const placeholders = ids.map(() => "?").join(",");
  let itemsByOrder = {};
  try {
    const itRes = await env.DB.prepare(
      `SELECT oi.*, p.category_id AS product_category, p.image AS product_image, p.details_json AS product_details
       FROM order_items oi
       LEFT JOIN products p ON p.id = oi.product_id
       WHERE oi.order_id IN (${placeholders})`
    ).bind(...ids).all();
    for (const it of itRes.results || []) {
      if (!itemsByOrder[it.order_id]) itemsByOrder[it.order_id] = [];
      itemsByOrder[it.order_id].push(it);
    }
  } catch {
    try {
      const fbRes = await env.DB.prepare(
        `SELECT * FROM order_items WHERE order_id IN (${placeholders})`
      ).bind(...ids).all();
      for (const it of fbRes.results || []) {
        if (!itemsByOrder[it.order_id]) itemsByOrder[it.order_id] = [];
        itemsByOrder[it.order_id].push(it);
      }
    } catch {}
  }

  const nowMs = Date.now();
  const enriched = ords.map((o) => {
    const st = String(o.order_status || "pending").toLowerCase();
    const refTime = o.updated_at || o.created_at || "";
    const parsedTs = refTime ? Date.parse(refTime.replace(" ", "T") + (refTime.includes("Z") ? "" : "Z")) : 0;
    const hoursSinceUpdate = parsedTs ? Math.max(0, (nowMs - parsedTs) / 3600000) : 999;
    const returnWindowClosed = st === "delivered" && hoursSinceUpdate >= 48;

    return {
      id: o.id,
      created_at: o.created_at,
      updated_at: o.updated_at || o.created_at,
      delivered_at: st === "delivered" ? (o.updated_at || o.created_at) : "",
      order_status: st,
      return_window_closed: returnWindowClosed,
      hours_since_delivery: st === "delivered" ? Math.floor(hoursSinceUpdate) : 0,
      payment_mode: o.payment_mode || "UPI",
      payment_status: o.payment_status || "pending",
      subtotal: o.subtotal ?? o.total_amount,
      discount: o.discount || 0,
      shipping_fee: o.shipping_fee || 0,
      total_amount: o.total_amount,
      courier_name: o.courier_name || "",
      awb_number: o.awb_number || "",
      customer_name: o.customer_name || acc.name || "",
      customer_phone: o.customer_phone || acc.phone || "",
      address_line: o.address_line || "",
      city: o.city || "",
      state: o.state || "",
      pincode: o.pincode || "",
      items: (itemsByOrder[o.id] || []).map((i) => ({
        product_id: i.product_id,
        product_name: i.product_name,
        variant_label: i.variant_label,
        unit_price: i.unit_price,
        qty: i.qty,
        line_total: i.line_total,
        category_id: i.product_category || "",
        image: i.product_image || "",
        usage_days: parseUsageDays(i.product_details),
        reviewed: reviewedKeys.has(`${o.id}::${i.product_id}`) || reviewedKeys.has(`ANY::${i.product_id}`),
      })),
    };
  });

  return jsonRes({ ok: true, orders: enriched, loyalty, dismissed_refills: dismissedRefills });
}
