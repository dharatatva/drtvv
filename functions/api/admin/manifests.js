import * as AdminAuth from "../../_lib/auth.js";
import { jsonRes, ensureOpsSchema } from "../../_lib/customer-auth.js";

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

  const r = await env.DB.prepare("SELECT * FROM courier_manifests ORDER BY created_at DESC LIMIT 60").all();
  const manifests = (r.results || []).map((m) => {
    let order_ids = [], awb_list = [];
    try { order_ids = JSON.parse(m.order_ids_json || "[]"); } catch {}
    try { awb_list = JSON.parse(m.awb_list_json || "[]"); } catch {}
    return { id: m.id, courier_name: m.courier_name, pickup_person: m.pickup_person || "", parcel_count: Number(m.parcel_count) || order_ids.length, order_ids, awb_list, created_at: m.created_at };
  });
  return jsonRes({ ok: true, manifests });
}
