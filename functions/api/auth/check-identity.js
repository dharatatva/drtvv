import {
  jsonRes, ensureAuthSchema, cleanPhone, cleanEmail, maskEmail
} from "../../_lib/customer-auth.js";

export async function onRequestPost({ request, env }) {
  if (!env.DB) return jsonRes({ ok: false, error: "DB missing" }, 500);
  await ensureAuthSchema(env.DB);

  let b;
  try { b = await request.json(); } catch { return jsonRes({ ok: false, error: "Invalid JSON" }, 400); }

  const phone = cleanPhone(b.phone);
  const email = cleanEmail(b.email);
  if (!phone && !email) {
    return jsonRes({ ok: true, exists: false, addressCount: 0 });
  }

  let acc = null;
  if (phone) {
    acc = await env.DB.prepare("SELECT id, phone, email, name FROM customer_accounts WHERE phone = ?").bind(phone).first();
  }
  if (!acc && email) {
    acc = await env.DB.prepare("SELECT id, phone, email, name FROM customer_accounts WHERE email = ?").bind(email).first();
  }

  let addressCount = 0;
  if (acc) {
    const cRow = acc.phone
      ? await env.DB.prepare("SELECT COUNT(*) AS cnt FROM customer_addresses WHERE account_id = ? OR phone = ?")
          .bind(acc.id, acc.phone).first()
      : await env.DB.prepare("SELECT COUNT(*) AS cnt FROM customer_addresses WHERE account_id = ?")
          .bind(acc.id).first();
    addressCount = Number(cRow && cRow.cnt) || 0;
  }

  // Also check legacy orders table for returning customers who ordered before v46 login launched
  if (addressCount === 0 && phone) {
    try {
      const ordRow = await env.DB.prepare(
        "SELECT COUNT(DISTINCT pincode || '|' || LOWER(address_line)) AS cnt FROM orders WHERE customer_phone LIKE ? AND address_line IS NOT NULL AND address_line != ''"
      ).bind(`%${phone}`).first();
      addressCount = Number(ordRow && ordRow.cnt) || 0;
    } catch {}
  }

  const exists = Boolean(acc || addressCount > 0);
  return jsonRes({
    ok: true,
    exists,
    addressCount,
    hasPhone: Boolean((acc && acc.phone) || (exists && phone)),
    hasEmail: Boolean(acc && acc.email),
    maskedEmail: acc && acc.email ? maskEmail(acc.email) : "",
    firstName: acc && acc.name ? String(acc.name).split(/\s+/)[0] : "",
  });
}
