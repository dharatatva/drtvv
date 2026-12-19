/**
 * Dharatatva — Dynamic Per-Product Share Route (/p/<product-id>)
 * Serves product-specific OpenGraph tags (Title, Price, Short Copy & Real Product Photo)
 * to WhatsApp / Instagram / Facebook crawlers, and immediately routes human visitors to /index.html#product/<id>.
 */
function escAttr(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function onRequestGet({ params, request, env }) {
  const url = new URL(request.url);
  const origin = url.origin;
  const pid = String(params.id || "").trim().slice(0, 60);
  const redirectTarget = `${origin}/index.html#product/${encodeURIComponent(pid)}`;

  let title = "Dharatatva — Pure Ayurvedic Apothecary";
  let desc = "100% natural, preservative-free Ayurvedic care crafted in small batches.";
  let imgUrl = `${origin}/assets/og-cover.png`;

  if (env.DB && pid) {
    try {
      const prod = await env.DB.prepare(
        "SELECT id, name, price, size_label, image, story FROM products WHERE id = ? AND is_active = 1"
      ).bind(pid).first();

      if (prod) {
        const sizeTxt = prod.size_label ? ` (${prod.size_label})` : "";
        title = `${prod.name}${sizeTxt} — ₹${Number(prod.price || 0).toLocaleString("en-IN")} | Dharatatva`;
        desc = String(prod.story || desc).slice(0, 145).trim();
        if (prod.image) {
          if (prod.image.startsWith("http")) imgUrl = prod.image;
          else if (prod.image.startsWith("/")) imgUrl = `${origin}${prod.image}`;
          else imgUrl = `${origin}/${prod.image}`;
        }
      }
    } catch {
      // Fallback to brand OG tags
    }
  }

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escAttr(title)}</title>
  <meta name="description" content="${escAttr(desc)}" />
  <meta property="og:type" content="product" />
  <meta property="og:site_name" content="Dharatatva" />
  <meta property="og:title" content="${escAttr(title)}" />
  <meta property="og:description" content="${escAttr(desc)}" />
  <meta property="og:url" content="${escAttr(url.href)}" />
  <meta property="og:image" content="${escAttr(imgUrl)}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escAttr(title)}" />
  <meta name="twitter:description" content="${escAttr(desc)}" />
  <meta name="twitter:image" content="${escAttr(imgUrl)}" />
  <meta http-equiv="refresh" content="0;url=${escAttr(redirectTarget)}" />
  <script>window.location.replace(${JSON.stringify(redirectTarget)});</script>
</head>
<body style="background:#F4EDDF;color:#241C14;font-family:Georgia,serif;display:flex;align-items:center;justify-content:center;min-height:100vh;">
  <p>Opening <a href="${escAttr(redirectTarget)}" style="color:#2D4030;">${escAttr(title)}</a>...</p>
</body>
</html>`;

  return new Response(html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "public, max-age=300, s-maxage=600",
    },
  });
}
