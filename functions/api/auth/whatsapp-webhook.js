import {
  jsonRes, ensureOpsSchema, cleanPhone, sha256Hex, sendWhatsAppReply, randomHex, verifyMetaSignature,
  logOrderWaEvent, hasOrderWaEventSent, getStoreWaSettings,
  sendOrderInvoiceViaWhatsApp, buildWhatsAppOrderDetailsFollowup
} from "../../_lib/customer-auth.js";
import { buildWhatsAppOtpMessage } from "../../_lib/email-templates.js";

function sleepMs(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isNotExpired(expiresAtRaw) {
  if (!expiresAtRaw) return false;
  const s = String(expiresAtRaw).trim();
  const iso = s.includes("T") ? s : s.replace(" ", "T") + "Z";
  const ts = Date.parse(iso);
  return Number.isFinite(ts) && ts > Date.now();
}

async function otpRowMatchesCode(row, code4) {
  if (!row || !code4) return false;
  const stored = String(row.otp_hash || "").trim().toLowerCase();
  if (!stored) return false;
  const idClean = cleanPhone(row.identifier || "") || String(row.identifier || "").trim();
  const candidates = [
    code4,
    `DHT-${code4}`,
    `DT-${code4}`,
    `${idClean}:${code4}`,
    `${row.identifier || ""}:${code4}`,
    `${idClean}:DHT-${code4}`,
    `${row.identifier || ""}:DHT-${code4}`,
    `whatsapp_reverse:${idClean}:${code4}`,
    `whatsapp:${idClean}:${code4}`,
  ];
  for (const c of candidates) {
    if (stored === c.toLowerCase()) return true;
    const h = await sha256Hex(c);
    if (stored === h) return true;
  }
  return false;
}

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const mode = url.searchParams.get("hub.mode");
  const token = url.searchParams.get("hub.verify_token");
  const challenge = url.searchParams.get("hub.challenge");
  const expected = env.WHATSAPP_VERIFY_TOKEN || env.WA_VERIFY_TOKEN || "dharatatva_verify";
  if (mode === "subscribe" && token === expected) return new Response(challenge || "", { status: 200 });
  return new Response("Forbidden", { status: 403 });
}

