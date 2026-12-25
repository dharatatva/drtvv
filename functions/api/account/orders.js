import {
  jsonRes, ensureOpsSchema, getAuthenticatedAccount, getCustomerLoyalty
} from "../../_lib/customer-auth.js";

function parseDetailsMetrics(detailsJson) {
  let usageDays = 30, refillAlertDays = 5;
  try {
    const d = detailsJson ? JSON.parse(detailsJson) : null;
    if (d) {
      const u = Number(d.usageDays);
      if (Number.isFinite(u) && u >= 5 && u <= 365) usageDays = Math.round(u);
      const a = Number(d.refillAlertDays);
      if (Number.isFinite(a) && a >= 1 && a <= 60) refillAlertDays = Math.round(a);
    }
  } catch {}
  return { usageDays, refillAlertDays };
}

export async function onRequestGet({ request, env }) {
  if (!env.DB) return jsonRes({ ok: false, error: "DB missing" }, 500);
  await ensureOpsSchema(env.DB);
  const acc = await getAuthenticatedAccount(request, env);
  if (!acc) return jsonRes({ ok: false, error: "Not logged in" }, 401);

  let claimWindowHours = 48;
  try {
    const row = await env.DB.prepare("SELECT value FROM settings WHERE key = 'claim_window_hours' LIMIT 1").first();
    const n = row && Number(row.value);
    if (Number.isFinite(n) && n >= 12 && n <= 720) claimWindowHours = Math.round(n);
  } catch {}

  let ords = [];
  if (acc.phone && acc.email) {
    ords = ((await env.DB.prepare(`SELECT * FROM orders WHERE customer_phone LIKE ? OR LOWER(COALESCE(customer_email, '')) = ? ORDER BY created_at DESC LIMIT 50`).bind(`%${acc.phone}`, acc.email.toLowerCase()).all()).results) || [];
  } else if (acc.phone) {
    ords = ((await env.DB.prepare("SELECT * FROM orders WHERE customer_phone LIKE ? ORDER BY created_at DESC LIMIT 50").bind(`%${acc.phone}`).all()).results) || [];
  } else if (acc.email) {
    ords = ((await env.DB.prepare("SELECT * FROM orders WHERE LOWER(COALESCE(customer_email, '')) = ? ORDER BY created_at DESC LIMIT 50").bind(acc.email.toLowerCase()).all()).results) || [];
  }

  const reviewedKeys = new Set();
  try {
    const rv = await env.DB.prepare("SELECT order_id, product_id FROM product_reviews WHERE account_id = ?").bind(acc.id).all();
    for (const row of rv.results || []) {
      reviewedKeys.add(`${row.order_id || ""}::${row.product_id}`);
      reviewedKeys.add(`ANY::${row.product_id}`);
    }
  } catch {}

  let dismissedRefills = [];
  try {
    const dm = await env.DB.prepare("SELECT dismiss_key FROM customer_refill_dismissals WHERE account_id = ?").bind(acc.id).all();
    dismissedRefills = (dm.results || []).map((r) => r.dismiss_key);
  } catch {}

  const loyalty = await getCustomerLoyalty(env.DB, acc);
  if (!ords.length) return jsonRes({ ok: true, orders: [], loyalty, dismissed_refills: dismissedRefills, claim_window_hours: claimWindowHours });

  const ids = ords.map((o) => o.id);
  const placeholders = ids.map(() => "?").join(",");

  let itemsByOrder = {};
  try {
    const itRes = await env.DB.prepare(
      `SELECT oi.*, p.category_id AS product_category, p.image AS product_image, p.details_json AS product_details
       FROM order_items oi LEFT JOIN products p ON p.id = oi.product_id WHERE oi.order_id IN (${placeholders})`
    ).bind(...ids).all();
    for (const it of itRes.results || []) {
      if (!itemsByOrder[it.order_id]) itemsByOrder[it.order_id] = [];
      itemsByOrder[it.order_id].push(it);
    }
  } catch {
    const fbRes = await env.DB.prepare(`SELECT * FROM order_items WHERE order_id IN (${placeholders})`).bind(...ids).all().catch(() => ({ results: [] }));
    for (const it of fbRes.results || []) {
      if (!itemsByOrder[it.order_id]) itemsByOrder[it.order_id] = [];
      itemsByOrder[it.order_id].push(it);
    }
  }

  const claimsByOrder = {};
  try {
    const clRes = await env.DB.prepare(
      `SELECT id, order_id, reason, status, resolution, refund_ref, replacement_order_id, created_at
       FROM order_claims WHERE order_id IN (${placeholders}) ORDER BY created_at DESC`
    ).bind(...ids).all();
    for (const c of clRes.results || []) {
      if (!claimsByOrder[c.order_id]) claimsByOrder[c.order_id] = c;
    }
  } catch {}

  const nowMs = Date.now();
  const enriched = ords.map((o) => {
    const st = String(o.order_status || "pending").toLowerCase();
    const delivRef = o.delivered_at || (st === "delivered" ? (o.updated_at || o.created_at) : "");
    const parsedTs = delivRef ? Date.parse(delivRef.replace(" ", "T") + (delivRef.includes("Z") ? "" : "Z")) : 0;
    const hoursSinceDelivery = (st === "delivered" && parsedTs) ? Math.max(0, (nowMs - parsedTs) / 3600000) : 9999;
    const claimEligible = st === "delivered" && hoursSinceDelivery <= claimWindowHours;

    return {
      id: o.id,
      created_at: o.created_at,
      updated_at: o.updated_at || o.created_at,
      confirmed_at: o.confirmed_at || "",
      packed_at: o.packed_at || "",
      dispatched_at: o.dispatched_at || "",
      ofd_at: o.ofd_at || "",
      delivered_at: delivRef || "",
      expected_delivery_at: o.expected_delivery_at || "",
      is_replacement: Boolean(o.is_replacement),
      parent_order_id: o.parent_order_id || "",
      order_status: st,
      return_window_closed: st === "delivered" && hoursSinceDelivery >= claimWindowHours,
      claim_eligible: claimEligible,
      claim_window_hours: claimWindowHours,
      claim: claimsByOrder[o.id] || null,
      hours_since_delivery: st === "delivered" ? Math.floor(hoursSinceDelivery) : 0,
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
      items: (itemsByOrder[o.id] || []).map((i) => {
        const dm = parseDetailsMetrics(i.product_details);
        return {
          product_id: i.product_id,
          product_name: i.product_name,
          variant_label: i.variant_label,
          unit_price: i.unit_price,
          qty: i.qty,
          line_total: i.line_total,
          category_id: i.product_category || "",
          image: i.product_image || "",
          usage_days: dm.usageDays,
          refill_alert_days: dm.refillAlertDays,
          reviewed: reviewedKeys.has(`${o.id}::${i.product_id}`) || reviewedKeys.has(`ANY::${i.product_id}`),
        };
      }),
    };
  });

  return jsonRes({ ok: true, orders: enriched, loyalty, dismissed_refills: dismissedRefills, claim_window_hours: claimWindowHours });
}
