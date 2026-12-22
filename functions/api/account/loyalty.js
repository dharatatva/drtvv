import {
  jsonRes, ensureAuthSchema, getAuthenticatedAccount, getCustomerLoyalty, randomHex
} from "../../_lib/customer-auth.js";

export async function onRequestGet({ request, env }) {
  if (!env.DB) return jsonRes({ ok: false, error: "DB missing" }, 500);
  await ensureAuthSchema(env.DB);
  const acc = await getAuthenticatedAccount(request, env);
  if (!acc) return jsonRes({ ok: false, error: "Not logged in" }, 401);

  const loyalty = await getCustomerLoyalty(env.DB, acc);
  return jsonRes({ ok: true, loyalty });
}

export async function onRequestPost({ request, env }) {
  if (!env.DB) return jsonRes({ ok: false, error: "DB missing" }, 500);
  await ensureAuthSchema(env.DB);
  const acc = await getAuthenticatedAccount(request, env);
  if (!acc) return jsonRes({ ok: false, error: "Please sign in first." }, 401);

  let b;
  try { b = await request.json(); } catch { b = {}; }

  const reqPts = Number(b.points);
  const amount = reqPts === 100 ? 100 : reqPts === 50 ? 50 : 25;
  const minOrder = amount === 100 ? 999 : amount === 50 ? 599 : 349;

  const current = await getCustomerLoyalty(env.DB, acc);
  if (current.balance < amount) {
    return jsonRes({ ok: false, error: `You need ${amount} Prana Points to unlock a ₹${amount} voucher.` }, 400);
  }

  const code = "PRANA" + randomHex(2).toUpperCase() + String(amount);
  const expIso = new Date(Date.now() + 60 * 86400 * 1000).toISOString();

  await env.DB.prepare(
    `INSERT INTO coupons (code, type, value, min_order, max_discount, is_active, expires_at)
     VALUES (?, 'flat', ?, ?, ?, 1, ?)`
  ).bind(code, amount, minOrder, amount, expIso).run();

  await env.DB.prepare(
    `INSERT INTO customer_loyalty_txns (id, account_id, points, reason, coupon_code)
     VALUES (?, ?, ?, ?, ?)`
  ).bind("ltx_" + randomHex(8), acc.id, -amount, `Redeemed ₹${amount} Sanctuary Credit`, code).run();

  const loyalty = await getCustomerLoyalty(env.DB, acc);
  return jsonRes({
    ok: true,
    voucher: { code, value: amount, min_order: minOrder },
    loyalty,
  });
}
