import * as AdminAuth from "../../_lib/auth.js";
import {
  jsonRes, ensureOpsSchema, cleanStr, randomHex,
  findActiveWhatsAppWindow, sendWhatsAppReply, sendTransactionalEmail, cleanEmail
} from "../../_lib/customer-auth.js";
import { buildClaimResolutionWhatsApp } from "../../_lib/email-templates.js";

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

export async function onRequestGet({ request, env }) {
  if (!env.DB) return jsonRes({ ok: false, error: "DB missing" }, 500);
  const gate = await checkAdminGate(request, env);
  if (!gate.ok) return gate.response;
  await ensureOpsSchema(env.DB);

  const r = await env.DB.prepare("SELECT * FROM order_claims ORDER BY CASE WHEN status='open' THEN 0 ELSE 1 END, created_at DESC LIMIT 100").all();
  const claims = (r.results || []).map((c) => {
    let photos = [];
    try { photos = JSON.parse(c.photos_json || "[]"); } catch {}
    return { ...c, photos };
  });
  return jsonRes({ ok: true, claims });
}

export async function onRequestPatch({ request, env }) {
  if (!env.DB) return jsonRes({ ok: false, error: "DB missing" }, 500);
  const gate = await checkAdminGate(request, env);
  if (!gate.ok) return gate.response;
  await ensureOpsSchema(env.DB);

  let b;
  try { b = await request.json(); } catch { return jsonRes({ ok: false, error: "Invalid JSON" }, 400); }
  const claimId = cleanStr(b.id, 60);
  const resolution = String(b.resolution || "").toLowerCase().trim();
  const refundRef = cleanStr(b.refund_ref, 100);
  const adminNote = cleanStr(b.admin_note, 300);
  if (!claimId || !["replacement", "refund", "closed"].includes(resolution)) return jsonRes({ ok: false, error: "Invalid claim resolution" }, 400);

  const claim = await env.DB.prepare("SELECT * FROM order_claims WHERE id = ? LIMIT 1").bind(claimId).first();
  if (!claim) return jsonRes({ ok: false, error: "Claim not found" }, 404);

  let replacementOrderId = claim.replacement_order_id || "";
  if (resolution === "replacement" && !replacementOrderId) {
    const orig = await env.DB.prepare("SELECT * FROM orders WHERE id = ? LIMIT 1").bind(claim.order_id).first();
    if (orig) {
      const now = new Date().toISOString().replace("T", " ").slice(0, 19);
      replacementOrderId = "DT-REP-" + randomHex(3).toUpperCase();
      await env.DB.prepare(
        `INSERT INTO orders
         (id, customer_name, customer_phone, customer_email, address_line, city, state, pincode,
          payment_mode, payment_status, subtotal, discount, shipping_fee, total_amount,
          order_status, confirmed_at, is_replacement, parent_order_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'PREPAID', 'replacement', 0, 0, 0, 0, 'confirmed', ?, 1, ?)`
      ).bind(
        replacementOrderId, orig.customer_name || claim.customer_name || "Patron", orig.customer_phone || claim.customer_phone || "",
        orig.customer_email || claim.customer_email || "", orig.address_line || "", orig.city || "", orig.state || "", orig.pincode || "",
        now, orig.id
      ).run();

      const origItems = await env.DB.prepare("SELECT * FROM order_items WHERE order_id = ?").bind(orig.id).all().catch(() => ({ results: [] }));
      for (const it of origItems.results || []) {
        await env.DB.prepare(
          `INSERT INTO order_items (order_id, product_id, product_name, variant_label, unit_price, qty, line_total)
           VALUES (?, ?, ?, ?, 0, ?, 0)`
        ).bind(replacementOrderId, it.product_id, it.product_name, it.variant_label || "", Number(it.qty) || 1).run().catch(() => {});
      }
    }
  }

  const nextStatus = resolution === "closed" ? "closed" : "resolved";
  await env.DB.prepare(
    `UPDATE order_claims SET status = ?, resolution = ?, refund_ref = ?, replacement_order_id = ?, admin_note = ?, updated_at = datetime('now') WHERE id = ?`
  ).bind(nextStatus, resolution, refundRef, replacementOrderId, adminNote, claimId).run();

  let waSent = false;
  try {
    const win = await findActiveWhatsAppWindow(env.DB, claim.customer_phone);
    if (win.active && win.phone) {
      const msg = buildClaimResolutionWhatsApp({ orderId: claim.order_id, customerName: claim.customer_name, resolution, replacementOrderId, refundRef, note: adminNote });
      waSent = Boolean(await sendWhatsAppReply(env, "91" + win.phone, msg));
    }
  } catch {}

  const toEmail = cleanEmail(claim.customer_email || "");
  if (toEmail) {
    const subj = resolution === "replacement"
      ? `🌿 Free Replacement Confirmed (#${replacementOrderId}) — Dharatatva`
      : resolution === "refund" ? `💚 Refund Processed for Order #${claim.order_id} — Dharatatva` : `🌿 Care Update for Order #${claim.order_id} — Dharatatva`;
    const bodyText = buildClaimResolutionWhatsApp({ orderId: claim.order_id, customerName: claim.customer_name, resolution, replacementOrderId, refundRef, note: adminNote }).replace(/[*_`]/g, "");
    await sendTransactionalEmail(env, { to: toEmail, subject: subj, html: `<div style="font-family:sans-serif;padding:20px;line-height:1.6;color:#1d271f;white-space:pre-line;">${bodyText}</div>`, text: bodyText }).catch(() => {});
  }
  return jsonRes({ ok: true, status: nextStatus, resolution, replacement_order_id: replacementOrderId, wa_sent: waSent });
}
