import {
  jsonRes, ensureAuthSchema, getAuthenticatedAccount,
  getCustomerAddresses, upsertCustomerAddress, cleanStr, cleanPhone
} from "../../_lib/customer-auth.js";

export async function onRequestGet({ request, env }) {
  const acc = await getAuthenticatedAccount(request, env);
  if (!acc) return jsonRes({ ok: false, error: "Not logged in" }, 401);
  const addresses = await getCustomerAddresses(env.DB, acc);
  return jsonRes({ ok: true, addresses });
}

export async function onRequestPost({ request, env }) {
  if (!env.DB) return jsonRes({ ok: false, error: "DB missing" }, 500);
  await ensureAuthSchema(env.DB);
  const acc = await getAuthenticatedAccount(request, env);
  if (!acc) return jsonRes({ ok: false, error: "Please sign in first." }, 401);

  let b;
  try { b = await request.json(); } catch { return jsonRes({ ok: false, error: "Invalid JSON" }, 400); }

  const id = await upsertCustomerAddress(env.DB, acc, b);
  if (!id) return jsonRes({ ok: false, error: "Address, City aur 6-digit Pincode zaroori hai." }, 400);

  const addresses = await getCustomerAddresses(env.DB, acc);
  return jsonRes({ ok: true, id, addresses });
}

export async function onRequestPatch({ request, env }) {
  if (!env.DB) return jsonRes({ ok: false, error: "DB missing" }, 500);
  await ensureAuthSchema(env.DB);
  const acc = await getAuthenticatedAccount(request, env);
  if (!acc) return jsonRes({ ok: false, error: "Please sign in first." }, 401);

  let b;
  try { b = await request.json(); } catch { return jsonRes({ ok: false, error: "Invalid JSON" }, 400); }

  const id = cleanStr(b.id, 60);
  if (!id) return jsonRes({ ok: false, error: "Missing address id" }, 400);

  const existing = await env.DB.prepare(
    "SELECT * FROM customer_addresses WHERE id = ? AND account_id = ?"
  ).bind(id, acc.id).first();
  if (!existing) return jsonRes({ ok: false, error: "Address not found" }, 404);

  if (b.is_default === true) {
    await env.DB.prepare("UPDATE customer_addresses SET is_default = 0 WHERE account_id = ?").bind(acc.id).run();
    await env.DB.prepare("UPDATE customer_addresses SET is_default = 1, updated_at = datetime('now') WHERE id = ?").bind(id).run();
  }

  if (b.address_line || b.city || b.pincode || b.label || b.recipient_name !== undefined) {
    const label = ["Home", "Office", "Other"].includes(b.label) ? b.label : existing.label;
    const recipient = b.recipient_name !== undefined ? cleanStr(b.recipient_name, 80) : existing.recipient_name;
    const phone = b.phone !== undefined ? (cleanPhone(b.phone) || existing.phone) : existing.phone;
    const addr = b.address_line !== undefined ? cleanStr(b.address_line, 240) : existing.address_line;
    const city = b.city !== undefined ? cleanStr(b.city, 60) : existing.city;
    const st = b.state !== undefined ? cleanStr(b.state, 60) : existing.state;
    const pin = b.pincode !== undefined ? String(b.pincode).replace(/\D/g, "").slice(0, 6) : existing.pincode;
    if (!addr || !city || pin.length !== 6) {
      return jsonRes({ ok: false, error: "Valid Address, City aur 6-digit Pincode daalein." }, 400);
    }
    await env.DB.prepare(
      `UPDATE customer_addresses
       SET label = ?, recipient_name = ?, phone = ?, address_line = ?, city = ?, state = ?, pincode = ?, updated_at = datetime('now')
       WHERE id = ? AND account_id = ?`
    ).bind(label, recipient, phone, addr, city, st, pin, id, acc.id).run();
  }

  const addresses = await getCustomerAddresses(env.DB, acc);
  return jsonRes({ ok: true, addresses });
}

export async function onRequestDelete({ request, env }) {
  if (!env.DB) return jsonRes({ ok: false, error: "DB missing" }, 500);
  await ensureAuthSchema(env.DB);
  const acc = await getAuthenticatedAccount(request, env);
  if (!acc) return jsonRes({ ok: false, error: "Please sign in first." }, 401);

  const url = new URL(request.url);
  const id = cleanStr(url.searchParams.get("id"), 60);
  if (!id) return jsonRes({ ok: false, error: "Missing address id" }, 400);

  await env.DB.prepare("DELETE FROM customer_addresses WHERE id = ? AND account_id = ?").bind(id, acc.id).run();

  // Ensure another address becomes default if deleted one was default
  const rem = await getCustomerAddresses(env.DB, acc);
  if (rem.length && !rem.some((a) => a.is_default)) {
    await env.DB.prepare("UPDATE customer_addresses SET is_default = 1 WHERE id = ?").bind(rem[0].id).run();
    rem[0].is_default = true;
  }

  return jsonRes({ ok: true, addresses: rem });
}
