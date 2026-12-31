import * as AdminAuth from "../../_lib/auth.js";
import {
  jsonRes, ensureOpsSchema, cleanStr, cleanPhone, randomHex,
  isWhatsAppWindowActive, findActiveWhatsAppWindow,
  dispatchOrderStageNotifications, sendOrderInvoiceViaWhatsApp, getStoreWaSettings
} from "../../_lib/customer-auth.js";

async function checkAdminGate(request, env) {
  if (typeof AdminAuth.requireAdmin === "function") {
    const r = await AdminAuth.requireAdmin(request, env);
    if (r instanceof Response) return { ok: false, response: r };
    if (r === false) return { ok: false, response: jsonRes({ ok: false, error: "Unauthorized" }, 401) };
    return { ok: true };
  }
  for (const fn of ["verifyAdminSession", "isAdminAuthenticated", "isAuthenticated", "checkAdmin"]) {
    if (typeof AdminAuth[fn] === "function") {
      const ok = await AdminAuth[fn](request, env);
      if (ok instanceof Response) return { ok: false, response: ok };
      if (!ok) return { ok: false, response: jsonRes({ ok: false, error: "Unauthorized" }, 401) };
      return { ok: true };
    }
  }
  return { ok: false, response: jsonRes({ ok: false, error: "Admin auth module misconfigured" }, 401) };
}

function nowIso() { return new Date().toISOString().replace("T", " ").slice(0, 19); }
function addDaysIso(days) {
  const d = Math.max(1, Math.min(30, Number(days) || 4));
  return new Date(Date.now() + d * 86400 * 1000).toISOString().slice(0, 10);
}
async function getDefaultTransitDays(db) {
  try {
    const row = await db.prepare("SELECT value FROM settings WHERE key = 'default_transit_days' LIMIT 1").first();
    const n = row && Number(row.value);
    if (Number.isFinite(n) && n >= 1 && n <= 20) return Math.round(n);
  } catch {}
  return 4;
}

export async function onRequestGet({ request, env }) {
  if (!env.DB) return jsonRes({ ok: false, error: "DB missing" }, 500);
  const gate = await checkAdminGate(request, env);
  if (!gate.ok) return gate.response;
  await ensureOpsSchema(env.DB);

  const url = new URL(request.url);
  const statusFilter = String(url.searchParams.get("status") || "all").toLowerCase();
  const ordsRes = (statusFilter && statusFilter !== "all")
    ? await env.DB.prepare("SELECT * FROM orders WHERE LOWER(order_status) = ? ORDER BY created_at DESC LIMIT 200").bind(statusFilter).all()
    : await env.DB.prepare("SELECT * FROM orders ORDER BY created_at DESC LIMIT 250").all();
  const ords = ordsRes.results || [];
  if (!ords.length) return jsonRes({ ok: true, orders: [] });

  const ids = ords.map((o) => o.id);
  const phs = ids.map(() => "?").join(",");

  const itemsByOrd = {};
  try {
    const itRes = await env.DB.prepare(
      `SELECT oi.*, p.batch_no AS product_batch, p.hsn_code, p.gst_rate, p.details_json AS product_details
       FROM order_items oi LEFT JOIN products p ON p.id = oi.product_id WHERE oi.order_id IN (${phs})`
    ).bind(...ids).all();
    for (const it of itRes.results || []) {
      if (!itemsByOrd[it.order_id]) itemsByOrd[it.order_id] = [];
      itemsByOrd[it.order_id].push(it);
    }
  } catch {
    const fb = await env.DB.prepare(`SELECT * FROM order_items WHERE order_id IN (${phs})`).bind(...ids).all().catch(() => ({ results: [] }));
    for (const it of fb.results || []) {
      if (!itemsByOrd[it.order_id]) itemsByOrd[it.order_id] = [];
      itemsByOrd[it.order_id].push(it);
    }
  }

  const waMap = {};
  const waEverMap = {};
  try {
    const accRes = await env.DB.prepare("SELECT phone, wa_window_until FROM customer_accounts WHERE wa_window_until != ''").all();
    for (const a of accRes.results || []) {
      const cph = cleanPhone(a.phone);
      if (!cph) continue;
      waEverMap[cph] = a.wa_window_until;
      if (isWhatsAppWindowActive(a.wa_window_until)) waMap[cph] = a.wa_window_until;
    }
  } catch {}

  const waLogsByOrd = {};
  try {
    const lgRes = await env.DB.prepare(
      `SELECT id, order_id, event_type, status, detail, created_at FROM order_wa_logs WHERE order_id IN (${phs}) ORDER BY created_at ASC`
    ).bind(...ids).all();
    for (const lg of lgRes.results || []) {
      if (!waLogsByOrd[lg.order_id]) waLogsByOrd[lg.order_id] = [];
      waLogsByOrd[lg.order_id].push(lg);
    }
  } catch {}

  const claimByOrd = {};
  try {
    const clRes = await env.DB.prepare(`SELECT * FROM order_claims WHERE order_id IN (${phs}) ORDER BY created_at DESC`).bind(...ids).all();
    for (const c of clRes.results || []) {
      if (!claimByOrd[c.order_id]) claimByOrd[c.order_id] = c;
    }
  } catch {}

  const enriched = ords.map((o) => {
    const cph = cleanPhone(o.customer_phone);
    return {
      ...o,
      order_status: String(o.order_status || "pending").toLowerCase(),
      wa_window_active: Boolean(cph && waMap[cph]),
      wa_window_until: (cph && (waMap[cph] || waEverMap[cph])) || "",
      wa_window_ever: Boolean(cph && waEverMap[cph]),
      wa_logs: waLogsByOrd[o.id] || [],
      claim: claimByOrd[o.id] || null,
      items: itemsByOrd[o.id] || [],
    };
  });
  return jsonRes({ ok: true, orders: enriched });
}

