/**
 * Dharatatva — Shared Cloudflare Pages Functions Utilities
 * Zero external dependencies: uses Web Crypto API for HMAC-SHA256 session tokens & Razorpay webhook verification.
 */

const COOKIE_NAME = "dt_admin_session";
const SESSION_TTL_SEC = 60 * 60 * 24 * 7; // 7 days

export function jsonResponse(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...extraHeaders,
    },
  });
}

export function cleanText(val, maxLen = 500) {
  if (val === null || val === undefined) return "";
  return String(val).trim().slice(0, maxLen);
}

export function cleanInt(val, fallback = 0, min = 0, max = 10000000) {
  const n = Number.parseInt(val, 10);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

export function parseJsonSafe(raw, fallback) {
  if (!raw) return fallback;
  if (typeof raw !== "string") return raw;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function parseCookies(cookieHeader) {
  const out = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) out[k] = decodeURIComponent(v);
  }
  return out;
}

export function timingSafeEqual(a, b) {
  const enc = new TextEncoder();
  const ba = enc.encode(String(a || ""));
  const bb = enc.encode(String(b || ""));
  if (ba.length !== bb.length) return false;
  let diff = 0;
  for (let i = 0; i < ba.length; i++) {
    diff |= ba[i] ^ bb[i];
  }
  return diff === 0;
}

export async function hmacHex(secret, message) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(String(secret)),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(String(message)));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function createSessionCookie(env, request) {
  const secret = env.SESSION_SECRET || env.ADMIN_PASSWORD || "";
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SEC;
  const payload = `admin.${exp}`;
  const sig = await hmacHex(secret, payload);
  const token = `${payload}.${sig}`;
  const isHttps = new URL(request.url).protocol === "https:";
  const secureFlag = isHttps ? "; Secure" : "";
  return `${COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_TTL_SEC}${secureFlag}`;
}

export function clearSessionCookie(request) {
  const isHttps = new URL(request.url).protocol === "https:";
  const secureFlag = isHttps ? "; Secure" : "";
  return `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secureFlag}`;
}

export async function verifyAdmin(request, env) {
  if (!env.ADMIN_PASSWORD) {
    return { ok: false, status: 500, error: "ADMIN_PASSWORD secret is not configured in Cloudflare Pages." };
  }
  const cookies = parseCookies(request.headers.get("Cookie"));
  const token = cookies[COOKIE_NAME];
  if (!token) return { ok: false, status: 401, error: "Unauthorized" };

  const parts = token.split(".");
  if (parts.length !== 3 || parts[0] !== "admin") {
    return { ok: false, status: 401, error: "Invalid session" };
  }
  const exp = Number.parseInt(parts[1], 10);
  if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) {
    return { ok: false, status: 401, error: "Session expired" };
  }
  const secret = env.SESSION_SECRET || env.ADMIN_PASSWORD;
  const expectedSig = await hmacHex(secret, `${parts[0]}.${parts[1]}`);
  if (!timingSafeEqual(parts[2], expectedSig)) {
    return { ok: false, status: 401, error: "Invalid signature" };
  }
  return { ok: true };
}

export async function requireAdmin(request, env) {
  const check = await verifyAdmin(request, env);
  if (!check.ok) {
    return jsonResponse({ ok: false, error: check.error }, check.status);
  }
  return null;
}

export async function syncOrderToGoogleSheet(env, orderPayload) {
  if (!env.GOOGLE_SHEET_WEBHOOK_URL) return;
  try {
    await fetch(env.GOOGLE_SHEET_WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(orderPayload),
    });
  } catch {
    // Non-blocking backup; never fail customer checkout if Sheet is slow
  }
}
