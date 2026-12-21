import { jsonResponse, parseJsonSafe } from "../_lib/auth.js";

const PUBLIC_SETTING_KEYS = new Set([
  "brand_name",
  "whatsapp_phone",
  "cod_fee",
  "online_discount",
  "cod_enabled",
  "cod_unavail_msg",
  "show_coupon_on_checkout",
  "free_shipping_min",
  "shipping_fee",
  "ambient_audio_url",
  "sanctum_hours",
  "care_email",
  "pages_json",
  "paper_theme_mode",
  "google_client_id",
  "whatsapp_auth_number",
]);

export async function onRequestGet({ env }) {
  if (!env.DB) {
    return jsonResponse({ ok: false, error: "D1 binding DB is missing." }, 500);
  }

  const [catRes, prodRes, varRes, setRes, cpRes] = await Promise.all([
    env.DB.prepare(
      "SELECT id, label, sort_index, subtitle, thumb FROM categories WHERE is_active = 1 ORDER BY sort_index ASC"
    ).all(),
    env.DB.prepare(
      "SELECT * FROM products WHERE is_active = 1 ORDER BY sort_order ASC, created_at ASC"
    ).all(),
    env.DB.prepare(
      "SELECT product_id, label, price, mrp, stock_qty FROM product_variants ORDER BY sort_order ASC, id ASC"
    ).all(),
    env.DB.prepare("SELECT key, value FROM settings").all(),
    env.DB.prepare(
      "SELECT code, type, value, min_order, max_discount, expires_at FROM coupons WHERE is_active = 1"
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
    audioUrl: p.audio_url || "",
    story: p.story || "",
    herbs: parseJsonSafe(p.herbs_json, []),
    meta: parseJsonSafe(p.meta_json, {}),
    details: parseJsonSafe(p.details_json, null),
    rating: p.rating,
    reviewCount: p.review_count,
    reviews: parseJsonSafe(p.reviews_json, []),
    faqs: parseJsonSafe(p.faqs_json, []),
    variants: variantsByProduct[p.id] || [],
  }));

  const settings = {};
  for (const row of setRes.results || []) {
    if (PUBLIC_SETTING_KEYS.has(row.key)) settings[row.key] = row.value;
  }
  // Allow setting GOOGLE_CLIENT_ID or WHATSAPP_BUSINESS_PHONE via Cloudflare Env Vars OR Admin Profile!
  if (!settings.google_client_id && env.GOOGLE_CLIENT_ID) {
    settings.google_client_id = String(env.GOOGLE_CLIENT_ID).trim();
  }
  if (!settings.whatsapp_auth_number && env.WHATSAPP_BUSINESS_PHONE) {
    settings.whatsapp_auth_number = String(env.WHATSAPP_BUSINESS_PHONE).replace(/\D/g, "");
  }

  const now = new Date();
  const coupons = (cpRes.results || [])
    .filter((c) => !c.expires_at || new Date(c.expires_at) > now)
    .map((c) => ({
      code: c.code,
      type: c.type,
      value: c.value,
      minOrder: c.min_order,
      maxDiscount: c.max_discount,
    }));

  return jsonResponse(
    { ok: true, categories, products, settings, coupons },
    200,
    { "Cache-Control": "public, max-age=30, s-maxage=120, stale-while-revalidate=300" }
  );
}
