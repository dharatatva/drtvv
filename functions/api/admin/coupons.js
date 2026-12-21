import { jsonResponse, requireAdmin, cleanText, cleanInt } from "../../_lib/auth.js";

export async function onRequestGet({ request, env }) {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;

  const [cpRes, setRes] = await Promise.all([
    env.DB.prepare("SELECT * FROM coupons ORDER BY created_at DESC").all(),
    env.DB.prepare("SELECT key, value FROM settings").all(),
  ]);

  const settings = {};
  for (const s of setRes.results || []) settings[s.key] = s.value;

  return jsonResponse({ ok: true, coupons: cpRes.results || [], settings });
}

export async function onRequestPost({ request, env }) {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;

  let b;
  try { b = await request.json(); } catch { return jsonResponse({ ok: false, error: "Invalid JSON" }, 400); }

  if (b.settings && typeof b.settings === "object") {
    const allowed = [
      "brand_name", "whatsapp_phone", "cod_fee", "online_discount",
      "cod_enabled", "cod_unavail_msg", "show_coupon_on_checkout", "free_shipping_min", "shipping_fee",
      "sender_address", "gstin", "ambient_audio_url", "sanctum_hours", "care_email", "pages_json",
      "admin_tasks_json", "admin_expenses_json", "paper_theme_mode", "google_client_id", "whatsapp_auth_number",
    ];
    const stmts = [];
    for (const k of allowed) {
      if (b.settings[k] !== undefined) {
        let val;
        if (k === "pages_json" || k === "admin_tasks_json" || k === "admin_expenses_json") {
          val = typeof b.settings[k] === "string"
            ? b.settings[k].slice(0, 45000)
            : JSON.stringify(b.settings[k]).slice(0, 45000);
        } else {
          val = cleanText(b.settings[k], 400);
        }
        stmts.push(
          env.DB.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)")
            .bind(k, val)
        );
      }
    }
    if (stmts.length) await env.DB.batch(stmts);
    return jsonResponse({ ok: true });
  }

  const code = cleanText(b.code, 30).toUpperCase().replace(/[^A-Z0-9_-]/g, "");
  const type = b.type === "percent" ? "percent" : "flat";
  const value = cleanInt(b.value, 0, 1, 50000);
  const minOrder = cleanInt(b.min_order, 0, 0, 500000);
  const maxDiscount = cleanInt(b.max_discount, 0, 0, 500000);
  if (!code || value < 1) return jsonResponse({ ok: false, error: "Valid coupon code & value zaroori hai." }, 400);

  await env.DB.prepare(
    `INSERT INTO coupons (code, type, value, min_order, max_discount, is_active)
     VALUES (?, ?, ?, ?, ?, 1)
     ON CONFLICT(code) DO UPDATE SET type=excluded.type, value=excluded.value, min_order=excluded.min_order, max_discount=excluded.max_discount, is_active=1`
  ).bind(code, type, value, minOrder, maxDiscount).run();

  return jsonResponse({ ok: true, code });
}

export async function onRequestDelete({ request, env }) {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;

  const code = cleanText(new URL(request.url).searchParams.get("code"), 30).toUpperCase();
  if (!code) return jsonResponse({ ok: false, error: "Code required" }, 400);

  await env.DB.prepare("DELETE FROM coupons WHERE code = ?").bind(code).run();
  return jsonResponse({ ok: true });
}
