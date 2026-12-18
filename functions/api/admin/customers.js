import { jsonResponse, requireAdmin, cleanText } from "../../_lib/auth.js";

export async function onRequestGet({ request, env }) {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;

  const url = new URL(request.url);
  const q = cleanText(url.searchParams.get("q"), 80);

  let sql = `
    SELECT *, CAST(ROUND(julianday('now') - julianday(COALESCE(last_order_at, created_at))) AS INTEGER) AS days_since_order
    FROM customers WHERE 1=1
  `;
  const binds = [];
  if (q) {
    sql += " AND (phone LIKE ? OR name LIKE ? OR last_city LIKE ?)";
    const like = `%${q}%`;
    binds.push(like, like, like);
  }
  sql += " ORDER BY last_order_at DESC LIMIT 200";

  const res = await env.DB.prepare(sql).bind(...binds).all();
  return jsonResponse({ ok: true, customers: res.results || [] });
}

export async function onRequestPatch({ request, env }) {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;

  let b;
  try { b = await request.json(); } catch { return jsonResponse({ ok: false, error: "Invalid JSON" }, 400); }
  const phone = cleanText(b.phone, 20);
  if (!phone) return jsonResponse({ ok: false, error: "Phone required" }, 400);

  await env.DB.prepare(
    "UPDATE customers SET refill_reminded_at = datetime('now'), updated_at = datetime('now') WHERE phone = ?"
  ).bind(phone).run();

  return jsonResponse({ ok: true });
}
