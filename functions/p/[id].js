/**
 * Dharatatva v85 — Dynamic Product Share Route (/p/:id)
 * - WhatsApp / Meta / Telegram / iMessage crawlers: 200 OK rich OG card (supports optional wide 1200x630 shareImage!)
 * - Real human clicks: Instant HTTP 302 redirect to /?product=:id#product/:id (100% 1st-click deep-link reliability, even on cold PWA start!)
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
  return /(whatsapp|facebookexternalhit|facebot|instagram|twitterbot|telegrambot|linkedinbot|slackbot|discordbot|pinterest|googlebot|bingbot|applebot|embedly|quora|vkshare|meta-externalagent)/i.test(String(ua || ""));
}

export async function onRequestGet({ params, request, env }) {
  const reqUrl = new URL(request.url);
  const origin = (env && env.SITE_URL ? String(env.SITE_URL) : reqUrl.origin).replace(/\/+$/, "");
  const rawId = decodeURIComponent(String((params && params.id) || "")).trim();
  const safeId = rawId.replace(/[^a-zA-Z0-9_\-]/g, "");

  const targetUrl = safeId
    ? `${origin}/?product=${encodeURIComponent(safeId)}#product/${encodeURIComponent(safeId)}`
    : `${origin}/`;

  const ua = request.headers.get("User-Agent") || "";
  const bot = isPreviewBot(ua);

  // Instant 302 redirect for real human clicks -> zero intermediate page, survives cold PWA boot!
  if (!bot) {
    return new Response(null, {
      status: 302,
      headers: {
        Location: targetUrl,
        "Cache-Control": "no-store, no-cache, must-revalidate",
        Vary: "User-Agent",
      },
    });
  }

  let prod = null;
  if (env && env.DB && safeId) {
    try {
      prod = await env.DB.prepare(
        "SELECT id, name, price, mrp, size_label, image, story, category_id, details_json FROM products WHERE id = ? LIMIT 1"
      ).bind(safeId).first();
    } catch {}
  }

  let shareImgRaw = "";
  if (prod && prod.details_json) {
    try {
      const det = JSON.parse(prod.details_json);
      if (det && det.shareImage) shareImgRaw = String(det.shareImage).trim();
    } catch {}
  }

  const brandName = "Dharatatva";
  const prodName = (prod && prod.name) ? String(prod.name).trim() : "Pure Ayurvedic Apothecary";
  const priceStr = prod ? fmtInr(prod.price) : "";
  const sizeStr = (prod && prod.size_label) ? String(prod.size_label).trim() : "";

  const ogTitle = prod
    ? `${prodName}${priceStr ? " · " + priceStr : ""} — ${brandName}`
    : "Dharatatva — Pure Ayurvedic Apothecary";

  // Crisp single-line description so WhatsApp gives maximum visual area to the product card image!
  const ogDesc = prod
    ? [sizeStr, "100% Natural Small-Batch Ayurveda"].filter(Boolean).join(" · ")
    : "100% Natural Small-Batch Ayurveda · Elements of Earth";

  const hasWideBanner = Boolean(shareImgRaw);
  const ogImage = resolveAbsUrl(shareImgRaw || (prod && prod.image), origin);
  const imgWidth = hasWideBanner ? "1200" : "1080";
  const imgHeight = hasWideBanner ? "630" : "1080";

  const shareUrl = `${origin}/p/${encodeURIComponent(safeId || "home")}`;
  const iconPng = `${origin}/assets/icons/icon-192.png`;
  const appleIcon = `${origin}/assets/icons/apple-touch-icon.png`;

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
  <meta property="og:image:width" content="${imgWidth}" />
  <meta property="og:image:height" content="${imgHeight}" />

  <!-- Twitter / X & Universal Large Rich Card -->
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escHtml(ogTitle)}" />
  <meta name="twitter:description" content="${escHtml(ogDesc)}" />
  <meta name="twitter:image" content="${escHtml(ogImage)}" />
</head>
<body>
  <a href="${escHtml(targetUrl)}">${escHtml(ogTitle)}</a>
</body>
</html>`;

  return new Response(html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "public, max-age=300, s-maxage=600",
      Vary: "User-Agent",
    },
  });
}
