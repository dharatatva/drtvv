import * as AdminAuth from "../../_lib/auth.js";
import { jsonRes, ensureOpsSchema, cleanPhone } from "../../_lib/customer-auth.js";

async function checkAdminGate(request, env) {
  if (typeof AdminAuth.requireAdmin === "function") {
    const r = await AdminAuth.requireAdmin(request, env);
    if (r instanceof Response) return { ok: false, response: r };
    if (r === false) return { ok: false, response: jsonRes({ ok: false, error: "Unauthorized" }, 401) };
    return { ok: true };
  }
  for (const fn of ["verifyAdminSession", "isAdminAuthenticated", "isAuthenticated", "checkAdmin"]) {
    if (typeof AdminAuth[fn] === "function") {
      const ok = await AdminAuth[fn](request, env);
      if (ok instanceof Response) return { ok: false, response: ok };
      if (!ok) return { ok: false, response: jsonRes({ ok: false, error: "Unauthorized" }, 401) };
      return { ok: true };
    }
  }
  return { ok: false, response: jsonRes({ ok: false, error: "Admin auth module misconfigured" }, 401) };
}

export async function onRequestGet({ request, env }) {
  if (!env.DB) return jsonRes({ ok: false, error: "DB missing" }, 500);
  const gate = await checkAdminGate(request, env);
  if (!gate.ok) return gate.response;
  await ensureOpsSchema(env.DB);

  // Auto-hide any checkout whose phone placed a real order AFTER the draft timestamp!
  const r = await env.DB.prepare(
    `SELECT * FROM abandoned_checkouts
     WHERE status = 'open' AND updated_at >= datetime('now', '-14 days')
     ORDER BY updated_at DESC LIMIT 60`
  ).all();

  const rows = r.results || [];
  const filtered = [];
  for (const row of rows) {
    let orderedAfter = false;
    try {
      const recentOrd = await env.DB.prepare(
        "SELECT id FROM orders WHERE customer_phone LIKE ? AND created_at >= ? LIMIT 1"
      ).bind(`%${row.phone}`, row.updated_at).first();
      if (recentOrd) orderedAfter = true;
    } catch {}

    if (orderedAfter) {
      await env.DB.prepare("UPDATE abandoned_checkouts SET status = 'recovered' WHERE phone = ?").bind(row.phone).run().catch(() => {});
      continue;
    }
    let items = [];
    try { items = JSON.parse(row.items_json || "[]"); } catch {}
    filtered.push({
      phone: row.phone,
      name: row.name || "Guest",
      email: row.email || "",
      city: row.city || "",
      pincode: row.pincode || "",
      total_amount: Number(row.total_amount) || 0,
      items,
      updated_at: row.updated_at,
    });
  }

  return jsonRes({ ok: true, abandoned: filtered });
}

export async function onRequestDelete({ request, env }) {
  if (!env.DB) return jsonRes({ ok: false, error: "DB missing" }, 500);
  const gate = await checkAdminGate(request, env);
  if (!gate.ok) return gate.response;
  await ensureOpsSchema(env.DB);

  const url = new URL(request.url);
  const ph = cleanPhone(url.searchParams.get("phone") || "");
  if (!ph) return jsonRes({ ok: false, error: "Phone missing" }, 400);

  await env.DB.prepare("UPDATE abandoned_checkouts SET status = 'dismissed', updated_at = datetime('now') WHERE phone = ?").bind(ph).run();
  return jsonRes({ ok: true });
}
