import {
  jsonRes, ensureAuthSchema, cleanPhone, cleanEmail, cleanStr,
  getAuthenticatedAccount, upsertCustomerAccount, createCustomerSession,
  upsertCustomerAddress, serializeAccount, getCustomerAddresses,
  sendTransactionalEmail
} from "../../_lib/customer-auth.js";
import { buildOrderLifecycleEmail } from "../../_lib/email-templates.js";

/**
 * Post-Order Zero-Friction Account, Saved Address & Order Confirmed Luxury Email
 * - Verifies order_id + phone against the genuine D1 `orders` table (cannot be spoofed!)
 * - Auto-creates customer account + saves address + starts 30-day session
 * - Sends luxury "Order Confirmed" HTML email if customer email is available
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
    "SELECT * FROM orders WHERE id = ?"
  ).bind(orderId).first();

  if (!ord || cleanPhone(ord.customer_phone) !== phone) {
    return jsonRes({ ok: false, error: "Order verification failed." }, 403);
  }

  const inputEmail = cleanEmail(b.email || ord.customer_email);
  const existingAcc = await getAuthenticatedAccount(request, env);
  const account = existingAcc
    ? await upsertCustomerAccount(env.DB, {
        phone: existingAcc.phone || phone,
        email: existingAcc.email || inputEmail,
        name: existingAcc.name || cleanStr(b.name || ord.customer_name, 80),
      })
    : await upsertCustomerAccount(env.DB, {
        phone,
        email: inputEmail,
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

  // Non-blocking luxury Order Confirmed email (if email exists on order or linked account!)
  let emailSent = false;
  const targetEmail = cleanEmail(inputEmail || (account && account.email));
  if (targetEmail) {
    try {
      const itRes = await env.DB.prepare("SELECT * FROM order_items WHERE order_id = ?").bind(orderId).all();
      const siteOrigin = new URL(request.url).origin;
      const tpl = buildOrderLifecycleEmail(
        "confirmed",
        {
          id: ord.id,
          customer_name: ord.customer_name || b.name || (account && account.name) || "Patron",
          total_amount: ord.total_amount,
          payment_mode: ord.payment_mode || "UPI",
          address_line: ord.address_line || b.address_line || "",
          city: ord.city || b.city || "",
          pincode: ord.pincode || b.pincode || "",
          items: itRes.results || [],
        },
        siteOrigin
      );
      const resMail = await sendTransactionalEmail(env, {
        to: targetEmail,
        subject: tpl.subject,
        html: tpl.html,
        text: tpl.text,
      });
      emailSent = Boolean(resMail && resMail.sent);
    } catch {}
  }

  const addresses = await getCustomerAddresses(env.DB, account);
  const headers = {};
  if (!existingAcc) {
    const sess = await createCustomerSession(env.DB, account);
    headers["Set-Cookie"] = sess.cookie;
  }

  return jsonRes(
    { ok: true, email_sent: emailSent, account: serializeAccount(account), addresses },
    200,
    headers
  );
}
