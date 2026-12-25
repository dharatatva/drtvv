import {
  jsonRes, ensureOpsSchema, getAuthenticatedAccount, cleanStr, cleanPhone, randomHex
} from "../../_lib/customer-auth.js";

async function getClaimWindowHours(db) {
  try {
    const row = await db.prepare("SELECT value FROM settings WHERE key = 'claim_window_hours' LIMIT 1").first();
    const n = row && Number(row.value);
    if (Number.isFinite(n) && n >= 12 && n <= 720) return Math.round(n);
  } catch {}
  return 48;
}

export async function onRequestGet({ request, env }) {
  if (!env.DB) return jsonRes({ ok: false, error: "DB missing" }, 500);
  await ensureOpsSchema(env.DB);
  const acc = await getAuthenticatedAccount(request, env);
  if (!acc) return jsonRes({ ok: false, error: "Please sign in first." }, 401);

  const r = await env.DB.prepare("SELECT * FROM order_claims WHERE account_id = ? OR customer_phone = ? ORDER BY created_at DESC LIMIT 30")
    .bind(acc.id, acc.phone || "__none__").all();
  const claims = (r.results || []).map((c) => {
    let photos = [];
    try { photos = JSON.parse(c.photos_json || "[]"); } catch {}
    return { ...c, photos };
  });
  return jsonRes({ ok: true, claims });
}

export async function onRequestPost({ request, env }) {
  if (!env.DB) return jsonRes({ ok: false, error: "DB missing" }, 500);
  await ensureOpsSchema(env.DB);
  const acc = await getAuthenticatedAccount(request, env);
  if (!acc) return jsonRes({ ok: false, error: "Please sign in first." }, 401);

  let b;
  try { b = await request.json(); } catch { return jsonRes({ ok: false, error: "Invalid JSON" }, 400); }
  const orderId = cleanStr(b.order_id, 60);
  const reason = cleanStr(b.reason, 80);
  const note = cleanStr(b.note, 500);
  const rawPhotos = Array.isArray(b.photos) ? b.photos.slice(0, 2) : [];

  if (!orderId) return jsonRes({ ok: false, error: "Order ID is required." }, 400);
  if (!reason) return jsonRes({ ok: false, error: "Please select the issue reason." }, 400);

  const cleanPhotos = [];
  for (const p of rawPhotos) {
    const s = String(p || "").trim();
    if (!s) continue;
    if ((s.startsWith("data:image/jpeg;base64,") || s.startsWith("data:image/webp;base64,") || s.startsWith("https://") || s.startsWith("/api/media/")) && s.length <= 220000) {
      cleanPhotos.push(s);
    }
  }
  if (!cleanPhotos.length) return jsonRes({ ok: false, error: "Please attach at least 1 photo of the parcel or damaged item." }, 400);

  const order = await env.DB.prepare("SELECT * FROM orders WHERE id = ? LIMIT 1").bind(orderId).first();
  if (!order) return jsonRes({ ok: false, error: "Order not found." }, 404);

  const accPh = cleanPhone(acc.phone);
  const ordPh = cleanPhone(order.customer_phone);
  const emailMatch = acc.email && order.customer_email && acc.email.toLowerCase() === order.customer_email.toLowerCase();
  if (!(accPh && ordPh && accPh === ordPh) && !emailMatch) return jsonRes({ ok: false, error: "This order does not belong to your account." }, 403);
  if (String(order.order_status || "").toLowerCase() !== "delivered") return jsonRes({ ok: false, error: "Issue claims can only be raised after an order is delivered." }, 400);

  const winHrs = await getClaimWindowHours(env.DB);
  const delivRef = order.delivered_at || order.updated_at || order.created_at || "";
  if (delivRef) {
    const iso = delivRef.includes("T") ? delivRef : delivRef.replace(" ", "T") + "Z";
    const ts = Date.parse(iso);
    if (Number.isFinite(ts) && ((Date.now() - ts) / 3600000) > winHrs) {
      return jsonRes({ ok: false, error: `Transit damage claims must be submitted within ${winHrs} hours of delivery.` }, 400);
    }
  }

  const existing = await env.DB.prepare("SELECT id, status FROM order_claims WHERE order_id = ? AND status = 'open' LIMIT 1").bind(orderId).first();
  if (existing) return jsonRes({ ok: false, error: "Your issue claim for this order is already under review." }, 409);

  let batchNos = "";
  try {
    const itRes = await env.DB.prepare(
      `SELECT DISTINCT p.batch_no FROM order_items oi LEFT JOIN products p ON p.id = oi.product_id WHERE oi.order_id = ? AND COALESCE(p.batch_no, '') != ''`
    ).bind(orderId).all();
    batchNos = (itRes.results || []).map((x) => x.batch_no).filter(Boolean).join(", ");
  } catch {}

  const claimId = "CLM-" + randomHex(4).toUpperCase();
  await env.DB.prepare(
    `INSERT INTO order_claims (id, order_id, account_id, customer_name, customer_phone, customer_email, reason, note, photos_json, courier_name, batch_nos, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'open')`
  ).bind(claimId, orderId, acc.id, order.customer_name || acc.name || "Patron", ordPh || accPh || "", order.customer_email || acc.email || "", reason, note, JSON.stringify(cleanPhotos), order.courier_name || "", batchNos).run();

  return jsonRes({
    ok: true,
    claim: { id: claimId, order_id: orderId, reason, note, status: "open", resolution: "", courier_name: order.courier_name || "", batch_nos: batchNos },
    message: "Issue reported! Our apothecary team will review your photo and resolve shortly.",
  });
}