export async function onRequestPatch({ request, env }) {
  if (!env.DB) return jsonRes({ ok: false, error: "DB missing" }, 500);
  const gate = await checkAdminGate(request, env);
  if (!gate.ok) return gate.response;
  await ensureOpsSchema(env.DB);

  let b;
  try { b = await request.json(); } catch { return jsonRes({ ok: false, error: "Invalid JSON" }, 400); }
  const oid = cleanStr(b.id || b.order_id, 60);
  if (!oid) return jsonRes({ ok: false, error: "Order ID missing" }, 400);

  const cur = await env.DB.prepare("SELECT * FROM orders WHERE id = ? LIMIT 1").bind(oid).first();
  if (!cur) return jsonRes({ ok: false, error: "Order not found" }, 404);

  const allowed = new Set(["pending", "confirmed", "packed", "dispatched", "out_for_delivery", "delivered", "cancelled"]);
  const nextStatus = b.order_status ? String(b.order_status).toLowerCase().trim() : String(cur.order_status || "pending").toLowerCase();
  if (!allowed.has(nextStatus)) return jsonRes({ ok: false, error: "Invalid status" }, 400);

  const courierName = b.courier_name !== undefined ? cleanStr(b.courier_name, 60) : (cur.courier_name || "");
  const awbNumber = b.awb_number !== undefined ? cleanStr(b.awb_number, 80) : (cur.awb_number || "");
  const ndrFlag = b.ndr_flag !== undefined ? (b.ndr_flag ? 1 : 0) : (Number(cur.ndr_flag) || 0);
  const ndrNote = b.ndr_note !== undefined ? cleanStr(b.ndr_note, 180) : (cur.ndr_note || "");
  const now = nowIso();

  let confirmedAt = cur.confirmed_at || "";
  let packedAt = cur.packed_at || "";
  let dispatchedAt = cur.dispatched_at || "";
  let ofdAt = cur.ofd_at || "";
  let deliveredAt = cur.delivered_at || "";
  let expectedDeliveryAt = b.expected_delivery_at !== undefined ? cleanStr(b.expected_delivery_at, 20) : (cur.expected_delivery_at || "");

  const isUndo = Boolean(b.undo);
  if (!isUndo) {
    if (nextStatus === "confirmed" && !confirmedAt) confirmedAt = now;
    if (nextStatus === "packed" && !packedAt) packedAt = now;
    if (nextStatus === "dispatched") {
      if (!dispatchedAt) dispatchedAt = now;
      if (!expectedDeliveryAt) expectedDeliveryAt = addDaysIso(b.transit_days || (await getDefaultTransitDays(env.DB)));
    }
    if (nextStatus === "out_for_delivery" && !ofdAt) ofdAt = now;
    if (nextStatus === "delivered" && !deliveredAt) deliveredAt = now;
  }

  if (nextStatus === "cancelled" && String(cur.order_status).toLowerCase() !== "cancelled") {
    try {
      const itRes = await env.DB.prepare("SELECT product_id, qty FROM order_items WHERE order_id = ?").bind(oid).all();
      for (const it of itRes.results || []) {
        await env.DB.prepare("UPDATE products SET stock_qty = stock_qty + ? WHERE id = ?").bind(Number(it.qty) || 1, it.product_id).run().catch(() => {});
      }
    } catch {}
  }

  await env.DB.prepare(
    `UPDATE orders
     SET order_status = ?, courier_name = ?, awb_number = ?,
         confirmed_at = ?, packed_at = ?, dispatched_at = ?, ofd_at = ?, delivered_at = ?,
         expected_delivery_at = ?, ndr_flag = ?, ndr_note = ?, updated_at = datetime('now')
     WHERE id = ?`
  ).bind(nextStatus, courierName, awbNumber, confirmedAt, packedAt, dispatchedAt, ofdAt, deliveredAt, expectedDeliveryAt, ndrFlag, ndrNote, oid).run();

  const updated = await env.DB.prepare("SELECT * FROM orders WHERE id = ? LIMIT 1").bind(oid).first();
  let notify = null;
  const stageChanged = nextStatus !== String(cur.order_status || "").toLowerCase();
  if (stageChanged && !isUndo && b.auto_notify !== false && ["confirmed", "packed", "dispatched", "out_for_delivery", "delivered"].includes(nextStatus)) {
    const itRes = await env.DB.prepare("SELECT * FROM order_items WHERE order_id = ?").bind(oid).all().catch(() => ({ results: [] }));
    notify = await dispatchOrderStageNotifications({
      env, db: env.DB, order: updated, items: itRes.results || [], stage: nextStatus,
      courierName, awbNumber, siteUrl: env.SITE_URL || new URL(request.url).origin,
    });
  }
  return jsonRes({ ok: true, order: updated, notify });
}

