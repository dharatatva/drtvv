import {
  jsonRes, ensureAuthSchema, cleanEmail, cleanPhone, cleanStr, getSettingVal,
  upsertCustomerAccount, createCustomerSession, serializeAccount, getCustomerAddresses
} from "../../_lib/customer-auth.js";

export async function onRequestPost({ request, env }) {
  if (!env.DB) return jsonRes({ ok: false, error: "DB missing" }, 500);
  await ensureAuthSchema(env.DB);

  let b;
  try { b = await request.json(); } catch { return jsonRes({ ok: false, error: "Invalid JSON" }, 400); }

  const accessToken = cleanStr(b.access_token, 4096);
  const credential = cleanStr(b.credential, 4096);
  const hintPhone = cleanPhone(b.phone);
  if (!accessToken && !credential) {
    return jsonRes({ ok: false, error: "Google token missing." }, 400);
  }

  const allowedClientId = cleanStr(
    env.GOOGLE_CLIENT_ID || (await getSettingVal(env.DB, "google_client_id", "")),
    200
  );

  let info = null;

  if (accessToken) {
    // Verify OAuth2 access_token audience & fetch verified Google profile
    const [tokRes, profRes] = await Promise.all([
      fetch(`https://www.googleapis.com/oauth2/v3/tokeninfo?access_token=${encodeURIComponent(accessToken)}`),
      fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
        headers: { Authorization: `Bearer ${accessToken}` },
      }),
    ]);
    if (!tokRes.ok || !profRes.ok) {
      return jsonRes({ ok: false, error: "Unable to verify Google Sign-In. Please try again." }, 401);
    }
    const tokInfo = await tokRes.json().catch(() => null);
    const profInfo = await profRes.json().catch(() => null);
    if (!tokInfo || !profInfo || !profInfo.sub || !profInfo.email) {
      return jsonRes({ ok: false, error: "Invalid Google account response." }, 401);
    }
    const tokenAud = tokInfo.aud || tokInfo.azp || "";
    if (allowedClientId && tokenAud && tokenAud !== allowedClientId) {
      return jsonRes({ ok: false, error: "Google Client ID mismatch." }, 401);
    }
    if (profInfo.email_verified === false || String(profInfo.email_verified) === "false") {
      return jsonRes({ ok: false, error: "Please use a verified Google email." }, 401);
    }
    info = {
      sub: profInfo.sub,
      email: profInfo.email,
      name: profInfo.name || profInfo.given_name || "",
      picture: profInfo.picture || "",
    };
  } else {
    // Legacy ID Token verification path
    const verifyRes = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`
    );
    if (!verifyRes.ok) {
      return jsonRes({ ok: false, error: "Unable to verify Google Sign-In." }, 401);
    }
    const idInfo = await verifyRes.json().catch(() => null);
    if (!idInfo || !idInfo.sub || !idInfo.email) {
      return jsonRes({ ok: false, error: "Invalid Google token." }, 401);
    }
    if (String(idInfo.email_verified) !== "true") {
      return jsonRes({ ok: false, error: "Please use a verified Google email." }, 401);
    }
    if (allowedClientId && idInfo.aud !== allowedClientId) {
      return jsonRes({ ok: false, error: "Google Client ID mismatch." }, 401);
    }
    info = {
      sub: idInfo.sub,
      email: idInfo.email,
      name: idInfo.name || "",
      picture: idInfo.picture || "",
    };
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
