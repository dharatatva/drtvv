import {
  jsonRes, ensureAuthSchema, cleanEmail, cleanPhone, cleanStr, getSettingVal,
  upsertCustomerAccount, createCustomerSession, serializeAccount, getCustomerAddresses
} from "../../_lib/customer-auth.js";

export async function onRequestPost({ request, env }) {
  if (!env.DB) return jsonRes({ ok: false, error: "DB missing" }, 500);
  await ensureAuthSchema(env.DB);

  let b;
  try { b = await request.json(); } catch { return jsonRes({ ok: false, error: "Invalid JSON" }, 400); }

  const credential = cleanStr(b.credential, 4096);
  const hintPhone = cleanPhone(b.phone);
  if (!credential) return jsonRes({ ok: false, error: "Google token missing." }, 400);

  const allowedClientId = cleanStr(
    env.GOOGLE_CLIENT_ID || (await getSettingVal(env.DB, "google_client_id", "")),
    200
  );

  // Verify Google ID Token directly with Google's official tokeninfo endpoint
  const verifyRes = await fetch(
    `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`
  );
  if (!verifyRes.ok) {
    return jsonRes({ ok: false, error: "Google login verify nahi ho paya." }, 401);
  }
  const info = await verifyRes.json().catch(() => null);
  if (!info || !info.sub || !info.email) {
    return jsonRes({ ok: false, error: "Invalid Google token." }, 401);
  }
  if (String(info.email_verified) !== "true") {
    return jsonRes({ ok: false, error: "Google email verified nahi hai." }, 401);
  }
  if (allowedClientId && info.aud !== allowedClientId) {
    return jsonRes({ ok: false, error: "Google Client ID mismatch." }, 401);
  }

  const account = await upsertCustomerAccount(env.DB, {
    email: cleanEmail(info.email),
    phone: hintPhone || "",
    name: cleanStr(info.name, 80),
    google_sub: cleanStr(info.sub, 120),
    avatar_url: cleanStr(info.picture, 320),
  });
  const sess = await createCustomerSession(env.DB, account);
  const addresses = await getCustomerAddresses(env.DB, account);

  return jsonRes(
    { ok: true, account: serializeAccount(account), addresses },
    200,
    { "Set-Cookie": sess.cookie }
  );
}
