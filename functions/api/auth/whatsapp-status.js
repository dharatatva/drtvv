import {
  jsonRes, ensureAuthSchema, cleanStr,
  upsertCustomerAccount, createCustomerSession, serializeAccount, getCustomerAddresses
} from "../../_lib/customer-auth.js";

export async function onRequestGet({ request, env }) {
  if (!env.DB) return jsonRes({ ok: false, error: "DB missing" }, 500);
  await ensureAuthSchema(env.DB);

  const url = new URL(request.url);
  const token = cleanStr(url.searchParams.get("token"), 80);
  if (!token) return jsonRes({ ok: false, error: "Missing token" }, 400);

  const row = await env.DB.prepare(
    "SELECT * FROM customer_otps WHERE poll_token = ? AND channel = 'whatsapp_reverse'"
  ).bind(token).first();

  if (!row) return jsonRes({ ok: true, verified: false, expired: true });
  if (new Date(row.expires_at).getTime() < Date.now()) {
    await env.DB.prepare("DELETE FROM customer_otps WHERE id = ?").bind(row.id).run().catch(() => {});
    return jsonRes({ ok: true, verified: false, expired: true });
  }
  if (!row.verified_at) {
    return jsonRes({ ok: true, verified: false, expired: false });
  }

  // Keep verified row redeemable during its 5-min grace window (max 4 claims) so BOTH
  // the original tab poll AND tapping the return link in WhatsApp receive the 365-day cookie!
  const claims = Number(row.attempts) || 0;
  if (claims >= 4) {
    await env.DB.prepare("DELETE FROM customer_otps WHERE id = ?").bind(row.id).run().catch(() => {});
    return jsonRes({ ok: true, verified: false, expired: true });
  }
  await env.DB.prepare("UPDATE customer_otps SET attempts = attempts + 1 WHERE id = ?").bind(row.id).run();

  const waUntil = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  const account = await upsertCustomerAccount(env.DB, {
    phone: row.identifier,
    wa_window_until: waUntil,
  });
  const sess = await createCustomerSession(env.DB, account);
  const addresses = await getCustomerAddresses(env.DB, account);

  return jsonRes(
    { ok: true, verified: true, account: serializeAccount(account), addresses },
    200,
    { "Set-Cookie": sess.cookie }
  );
}
