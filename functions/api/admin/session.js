import { jsonResponse, verifyAdmin } from "../../_lib/auth.js";

export async function onRequestGet({ request, env }) {
  const check = await verifyAdmin(request, env);
  return jsonResponse({ ok: true, authenticated: check.ok });
}
