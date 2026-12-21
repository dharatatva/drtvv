import {
  jsonRes, ensureAuthSchema, getAuthenticatedAccount,
  cleanStr, cleanPhone, cleanEmail, serializeAccount, getCustomerAddresses
} from "../../_lib/customer-auth.js";

export async function onRequestGet({ request, env }) {
  const acc = await getAuthenticatedAccount(request, env);
  if (!acc) return jsonRes({ ok: false, error: "Not logged in" }, 401);
  const addresses = await getCustomerAddresses(env.DB, acc);
  return jsonRes({ ok: true, account: serializeAccount(acc), addresses });
}

export async function onRequestPatch({ request, env }) {
  if (!env.DB) return jsonRes({ ok: false, error: "DB missing" }, 500);
  await ensureAuthSchema(env.DB);
  const acc = await getAuthenticatedAccount(request, env);
  if (!acc) return jsonRes({ ok: false, error: "Please sign in first." }, 401);

  let b;
  try { b = await request.json(); } catch { return jsonRes({ ok: false, error: "Invalid JSON" }, 400); }

  const name = b.name !== undefined ? cleanStr(b.name, 80) : acc.name;
  const dob = b.dob !== undefined ? cleanStr(b.dob, 20) : (acc.dob || "");
  let phone = b.phone !== undefined ? (cleanPhone(b.phone) || null) : acc.phone;
  let email = b.email !== undefined ? (cleanEmail(b.email) || null) : acc.email;

  if (phone && phone !== acc.phone) {
    const clash = await env.DB.prepare("SELECT id FROM customer_accounts WHERE phone = ? AND id != ?").bind(phone, acc.id).first();
    if (clash) return jsonRes({ ok: false, error: "Yeh mobile number dusre account se linked hai." }, 409);
  }
  if (email && email !== acc.email) {
    const clash = await env.DB.prepare("SELECT id FROM customer_accounts WHERE email = ? AND id != ?").bind(email, acc.id).first();
    if (clash) return jsonRes({ ok: false, error: "Yeh email address dusre account se linked hai." }, 409);
  }

  await env.DB.prepare(
    "UPDATE customer_accounts SET name = ?, phone = ?, email = ?, dob = ?, updated_at = datetime('now') WHERE id = ?"
  ).bind(name, phone, email, dob, acc.id).run();

  const updated = await env.DB.prepare("SELECT * FROM customer_accounts WHERE id = ?").bind(acc.id).first();
  const addresses = await getCustomerAddresses(env.DB, updated);
  return jsonRes({ ok: true, account: serializeAccount(updated), addresses });
}
