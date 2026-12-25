import * as AdminAuth from "../../_lib/auth.js";
import { jsonRes, ensureOpsSchema, dispatchOrderStageNotifications } from "../../_lib/customer-auth.js";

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

export async function onRequestPost({ request, env }) {
  if (!env.DB) return jsonRes({ ok: false, error: "DB missing" }, 500);
  const gate = await checkAdminGate(request, env);
  if (!gate.ok) return gate.response;
  await ensureOpsSchema(env.DB);

  let b;
  try { b = await request.json(); } catch { return jsonRes({ ok: false, error: "Invalid JSON" }, 400); }
  const orderId = String(b.order_id || b.id || "").trim();
  const stage = String(b.stage || "").toLowerCase().trim();
  if (!orderId || !stage) return jsonRes({ ok: false, error: "Missing order_id or stage" }, 400);

  const order = await env.DB.prepare("SELECT * FROM orders WHERE id = ? LIMIT 1").bind(orderId).first();
  if (!order) return jsonRes({ ok: false, error: "Order not found" }, 404);

  const itRes = await env.DB.prepare("SELECT * FROM order_items WHERE order_id = ?").bind(orderId).all().catch(() => ({ results: [] }));
  const res = await dispatchOrderStageNotifications({
    env, db: env.DB, order, items: itRes.results || [], stage,
    courierName: b.courier_name || order.courier_name || "",
    awbNumber: b.awb_number || order.awb_number || "",
    siteUrl: env.SITE_URL || new URL(request.url).origin,
  });

  return jsonRes({
    ok: true, sent: res.email_sent, email_sent: res.email_sent,
    email_provider: res.email_provider, wa_sent: res.wa_sent, wa_window_active: res.wa_window_active,
  });
}
