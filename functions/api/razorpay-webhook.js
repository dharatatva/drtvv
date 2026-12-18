import { jsonResponse, hmacHex, timingSafeEqual } from "../_lib/auth.js";

export async function onRequestPost({ request, env }) {
  if (!env.RAZORPAY_WEBHOOK_SECRET) {
    return jsonResponse({ ok: false, error: "Webhook secret not configured" }, 500);
  }

  const signature = request.headers.get("X-Razorpay-Signature") || "";
  const rawBody = await request.text();
  const expected = await hmacHex(env.RAZORPAY_WEBHOOK_SECRET, rawBody);

  if (!timingSafeEqual(signature, expected)) {
    return jsonResponse({ ok: false, error: "Invalid webhook signature" }, 401);
  }

  let event;
  try {
    event = JSON.parse(rawBody);
  } catch {
    return jsonResponse({ ok: false, error: "Malformed payload" }, 400);
  }

  const eventType = event.event || "";
  const payment = event.payload?.payment?.entity;

  if ((eventType === "payment.captured" || eventType === "order.paid") && payment?.order_id) {
    await env.DB.prepare(
      `UPDATE orders
       SET payment_status = 'paid',
           razorpay_payment_id = ?,
           order_status = CASE WHEN order_status = 'pending' THEN 'confirmed' ELSE order_status END,
           updated_at = datetime('now')
       WHERE razorpay_order_id = ?`
    ).bind(payment.id || "", payment.order_id).run();
  } else if (eventType === "payment.failed" && payment?.order_id) {
    await env.DB.prepare(
      `UPDATE orders SET payment_status = 'failed', updated_at = datetime('now') WHERE razorpay_order_id = ?`
    ).bind(payment.order_id).run();
  }

  return jsonResponse({ ok: true });
}
