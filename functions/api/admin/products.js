import { jsonResponse, requireAdmin, cleanText, cleanInt, parseJsonSafe } from "../../_lib/auth.js";

let v33SchemaChecked = false;
async function ensureV33ProductColumns(db) {
  if (v33SchemaChecked) return;
  try { await db.prepare("ALTER TABLE products ADD COLUMN audio_url TEXT DEFAULT ''").run(); } catch {}
  try { await db.prepare("ALTER TABLE products ADD COLUMN details_json TEXT DEFAULT '{}'").run(); } catch {}
  v33SchemaChecked = true;
}

function slugifyId(name) {
  const base = String(name || "product")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 36);
  return `${base || "prod"}-${Date.now().toString(36).slice(-4)}`;
}

export async function onRequestGet({ request, env }) {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;

  await ensureV33ProductColumns(env.DB);
  const [prodRes, varRes, catRes] = await Promise.all([
    env.DB.prepare("SELECT * FROM products ORDER BY sort_order ASC, created_at DESC").all(),
    env.DB.prepare("SELECT * FROM product_variants ORDER BY sort_order ASC, id ASC").all(),
    env.DB.prepare("SELECT id, label, subtitle FROM categories ORDER BY sort_index ASC").all(),
  ]);

  const byProd = {};
  for (const v of varRes.results || []) {
    if (!byProd[v.product_id]) byProd[v.product_id] = [];
    byProd[v.product_id].push(v);
  }

  const products = (prodRes.results || []).map((p) => ({
    ...p,
    gallery: parseJsonSafe(p.gallery_json, []),
    herbs: parseJsonSafe(p.herbs_json, []),
    meta: parseJsonSafe(p.meta_json, {}),
    details: parseJsonSafe(p.details_json, {}),
    reviews: parseJsonSafe(p.reviews_json, []),
    faqs: parseJsonSafe(p.faqs_json, []),
    variants: byProd[p.id] || [],
  }));

  return jsonResponse({ ok: true, products, categories: catRes.results || [] });
}

