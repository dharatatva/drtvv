import {
  jsonRes, ensureOpsSchema, cleanStr, cleanPhone, cleanEmail
} from "../_lib/customer-auth.js";

/**
 * Storefront Abandoned Checkout Capture (v81)
 * - POST { action: "capture", phone, name, email, city, pincode, items, total_amount }
 * - POST { action: "recovered", phone } (called automatically on successful order!)
 */
export async function onRequestPost({ request, env }) {
  if (!env.DB) return jsonRes({ ok: false }, 200);
  await ensureOpsSchema(env.DB);

  let b;
  try { b = await request.json(); } catch { return jsonRes({ ok: false }, 400); }

  const phone = cleanPhone(b.phone);
  if (!phone) return jsonRes({ ok: true, skipped: true });

  const action = String(b.action || "capture").toLowerCase();
  if (action === "recovered" || action === "clear") {
    await env.DB.prepare(
      "UPDATE abandoned_checkouts SET status = 'recovered', updated_at = datetime('now') WHERE phone = ?"
    ).bind(phone).run().catch(() => {});
    return jsonRes({ ok: true, recovered: true });
  }

  const name = cleanStr(b.name, 80);
  const email = cleanEmail(b.email || "");
  const city = cleanStr(b.city, 60);
  const pincode = cleanStr(b.pincode, 10);
  const totalAmount = Math.max(0, Math.round(Number(b.total_amount) || 0));
  const rawItems = Array.isArray(b.items) ? b.items.slice(0, 12) : [];
  const items = rawItems.map((it) => ({
    id: cleanStr(it.id || it.product_id, 60),
    name: cleanStr(it.name || it.product_name, 80),
    size: cleanStr(it.size || it.variant_label, 30),
    qty: Math.max(1, Math.min(20, Number(it.qty) || 1)),
    price: Math.max(0, Math.round(Number(it.price || it.unit_price) || 0)),
  })).filter((x) => x.name);

  if (!items.length) return jsonRes({ ok: true, skipped: true });

  await env.DB.prepare(
    `INSERT INTO abandoned_checkouts (phone, name, email, city, pincode, items_json, total_amount, status, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'open', datetime('now'))
     ON CONFLICT(phone) DO UPDATE SET
       name = CASE WHEN excluded.name != '' THEN excluded.name ELSE abandoned_checkouts.name END,
       email = CASE WHEN excluded.email != '' THEN excluded.email ELSE abandoned_checkouts.email END,
       city = CASE WHEN excluded.city != '' THEN excluded.city ELSE abandoned_checkouts.city END,
       pincode = CASE WHEN excluded.pincode != '' THEN excluded.pincode ELSE abandoned_checkouts.pincode END,
       items_json = excluded.items_json,
       total_amount = excluded.total_amount,
       status = 'open',
       updated_at = datetime('now')`
  ).bind(phone, name, email, city, pincode, JSON.stringify(items), totalAmount).run();

  return jsonRes({ ok: true });
}
