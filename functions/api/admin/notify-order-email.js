import { requireAdmin } from "../../_lib/auth.js";
import {
  jsonRes, ensureAuthSchema, cleanPhone, cleanEmail, cleanStr,
  sendTransactionalEmail
} from "../../_lib/customer-auth.js";
import { buildOrderLifecycleEmail } from "../../_lib/email-templates.js";

/**
 * Admin Order Status Email Dispatcher
 * Triggered automatically when Admin updates an order to:
 *   confirmed | packed | dispatched | delivered
 */
export async function onRequestPost({ request, env }) {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  if (!env.DB) return jsonRes({ ok: false, error: "DB missing" }, 500);
  await ensureAuthSchema(env.DB);

  let b;
  try { b = await request.json(); } catch { return jsonRes({ ok: false, error: "Invalid JSON" }, 400); }

  const orderId = cleanStr(b.order_id, 48);
  const stage = cleanStr(b.stage, 24).toLowerCase();
  if (!orderId || !["confirmed", "packed", "dispatched", "delivered"].includes(stage)) {
    return jsonRes({ ok: true, sent: false, reason: "unsupported_stage" });
  }

  const ord = await env.DB.prepare("SELECT * FROM orders WHERE id = ?").bind(orderId).first();
  if (!ord) return jsonRes({ ok: false, error: "Order not found" }, 404);

  // Resolve customer email from order OR linked customer_accounts by phone!
  let toEmail = cleanEmail(ord.customer_email);
  if (!toEmail) {
    const ph = cleanPhone(ord.customer_phone);
    if (ph) {
      const acc = await env.DB.prepare("SELECT email FROM customer_accounts WHERE phone = ?").bind(ph).first();
      if (acc && acc.email) toEmail = cleanEmail(acc.email);
    }
  }
  if (!toEmail) {
    return jsonRes({ ok: true, sent: false, reason: "no_customer_email" });
  }

  let items = [];
  try {
    const itRes = await env.DB.prepare("SELECT * FROM order_items WHERE order_id = ?").bind(orderId).all();
    items = itRes.results || [];
  } catch {}

  const siteOrigin = new URL(request.url).origin;
  const tpl = buildOrderLifecycleEmail(
    stage,
    {
      id: ord.id,
      customer_name: ord.customer_name || "Patron",
      total_amount: ord.total_amount,
      payment_mode: ord.payment_mode || "UPI",
      courier_name: cleanStr(b.courier_name, 80) || ord.courier_name || "",
      awb_number: cleanStr(b.awb_number, 80) || ord.awb_number || "",
      address_line: ord.address_line || "",
      city: ord.city || "",
      pincode: ord.pincode || "",
      items,
    },
    siteOrigin
  );

  try {
    const resMail = await sendTransactionalEmail(env, {
      to: toEmail,
      subject: tpl.subject,
      html: tpl.html,
      text: tpl.text,
    });
    return jsonRes({ ok: true, sent: Boolean(resMail && resMail.sent), to: toEmail, stage });
  } catch (err) {
    return jsonRes({ ok: false, error: err.message || "Email send failed" }, 500);
  }
}
