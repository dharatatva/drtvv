import {
  jsonRes, ensureAuthSchema, parseCookieToken, sha256Hex, clearSessionCookie
} from "../../_lib/customer-auth.js";

export async function onRequestPost({ request, env }) {
  if (env.DB) {
    await ensureAuthSchema(env.DB);
    const token = parseCookieToken(request);
    if (token) {
      const h = await sha256Hex(token);
      await env.DB.prepare("DELETE FROM customer_sessions WHERE token_hash = ?").bind(h).run();
    }
  }
  return jsonRes({ ok: true }, 200, { "Set-Cookie": clearSessionCookie() });
}
