import {
  jsonRes, ensureAuthSchema, cleanPhone, generateOtp4, randomHex,
  sha256Hex, getSettingVal
} from "../../_lib/customer-auth.js";

export async function onRequestPost({ request, env }) {
  if (!env.DB) return jsonRes({ ok: false, error: "DB missing" }, 500);
  await ensureAuthSchema(env.DB);

  let b;
  try { b = await request.json(); } catch { return jsonRes({ ok: false, error: "Invalid JSON" }, 400); }

  const phone = cleanPhone(b.phone);
  if (!phone) return jsonRes({ ok: false, error: "10-digit WhatsApp mobile number daalein." }, 400);

  const storeWaRaw =
    env.WHATSAPP_BUSINESS_PHONE ||
    (await getSettingVal(env.DB, "whatsapp_auth_number", "")) ||
    (await getSettingVal(env.DB, "whatsapp_phone", "919800000000"));
  const storeWa = String(storeWaRaw).replace(/\D/g, "") || "919800000000";

  const code = generateOtp4();
  const pollToken = randomHex(20);
  const otpHash = await sha256Hex(`${phone}:whatsapp_reverse:${code}`);
  const expIso = new Date(Date.now() + 5 * 60 * 1000).toISOString();
  const id = "wa_" + randomHex(8);

  await env.DB.prepare(
    `INSERT INTO customer_otps (id, identifier, channel, otp_hash, poll_token, expires_at)
     VALUES (?, ?, 'whatsapp_reverse', ?, ?, ?)`
  ).bind(id, phone, otpHash, pollToken, expIso).run();

  const msg = `Namaste Dharatatva 🙏\nPlease verify my login.\nCode: ${code}`;
  const waUrl = `https://wa.me/${storeWa}?text=${encodeURIComponent(msg)}`;
  const webhookReady = Boolean(env.WHATSAPP_VERIFY_TOKEN && env.WHATSAPP_ACCESS_TOKEN);

  return jsonRes({
    ok: true,
    phone,
    code,
    poll_token: pollToken,
    wa_url: waUrl,
    webhook_ready: webhookReady,
    expires_in: 300,
  });
}
