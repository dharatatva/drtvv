import { jsonResponse, requireAdmin, cleanText } from "../../_lib/auth.js";

const VALID_STATUS = new Set(["pending", "confirmed", "packed", "dispatched", "delivered", "cancelled"]);
const VALID_PAY = new Set(["pending", "paid", "failed", "refunded"]);

export async function onRequestGet({ request, env }) {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;

  const url = new URL(request.url);
  const status = cleanText(url.searchParams.get("status"), 30);
  const q = cleanText(url.searchParams.get("q"), 80);

  let sql = "SELECT * FROM orders WHERE 1=1";
  const binds = [];

  if (status && status !== "all" && VALID_STATUS.has(status)) {
    sql += " AND order_status = ?";
    binds.push(status);
  }
  if (q) {
    sql += " AND (id LIKE ? OR customer_name LIKE ? OR customer_phone LIKE ? OR awb_number LIKE ?)";
    const like = `%${q}%`;
    binds.push(like, like, like, like);
  }
  sql += " ORDER BY created_at DESC LIMIT 150";

  const ordRes = await env.DB.prepare(sql).bind(...binds).all();
  const orders = ordRes.results || [];

  if (!orders.length) {
    return jsonResponse({ ok: true, orders: [] });
  }

  const ids = orders.map((o) => o.id);
  const placeholders = ids.map(() => "?").join(",");
  const itemsRes = await env.DB.prepare(
    `SELECT * FROM order_items WHERE order_id IN (${placeholders}) ORDER BY id ASC`
  ).bind(...ids).all();

  const itemsByOrder = {};
  for (const it of itemsRes.results || []) {
    if (!itemsByOrder[it.order_id]) itemsByOrder[it.order_id] = [];
    itemsByOrder[it.order_id].push(it);
  }

  const enriched = orders.map((o) => ({ ...o, items: itemsByOrder[o.id] || [] }));
  return jsonResponse({ ok: true, orders: enriched });
}

export async function onRequestPatch({ request, env }) {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;

  let b;
  try { b = await request.json(); } catch { return jsonResponse({ ok: false, error: "Invalid JSON" }, 400); }

  const id = cleanText(b.id, 40);
  if (!id) return jsonResponse({ ok: false, error: "Order id required" }, 400);

  const fields = [];
  const binds = [];

  if (b.order_status && VALID_STATUS.has(b.order_status)) {
    fields.push("order_status = ?");
    binds.push(b.order_status);
  }
  if (b.payment_status && VALID_PAY.has(b.payment_status)) {
    fields.push("payment_status = ?");
    binds.push(b.payment_status);
  }
  if (b.courier_name !== undefined) {
    fields.push("courier_name = ?");
    binds.push(cleanText(b.courier_name, 80));
  }
  if (b.awb_number !== undefined) {
    fields.push("awb_number = ?");
    binds.push(cleanText(b.awb_number, 80));
  }
  if (b.notes !== undefined) {
    fields.push("notes = ?");
    binds.push(cleanText(b.notes, 300));
  }

  if (!fields.length) return jsonResponse({ ok: false, error: "Nothing to update" }, 400);

  fields.push("updated_at = datetime('now')");
  binds.push(id);

  await env.DB.prepare(`UPDATE orders SET ${fields.join(", ")} WHERE id = ?`).bind(...binds).run();
  return jsonResponse({ ok: true, id });
}
