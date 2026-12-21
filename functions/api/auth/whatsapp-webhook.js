import {
  jsonRes, ensureAuthSchema, cleanPhone, sha256Hex,
  upsertCustomerAccount, sendWhatsAppReply
} from "../../_lib/customer-auth.js";

/**
 * Meta WhatsApp Cloud API Webhook (₹0 Reverse Verification + 24-Hr Free Customer Service Window)
 * Configure in Meta Developer Dashboard:
 *   Callback URL: https://drtvv.pages.dev/api/auth/whatsapp-webhook
 *   Verify Token: env.WHATSAPP_VERIFY_TOKEN
 *   Subscribed Field: messages
 */
export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const mode = url.searchParams.get("hub.mode");
  const token = url.searchParams.get("hub.verify_token");
  const challenge = url.searchParams.get("hub.challenge");

  if (mode === "subscribe" && env.WHATSAPP_VERIFY_TOKEN && token === env.WHATSAPP_VERIFY_TOKEN) {
    return new Response(challenge || "", { status: 200 });
  }
  return new Response("Forbidden", { status: 403 });
}

export async function onRequestPost({ request, env }) {
  if (!env.DB) return jsonRes({ ok: false }, 500);
  await ensureAuthSchema(env.DB);

  let payload;
  try { payload = await request.json(); } catch { return jsonRes({ ok: true }); }

  const entries = Array.isArray(payload && payload.entry) ? payload.entry : [];
  for (const entry of entries) {
    const changes = Array.isArray(entry.changes) ? entry.changes : [];
    for (const ch of changes) {
      const msgs = Array.isArray(ch && ch.value && ch.value.messages) ? ch.value.messages : [];
      for (const msg of msgs) {
        const senderPhone = cleanPhone(msg.from);
        const bodyText = String((msg.text && msg.text.body) || "");
        if (!senderPhone || !bodyText) continue;

        // Every inbound customer message opens a 24-hr FREE Meta Customer Service Window!
        const waUntil = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
        const keyMatch = bodyText.match(/DHT[-\s]?(\d{4})/i) || bodyText.match(/\b(\d{4})\b/);

        if (keyMatch) {
          const code = keyMatch[1];
          const keyHash = await sha256Hex(`whatsapp_reverse:${code}`);
          const legacyHash = await sha256Hex(`${senderPhone}:whatsapp_reverse:${code}`);

          const otpRow = await env.DB.prepare(
            `SELECT * FROM customer_otps
             WHERE channel = 'whatsapp_reverse'
               AND (otp_hash = ? OR (identifier = ? AND otp_hash = ?))
               AND COALESCE(verified_at, '') = ''
             ORDER BY created_at DESC LIMIT 1`
          ).bind(keyHash, senderPhone, legacyHash).first();

          if (otpRow && new Date(otpRow.expires_at).getTime() >= Date.now()) {
            await env.DB.prepare(
              "UPDATE customer_otps SET identifier = ?, verified_at = datetime('now') WHERE id = ?"
            ).bind(senderPhone, otpRow.id).run();

            const acc = await upsertCustomerAccount(env.DB, {
              phone: senderPhone,
              wa_window_until: waUntil,
            });
            const firstName = acc && acc.name ? `, ${acc.name.split(/\s+/)[0]}` : "";
            await sendWhatsAppReply(
              env,
              msg.from,
              `*DHARATATVA · Elements of Earth*\n\n` +
              `Namasté${firstName}.\n\n` +
              `Your private sanctuary session has been verified. Return to your browser to track live orders, manage saved addresses, and reorder your rituals effortlessly.\n\n` +
              `— Dharatatva Apothecary`
            );
            continue;
          }
        }

        // Refresh 24-hr free window for any general customer reply
        await env.DB.prepare(
          "UPDATE customer_accounts SET wa_window_until = ?, updated_at = datetime('now') WHERE phone = ?"
        ).bind(waUntil, senderPhone).run();
      }
    }
  }

  return jsonRes({ ok: true });
}
