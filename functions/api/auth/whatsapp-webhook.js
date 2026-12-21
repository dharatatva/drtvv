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

        // Every inbound message opens a 24-hr FREE Meta Customer Service Window!
        const waUntil = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
        const codeMatch = bodyText.match(/\b(\d{4})\b/);

        if (codeMatch) {
          const code = codeMatch[1];
          const expectedHash = await sha256Hex(`${senderPhone}:whatsapp_reverse:${code}`);
          const otpRow = await env.DB.prepare(
            `SELECT * FROM customer_otps
             WHERE identifier = ? AND channel = 'whatsapp_reverse' AND otp_hash = ?
             ORDER BY created_at DESC LIMIT 1`
          ).bind(senderPhone, expectedHash).first();

          if (otpRow && new Date(otpRow.expires_at).getTime() >= Date.now()) {
            await env.DB.prepare(
              "UPDATE customer_otps SET verified_at = datetime('now') WHERE id = ?"
            ).bind(otpRow.id).run();

            const acc = await upsertCustomerAccount(env.DB, {
              phone: senderPhone,
              wa_window_until: waUntil,
            });
            const greetName = acc && acc.name ? ` ${acc.name.split(/\s+/)[0]} ji` : "";
            await sendWhatsAppReply(
              env,
              msg.from,
              `Namaste${greetName} 🙏\nWelcome to Dharatatva — Elements of Earth! Your login is verified.\n\nReturn to your browser to track orders, view saved addresses & enjoy 1-tap checkout.`
            );
            continue;
          }
        }

        // Update 24-hr window even for general support messages from known customers
        await env.DB.prepare(
          "UPDATE customer_accounts SET wa_window_until = ?, updated_at = datetime('now') WHERE phone = ?"
        ).bind(waUntil, senderPhone).run();
      }
    }
  }

  return jsonRes({ ok: true });
}
