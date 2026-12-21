import {
  jsonRes, ensureAuthSchema, cleanPhone, cleanEmail, cleanStr,
  getAuthenticatedAccount, upsertCustomerAccount, createCustomerSession,
  upsertCustomerAddress, serializeAccount, getCustomerAddresses
} from "../../_lib/customer-auth.js";

/**
 * Post-Order Zero-Friction Account & Address Auto-Save
 * - Verifies order_id + phone against the genuine D1 `orders` table (cannot be spoofed!)
 * - Auto-creates customer account + saves address to customer_addresses + starts 30-day session
 */
export async function onRequestPost({ request, env }) {
  if (!env.DB) return jsonRes({ ok: false, error: "DB missing" }, 500);
  await ensureAuthSchema(env.DB);

  let b;
  try { b = await request.json(); } catch { return jsonRes({ ok: false, error: "Invalid JSON" }, 400); }

  const orderId = cleanStr(b.order_id, 48);
  const phone = cleanPhone(b.phone);
  if (!orderId || !phone) return jsonRes({ ok: false, error: "Missing order_id or phone" }, 400);

  // Verify genuine order exists in D1 matching this exact phone
  const ord = await env.DB.prepare(
    "SELECT id, customer_name, customer_phone, address_line, city, state, pincode FROM orders WHERE id = ?"
  ).bind(orderId).first();

  if (!ord || cleanPhone(ord.customer_phone) !== phone) {
    return jsonRes({ ok: false, error: "Order verification failed." }, 403);
  }

  const existingAcc = await getAuthenticatedAccount(request, env);
  const account = existingAcc
    ? await upsertCustomerAccount(env.DB, {
        phone: existingAcc.phone || phone,
        email: existingAcc.email || cleanEmail(b.email),
        name: existingAcc.name || cleanStr(b.name || ord.customer_name, 80),
      })
    : await upsertCustomerAccount(env.DB, {
        phone,
        email: cleanEmail(b.email),
        name: cleanStr(b.name || ord.customer_name, 80),
      });

  await upsertCustomerAddress(env.DB, account, {
    label: cleanStr(b.label, 20) || "Home",
    recipient_name: cleanStr(b.name || ord.customer_name, 80),
    phone,
    address_line: ord.address_line || b.address_line,
    city: ord.city || b.city,
    state: ord.state || b.state || "",
    pincode: ord.pincode || b.pincode,
    is_default: Boolean(b.set_default),
  });

  const addresses = await getCustomerAddresses(env.DB, account);
  const headers = {};
  if (!existingAcc) {
    const sess = await createCustomerSession(env.DB, account);
    headers["Set-Cookie"] = sess.cookie;
  }

  return jsonRes(
    { ok: true, account: serializeAccount(account), addresses },
    200,
    headers
  );
}
