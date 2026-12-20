import { jsonResponse, requireAdmin, cleanText } from "../../_lib/auth.js";

const VALID_ORDER_STATUS = new Set(["pending", "confirmed", "packed", "dispatched", "delivered", "cancelled"]);
const VALID_PAY_STATUS = new Set(["pending", "paid", "failed", "refunded"]);

export async function onRequestGet({ request, env }) {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;

  const url = new URL(request.url);
  const status = cleanText(url.searchParams.get("status"), 20).toLowerCase();
  const q = cleanText(url.searchParams.get("q"), 80).toLowerCase();

  let sql = "SELECT * FROM orders";
  const binds = [];
  if (status && status !== "all" && VALID_ORDER_STATUS.has(status)) {
    sql += " WHERE order_status = ?";
    binds.push(status);
  }
  sql += " ORDER BY created_at DESC LIMIT 200";

  const ordRes = await env.DB.prepare(sql).bind(...binds).all();
  let orders = ordRes.results || [];

  if (q) {
    orders = orders.filter((o) =>
      `${o.id} ${o.customer_name} ${o.customer_phone} ${o.city} ${o.pincode} ${o.awb_number || ""}`
        .toLowerCase()
        .includes(q)
    );
  }

  const itemsRes = await env.DB.prepare(
    "SELECT order_id, product_id, product_name, variant_label, unit_price, qty, line_total, hsn_code, gst_rate FROM order_items ORDER BY id ASC"
  ).all();

  const itemsByOrder = {};
  for (const it of itemsRes.results || []) {
    if (!itemsByOrder[it.order_id]) itemsByOrder[it.order_id] = [];
    itemsByOrder[it.order_id].push(it);
  }

  const enriched = orders.map((o) => ({ ...o, items: itemsByOrder[o.id] || [] }));
  const pendingCount = enriched.filter((o) => o.order_status === "pending" || o.order_status === "confirmed").length;

  return jsonResponse({ ok: true, orders: enriched, pendingCount });
}

export async function onRequestPatch({ request, env }) {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;

  let b;
  try { b = await request.json(); } catch { return jsonResponse({ ok: false, error: "Invalid JSON" }, 400); }

  const id = cleanText(b.id, 40).toUpperCase();
  if (!id) return jsonResponse({ ok: false, error: "Order ID required" }, 400);

  const existing = await env.DB.prepare("SELECT id, order_status FROM orders WHERE id = ?").bind(id).first();
  if (!existing) return jsonResponse({ ok: false, error: "Order not found" }, 404);

  const nextStatus = cleanText(b.order_status, 20).toLowerCase();
  const nextPay = cleanText(b.payment_status, 20).toLowerCase();
  const courier = b.courier_name !== undefined ? cleanText(b.courier_name, 60) : undefined;
  const awb = b.awb_number !== undefined ? cleanText(b.awb_number, 60) : undefined;

  const sets = [];
  const vals = [];
  if (nextStatus && VALID_ORDER_STATUS.has(nextStatus)) { sets.push("order_status = ?"); vals.push(nextStatus); }
  if (nextPay && VALID_PAY_STATUS.has(nextPay)) { sets.push("payment_status = ?"); vals.push(nextPay); }
  if (courier !== undefined) { sets.push("courier_name = ?"); vals.push(courier); }
  if (awb !== undefined) { sets.push("awb_number = ?"); vals.push(awb); }

  if (!sets.length) return jsonResponse({ ok: false, error: "Nothing to update" }, 400);
  sets.push("updated_at = datetime('now')");
  vals.push(id);

  const stmts = [
    env.DB.prepare(`UPDATE orders SET ${sets.join(", ")} WHERE id = ?`).bind(...vals),
  ];

  // Auto-restore stock when an active order is marked cancelled (once only!)
  if (nextStatus === "cancelled" && existing.order_status !== "cancelled") {
    const oItems = await env.DB.prepare(
      "SELECT product_id, variant_label, qty FROM order_items WHERE order_id = ?"
    ).bind(id).all();
    for (const it of oItems.results || []) {
      stmts.push(
        env.DB.prepare(
          "UPDATE product_variants SET stock_qty = stock_qty + ? WHERE product_id = ? AND label = ?"
        ).bind(it.qty, it.product_id, it.variant_label)
      );
      stmts.push(
        env.DB.prepare(
          "UPDATE products SET stock_qty = stock_qty + ? WHERE id = ? AND NOT EXISTS (SELECT 1 FROM product_variants WHERE product_id = ? AND label = ?)"
        ).bind(it.qty, it.product_id, it.product_id, it.variant_label)
      );
    }
  }

  await env.DB.batch(stmts);
  return jsonResponse({ ok: true, id, order_status: nextStatus || existing.order_status });
}
