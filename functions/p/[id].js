/**
 * Dharatatva v83 — Dynamic Product Share Route (/p/:id)
 * - Serves Instagram-style Large 1-Tap WhatsApp / Telegram / iMessage Rich Link Preview
 * - Dynamic Product og:title, og:image (Large Card), and PNG Favicon (Right-Side Brand Logo)
 * - Crawlers get 200 OK OG metadata; Human browsers glide straight to /#product/:id
 */

function escHtml(v) {
  return String(v === null || v === undefined ? "" : v)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function fmtInr(n) {
  const num = Math.round(Number(n) || 0);
  return num > 0 ? ("₹" + num.toLocaleString("en-IN")) : "";
}

function resolveAbsUrl(raw, origin) {
  const u = String(raw || "").trim();
  if (!u) return `${origin}/assets/og-cover.png`;
  if (/^https?:\/\//i.test(u)) return u;
  if (u.startsWith("/")) return `${origin}${u}`;
  return `${origin}/${u.replace(/^\.?\//, "")}`;
}

function isPreviewBot(ua) {
  return /(whatsapp|facebookexternalhit|facebot|instagram|twitterbot|telegrambot|linkedinbot|slackbot|discordbot|pinterest|googlebot|bingbot|applebot|embedly|quora|vkshare)/i.test(String(ua || ""));
}

export async function onRequestGet({ params, request, env }) {
  const reqUrl = new URL(request.url);
  const origin = (env && env.SITE_URL ? String(env.SITE_URL) : reqUrl.origin).replace(/\/+$/, "");
  const rawId = decodeURIComponent(String((params && params.id) || "")).trim();
  const safeId = rawId.replace(/[^a-zA-Z0-9_\-]/g, "");

  let prod = null;
  if (env && env.DB && safeId) {
    try {
      prod = await env.DB.prepare(
        "SELECT id, name, price, mrp, size_label, image, story, category_id FROM products WHERE id = ? LIMIT 1"
      ).bind(safeId).first();
    } catch {}
  }

  const brandName = "Dharatatva";
  const prodName = (prod && prod.name) ? String(prod.name).trim() : "Pure Ayurvedic Apothecary";
  const priceStr = prod ? fmtInr(prod.price) : "";
  const sizeStr = (prod && prod.size_label) ? String(prod.size_label).trim() : "";

  // Compact 2-line card title (Just like Instagram's WhatsApp card!)
  const ogTitle = prod
    ? `${prodName}${priceStr ? " · " + priceStr : ""} — ${brandName}`
    : "Dharatatva — Pure Ayurvedic Apothecary";

  const ogDesc = prod
    ? [
        sizeStr ? `${sizeStr}` : "",
        "100% Natural, Preservative-Free Small-Batch Ayurveda · Elements of Earth",
      ].filter(Boolean).join(" · ")
    : "100% natural, preservative-free Ayurvedic personal care & granular wellness churnas.";

  const ogImage = resolveAbsUrl(prod && prod.image, origin);
  const shareUrl = `${origin}/p/${encodeURIComponent(safeId || "home")}`;
  const targetUrl = safeId ? `${origin}/#product/${encodeURIComponent(safeId)}` : `${origin}/`;
  const iconPng = `${origin}/assets/icons/icon-192.png`;
  const appleIcon = `${origin}/assets/icons/apple-touch-icon.png`;

  const ua = request.headers.get("User-Agent") || "";
  const bot = isPreviewBot(ua);

  // Instant JS/meta redirect ONLY for real human clicks (never breaks WhatsApp/Meta OG crawler!)
  const redirectHead = bot
    ? ""
    : `<meta http-equiv="refresh" content="0;url=${escHtml(targetUrl)}" />
  <script>try{window.location.replace(${JSON.stringify(targetUrl)});}catch(e){window.location.href=${JSON.stringify(targetUrl)};}</script>`;

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escHtml(ogTitle)}</title>
  <meta name="description" content="${escHtml(ogDesc)}" />
  <link rel="canonical" href="${escHtml(shareUrl)}" />

  <!-- Brand Favicon (Displays Dharatatva Logo on Right Side of WhatsApp Link Card!) -->
  <link rel="icon" type="image/png" sizes="192x192" href="${escHtml(iconPng)}" />
  <link rel="shortcut icon" type="image/png" href="${escHtml(iconPng)}" />
  <link rel="apple-touch-icon" sizes="180x180" href="${escHtml(appleIcon)}" />

  <!-- Open Graph (Large Full-Width 1-Tap Rich Preview Card) -->
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="${escHtml(brandName)}" />
  <meta property="og:title" content="${escHtml(ogTitle)}" />
  <meta property="og:description" content="${escHtml(ogDesc)}" />
  <meta property="og:url" content="${escHtml(shareUrl)}" />
  <meta property="og:image" content="${escHtml(ogImage)}" />
  <meta property="og:image:secure_url" content="${escHtml(ogImage)}" />
  <meta property="og:image:alt" content="${escHtml(prodName)}" />
  <meta property="og:image:width" content="1080" />
  <meta property="og:image:height" content="1080" />

  <!-- Twitter / X & Universal Rich Card -->
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escHtml(ogTitle)}" />
  <meta name="twitter:description" content="${escHtml(ogDesc)}" />
  <meta name="twitter:image" content="${escHtml(ogImage)}" />
  ${redirectHead}
</head>
<body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#EFE6D4;font-family:Georgia,serif;color:#1D3525;text-align:center;padding:24px;">
  <div>
    <img src="${escHtml(iconPng)}" alt="Dharatatva" width="56" height="56" style="border-radius:50%;margin-bottom:12px;" />
    <div style="font-size:18px;font-weight:700;letter-spacing:1.4px;">DHARATATVA</div>
    <p style="font-family:sans-serif;font-size:13px;color:#556358;margin:8px 0 16px;">Opening ${escHtml(prodName)}...</p>
    <a href="${escHtml(targetUrl)}" style="display:inline-block;padding:10px 20px;border-radius:999px;background:#195A36;color:#FFFDF8;text-decoration:none;font-family:sans-serif;font-size:13px;font-weight:700;">View Product →</a>
  </div>
</body>
</html>`;

  return new Response(html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": bot ? "public, max-age=300, s-maxage=600" : "no-store",
    },
  });
}
