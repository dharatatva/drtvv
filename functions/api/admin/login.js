import { jsonResponse, cleanText, timingSafeEqual, createSessionCookie } from "../../_lib/auth.js";

export async function onRequestPost({ request, env }) {
  if (!env.ADMIN_PASSWORD) {
    return jsonResponse({ ok: false, error: "Cloudflare Pages mein ADMIN_PASSWORD secret set nahi hai." }, 500);
  }
  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ ok: false, error: "Invalid request" }, 400);
  }

  const password = cleanText(body.password, 200);
  if (!timingSafeEqual(password, env.ADMIN_PASSWORD)) {
    return jsonResponse({ ok: false, error: "Galat password. Dobara try karein." }, 401);
  }

  const cookie = await createSessionCookie(env, request);
  return jsonResponse({ ok: true }, 200, { "Set-Cookie": cookie });
}
