import {
  jsonRes, ensureAuthSchema, cleanEmail, cleanPhone,
  generateOtp4, randomHex, sha256Hex, sendEmailOtp
} from "../../_lib/customer-auth.js";

export async function onRequestPost({ request, env }) {
  if (!env.DB) return jsonRes({ ok: false, error: "DB missing" }, 500);
  await ensureAuthSchema(env.DB);

  let b;
  try { b = await request.json(); } catch { return jsonRes({ ok: false, error: "Invalid JSON" }, 400); }

  let email = cleanEmail(b.email);
  const phone = cleanPhone(b.phone);

  // Allow checkout inline unlock via phone -> send OTP to account's saved email if user didn't type email
  if (!email && phone) {
    const acc = await env.DB.prepare("SELECT email FROM customer_accounts WHERE phone = ?").bind(phone).first();
    if (acc && acc.email) email = cleanEmail(acc.email);
  }
  if (!email) {
    return jsonRes({ ok: false, error: "Valid email address daalein." }, 400);
  }

  // Rate limit: 45 seconds cooldown per email
  const recent = await env.DB.prepare(
    "SELECT created_at FROM customer_otps WHERE identifier = ? AND channel = 'email' ORDER BY created_at DESC LIMIT 1"
  ).bind(email).first();
  if (recent && recent.created_at) {
    const agoMs = Date.now() - new Date(String(recent.created_at).replace(" ", "T") + "Z").getTime();
    if (agoMs >= 0 && agoMs < 40000) {
      const waitSec = Math.ceil((40000 - agoMs) / 1000);
      return jsonRes({ ok: false, error: `Please wait ${waitSec}s before resending OTP.` }, 429);
    }
  }

  const otp = generateOtp4();
  const otpHash = await sha256Hex(`${email}:email:${otp}`);
  const expIso = new Date(Date.now() + 5 * 60 * 1000).toISOString();
  const id = "otp_" + randomHex(8);

  await env.DB.prepare(
    `INSERT INTO customer_otps (id, identifier, channel, otp_hash, expires_at)
     VALUES (?, ?, 'email', ?, ?)`
  ).bind(id, email, otpHash, expIso).run();

  try {
    const mailRes = await sendEmailOtp(env, email, otp);
    if (!mailRes.sent) {
      // Helpful setup notice when BREVO_API_KEY / RESEND_API_KEY not yet set in Cloudflare env
      const allowDemo = String(env.AUTH_DEMO_OTP || "") === "1";
      return jsonRes({
        ok: true,
        sent: false,
        provider_missing: true,
        demo_otp: allowDemo ? otp : undefined,
        message: allowDemo
          ? `Test OTP: ${otp} (Email provider key not set yet)`
          : "Email API key (BREVO_API_KEY ya RESEND_API_KEY) Cloudflare settings mein add karein.",
      });
    }
    return jsonRes({ ok: true, sent: true, email });
  } catch (err) {
    return jsonRes({ ok: false, error: err.message || "Email bhejne mein error aaya." }, 500);
  }
}
