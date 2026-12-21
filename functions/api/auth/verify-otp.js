import {
  jsonRes, ensureAuthSchema, cleanEmail, cleanPhone, sha256Hex,
  upsertCustomerAccount, createCustomerSession, serializeAccount, getCustomerAddresses
} from "../../_lib/customer-auth.js";

export async function onRequestPost({ request, env }) {
  if (!env.DB) return jsonRes({ ok: false, error: "DB missing" }, 500);
  await ensureAuthSchema(env.DB);

  let b;
  try { b = await request.json(); } catch { return jsonRes({ ok: false, error: "Invalid JSON" }, 400); }

  const channel = b.channel === "whatsapp" ? "whatsapp_reverse" : "email";
  const otp = String(b.otp || "").replace(/\D/g, "").slice(0, 6);
  const phone = cleanPhone(b.phone || (channel === "whatsapp_reverse" ? b.identifier : ""));
  let email = cleanEmail(b.email || (channel === "email" ? b.identifier : ""));

  if (!email && channel === "email" && phone) {
    const accLookup = await env.DB.prepare("SELECT email FROM customer_accounts WHERE phone = ?").bind(phone).first();
    if (accLookup && accLookup.email) email = cleanEmail(accLookup.email);
  }

  const identifier = channel === "email" ? email : phone;
  if (!identifier || otp.length !== 4) {
    return jsonRes({ ok: false, error: "Valid 4-digit OTP daalein." }, 400);
  }

  const row = await env.DB.prepare(
    `SELECT * FROM customer_otps
     WHERE identifier = ? AND channel = ?
     ORDER BY created_at DESC LIMIT 1`
  ).bind(identifier, channel).first();

  if (!row) return jsonRes({ ok: false, error: "OTP expired ya nahi mila. Naya OTP bhejein." }, 400);
  if (Number(row.attempts) >= 5) {
    return jsonRes({ ok: false, error: "Zyada galat koshish. Naya OTP mangwayein." }, 429);
  }
  if (new Date(row.expires_at).getTime() < Date.now()) {
    return jsonRes({ ok: false, error: "OTP expire ho gaya hai. Dobara bhejein." }, 400);
  }

  const expectedHash = await sha256Hex(`${identifier}:${channel}:${otp}`);
  if (expectedHash !== row.otp_hash) {
    await env.DB.prepare("UPDATE customer_otps SET attempts = attempts + 1 WHERE id = ?").bind(row.id).run();
    return jsonRes({ ok: false, error: "Galat OTP code. Dobara check karein." }, 400);
  }

  // Consume OTP
  await env.DB.prepare("DELETE FROM customer_otps WHERE id = ?").bind(row.id).run();

  const account = await upsertCustomerAccount(env.DB, {
    phone: phone || "",
    email: email || "",
  });
  const sess = await createCustomerSession(env.DB, account);
  const addresses = await getCustomerAddresses(env.DB, account);

  return jsonRes(
    { ok: true, account: serializeAccount(account), addresses },
    200,
    { "Set-Cookie": sess.cookie }
  );
}
