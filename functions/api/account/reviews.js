import {
  jsonRes, ensureAuthSchema, getAuthenticatedAccount, cleanStr, randomHex, getCustomerLoyalty
} from "../../_lib/customer-auth.js";

export async function onRequestGet({ request, env }) {
  if (!env.DB) return jsonRes({ ok: false, error: "DB missing" }, 500);
  await ensureAuthSchema(env.DB);
  const acc = await getAuthenticatedAccount(request, env);
  if (!acc) return jsonRes({ ok: false, error: "Not logged in" }, 401);

  const r = await env.DB.prepare(
    "SELECT * FROM product_reviews WHERE account_id = ? ORDER BY created_at DESC LIMIT 50"
  ).bind(acc.id).all();
  return jsonRes({ ok: true, reviews: r.results || [] });
}

export async function onRequestPost({ request, env }) {
  if (!env.DB) return jsonRes({ ok: false, error: "DB missing" }, 500);
  await ensureAuthSchema(env.DB);
  const acc = await getAuthenticatedAccount(request, env);
  if (!acc) return jsonRes({ ok: false, error: "Please sign in to post a review." }, 401);

  let b;
  try { b = await request.json(); } catch { return jsonRes({ ok: false, error: "Invalid JSON" }, 400); }

  const productId = cleanStr(b.product_id, 80);
  const orderId = cleanStr(b.order_id, 60);
  const rating = Math.min(5, Math.max(1, Math.round(Number(b.rating) || 5)));
  const reviewText = cleanStr(b.review_text || b.text, 600);
  const tags = Array.isArray(b.tags) ? b.tags.map((x) => cleanStr(x, 40)).filter(Boolean).slice(0, 6) : [];
  const params = (b.params && typeof b.params === "object") ? b.params : {};
  const rawImages = Array.isArray(b.images) ? b.images.slice(0, 2) : [];

  if (!productId) return jsonRes({ ok: false, error: "Product ID missing." }, 400);
  if (!reviewText && !tags.length) {
    return jsonRes({ ok: false, error: "Please tap a highlight or speak/write a short note." }, 400);
  }

  // Safely store up to 2 lightweight compressed data URLs / R2 URLs (< 110 KB each)
  const cleanImages = [];
  for (const img of rawImages) {
    const s = String(img || "").trim();
    if (!s) continue;
    if ((s.startsWith("data:image/jpeg;base64,") || s.startsWith("data:image/webp;base64,") || s.startsWith("https://") || s.startsWith("/api/media/")) && s.length <= 150000) {
      cleanImages.push(s);
    }
  }

  // Author & City from account / order
  let author = cleanStr(acc.name, 60) || "Verified Patron";
  let city = cleanStr(b.city, 40) || "India";
  if (orderId) {
    try {
      const ord = await env.DB.prepare(
        "SELECT customer_name, city FROM orders WHERE id = ?"
      ).bind(orderId).first();
      if (ord) {
        if ((!acc.name || acc.name === "Patron") && ord.customer_name) author = cleanStr(ord.customer_name, 60);
        if (ord.city) city = cleanStr(ord.city, 40);
      }
    } catch {}
  }

  // Format short dignified name (e.g. "Dipesh S.")
  const nameParts = author.split(/\s+/).filter(Boolean);
  const displayAuthor = nameParts.length > 1
    ? `${nameParts[0]} ${nameParts[nameParts.length - 1][0].toUpperCase()}.`
    : (nameParts[0] || "Verified Patron");

  // Check if customer already reviewed this product (update in-place if so, else insert & award +25 pts)
  const existing = await env.DB.prepare(
    "SELECT id FROM product_reviews WHERE account_id = ? AND product_id = ? LIMIT 1"
  ).bind(acc.id, productId).first();

  const finalText = reviewText || (tags.join(" · ") + ".");

  if (existing) {
    await env.DB.prepare(
      `UPDATE product_reviews
       SET rating = ?, params_json = ?, tags_json = ?, review_text = ?, images_json = ?, author = ?, city = ?
       WHERE id = ?`
    ).bind(
      rating, JSON.stringify(params), JSON.stringify(tags), finalText, JSON.stringify(cleanImages),
      displayAuthor, city, existing.id
    ).run();
  } else {
    const revId = "rev_" + randomHex(8);
    await env.DB.prepare(
      `INSERT INTO product_reviews (id, product_id, order_id, account_id, author, city, rating, params_json, tags_json, review_text, images_json, is_verified)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`
    ).bind(
      revId, productId, orderId, acc.id, displayAuthor, city, rating,
      JSON.stringify(params), JSON.stringify(tags), finalText, JSON.stringify(cleanImages)
    ).run();
  }

  const loyalty = await getCustomerLoyalty(env.DB, acc);
  return jsonRes({
    ok: true,
    awarded_points: existing ? 0 : 25,
    loyalty,
    message: existing ? "Review updated!" : "Thank you! +25 Prana Points added to your Sanctuary.",
  });
}