export async function onRequestPost({ request, env }) {
  if (!env.DB) return jsonRes({ ok: false, error: "DB missing" }, 500);
  const gate = await checkAdminGate(request, env);
  if (!gate.ok) return gate.response;
  await ensureOpsSchema(env.DB);

  let b;
  try { b = await request.json(); } catch { return jsonRes({ ok: false, error: "Invalid JSON" }, 400); }
  const action = String(b.action || "").toLowerCase();
  const origin = env.SITE_URL || new URL(request.url).origin;
  const now = nowIso();

  if (action === "bulk_pack") {
    const orderIds = Array.isArray(b.order_ids) ? b.order_ids.map((x) => cleanStr(x, 60)).filter(Boolean) : [];
    if (!orderIds.length) return jsonRes({ ok: false, error: "Select at least one order" }, 400);

    let updatedCount = 0, waSentCount = 0, emailSentCount = 0;
    for (const oid of orderIds) {
      const ord = await env.DB.prepare("SELECT * FROM orders WHERE id = ? LIMIT 1").bind(oid).first();
      if (!ord || String(ord.order_status).toLowerCase() !== "confirmed") continue;
      await env.DB.prepare(
        `UPDATE orders SET order_status = 'packed', packed_at = COALESCE(NULLIF(packed_at,''), ?), batch_printed_at = ?, updated_at = datetime('now') WHERE id = ?`
      ).bind(now, now, oid).run();
      updatedCount += 1;

      const fresh = await env.DB.prepare("SELECT * FROM orders WHERE id = ? LIMIT 1").bind(oid).first();
      const itRes = await env.DB.prepare("SELECT * FROM order_items WHERE order_id = ?").bind(oid).all().catch(() => ({ results: [] }));
      const n = await dispatchOrderStageNotifications({ env, db: env.DB, order: fresh, items: itRes.results || [], stage: "packed", siteUrl: origin });
      if (n.wa_sent) waSentCount += 1;
      if (n.email_sent) emailSentCount += 1;
    }
    return jsonRes({ ok: true, updated: updatedCount, wa_sent: waSentCount, email_sent: emailSentCount });
  }

  if (action === "bulk_handover") {
    const courierName = cleanStr(b.courier_name, 60);
    const pickupPerson = cleanStr(b.pickup_person, 80);
    const transitDays = Math.max(1, Math.min(20, Number(b.transit_days) || (await getDefaultTransitDays(env.DB))));
    const expDate = addDaysIso(transitDays);
    const entries = Array.isArray(b.orders) ? b.orders : [];
    if (!courierName) return jsonRes({ ok: false, error: "Select a courier partner first" }, 400);
    if (!entries.length) return jsonRes({ ok: false, error: "Select at least one packed parcel" }, 400);

    const manifestId = "MNF-" + new Date().toISOString().slice(2, 10).replace(/-/g, "") + "-" + randomHex(2).toUpperCase();
    const shippedIds = [], awbList = [];
    let waSentCount = 0, emailSentCount = 0;

    for (const ent of entries) {
      const oid = cleanStr(ent.id || ent, 60);
      if (!oid) continue;
      const ord = await env.DB.prepare("SELECT * FROM orders WHERE id = ? LIMIT 1").bind(oid).first();
      if (!ord || String(ord.order_status).toLowerCase() !== "packed") continue;

      const awb = cleanStr(ent.awb_number !== undefined ? ent.awb_number : ord.awb_number, 80);
      await env.DB.prepare(
        `UPDATE orders
         SET order_status = 'dispatched', courier_name = ?, awb_number = ?,
             dispatched_at = COALESCE(NULLIF(dispatched_at,''), ?),
             expected_delivery_at = ?, manifest_id = ?, updated_at = datetime('now')
         WHERE id = ?`
      ).bind(courierName, awb, now, expDate, manifestId, oid).run();

      shippedIds.push(oid);
      awbList.push({ order_id: oid, customer_name: ord.customer_name || "", awb: awb || "", city: ord.city || "" });

      const fresh = await env.DB.prepare("SELECT * FROM orders WHERE id = ? LIMIT 1").bind(oid).first();
      const itRes = await env.DB.prepare("SELECT * FROM order_items WHERE order_id = ?").bind(oid).all().catch(() => ({ results: [] }));
      const n = await dispatchOrderStageNotifications({
        env, db: env.DB, order: fresh, items: itRes.results || [], stage: "dispatched", courierName, awbNumber: awb, siteUrl: origin
      });
      if (n.wa_sent) waSentCount += 1;
      if (n.email_sent) emailSentCount += 1;
    }

    if (shippedIds.length) {
      await env.DB.prepare(
        `INSERT INTO courier_manifests (id, courier_name, pickup_person, order_ids_json, awb_list_json, parcel_count)
         VALUES (?, ?, ?, ?, ?, ?)`
      ).bind(manifestId, courierName, pickupPerson, JSON.stringify(shippedIds), JSON.stringify(awbList), shippedIds.length).run();
    }
    return jsonRes({ ok: true, manifest_id: manifestId, shipped_count: shippedIds.length, wa_sent: waSentCount, email_sent: emailSentCount });
  }

  if (action === "resend_wa_invoice") {
    const oid = cleanStr(b.order_id || b.id, 60);
    if (!oid) return jsonRes({ ok: false, error: "Order ID missing" }, 400);
    const ord = await env.DB.prepare("SELECT * FROM orders WHERE id = ? LIMIT 1").bind(oid).first();
    if (!ord) return jsonRes({ ok: false, error: "Order not found" }, 404);

    const win = await findActiveWhatsAppWindow(env.DB, ord.customer_phone);
    if (!win.active) {
      return jsonRes({
        ok: false,
        wa_window_active: false,
        error: "24h free WhatsApp session active nahi hai. Customer ke WhatsApp message ke baad free API send unlock hoga."
      }, 400);
    }

    const itRes = await env.DB.prepare("SELECT * FROM order_items WHERE order_id = ?").bind(oid).all().catch(() => ({ results: [] }));
    const cfg = await getStoreWaSettings(env.DB);
    const resInv = await sendOrderInvoiceViaWhatsApp({
      env, db: env.DB, order: ord, items: itRes.results || [], toPhoneRaw: "91" + win.phone, settings: cfg,
    });
    const lgRes = await env.DB.prepare(
      `SELECT id, order_id, event_type, status, detail, created_at FROM order_wa_logs WHERE order_id = ? ORDER BY created_at ASC`
    ).bind(oid).all().catch(() => ({ results: [] }));

    return jsonRes({
      ok: Boolean(resInv.sent),
      sent: Boolean(resInv.sent),
      mode: resInv.mode,
      error: resInv.sent ? "" : (resInv.error || "WhatsApp invoice send failed"),
      wa_logs: lgRes.results || [],
    }, resInv.sent ? 200 : 502);
  }

  return jsonRes({ ok: false, error: "Unsupported action" }, 400);
}
