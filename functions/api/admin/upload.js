import { jsonResponse, requireAdmin, cleanText } from "../../_lib/auth.js";

const ALLOWED_FOLDERS = new Set(["products", "gallery", "reels", "audio"]);
const MAX_BYTES = 15 * 1024 * 1024; // 15 MB

const MIME_TO_EXT = {
  "image/webp": "webp",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/avif": "avif",
  "audio/mpeg": "mp3",
  "audio/mp3": "mp3",
  "audio/mp4": "m4a",
  "audio/aac": "m4a",
  "audio/wav": "wav",
  "audio/webm": "webm",
  "audio/ogg": "ogg",
  "video/mp4": "mp4",
  "video/webm": "webm",
};

export async function onRequestPost({ request, env }) {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;

  if (!env.MEDIA) {
    return jsonResponse({
      ok: false,
      r2_missing: true,
      error: "Cloudflare R2 abhi active nahi hai — Zero-R2 Export mode use karein.",
    }, 503);
  }

  let fd;
  try { fd = await request.formData(); } catch { return jsonResponse({ ok: false, error: "Invalid multipart form" }, 400); }

  const file = fd.get("file");
  const folderRaw = cleanText(fd.get("folder"), 20).toLowerCase();
  const folder = ALLOWED_FOLDERS.has(folderRaw) ? folderRaw : "products";

  if (!file || typeof file.arrayBuffer !== "function") {
    return jsonResponse({ ok: false, error: "File missing" }, 400);
  }
  if (file.size > MAX_BYTES) {
    return jsonResponse({ ok: false, error: "File 15 MB se badi hai. Compress karke upload karein." }, 413);
  }

  const contentType = (file.type || "application/octet-stream").split(";")[0].trim().toLowerCase();
  const ext = MIME_TO_EXT[contentType] || cleanText((file.name || "").split(".").pop(), 8).toLowerCase() || "bin";
  const safeBase = cleanText((file.name || "media").replace(/\.[^.]+$/, ""), 42)
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, "-")
    .replace(/^-+|-+$/g, "") || "asset";

  const key = `${folder}/${safeBase}-${Date.now().toString(36)}.${ext}`;
  const buf = await file.arrayBuffer();

  await env.MEDIA.put(key, buf, {
    httpMetadata: {
      contentType,
      cacheControl: "public, max-age=31536000, immutable",
    },
  });

  return jsonResponse({
    ok: true,
    key,
    url: `/api/media/${key}`,
    size: file.size,
    contentType,
  }, 201);
}
