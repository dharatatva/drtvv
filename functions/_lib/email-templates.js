/**
 * Dharatatva v46.3 — Luxury Ayurvedic Email Templates
 * - 100% Gmail / Apple Mail / Outlook compatible (table-based layout + inline CSS)
 * - Hidden inbox preheader text (never leaks broken image alt text in Gmail preview!)
 * - Crisp live PNG crest (zero broken SVG icons in Gmail)
 * - 4-Stage Visual Order Progress Tracker across Confirmed -> Packed -> Dispatched -> Delivered
 * - Pure luxury English copy + plain-text fallback for Primary Inbox deliverability
 */

function escHtml(v) {
  return String(v === null || v === undefined ? "" : v)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function fmtInr(v) {
  const n = Math.round(Number(v) || 0);
  return "&#8377;" + n.toLocaleString("en-IN");
}

function fmtInrPlain(v) {
  const n = Math.round(Number(v) || 0);
  return "Rs." + n.toLocaleString("en-IN");
}

function spacedChars(str) {
  return String(str || "")
    .trim()
    .split("")
    .map((c) => escHtml(c))
    .join("&#8202;");
}

function renderShell({ preheader, badgeText, heading, introHtml, bodyHtml, footerNote, siteUrl }) {
  const origin = String(siteUrl || "https://drtvv.pages.dev").replace(/\/+$/, "");
  const logoUrl = `${origin}/assets/icons/icon-192.png`;
  const siteLabel = origin.replace(/^https?:\/\//i, "");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1.0" />
  <meta name="color-scheme" content="light" />
  <meta name="supported-color-schemes" content="light" />
  <title>Dharatatva — Elements of Earth</title>
</head>
<body style="margin:0;padding:0;background-color:#F3EFE6;-webkit-font-smoothing:antialiased;">
  <!-- Invisible Inbox Preheader (Makes Gmail / Apple Mail preview crisp & luxury) -->
  <div style="display:none;font-size:1px;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;mso-hide:all;">
    ${escHtml(preheader || "Dharatatva — Pure Small-Batch Ayurvedic Apothecary.")}&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;
  </div>

  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#F3EFE6;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:540px;background-color:#FFFFFF;border-radius:18px;overflow:hidden;border:1px solid #E3D9C6;box-shadow:0 12px 32px rgba(24,20,14,0.07);">

          <!-- DARK FOREST OBSIDIAN HEADER + GOLD ACCENT HAIRLINE -->
          <tr>
            <td align="center" style="background-color:#152018;padding:30px 24px 24px 24px;border-bottom:2px solid #C5A059;">
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:0 auto 12px auto;">
                <tr>
                  <td align="center" style="width:48px;height:48px;border-radius:50%;background-color:#1E2E22;border:1px solid rgba(197,160,89,0.55);padding:6px;">
                    <img src="${escHtml(logoUrl)}" alt="" width="34" height="34" style="display:block;border:0;outline:none;border-radius:50%;" />
                  </td>
                </tr>
              </table>
              <div style="font-family:Georgia,'Times New Roman',serif;font-size:23px;font-weight:700;letter-spacing:6px;color:#FAF6ED;line-height:1.2;margin:0;">
                DHARATATVA
              </div>
              <div style="font-family:Arial,Helvetica,sans-serif;font-size:9.5px;font-weight:700;letter-spacing:2.8px;color:#C8A662;text-transform:uppercase;margin-top:7px;">
                ELEMENTS OF EARTH &middot; AYURVEDIC SANCTUARY
              </div>
            </td>
          </tr>

          <!-- MAIN CONTENT CARD BODY -->
          <tr>
            <td align="center" style="padding:30px 26px 26px 26px;background-color:#FFFFFF;">
              <!-- Warm Pill Badge -->
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:0 auto 18px auto;">
                <tr>
                  <td style="background-color:#F7F1E3;border:1px solid #E5D6B8;border-radius:999px;padding:6px 16px;font-family:Arial,Helvetica,sans-serif;font-size:10px;font-weight:700;letter-spacing:2px;color:#845A28;text-transform:uppercase;">
                    ${escHtml(badgeText)}
                  </td>
                </tr>
              </table>

              <!-- Serif Greeting Heading -->
              <h1 style="margin:0 0 12px 0;font-family:Georgia,'Times New Roman',serif;font-size:24px;font-weight:700;line-height:1.28;color:#1A1510;">
                ${heading}
              </h1>

              <!-- Intro Copy -->
              <p style="margin:0 0 22px 0;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.65;color:#4D4235;max-width:420px;">
                ${introHtml}
              </p>

              <!-- Dynamic Body Section -->
              ${bodyHtml}
            </td>
          </tr>

          <!-- SANCTUM FOOTER BAND -->
          <tr>
            <td align="center" style="background-color:#FAF6ED;border-top:1px solid #EAE0CD;padding:18px 22px;">
              <div style="font-family:Arial,Helvetica,sans-serif;font-size:11px;font-weight:700;color:#6E5A42;letter-spacing:0.3px;">
                &#127807; 100% Pure Ayurvedic Formulations &middot; Zero Preservatives
              </div>
              <div style="font-family:Arial,Helvetica,sans-serif;font-size:11px;color:#8B765D;margin-top:5px;">
                ${footerNote ? escHtml(footerNote) + " &middot; " : ""}<a href="${escHtml(origin)}" style="color:#1E5233;font-weight:700;text-decoration:none;">${escHtml(siteLabel)}</a>
              </div>
            </td>
          </tr>

        </table>

        <div style="font-family:Arial,Helvetica,sans-serif;font-size:10.5px;color:#8E806D;margin-top:14px;text-align:center;">
          Dharatatva Apothecary &middot; Crafted Slowly in Small Batches &middot; Indore, India
        </div>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function renderOrderProgressBar(activeStepIndex) {
  const steps = ["Confirmed", "Packed", "Dispatched", "Delivered"];
  const cells = steps.map((label, idx) => {
    const done = idx <= activeStepIndex;
    const isCurrent = idx === activeStepIndex;
    const dotBg = done ? "#1F5132" : "#E6DEC9";
    const dotColor = done ? "#FAF6ED" : "#8F806B";
    const textCol = done ? "#1A281C" : "#9A8C78";
    const weight = isCurrent ? "700" : done ? "600" : "500";
    return `<td width="25%" align="center" valign="top" style="padding:0 3px;">
      <div style="width:22px;height:22px;line-height:22px;border-radius:50%;background-color:${dotBg};color:${dotColor};font-family:Arial,Helvetica,sans-serif;font-size:11px;font-weight:700;margin:0 auto 5px auto;text-align:center;">
        ${done ? "&#10003;" : String(idx + 1)}
      </div>
      <div style="font-family:Arial,Helvetica,sans-serif;font-size:10px;font-weight:${weight};color:${textCol};letter-spacing:0.3px;">
        ${label}
      </div>
    </td>`;
  }).join("");

  return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:410px;margin:0 auto 22px auto;background-color:#FAF7F0;border:1px solid #EAE0CD;border-radius:12px;padding:12px 6px;">
    <tr>${cells}</tr>
  </table>`;
}

function renderReferenceBox(label, valueText) {
  return `<table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:18px auto 0 auto;width:100%;max-width:300px;">
    <tr>
      <td align="center" style="background-color:#FBF8F1;border:1.5px dashed #C5A059;border-radius:14px;padding:14px 18px;">
        <div style="font-family:Arial,Helvetica,sans-serif;font-size:9.5px;font-weight:700;letter-spacing:2px;color:#8B7250;text-transform:uppercase;margin-bottom:5px;">
          ${escHtml(label)}
        </div>
        <div style="font-family:'Courier New',Courier,monospace;font-size:20px;font-weight:700;letter-spacing:3px;color:#1A1510;">
          ${spacedChars(valueText)}
        </div>
      </td>
    </tr>
  </table>`;
}

function renderCtaButton(label, href) {
  return `<table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:18px auto 4px auto;">
    <tr>
      <td align="center" style="border-radius:10px;background-color:#1E5233;">
        <a href="${escHtml(href)}" target="_blank" style="display:inline-block;padding:12px 26px;font-family:Arial,Helvetica,sans-serif;font-size:13px;font-weight:700;letter-spacing:0.4px;color:#FAF6ED;text-decoration:none;border-radius:10px;">
          ${escHtml(label)}
        </a>
      </td>
    </tr>
  </table>`;
}

function renderItemsLedger(items, totalAmount, paymentMode) {
  if (!Array.isArray(items) || !items.length) return "";
  const rows = items.map((it) => {
    const nm = escHtml(it.product_name || "Ayurvedic Preparation");
    const sz = it.variant_label ? ` <span style="color:#857560;font-size:11.5px;">(${escHtml(it.variant_label)})</span>` : "";
    const qty = Number(it.qty) || 1;
    const lineTotal = it.line_total !== undefined ? it.line_total : (Number(it.unit_price) || 0) * qty;
    return `<tr>
      <td style="padding:8px 0;border-bottom:1px solid #EFE7D8;font-family:Arial,Helvetica,sans-serif;font-size:12.5px;color:#2A2118;text-align:left;">
        <strong>${nm}</strong>${sz} &times; ${qty}
      </td>
      <td style="padding:8px 0;border-bottom:1px solid #EFE7D8;font-family:Arial,Helvetica,sans-serif;font-size:12.5px;font-weight:700;color:#1A281C;text-align:right;white-space:nowrap;">
        ${fmtInr(lineTotal)}
      </td>
    </tr>`;
  }).join("");

  return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:410px;margin:0 auto 14px auto;background-color:#FCFBF8;border:1px solid #EAE0CD;border-radius:12px;padding:10px 14px;">
    <tr>
      <td colspan="2" style="padding:0 0 6px 0;border-bottom:1px solid #E5D9C3;font-family:Arial,Helvetica,sans-serif;font-size:9.5px;font-weight:700;letter-spacing:1.8px;color:#8C6534;text-transform:uppercase;text-align:left;">
        YOUR RITUAL SUMMARY
      </td>
    </tr>
    ${rows}
    <tr>
      <td style="padding:10px 0 2px 0;font-family:Arial,Helvetica,sans-serif;font-size:12.5px;font-weight:700;color:#4D4235;text-align:left;">
        Total (${escHtml(paymentMode || "UPI")})
      </td>
      <td style="padding:10px 0 2px 0;font-family:Georgia,'Times New Roman',serif;font-size:17px;font-weight:700;color:#1A281C;text-align:right;">
        ${fmtInr(totalAmount)}
      </td>
    </tr>
  </table>`;
}

/**
 * 1. PATRON AUTHENTICATION (4-DIGIT OTP EMAIL)
 */
export function buildAuthOtpEmail({ otpCode, recipientName, siteUrl }) {
  const first = recipientName ? String(recipientName).trim().split(/\s+/)[0] : "";
  const greeting = first ? `Namast&eacute;, ${escHtml(first)}` : "Namast&eacute;, Patron";
  const subject = `Dharatatva — Your Verification Key: ${otpCode}`;
  const preheader = `Your private 4-digit access key is ${otpCode}. Valid for 5 minutes.`;

  const bodyHtml = `
    <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:0 auto 20px auto;width:100%;max-width:270px;">
      <tr>
        <td align="center" style="background-color:#FAF6EE;border:1.5px dashed #C5A059;border-radius:14px;padding:16px 20px;">
          <div style="font-family:Arial,Helvetica,sans-serif;font-size:9px;font-weight:700;letter-spacing:2.2px;color:#8B7250;text-transform:uppercase;margin-bottom:6px;">
            PRIVATE ACCESS KEY
          </div>
          <div style="font-family:'Courier New',Courier,monospace;font-size:32px;font-weight:800;letter-spacing:10px;color:#162018;padding-left:10px;">
            ${escHtml(otpCode)}
          </div>
        </td>
      </tr>
    </table>
    <p style="margin:0;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.6;color:#7A6B59;max-width:360px;">
      This confidential verification key remains valid for <strong>5 minutes</strong>.<br />
      Please do not share it with anyone.
    </p>`;

  const html = renderShell({
    preheader,
    badgeText: "PATRON AUTHENTICATION",
    heading: greeting,
    introHtml: "Welcome to the Dharatatva Sanctuary. Enter this private 4-digit key to unlock your orders, saved addresses, and 1-tap Ayurvedic checkout:",
    bodyHtml,
    footerNote: "Direct Sanctum Access",
    siteUrl,
  });

  const text = `DHARATATVA — Elements of Earth\n\nNamaste${first ? ", " + first : ""}.\nYour private verification key is: ${otpCode}\nValid for 5 minutes. Please do not share it with anyone.\n\n— Dharatatva Apothecary`;

  return { subject, html, text };
}

/**
 * 2. ORDER LIFECYCLE EMAILS (confirmed | packed | dispatched | delivered)
 */
export function buildOrderLifecycleEmail(stage, order = {}, siteUrl) {
  const origin = String(siteUrl || "https://drtvv.pages.dev").replace(/\/+$/, "");
  const trackUrl = `${origin}/#info-track`;
  const id = String(order.id || "DT-000000").replace(/^#/, "");
  const refDisplay = `#${id}`;
  const fullName = String(order.customer_name || "Patron").trim();
  const courier = String(order.courier_name || "our express courier partner").trim();
  const awb = String(order.awb_number || "").trim();
  const items = Array.isArray(order.items) ? order.items : [];
  const total = Number(order.total_amount) || 0;
  const payMode = String(order.payment_mode || "UPI");
  const addrStr = [order.address_line, order.city, order.pincode].filter(Boolean).join(", ");

  const st = String(stage || "confirmed").toLowerCase();

  if (st === "packed") {
    const subject = `📦 Formulation Packed ${refDisplay} — Dharatatva`;
    const preheader = `Your small-batch formulations for ${refDisplay} are quality-checked, sealed & awaiting courier pickup.`;
    const bodyHtml =
      renderOrderProgressBar(1) +
      renderItemsLedger(items, total, payMode) +
      `<p style="margin:6px 0 4px 0;font-family:Arial,Helvetica,sans-serif;font-size:12.5px;line-height:1.6;color:#5C4D3C;max-width:390px;">
        Your parcel is now awaiting priority courier handover. We will share your live AWB tracking number the moment it departs.
      </p>` +
      renderCtaButton("View Live Order Status", trackUrl) +
      renderReferenceBox("ORDER REFERENCE", refDisplay);

    const html = renderShell({
      preheader,
      badgeText: "FORMULATION PACKED",
      heading: `Namast&eacute;, ${escHtml(fullName)}`,
      introHtml: "Your fresh small-batch Ayurvedic preparations have passed quality inspection and been carefully sealed at our Indore apothecary.",
      bodyHtml,
      footerNote: "Direct Sanctum Dispatch",
      siteUrl: origin,
    });
    const text = `DHARATATVA — Formulation Packed (${refDisplay})\n\nNamaste, ${fullName}.\nYour preparations have been quality-checked and sealed at our Indore apothecary, and are ready for courier pickup.\n\nTrack live: ${trackUrl}`;
    return { subject, html, text };
  }

  if (st === "dispatched") {
    const subject = `🚚 Order Dispatched ${refDisplay} — Track Your Package`;
    const preheader = `Your Dharatatva package is on its way via ${courier}${awb ? " · AWB " + awb : ""}.`;
    const awbBlock = awb
      ? `<table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:0 auto 6px auto;background-color:#F4F7F4;border:1px solid #D1DFD4;border-radius:10px;padding:10px 18px;">
          <tr>
            <td align="center" style="font-family:Arial,Helvetica,sans-serif;font-size:12.5px;color:#2E4232;">
              Tracking AWB No: <strong style="font-size:14px;letter-spacing:0.8px;color:#142417;">${escHtml(awb)}</strong>
            </td>
          </tr>
        </table>`
      : "";

    const bodyHtml =
      renderOrderProgressBar(2) +
      awbBlock +
      renderCtaButton("Live Track Order Here", trackUrl) +
      renderReferenceBox("ORDER REFERENCE", refDisplay) +
      (addrStr
        ? `<p style="margin:14px 0 0 0;font-family:Arial,Helvetica,sans-serif;font-size:11.5px;line-height:1.5;color:#7D6E5B;max-width:380px;">Delivering to: ${escHtml(addrStr)}</p>`
        : "");

    const html = renderShell({
      preheader,
      badgeText: "ORDER DISPATCHED",
      heading: `Namast&eacute;, ${escHtml(fullName)}`,
      introHtml: `Your Dharatatva package has departed our apothecary via <strong>${escHtml(courier)}</strong> and is on its way to you.`,
      bodyHtml,
      footerNote: "Express Pan-India Delivery",
      siteUrl: origin,
    });
    const text = `DHARATATVA — Order Dispatched (${refDisplay})\n\nNamaste, ${fullName}.\nYour package has been dispatched via ${courier}.${awb ? "\nTracking AWB No: " + awb : ""}\n\nTrack live: ${trackUrl}`;
    return { subject, html, text };
  }

  if (st === "delivered") {
    const subject = `✨ Package Delivered ${refDisplay} — Dharatatva`;
    const preheader = `Your Dharatatva Ayurvedic parcel ${refDisplay} has been delivered. Enjoy your daily ritual.`;
    const bodyHtml =
      renderOrderProgressBar(3) +
      `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:400px;margin:0 auto 6px auto;background-color:#FAF7F0;border:1px solid #EAE0CD;border-radius:12px;padding:14px 16px;">
        <tr>
          <td style="font-family:Arial,Helvetica,sans-serif;font-size:12.5px;line-height:1.6;color:#4D4235;text-align:center;">
            <strong style="color:#1A281C;display:block;margin-bottom:4px;">Apothecary Care Note</strong>
            Because our formulations are 100% preservative-free, store jars tightly sealed in a cool, dry place away from direct moisture to lock botanical potency.
          </td>
        </tr>
      </table>` +
      renderCtaButton("View Ritual & Reorder", origin) +
      renderReferenceBox("ORDER REFERENCE", refDisplay);

    const html = renderShell({
      preheader,
      badgeText: "PACKAGE DELIVERED",
      heading: `Namast&eacute;, ${escHtml(fullName)}`,
      introHtml: "Your Dharatatva package has been delivered. We hope these pure earth-crafted formulations bring calm and vitality to your daily routine.",
      bodyHtml,
      footerNote: "Thank You for Choosing Pure Ayurveda",
      siteUrl: origin,
    });
    const text = `DHARATATVA — Package Delivered (${refDisplay})\n\nNamaste, ${fullName}.\nYour Dharatatva order has been delivered! Store jars tightly sealed in a cool, dry place to preserve natural botanical freshness.\n\nVisit us again: ${origin}`;
    return { subject, html, text };
  }

  // Default: ORDER CONFIRMED
  const subject = `🌿 Order Confirmed ${refDisplay} — Dharatatva`;
  const preheader = `Thank you, ${fullName}. Order ${refDisplay} (${fmtInrPlain(total)}) is confirmed and reserved for small-batch dispatch.`;
  const bodyHtml =
    renderOrderProgressBar(0) +
    renderItemsLedger(items, total, payMode) +
    `<p style="margin:6px 0 4px 0;font-family:Arial,Helvetica,sans-serif;font-size:12.5px;line-height:1.6;color:#5C4D3C;max-width:390px;">
      <strong>Dispatch Window:</strong> Prepared fresh &amp; dispatched within 24&ndash;48 working hours via priority courier.${addrStr ? "<br /><strong>Destination:</strong> " + escHtml(addrStr) : ""}
    </p>` +
    renderCtaButton("Track Your Order", trackUrl) +
    renderReferenceBox("ORDER REFERENCE", refDisplay);

  const html = renderShell({
    preheader,
    badgeText: "ORDER CONFIRMED",
    heading: `Namast&eacute;, ${escHtml(fullName)}`,
    introHtml: "Thank you for entrusting your daily ritual to Dharatatva. Your small-batch Ayurvedic order has been confirmed and reserved.",
    bodyHtml,
    footerNote: "Direct Sanctum Dispatch",
    siteUrl: origin,
  });

  const text = `DHARATATVA — Order Confirmed (${refDisplay})\n\nNamaste, ${fullName}.\nYour order (${fmtInrPlain(total)} · ${payMode}) is confirmed and will dispatch within 24–48 working hours.\n\nTrack live: ${trackUrl}`;
  return { subject, html, text };
}
