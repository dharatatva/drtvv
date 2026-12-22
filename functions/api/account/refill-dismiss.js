import {
  jsonRes, ensureAuthSchema, getAuthenticatedAccount, cleanStr
} from "../../_lib/customer-auth.js";

export async function onRequestPost({ request, env }) {
  if (!env.DB) return jsonRes({ ok: false, error: "DB missing" }, 500);
  await ensureAuthSchema(env.DB);
  const acc = await getAuthenticatedAccount(request, env);
  if (!acc) return jsonRes({ ok: false, error: "Please sign in first." }, 401);

  let b;
  try { b = await request.json(); } catch { b = {}; }
  const key = cleanStr(b.dismiss_key || b.key, 120);
  if (!key) return jsonRes({ ok: false, error: "Missing key" }, 400);

  await env.DB.prepare(
    "INSERT OR IGNORE INTO customer_refill_dismissals (account_id, dismiss_key) VALUES (?, ?)"
  ).bind(acc.id, key).run();

  const res = await env.DB.prepare(
    "SELECT dismiss_key FROM customer_refill_dismissals WHERE account_id = ?"
  ).bind(acc.id).all();

  return jsonRes({
    ok: true,
    dismissed_refills: (res.results || []).map((r) => r.dismiss_key),
  });
}
