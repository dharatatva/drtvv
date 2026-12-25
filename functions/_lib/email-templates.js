/**
 * Dharatatva v80 — Locked Short-n-Sweet WhatsApp & Luxury Transactional Email Templates
 * - WhatsApp Login Verified (OTP)
 * - Order Stages: Confirmed · Packed · Shipped (Dispatched / Out for Delivery) · Delivered
 * - Damage/Leak Claim Resolution Templates
 * - Direct Third-Party Courier Tracking URL Builder
 */

function escHtml(v) {
  return String(v === null || v === undefined ? "" : v)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function fmtInr(n) {
  const num = Math.round(Number(n) || 0);
  return "₹" + num.toLocaleString("en-IN");
}

function firstNameOf(name) {
  const clean = String(name || "").trim();
  if (!clean) return "Patron";
  return clean.split(/\s+/)[0];
}

export function buildDirectTrackUrl(courierRaw, awbRaw) {
  const c = String(courierRaw || "").toLowerCase().trim();
  const awb = encodeURIComponent(String(awbRaw || "").trim());
  if (!awb) return "";
  if (c.includes("dtdc")) return `https://www.dtdc.in/tracking/tracking_results.asp?strCnno=${awb}`;
  if (c.includes("delhivery")) return `https://www.delhivery.com/track-v2/package/${awb}`;
  if (c.includes("bluedart") || c.includes("blue dart")) return `https://www.bluedart.com/tracking?trackFor=0&trackNo=${awb}`;
  if (c.includes("xpressbees") || c.includes("xpress")) return `https://www.xpressbees.com/shipment/tracking?awbNo=${awb}`;
  if (c.includes("shiprocket")) return `https://shiprocket.co/tracking/${awb}`;
  if (c.includes("india post") || c.includes("speed post") || c.includes("indiapost")) {
    return "https://www.indiapost.gov.in/_layouts/15/dop.portal.tracking/trackconsignment.aspx";
  }
  if (c.includes("ecom")) return `https://ecomexpress.in/tracking/?awb_field=${awb}`;
  if (c.includes("shadowfax")) return `https://tracker.shadowfax.in/#/track/${awb}`;
  if (c.includes("ekart")) return `https://ekartlogistics.com/shipmenttrack/${awb}`;
  if (c.includes("trackon")) return `https://trackon.in/data/singleShipment?id=${awb}`;
  return `https://t.17track.net/en#nums=${awb}`;
}

function wrapLuxuryEmail({ preheader = "", badge = "", title = "", bodyHtml = "", ctaLabel = "", ctaUrl = "", secondaryLabel = "", secondaryUrl = "", siteUrl = "https://drtvv.pages.dev" }) {
  const ctaBlock = ctaLabel && ctaUrl
    ? `<div style="margin:24px 0 8px;text-align:center;">
         <a href="${escHtml(ctaUrl)}" style="display:inline-block;padding:12px 24px;border-radius:999px;background:#195A36;color:#FFFDF8;text-decoration:none;font-weight:700;font-size:13px;letter-spacing:0.4px;">${escHtml(ctaLabel)}</a>
         ${secondaryLabel && secondaryUrl ? `&nbsp;&nbsp;<a href="${escHtml(secondaryUrl)}" style="display:inline-block;padding:11px 20px;border-radius:999px;background:#F3ECE0;color:#195A36;border:1px solid #C8BFA8;text-decoration:none;font-weight:700;font-size:13px;">${escHtml(secondaryLabel)}</a>` : ""}
       </div>`
    : "";

  return `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#EFE8DB;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1D271F;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escHtml(preheader)}</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:24px 12px;background:#EFE8DB;">
    <tr><td align="center">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:540px;background:#FCF9F2;border:1px solid #DDD2BE;border-radius:20px;overflow:hidden;">
        <tr>
          <td style="padding:22px 24px 16px;text-align:center;border-bottom:1px dashed #D8CCB6;background:#F6F0E4;">
            <div style="font-family:Georgia,'Times New Roman',serif;font-size:19px;font-weight:700;letter-spacing:3px;color:#193424;">DHARATATVA</div>
            <div style="font-size:10px;letter-spacing:2.4px;color:#7B6342;margin-top:4px;text-transform:uppercase;">Elements of Earth · Pure Ayurveda</div>
            ${badge ? `<div style="display:inline-block;margin-top:12px;padding:4px 12px;border-radius:999px;background:#E5F0E8;color:#165432;font-size:11px;font-weight:700;letter-spacing:0.4px;">${escHtml(badge)}</div>` : ""}
          </td>
        </tr>
        <tr>
          <td style="padding:24px 24px 20px;font-size:14px;line-height:1.62;color:#27332A;">
            ${title ? `<h2 style="margin:0 0 14px;font-family:Georgia,'Times New Roman',serif;font-size:20px;font-weight:700;color:#16241A;">${escHtml(title)}</h2>` : ""}
            ${bodyHtml}
            ${ctaBlock}
          </td>
        </tr>
        <tr>
          <td style="padding:16px 24px 20px;text-align:center;border-top:1px dashed #DDD2BE;background:#F6F0E4;font-size:11.5px;color:#665B4A;line-height:1.5;">
            <strong style="color:#1E3626;">Team Dharatatva 🌿</strong> · Indore Apothecary<br/>
            <a href="${escHtml(siteUrl)}" style="color:#195A36;text-decoration:none;font-weight:600;">Visit Sanctuary</a> &nbsp;·&nbsp; Mon–Sat · 9:30 AM – 6:30 PM
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

export function buildAuthOtpEmail({ otpCode = "", recipientName = "", siteUrl = "https://drtvv.pages.dev" }) {
  const nm = firstNameOf(recipientName);
  const subject = `✨ ${otpCode} — Your Dharatatva Sanctuary Login Code`;
  const bodyHtml = `
    <p style="margin:0 0 12px;"><strong>Namasté, ${escHtml(nm)} ji,</strong></p>
    <p style="margin:0 0 16px;"><em>Welcome back to your pure Ayurvedic sanctuary.</em> Use this one-time code to sign in safely:</p>
    <div style="margin:18px 0;padding:16px;border-radius:14px;background:#F3ECE0;border:1px dashed #BFA984;text-align:center;">
      <div style="font-size:10px;letter-spacing:2px;color:#7A5E3A;text-transform:uppercase;margin-bottom:6px;">VERIFICATION CODE</div>
      <div style="font-family:Georgia,serif;font-size:32px;font-weight:700;letter-spacing:10px;color:#164C2E;">${escHtml(otpCode)}</div>
      <div style="font-size:11px;color:#6E6250;margin-top:6px;">Valid for 10 minutes · Do not share</div>
    </div>
    <p style="margin:12px 0 0;font-size:12.5px;color:#5D5549;">If you didn't request this login, you can safely ignore this email.</p>
  `;
  return {
    subject,
    html: wrapLuxuryEmail({ preheader: `Your Dharatatva login code is ${otpCode}`, badge: "✨ SANCTUARY SIGN IN", bodyHtml, siteUrl }),
    text: `Namasté, ${nm} ji!\n\nYour Dharatatva login verification code is: ${otpCode}\nValid for 10 minutes.\n\n— Team Dharatatva`,
  };
}

export function buildWhatsAppOtpMessage({ name = "", loginUrl = "" }) {
  const nm = firstNameOf(name);
  return [
    `🙏 *Namasté, ${nm} ji!*`,
    "",
    `✨ *Login Verified* — _welcome back to your pure Ayurvedic sanctuary._`,
    "",
    `👉 *Return to Dharatatva:*`,
    loginUrl || "https://drtvv.pages.dev/",
    "",
    `_With warmth,_`,
    `*Dharatatva* 🌿 _Elements of Earth_`,
  ].join("\n");
}

export function buildWhatsAppOrderStageMessage({ stage, order, items = [], courierName = "", awbNumber = "" }) {
  const st = String(stage || "").toLowerCase();
  const nm = firstNameOf(order && order.customer_name);
  const oid = (order && order.id) || "";
  const total = fmtInr(order && order.total_amount);
  const payLbl = String((order && order.payment_mode) || "UPI").toUpperCase() === "COD" ? "COD" : "UPI Paid";
  const courier = courierName || (order && order.courier_name) || "Courier Partner";
  const awb = awbNumber || (order && order.awb_number) || "";
  const trackUrl = awb ? buildDirectTrackUrl(courier, awb) : "https://drtvv.pages.dev/#account";

  if (st === "confirmed") {
    const itemLines = (items.length ? items : []).map((it) => {
      const v = it.variant_label ? ` (${it.variant_label})` : "";
      return `• ${it.product_name}${v} ×${it.qty || 1}`;
    }).join("\n") || "• Your Dharatatva Ritual";

    return [
      `🌿 *Order Confirmed · #${oid}*`,
      "",
      `🙏 *Namasté, ${nm} ji!*`,
      `_Your pure, small-batch ritual is now reserved for you._`,
      "",
      `🛍️ *Your Selection:*`,
      itemLines,
      "",
      `💳 *Total:* *${total}* · _${payLbl}_`,
      `⏳ *Dispatch:* Freshly packed within *24–48 hrs*`,
      "",
      `_Thank you for choosing nature._`,
      `*Dharatatva* 🌿`,
    ].join("\n");
  }

  if (st === "packed") {
    return [
      `📦 *Freshly Packed · #${oid}*`,
      "",
      `🙏 *Namasté, ${nm} ji!*`,
      `Your formulations passed our purity check and are *safely sealed* for travel ✨`,
      "",
      `🚚 *Courier pickup is lined up* — _we'll share your live tracking link the moment it leaves our Indore apothecary._`,
      "",
      `*Dharatatva* 🌿`,
    ].join("\n");
  }

  if (st === "dispatched") {
    return [
      `🚚 *On Its Way · #${oid}*`,
      "",
      `🙏 *Namasté, ${nm} ji!*`,
      `_Your Dharatatva parcel has left our apothecary and is heading home to you._ 🌿`,
      "",
      `📦 *Courier:* ${courier}`,
      awb ? `🔖 *AWB:* \`${awb}\`` : `🔖 *Tracking:* Updating shortly`,
      `🔗 *Track Live:* ${trackUrl}`,
      "",
      `_Need any help with delivery? Just reply right here_ 💚`,
      `*Dharatatva* 🌿`,
    ].join("\n");
  }

  if (st === "out_for_delivery") {
    return [
      `🛵 *Out for Delivery Today · #${oid}*`,
      "",
      `🙏 *Namasté, ${nm} ji!*`,
      `_Your Dharatatva parcel is arriving at your doorstep today._ 🌿`,
      "",
      `📦 *Courier:* ${courier}`,
      awb ? `🔖 *AWB:* \`${awb}\`` : "",
      `🔗 *Track Live:* ${trackUrl}`,
      "",
      `_Please keep your phone reachable for the delivery partner_ 💚`,
      `*Dharatatva* 🌿`,
    ].filter(Boolean).join("\n");
  }

  if (st === "delivered") {
    return [
      `🪔 *Delivered · #${oid}*`,
      "",
      `🙏 *Namasté, ${nm} ji!*`,
      `_Your parcel has arrived — may it bring calm & purity to your daily ritual._ 🌿`,
      "",
      `✨ *Prana Points* from this order are now active in your Profile.`,
      `💧 *Freshness Tip:* _Store away from direct moisture & sunlight._`,
      "",
      `_Need usage tips or support? Just reply here anytime_ 💚`,
      `*Dharatatva* 🌿 _Elements of Earth_`,
    ].join("\n");
  }

  return "";
}

