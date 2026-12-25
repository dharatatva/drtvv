import {
  jsonRes, ensureAuthSchema, cleanPhone, sendWhatsAppReply, randomHex, verifyMetaSignature
} from "../../_lib/customer-auth.js";
import { buildWhatsAppOtpMessage } from "../../_lib/email-templates.js";

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const mode = url.searchParams.get("hub.mode");
  const token = url.searchParams.get("hub.verify_token");
  const challenge = url.searchParams.get("hub.challenge");
  const expected = env.WHATSAPP_VERIFY_TOKEN || env.WA_VERIFY_TOKEN || "dharatatva_verify";
  if (mode === "subscribe" && token === expected) return new Response(challenge || "", { status: 200 });
  return new Response("Forbidden", { status: 403 });
}

export async function onRequestPost({ request, env }) {
  const rawBody = await request.text();
  if (env.WHATSAPP_APP_SECRET) {
    const sig = request.headers.get("X-Hub-Signature-256") || "";
    const validSig = await verifyMetaSignature(rawBody, sig, env.WHATSAPP_APP_SECRET);
    if (!validSig) return jsonRes({ ok: false, error: "Invalid signature" }, 401);
  }
  let body;
  try { body = JSON.parse(rawBody); } catch { return jsonRes({ ok: true }); }
  const entries = (body && body.entry) || [];
  if (!env.DB || !entries.length) return jsonRes({ ok: true });

  await ensureAuthSchema(env.DB);
  const siteUrl = (env.SITE_URL || new URL(request.url).origin || "https://drtvv.pages.dev").replace(/\/+$/, "");

  for (const entry of entries) {
    for (const change of (entry.changes || [])) {
      const val = change.value || {};
      const contacts = val.contacts || [];
      const messages = val.messages || [];

      for (const msg of messages) {
        const fromRaw = msg.from || "";
        const phone = cleanPhone(fromRaw);
        if (!phone) continue;

        const textBody = String((msg.text && msg.text.body) || "").trim();
        const profileName = (contacts[0] && contacts[0].profile && contacts[0].profile.name) || "";
        const winUntilIso = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

        let acc = await env.DB.prepare("SELECT * FROM customer_accounts WHERE phone = ? LIMIT 1").bind(phone).first();
        if (acc) {
          await env.DB.prepare(
            "UPDATE customer_accounts SET wa_window_until = ?, name = CASE WHEN COALESCE(name,'') = '' AND ? != '' THEN ? ELSE name END, updated_at = datetime('now') WHERE id = ?"
          ).bind(winUntilIso, profileName, profileName, acc.id).run();
        } else {
          const newId = "acc_" + randomHex(8);
          await env.DB.prepare(
            "INSERT INTO customer_accounts (id, phone, name, wa_window_until) VALUES (?, ?, ?, ?)"
          ).bind(newId, phone, profileName, winUntilIso).run();
          acc = { id: newId, phone, name: profileName };
        }

        const codeMatch = textBody.match(/(?:DT[-\s]*)?(\d{4})/i);
        if (codeMatch) {
          const otpRow = await env.DB.prepare(
            `SELECT * FROM customer_otps
             WHERE channel = 'whatsapp' AND verified_at = '' AND expires_at > datetime('now')
               AND (identifier = ? OR identifier LIKE ?)
             ORDER BY created_at DESC LIMIT 1`
          ).bind(phone, `%${phone}`).first();

          if (otpRow && otpRow.poll_token) {
            await env.DB.prepare("UPDATE customer_otps SET verified_at = datetime('now') WHERE id = ?").bind(otpRow.id).run();
            const loginUrl = `${siteUrl}/?wa_auth=${encodeURIComponent(otpRow.poll_token)}`;
            const replyText = buildWhatsAppOtpMessage({ name: (acc && acc.name) || profileName || "Patron", loginUrl });
            await sendWhatsAppReply(env, fromRaw || ("91" + phone), replyText);
          }
        }
      }
    }
  }
  return jsonRes({ ok: true });
}