export async function onRequestPost(context) {
  const { request, env, waitUntil } = context;
  const rawBody = await request.text();
  if (env.WHATSAPP_APP_SECRET) {
    const sig = request.headers.get("X-Hub-Signature-256") || "";
    const validSig = await verifyMetaSignature(rawBody, sig, env.WHATSAPP_APP_SECRET);
    if (!validSig) return jsonRes({ ok: false, error: "Invalid signature" }, 401);
  }
  let body;
  try { body = JSON.parse(rawBody); } catch { return jsonRes({ ok: true }); }
  const entries = (body && body.entry) || [];
  if (!env.DB || !entries.length) return jsonRes({ ok: true });

  await ensureOpsSchema(env.DB);
  const siteUrl = (env.SITE_URL || new URL(request.url).origin || "https://drtvv.pages.dev").replace(/\/+$/, "");
  const storeCfg = await getStoreWaSettings(env.DB);

  for (const entry of entries) {
    for (const change of (entry.changes || [])) {
      const val = change.value || {};
      const contacts = val.contacts || [];
      const messages = val.messages || [];

      for (const msg of messages) {
        const fromRaw = msg.from || "";
        const phone = cleanPhone(fromRaw);
        if (!phone) continue;

        const textBody = String((msg.text && msg.text.body) || "").trim();
        const profileName = (contacts[0] && contacts[0].profile && contacts[0].profile.name) || "";
        const winUntilIso = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

        // 1. Open or refresh 24-hour free Meta service window
        let acc = await env.DB.prepare("SELECT * FROM customer_accounts WHERE phone = ? LIMIT 1").bind(phone).first();
        if (acc) {
          await env.DB.prepare(
            "UPDATE customer_accounts SET wa_window_until = ?, name = CASE WHEN COALESCE(name,'') = '' AND ? != '' THEN ? ELSE name END, updated_at = datetime('now') WHERE id = ?"
          ).bind(winUntilIso, profileName, profileName, acc.id).run();
        } else {
          const newId = "acc_" + randomHex(8);
          await env.DB.prepare(
            "INSERT INTO customer_accounts (id, phone, name, wa_window_until) VALUES (?, ?, ?, ?)"
          ).bind(newId, phone, profileName, winUntilIso).run();
          acc = { id: newId, phone, name: profileName };
        }

        // 2. Check Order Reference (explicit DT-YYMMDD-XXXX)
        const orderMatch = textBody.match(/\b(DT-\d{6}-[A-Z0-9]{4,8})\b/i);

        // 3. Handle WhatsApp Reverse OTP Login FIRST (supports both channel='whatsapp_reverse' & 'whatsapp', ISO expires_at & Dual-SIM code match!)
        if (!orderMatch) {
          const explicitKeyMatch = textBody.match(/(?:DHT|DT)[-\s]*(\d{4})\b/i);
          const plain4Match = !explicitKeyMatch ? textBody.match(/\b(\d{4})\b/) : null;
          const code4 = (explicitKeyMatch && explicitKeyMatch[1]) || (plain4Match && plain4Match[1]) || "";

          if (code4) {
            const pendingRes = await env.DB.prepare(
              `SELECT * FROM customer_otps
               WHERE channel IN ('whatsapp_reverse', 'whatsapp')
                 AND COALESCE(verified_at, '') = ''
                 AND datetime(expires_at) > datetime('now')
               ORDER BY created_at DESC LIMIT 15`
            ).all().catch(() => ({ results: [] }));

            const liveRows = (pendingRes.results || []).filter((r) => isNotExpired(r.expires_at));
            let matchedOtp = null;

            // Priority A: Exact phone match + code hash match
            for (const row of liveRows) {
              if (cleanPhone(row.identifier) === phone && (await otpRowMatchesCode(row, code4))) {
                matchedOtp = row;
                break;
              }
            }
            // Priority B: Exact phone match (most recent active WhatsApp OTP for this phone)
            if (!matchedOtp) {
              matchedOtp = liveRows.find((row) => cleanPhone(row.identifier) === phone) || null;
            }
            // Priority C: Dual-SIM fallback — code matches a fresh pending OTP initiated from another SIM on the same device
            if (!matchedOtp && explicitKeyMatch) {
              for (const row of liveRows) {
                if (await otpRowMatchesCode(row, code4)) {
                  matchedOtp = row;
                  break;
                }
              }
            }

            if (matchedOtp && matchedOtp.poll_token) {
              await env.DB.prepare(
                "UPDATE customer_otps SET verified_at = datetime('now') WHERE id = ?"
              ).bind(matchedOtp.id).run();

              // Also refresh 24h WA window on the browser-entered phone if Dual-SIM was used
              const idPhone = cleanPhone(matchedOtp.identifier);
              if (idPhone && idPhone !== phone) {
                await env.DB.prepare(
                  "UPDATE customer_accounts SET wa_window_until = ?, updated_at = datetime('now') WHERE phone = ?"
                ).bind(winUntilIso, idPhone).run().catch(() => {});
              }

              const loginUrl = `${siteUrl}/?wa_auth=${encodeURIComponent(matchedOtp.poll_token)}`;
              const replyText = buildWhatsAppOtpMessage({
                name: (acc && acc.name) || profileName || "Patron",
                loginUrl,
              });
              const sentOk = await sendWhatsAppReply(env, fromRaw || ("91" + phone), replyText);
              console.log("[WA-OTP-VERIFIED]", { phone, idPhone, channel: matchedOtp.channel, replySent: sentOk });
              continue;
            } else {
              console.log("[WA-OTP-NO-MATCH]", { phone, code4, pendingCount: liveRows.length });
            }
          }
        }

        // 4. V107 Auto-Invoice + Timed Order Details Flow (Duplicate-Safe!)
        let targetOrder = null;
        if (orderMatch) {
          const reqOrdId = orderMatch[1].toUpperCase();
          targetOrder = await env.DB.prepare(
            "SELECT * FROM orders WHERE UPPER(id) = ? LIMIT 1"
          ).bind(reqOrdId).first();
        } else {
          targetOrder = await env.DB.prepare(
            `SELECT * FROM orders
             WHERE (customer_phone = ? OR customer_phone LIKE ?)
               AND LOWER(COALESCE(order_status, 'pending')) != 'cancelled'
               AND created_at >= datetime('now', '-7 days')
             ORDER BY created_at DESC LIMIT 1`
          ).bind(phone, `%${phone}`).first();
        }

        if (targetOrder) {
          const alreadyLoggedSession = await hasOrderWaEventSent(env.DB, targetOrder.id, "session_opened");
          if (!alreadyLoggedSession) {
            await logOrderWaEvent(env.DB, {
              orderId: targetOrder.id,
              phone,
              eventType: "session_opened",
              status: "sent",
              detail: orderMatch ? "via order CTA" : "via inbound msg",
            });
          }

          const alreadySentInv = await hasOrderWaEventSent(env.DB, targetOrder.id, "invoice_pdf");
          const alreadySentDet = await hasOrderWaEventSent(env.DB, targetOrder.id, "order_details");

          if (!alreadySentInv || !alreadySentDet) {
            const itRes = await env.DB.prepare(
              "SELECT * FROM order_items WHERE order_id = ?"
            ).bind(targetOrder.id).all().catch(() => ({ results: [] }));
            const ordItems = itRes.results || [];
            const toAddr = fromRaw || ("91" + phone);

            // Message 1 (Instant): Real PDF Invoice (with clean text fallback)
            if (!alreadySentInv) {
              const invRes = await sendOrderInvoiceViaWhatsApp({
                env,
                db: env.DB,
                order: targetOrder,
                items: ordItems,
                toPhoneRaw: toAddr,
                settings: storeCfg,
              });
              console.log("[WA-AUTO-INV]", { orderId: targetOrder.id, sent: invRes.sent, mode: invRes.mode, err: invRes.error });
            }

            // Message 2 (Timed Follow-Up, default 18s): Detailed Order Summary + Delivery ETA + Next Steps
            if (!alreadySentDet) {
              const delaySec = Math.max(5, Math.min(25, Number(storeCfg.wa_auto_detail_delay_sec) || 18));
              const ordSnap = { ...targetOrder };
              const itemsSnap = ordItems.slice();

              const sendDelayedDetails = async () => {
                try {
                  await sleepMs(delaySec * 1000);
                  const sentCheck = await hasOrderWaEventSent(env.DB, ordSnap.id, "order_details");
                  if (sentCheck) return;
                  const detailMsg = buildWhatsAppOrderDetailsFollowup(ordSnap, itemsSnap, siteUrl);
                  const ok = Boolean(await sendWhatsAppReply(env, toAddr, detailMsg));
                  await logOrderWaEvent(env.DB, {
                    orderId: ordSnap.id,
                    phone,
                    eventType: "order_details",
                    status: ok ? "sent" : "failed",
                    detail: `${delaySec}s auto-detail`,
                  });
                } catch {}
              };

              if (typeof waitUntil === "function") {
                waitUntil(sendDelayedDetails());
              } else {
                await sendDelayedDetails();
              }
            }
          }
        }
      }
    }
  }
  return jsonRes({ ok: true });
}