export function buildOrderStageEmail({ stage, order, items = [], courierName = "", awbNumber = "", siteUrl = "https://drtvv.pages.dev", whatsappPhone = "" }) {
  const st = String(stage || "").toLowerCase();
  const nm = firstNameOf(order && order.customer_name);
  const oid = (order && order.id) || "";
  const total = fmtInr(order && order.total_amount);
  const shipFee = Number(order && order.shipping_fee) || 0;
  const discount = Number(order && order.discount) || 0;
  const payMode = String((order && order.payment_mode) || "UPI").toUpperCase();
  const addr = [order && order.address_line, order && order.city, order && order.state, order && order.pincode].filter(Boolean).join(", ");
  const courier = courierName || (order && order.courier_name) || "Courier Partner";
  const awb = awbNumber || (order && order.awb_number) || "";
  const trackUrl = awb ? buildDirectTrackUrl(courier, awb) : `${siteUrl}/#account`;
  const waHelpUrl = whatsappPhone ? `https://wa.me/${String(whatsappPhone).replace(/\D/g, "")}?text=${encodeURIComponent(`Namasté Dharatatva, regarding Order #${oid}`)}` : `${siteUrl}/#account`;

  const itemsTable = (items || []).map((it) => {
    const v = it.variant_label ? ` (${escHtml(it.variant_label)})` : "";
    const lineAmt = fmtInr(it.line_total || ((Number(it.unit_price) || 0) * (Number(it.qty) || 1)));
    return `<tr>
      <td style="padding:7px 0;border-bottom:1px solid #EFE7D9;font-size:13px;color:#223026;">• ${escHtml(it.product_name)}${v} ×${escHtml(it.qty || 1)}</td>
      <td align="right" style="padding:7px 0;border-bottom:1px solid #EFE7D9;font-size:13px;font-weight:700;color:#163E26;white-space:nowrap;">${escHtml(lineAmt)}</td>
    </tr>`;
  }).join("");

  if (st === "confirmed") {
    const subject = `🌿 Order Confirmed · #${oid} — Your Ritual Begins`;
    const bodyHtml = `
      <p style="margin:0 0 12px;"><strong>Namasté, ${escHtml(nm)} ji,</strong></p>
      <p style="margin:0 0 16px;"><em>Thank you for choosing 100% pure, preservative-free care.</em> Your order <strong>#${escHtml(oid)}</strong> is confirmed and reserved from our fresh batch.</p>
      <div style="background:#F7F2E7;border:1px solid #E2D7C3;border-radius:14px;padding:14px 16px;margin:14px 0;">
        <div style="font-size:11px;font-weight:700;letter-spacing:1.2px;color:#6E5739;text-transform:uppercase;margin-bottom:8px;">Order Summary</div>
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
          ${itemsTable}
          ${discount > 0 ? `<tr><td style="padding:6px 0;font-size:12.5px;color:#166B3B;">Savings</td><td align="right" style="padding:6px 0;font-size:12.5px;font-weight:700;color:#166B3B;">-${escHtml(fmtInr(discount))}</td></tr>` : ""}
          <tr><td style="padding:6px 0;font-size:12.5px;color:#5A5347;">Shipping</td><td align="right" style="padding:6px 0;font-size:12.5px;font-weight:700;color:#223026;">${shipFee > 0 ? escHtml(fmtInr(shipFee)) : "FREE"}</td></tr>
          <tr><td style="padding:9px 0 2px;border-top:1px dashed #CFC2AA;font-size:13.5px;font-weight:700;color:#16241A;">Total (${escHtml(payMode)})</td><td align="right" style="padding:9px 0 2px;border-top:1px dashed #CFC2AA;font-size:16px;font-weight:700;color:#164C2E;">${escHtml(total)}</td></tr>
        </table>
      </div>
      ${addr ? `<p style="margin:10px 0 6px;font-size:13px;">📍 <strong>Delivering to:</strong> ${escHtml(addr)}</p>` : ""}
      <p style="margin:6px 0 0;font-size:13px;">⏳ <strong>Next step:</strong> Freshly packed &amp; dispatched within <strong>24–48 working hours</strong>.</p>
    `;
    return {
      subject,
      html: wrapLuxuryEmail({ preheader: `Order #${oid} confirmed — ${total}`, badge: "🌿 ORDER CONFIRMED", bodyHtml, siteUrl }),
      text: `Namasté, ${nm} ji!\nYour Dharatatva order #${oid} (${total} · ${payMode}) is confirmed and reserved. Freshly packed within 24–48 hrs.\n\n— Team Dharatatva`,
    };
  }

  if (st === "packed") {
    const subject = `📦 Freshly Packed · Order #${oid} is Ready to Travel`;
    const bodyHtml = `
      <p style="margin:0 0 12px;"><strong>Namasté, ${escHtml(nm)} ji,</strong></p>
      <p style="margin:0 0 14px;">Your order <strong>#${escHtml(oid)}</strong> has been quality-checked, safely sealed, and is now awaiting courier pickup at our Indore apothecary.</p>
      <div style="background:#F7F2E7;border:1px solid #E2D7C3;border-radius:14px;padding:13px 16px;margin:14px 0;font-size:13px;">
        <div>✨ <strong>Items:</strong> ${escHtml(items.length || 1)} botanical formulation(s)</div>
        ${(order && (order.city || order.pincode)) ? `<div style="margin-top:6px;">📍 <strong>Destination:</strong> ${escHtml([order.city, order.pincode].filter(Boolean).join(" – "))}</div>` : ""}
      </div>
      <p style="margin:10px 0 0;font-size:13px;"><em>Your live tracking link will arrive in your inbox as soon as it dispatches.</em></p>
    `;
    return {
      subject,
      html: wrapLuxuryEmail({ preheader: `Order #${oid} is freshly packed and ready for pickup`, badge: "📦 FRESHLY PACKED", bodyHtml, siteUrl }),
      text: `Namasté, ${nm} ji!\nOrder #${oid} is freshly packed and awaiting courier pickup at our Indore apothecary.\n\n— Team Dharatatva`,
    };
  }

  if (st === "dispatched" || st === "out_for_delivery") {
    const isOfd = st === "out_for_delivery";
    const subject = isOfd ? `🛵 Out for Delivery Today · Order #${oid}` : `🚚 On Its Way · Track Order #${oid}`;
    const bodyHtml = `
      <p style="margin:0 0 12px;"><strong>Namasté, ${escHtml(nm)} ji,</strong></p>
      <p style="margin:0 0 14px;"><em>${isOfd ? "Your Dharatatva parcel is arriving at your doorstep today." : "Nature is on its way to your doorstep."}</em> Your parcel for <strong>#${escHtml(oid)}</strong> is ${isOfd ? "out for delivery" : "dispatched and in transit"}.</p>
      <div style="background:#F7F2E7;border:1px solid #E2D7C3;border-radius:14px;padding:14px 16px;margin:14px 0;font-size:13px;line-height:1.7;">
        <div>🚚 <strong>Courier Partner:</strong> ${escHtml(courier)}</div>
        <div>🔖 <strong>Tracking / AWB:</strong> <code style="background:#ECE3D2;padding:2px 7px;border-radius:6px;font-weight:700;color:#143B25;">${escHtml(awb || "Updating")}</code></div>
        <div>🗓️ <strong>Estimated Arrival:</strong> ${isOfd ? "Today" : "3–5 working days"}</div>
      </div>
    `;
    return {
      subject,
      html: wrapLuxuryEmail({
        preheader: `${courier} · AWB ${awb || oid}`,
        badge: isOfd ? "🛵 OUT FOR DELIVERY" : "🚚 ON ITS WAY",
        bodyHtml,
        ctaLabel: "Track Parcel Live →",
        ctaUrl: trackUrl,
        siteUrl,
      }),
      text: `Namasté, ${nm} ji!\nOrder #${oid} is ${isOfd ? "out for delivery today" : "on its way"} via ${courier} (AWB: ${awb || "Pending"}).\nTrack live: ${trackUrl}\n\n— Team Dharatatva`,
    };
  }

  if (st === "delivered") {
    const subject = `🪔 Delivered · Welcome Nature Home (#${oid})`;
    const bodyHtml = `
      <p style="margin:0 0 12px;"><strong>Namasté, ${escHtml(nm)} ji,</strong></p>
      <p style="margin:0 0 14px;">Your order <strong>#${escHtml(oid)}</strong> has been delivered. <em>Take a quiet moment today to begin your pure, preservative-free ritual.</em> 🌿</p>
      <div style="background:#F7F2E7;border:1px solid #E2D7C3;border-radius:14px;padding:14px 16px;margin:14px 0;font-size:13px;line-height:1.65;">
        <div>✨ <strong>Prana Points Added:</strong> View your updated balance anytime in your Dharatatva Profile.</div>
        <div style="margin-top:6px;">💧 <strong>Care Note:</strong> <em>Because our blends carry zero synthetic preservatives, keep lids tightly closed in a cool, dry place.</em></div>
      </div>
    `;
    return {
      subject,
      html: wrapLuxuryEmail({
        preheader: `Order #${oid} delivered — begin your pure ritual`,
        badge: "🪔 DELIVERED",
        bodyHtml,
        ctaLabel: "Share Your Experience ★",
        ctaUrl: `${siteUrl}/#account`,
        secondaryLabel: "WhatsApp Care Desk 💚",
        secondaryUrl: waHelpUrl,
        siteUrl,
      }),
      text: `Namasté, ${nm} ji!\nYour order #${oid} has been delivered. Prana Points are now active in your Profile.\n\n— Team Dharatatva`,
    };
  }

  return null;
}

