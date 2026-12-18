import { jsonResponse, parseJsonSafe } from "../_lib/auth.js";

export async function onRequestGet({ env }) {
  if (!env.DB) {
    return jsonResponse({ ok: false, error: "D1 binding DB is missing." }, 500);
  }

  const [catRes, prodRes, varRes] = await Promise.all([
    env.DB.prepare(
      "SELECT id, label, sort_index, subtitle, thumb FROM categories WHERE is_active = 1 ORDER BY sort_index ASC"
    ).all(),
    env.DB.prepare(
      "SELECT * FROM products WHERE is_active = 1 ORDER BY sort_order ASC, created_at ASC"
    ).all(),
    env.DB.prepare(
      "SELECT product_id, label, price, mrp, stock_qty FROM product_variants ORDER BY sort_order ASC, id ASC"
    ).all(),
  ]);

  const variantsByProduct = {};
  for (const v of varRes.results || []) {
    if (!variantsByProduct[v.product_id]) variantsByProduct[v.product_id] = [];
    variantsByProduct[v.product_id].push({
      label: v.label,
      price: v.price,
      mrp: v.mrp,
      stockQty: v.stock_qty,
    });
  }

  const categories = (catRes.results || []).map((c) => ({
    id: c.id,
    label: c.label,
    index: c.sort_index,
    subtitle: c.subtitle,
    thumb: c.thumb,
  }));

  const products = (prodRes.results || []).map((p) => ({
    id: p.id,
    category: p.category_id,
    titlePart1: p.title_part1,
    titlePart2: p.title_part2,
    name: p.name,
    price: p.price,
    mrp: p.mrp,
    sizeLabel: p.size_label,
    stockQty: p.stock_qty,
    batchNo: p.batch_no,
    featured: Boolean(p.featured),
    image: p.image,
    gallery: parseJsonSafe(p.gallery_json, []),
    videoUrl: p.video_url || "",
    story: p.story || "",
    herbs: parseJsonSafe(p.herbs_json, []),
    meta: parseJsonSafe(p.meta_json, {}),
    rating: p.rating,
    reviewCount: p.review_count,
    reviews: parseJsonSafe(p.reviews_json, []),
    faqs: parseJsonSafe(p.faqs_json, []),
    variants: variantsByProduct[p.id] || [],
  }));

  return jsonResponse(
    { ok: true, categories, products },
    200,
    { "Cache-Control": "public, max-age=60, s-maxage=300, stale-while-revalidate=600" }
  );
}
