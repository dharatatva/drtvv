import {
  jsonRes, ensureAuthSchema, getAuthenticatedAccount
} from "../../_lib/customer-auth.js";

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

  if (!ords.length) return jsonRes({ ok: true, orders: [] });

  const ids = ords.map((o) => o.id);
  const placeholders = ids.map(() => "?").join(",");
  let itemsByOrder = {};
  try {
    const itRes = await env.DB.prepare(
      `SELECT oi.*, p.category_id AS product_category, p.image AS product_image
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

  const enriched = ords.map((o) => ({
    id: o.id,
    created_at: o.created_at,
    order_status: o.order_status || "pending",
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
    })),
  }));

  return jsonRes({ ok: true, orders: enriched });
}
