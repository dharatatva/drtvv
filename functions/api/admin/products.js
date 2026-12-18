import { jsonResponse, requireAdmin, cleanText, cleanInt, parseJsonSafe } from "../../_lib/auth.js";

function slugifyId(cat, name) {
  const base = `${cat}-${name}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 36);
  const rnd = Math.floor(10 + Math.random() * 89);
  return `${base || "prod"}-${rnd}`;
}

export async function onRequestGet({ request, env }) {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;

  const [catRes, prodRes, varRes] = await Promise.all([
    env.DB.prepare("SELECT * FROM categories ORDER BY sort_index ASC").all(),
    env.DB.prepare("SELECT * FROM products ORDER BY sort_order ASC, created_at DESC").all(),
    env.DB.prepare("SELECT * FROM product_variants ORDER BY sort_order ASC, id ASC").all(),
  ]);

  const varsMap = {};
  for (const v of varRes.results || []) {
    if (!varsMap[v.product_id]) varsMap[v.product_id] = [];
    varsMap[v.product_id].push(v);
  }

  const products = (prodRes.results || []).map((p) => ({
    ...p,
    gallery: parseJsonSafe(p.gallery_json, []),
    herbs: parseJsonSafe(p.herbs_json, []),
    meta: parseJsonSafe(p.meta_json, {}),
    reviews: parseJsonSafe(p.reviews_json, []),
    faqs: parseJsonSafe(p.faqs_json, []),
    variants: varsMap[p.id] || [],
  }));

  return jsonResponse({ ok: true, categories: catRes.results || [], products });
}

export async function onRequestPost({ request, env }) {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;

  let b;
  try { b = await request.json(); } catch { return jsonResponse({ ok: false, error: "Invalid JSON" }, 400); }

  const categoryId = cleanText(b.category_id, 40) || "men";
  const name = cleanText(b.name, 140);
  if (!name) return jsonResponse({ ok: false, error: "Product name zaroori hai." }, 400);

  const id = cleanText(b.id, 60) || slugifyId(categoryId, name);
  const price = cleanInt(b.price, 0, 1, 500000);
  const mrp = Math.max(price, cleanInt(b.mrp, price, 1, 500000));
  const stockQty = cleanInt(b.stock_qty, 50, 0, 100000);
  const lowThresh = cleanInt(b.low_stock_threshold, 10, 0, 10000);
  const gstRate = cleanInt(b.gst_rate, 12, 0, 28);
  const sortOrder = cleanInt(b.sort_order, 100, 0, 9999);

  const gallery = Array.isArray(b.gallery) ? b.gallery.filter(Boolean) : [];
  const mainImg = cleanText(b.image, 500) || gallery[0] || "";
  if (mainImg && !gallery.includes(mainImg)) gallery.unshift(mainImg);

  const herbs = Array.isArray(b.herbs) ? b.herbs.filter(Boolean) : [];
  const meta = (b.meta && typeof b.meta === "object") ? b.meta : {};
  const faqs = Array.isArray(b.faqs) ? b.faqs : [];
  const variants = Array.isArray(b.variants) ? b.variants : [];

  const stmts = [
    env.DB.prepare(`
      INSERT INTO products (
        id, category_id, name, title_part1, title_part2, price, mrp, size_label,
        stock_qty, low_stock_threshold, batch_no, mfg_date, exp_date, hsn_code, gst_rate,
        featured, is_active, sort_order, image, gallery_json, video_url, story,
        herbs_json, meta_json, faqs_json, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
      ON CONFLICT(id) DO UPDATE SET
        category_id = excluded.category_id,
        name = excluded.name,
        title_part1 = excluded.title_part1,
        title_part2 = excluded.title_part2,
        price = excluded.price,
        mrp = excluded.mrp,
        size_label = excluded.size_label,
        stock_qty = excluded.stock_qty,
        low_stock_threshold = excluded.low_stock_threshold,
        batch_no = excluded.batch_no,
        mfg_date = excluded.mfg_date,
        exp_date = excluded.exp_date,
        hsn_code = excluded.hsn_code,
        gst_rate = excluded.gst_rate,
        featured = excluded.featured,
        is_active = excluded.is_active,
        sort_order = excluded.sort_order,
        image = excluded.image,
        gallery_json = excluded.gallery_json,
        video_url = excluded.video_url,
        story = excluded.story,
        herbs_json = excluded.herbs_json,
        meta_json = excluded.meta_json,
        faqs_json = excluded.faqs_json,
        updated_at = datetime('now')
    `).bind(
      id, categoryId, name,
      cleanText(b.title_part1, 50) || name.split(" ")[0],
      cleanText(b.title_part2, 50) || name.split(" ").slice(1).join(" "),
      price, mrp, cleanText(b.size_label, 40),
      stockQty, lowThresh, cleanText(b.batch_no, 40), cleanText(b.mfg_date, 20), cleanText(b.exp_date, 20),
      cleanText(b.hsn_code, 20) || "30049011", gstRate,
      b.featured ? 1 : 0, b.is_active === false ? 0 : 1, sortOrder,
      mainImg, JSON.stringify(gallery), cleanText(b.video_url, 500),
      cleanText(b.story, 2000), JSON.stringify(herbs), JSON.stringify(meta), JSON.stringify(faqs)
    ),
    env.DB.prepare("DELETE FROM product_variants WHERE product_id = ?").bind(id),
  ];

  variants.forEach((v, idx) => {
    const lbl = cleanText(v.label, 40);
    const vp = cleanInt(v.price, 0, 1, 500000);
    if (!lbl || vp < 1) return;
    const vmrp = Math.max(vp, cleanInt(v.mrp, vp, 1, 500000));
    const vstock = cleanInt(v.stock_qty, stockQty, 0, 100000);
    stmts.push(
      env.DB.prepare(
        "INSERT INTO product_variants (product_id, label, price, mrp, stock_qty, sort_order) VALUES (?, ?, ?, ?, ?, ?)"
      ).bind(id, lbl, vp, vmrp, vstock, idx + 1)
    );
  });

  await env.DB.batch(stmts);
  return jsonResponse({ ok: true, id });
}

export async function onRequestDelete({ request, env }) {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;

  const url = new URL(request.url);
  const id = cleanText(url.searchParams.get("id"), 60);
  if (!id) return jsonResponse({ ok: false, error: "Product id required" }, 400);

  await env.DB.prepare("DELETE FROM products WHERE id = ?").bind(id).run();
  return jsonResponse({ ok: true, deleted: id });
}