export function buildClaimResolutionWhatsApp({ orderId, customerName, resolution, replacementOrderId = "", refundRef = "", note = "" }) {
  const nm = firstNameOf(customerName);
  if (resolution === "replacement") {
    return [
      `🌿 *Free Replacement Confirmed · #${orderId}*`,
      "",
      `🙏 *Namasté, ${nm} ji!*`,
      `_We're truly sorry for the transit issue._ A fresh *₹0 replacement parcel* (*#${replacementOrderId}*) has been created and prioritized for immediate packing ✨`,
      "",
      `*Dharatatva* 🌿`,
    ].join("\n");
  }
  if (resolution === "refund") {
    return [
      `💚 *Refund Processed · #${orderId}*`,
      "",
      `🙏 *Namasté, ${nm} ji!*`,
      `_Your issue has been resolved with a refund._`,
      refundRef ? `🔖 *Reference:* \`${refundRef}\`` : "",
      note ? `📝 ${note}` : "",
      "",
      `*Dharatatva* 🌿`,
    ].filter(Boolean).join("\n");
  }
  return [
    `🌿 *Care Update · #${orderId}*`,
    "",
    `🙏 *Namasté, ${nm} ji!*`,
    note || `_Your support request for #${orderId} has been reviewed and updated._`,
    "",
    `_Reply here anytime if you need anything else_ 💚`,
    `*Dharatatva* 🌿`,
  ].join("\n");
}
