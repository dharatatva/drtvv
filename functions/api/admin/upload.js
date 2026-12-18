import { jsonResponse, requireAdmin } from "../../_lib/auth.js";

const ALLOWED_TYPES = new Set([
  "image/webp",
  "image/jpeg",
  "image/png",
  "image/avif",
  "video/mp4",
  "video/webm",
]);

const MAX_BYTES = 12 * 1024 * 1024; // 12 MB max per file (keeps reels snappy!)

export async function onRequestPost({ request, env }) {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;

  if (!env.MEDIA_BUCKET) {
    return jsonResponse({ ok: false, error: "R2 binding MEDIA_BUCKET configure nahi hai." }, 500);
  }

  let form;
  try {
    form = await request.formData();
  } catch {
    return jsonResponse({ ok: false, error: "Multipart form-data required." }, 400);
  }

  const file = form.get("file");
  const folder = String(form.get("folder") || "products").replace(/[^a-z0-9_-]/gi, "") || "products";

  if (!file || typeof file.arrayBuffer !== "function") {
    return jsonResponse({ ok: false, error: "Koi file select nahi hui." }, 400);
  }

  const mime = file.type || "";
  if (!ALLOWED_TYPES.has(mime)) {
    return jsonResponse({ ok: false, error: "Sirf WebP, JPG, PNG, AVIF, MP4 ya WebM upload kar sakte hain." }, 400);
  }

  if (file.size > MAX_BYTES) {
    return jsonResponse({ ok: false, error: "File 12 MB se badi hai. Compress karke upload karein." }, 413);
  }

  const ext = (mime.split("/")[1] || "bin").replace("jpeg", "jpg");
  const safeBase = (file.name || "media")
    .replace(/\.[^.]+$/, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 32) || "asset";

  const key = `${folder}/${Date.now()}-${safeBase}.${ext}`;
  const bytes = await file.arrayBuffer();

  await env.MEDIA_BUCKET.put(key, bytes, {
    httpMetadata: {
      contentType: mime,
      cacheControl: "public, max-age=31536000, immutable",
    },
  });

  return jsonResponse({
    ok: true,
    key,
    url: `/api/media/${key}`,
    size: file.size,
    type: mime,
  }, 201);
}