export async function onRequestPost({ request, env }) {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;

  await ensureV33ProductColumns(env.DB);
  let b;
  try { b = await request.json(); } catch { return jsonResponse({ ok: false, error: "Invalid JSON" }, 400); }

  const name = cleanText(b.name, 140);
  const categoryId = cleanText(b.category_id, 40) || "men";
  const price = cleanInt(b.price, 0, 1, 500000);
  const mrp = Math.max(price, cleanInt(b.mrp, price, 1, 500000));
  if (!name || price < 1) {
    return jsonResponse({ ok: false, error: "Product name aur valid price zaroori hai." }, 400);
  }

  const id = cleanText(b.id, 60) || slugifyId(name);
  const parts = name.split(/\s+/);
  const titlePart1 = cleanText(b.title_part1, 80) || parts.slice(0, Math.ceil(parts.length / 2)).join(" ");
  const titlePart2 = cleanText(b.title_part2, 80) || parts.slice(Math.ceil(parts.length / 2)).join(" ");
  const sizeLabel = cleanText(b.size_label, 40) || "100 ml";
  const stockQty = cleanInt(b.stock_qty, 50, 0, 100000);
  const batchNo = cleanText(b.batch_no, 40) || "DT26-01";
  const mfgDate = cleanText(b.mfg_date, 20);
  const expDate = cleanText(b.exp_date, 20);
  const gstRate = cleanInt(b.gst_rate, 12, 0, 28);
  const hsnCode = cleanText(b.hsn_code, 20) || "30049011";
  const image = cleanText(b.image, 320);
  const videoUrl = cleanText(b.video_url, 320);
  const audioUrl = cleanText(b.audio_url, 320);
  const story = cleanText(b.story, 1200);
  const isActive = b.is_active === false ? 0 : 1;
  const featured = b.featured ? 1 : 0;
  const sortOrder = cleanInt(b.sort_order, 100, 0, 9999);

  const galleryArr = Array.isArray(b.gallery) ? b.gallery.map((u) => cleanText(u, 320)).filter(Boolean) : [];
  if (image && !galleryArr.length) galleryArr.push(image);

  const herbsArr = Array.isArray(b.herbs) ? b.herbs.map((h) => cleanText(h, 80)).filter(Boolean) : [];
  const metaObj = (b.meta && typeof b.meta === "object") ? b.meta : { Size: sizeLabel, Batch: batchNo };
  if (sizeLabel && !metaObj.Size) metaObj.Size = sizeLabel;
  if (batchNo) metaObj.Batch = batchNo;

  const detailsObj = (b.details && typeof b.details === "object") ? b.details : {};
  const faqsArr = Array.isArray(b.faqs)
    ? b.faqs
        .map((f) => ({ q: cleanText(f && f.q, 240), a: cleanText(f && f.a, 800) }))
        .filter((f) => f.q && f.a)
    : [];
  const reviewsArr = Array.isArray(b.reviews)
    ? b.reviews
        .map((r) => ({
          author: cleanText(r && r.author, 80) || "Verified Buyer",
          city: cleanText(r && r.city, 60) || "India",
          rating: cleanInt(r && r.rating, 5, 1, 5),
          date: cleanText(r && r.date, 30) || "Dec 2026",
          text: cleanText(r && r.text, 600),
          images: Array.isArray(r && r.images) ? r.images.map((u) => cleanText(u, 320)).filter(Boolean) : [],
        }))
        .filter((r) => r.text)
    : [];

  const rating = reviewsArr.length
    ? Number((reviewsArr.reduce((s, r) => s + r.rating, 0) / reviewsArr.length).toFixed(1))
    : Number(b.rating) || 4.9;
  const reviewCount = Math.max(reviewsArr.length, cleanInt(b.review_count, reviewsArr.length || 18, 0, 99999));

  const variants = Array.isArray(b.variants) ? b.variants : [];

  const stmts = [
    env.DB.prepare(
      `INSERT INTO products (
        id, category_id, name, title_part1, title_part2, price, mrp, size_label, stock_qty,
        batch_no, mfg_date, exp_date, gst_rate, hsn_code, image, gallery_json, video_url, audio_url,
        story, herbs_json, meta_json, details_json, rating, review_count, reviews_json, faqs_json,
        is_active, featured, sort_order, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
      ON CONFLICT(id) DO UPDATE SET
        category_id=excluded.category_id,
        name=excluded.name,
        title_part1=excluded.title_part1,
        title_part2=excluded.title_part2,
        price=excluded.price,
        mrp=excluded.mrp,
        size_label=excluded.size_label,
        stock_qty=excluded.stock_qty,
        batch_no=excluded.batch_no,
        mfg_date=excluded.mfg_date,
        exp_date=excluded.exp_date,
        gst_rate=excluded.gst_rate,
        hsn_code=excluded.hsn_code,
        image=excluded.image,
        gallery_json=excluded.gallery_json,
        video_url=excluded.video_url,
        audio_url=excluded.audio_url,
        story=excluded.story,
        herbs_json=excluded.herbs_json,
        meta_json=excluded.meta_json,
        details_json=excluded.details_json,
        rating=excluded.rating,
        review_count=excluded.review_count,
        reviews_json=excluded.reviews_json,
        faqs_json=excluded.faqs_json,
        is_active=excluded.is_active,
        featured=excluded.featured,
        sort_order=excluded.sort_order,
        updated_at=datetime('now')`
    ).bind(
      id, categoryId, name, titlePart1, titlePart2, price, mrp, sizeLabel, stockQty,
      batchNo, mfgDate, expDate, gstRate, hsnCode, image, JSON.stringify(galleryArr), videoUrl, audioUrl,
      story, JSON.stringify(herbsArr), JSON.stringify(metaObj), JSON.stringify(detailsObj),
      rating, reviewCount, JSON.stringify(reviewsArr), JSON.stringify(faqsArr),
      isActive, featured, sortOrder
    ),
    env.DB.prepare("DELETE FROM product_variants WHERE product_id = ?").bind(id),
  ];

  variants.forEach((v, idx) => {
    const lbl = cleanText(v.label, 40);
    const vp = cleanInt(v.price, 0, 1, 500000);
    const vm = Math.max(vp, cleanInt(v.mrp, vp, 1, 500000));
    const vs = cleanInt(v.stock_qty, 0, 0, 100000);
    if (lbl && vp > 0) {
      stmts.push(
        env.DB.prepare(
          "INSERT INTO product_variants (product_id, label, price, mrp, stock_qty, sort_order) VALUES (?, ?, ?, ?, ?, ?)"
        ).bind(id, lbl, vp, vm, vs, idx)
      );
    }
  });

  await env.DB.batch(stmts);
  return jsonResponse({ ok: true, id });
}

// Fast Inline Quick-Edit (Price, Stock, Active, Featured right from Product Card!)
export async function onRequestPatch({ request, env }) {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;

  let b;
  try { b = await request.json(); } catch { return jsonResponse({ ok: false, error: "Invalid JSON" }, 400); }

  const id = cleanText(b.id, 60);
  if (!id) return jsonResponse({ ok: false, error: "Product id required" }, 400);

  const sets = [];
  const vals = [];
  if (b.price !== undefined) { sets.push("price = ?"); vals.push(cleanInt(b.price, 1, 1, 500000)); }
  if (b.mrp !== undefined) { sets.push("mrp = ?"); vals.push(cleanInt(b.mrp, 1, 1, 500000)); }
  if (b.stock_qty !== undefined) { sets.push("stock_qty = ?"); vals.push(cleanInt(b.stock_qty, 0, 0, 100000)); }
  if (b.is_active !== undefined) { sets.push("is_active = ?"); vals.push(b.is_active ? 1 : 0); }
  if (b.featured !== undefined) { sets.push("featured = ?"); vals.push(b.featured ? 1 : 0); }

  if (!sets.length) return jsonResponse({ ok: false, error: "Nothing to update" }, 400);
  sets.push("updated_at = datetime('now')");
  vals.push(id);

  await env.DB.prepare(`UPDATE products SET ${sets.join(", ")} WHERE id = ?`).bind(...vals).run();
  return jsonResponse({ ok: true, id });
}

export async function onRequestDelete({ request, env }) {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;

  const id = cleanText(new URL(request.url).searchParams.get("id"), 60);
  if (!id) return jsonResponse({ ok: false, error: "Product id required" }, 400);

  await env.DB.batch([
    env.DB.prepare("DELETE FROM product_variants WHERE product_id = ?").bind(id),
    env.DB.prepare("DELETE FROM products WHERE id = ?").bind(id),
  ]);
  return jsonResponse({ ok: true });
}
