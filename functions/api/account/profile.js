import {
  jsonRes, ensureAuthSchema, getAuthenticatedAccount, cleanStr, cleanPhone, cleanEmail,
  serializeAccount, getCustomerAddresses, upsertCustomerAddress, getCustomerLoyalty
} from "../../_lib/customer-auth.js";

export async function onRequestGet({ request, env }) {
  if (!env.DB) return jsonRes({ ok: false, error: "DB missing" }, 500);
  await ensureAuthSchema(env.DB);
  const acc = await getAuthenticatedAccount(request, env);
  if (!acc) return jsonRes({ ok: false, error: "Not logged in" }, 401);
  const [addresses, loyalty] = await Promise.all([
    getCustomerAddresses(env.DB, acc),
    getCustomerLoyalty(env.DB, acc),
  ]);
  return jsonRes({ ok: true, account: serializeAccount(acc), addresses, loyalty });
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

  // Smart Merge: if phone belonged to a shadow/order-created account without a conflicting email, merge it seamlessly!
  if (phone && phone !== acc.phone) {
    const clash = await env.DB.prepare(
      "SELECT * FROM customer_accounts WHERE phone = ? AND id != ?"
    ).bind(phone, acc.id).first();
    if (clash) {
      if (!clash.email || clash.email === email || clash.email === acc.email) {
        // Migrate addresses & sessions from shadow phone account into this verified account
        await env.DB.prepare("UPDATE customer_addresses SET account_id = ? WHERE account_id = ?").bind(acc.id, clash.id).run();
        await env.DB.prepare("UPDATE product_reviews SET account_id = ? WHERE account_id = ?").bind(acc.id, clash.id).run().catch(() => {});
        await env.DB.prepare("UPDATE customer_loyalty_txns SET account_id = ? WHERE account_id = ?").bind(acc.id, clash.id).run().catch(() => {});
        await env.DB.prepare("DELETE FROM customer_accounts WHERE id = ?").bind(clash.id).run();
      } else {
        return jsonRes({ ok: false, error: "This mobile number is already linked to another email account." }, 409);
      }
    }
  }

  if (email && email !== acc.email) {
    const clash = await env.DB.prepare(
      "SELECT id FROM customer_accounts WHERE email = ? AND id != ?"
    ).bind(email, acc.id).first();
    if (clash) return jsonRes({ ok: false, error: "This email address is linked to another account." }, 409);
  }

  await env.DB.prepare(
    "UPDATE customer_accounts SET name = ?, phone = ?, email = ?, dob = ?, updated_at = datetime('now') WHERE id = ?"
  ).bind(name, phone, email, dob, acc.id).run();

  const updated = await env.DB.prepare("SELECT * FROM customer_accounts WHERE id = ?").bind(acc.id).first();

  // Backfill historical shipping addresses from orders table once phone is linked!
  if (updated && updated.phone) {
    const existing = await getCustomerAddresses(env.DB, updated);
    if (!existing.length) {
      try {
        const pastOrds = await env.DB.prepare(
          `SELECT customer_name, address_line, city, state, pincode
           FROM orders
           WHERE customer_phone LIKE ? AND address_line IS NOT NULL AND address_line != ''
           ORDER BY created_at DESC LIMIT 4`
        ).bind(`%${updated.phone}`).all();
        let isFirst = true;
        for (const po of pastOrds.results || []) {
          await upsertCustomerAddress(env.DB, updated, {
            label: isFirst ? "Home" : "Other",
            recipient_name: po.customer_name || updated.name || "",
            address_line: po.address_line,
            city: po.city || "",
            state: po.state || "",
            pincode: po.pincode || "",
            is_default: isFirst ? 1 : 0,
          });
          isFirst = false;
        }
      } catch {}
    }
  }

  const [addresses, loyalty] = await Promise.all([
    getCustomerAddresses(env.DB, updated),
    getCustomerLoyalty(env.DB, updated),
  ]);
  return jsonRes({ ok: true, account: serializeAccount(updated), addresses, loyalty });
}
