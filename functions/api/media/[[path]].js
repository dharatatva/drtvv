export async function onRequestGet({ params, env }) {
  if (!env.MEDIA_BUCKET) {
    return new Response("R2 binding MEDIA_BUCKET missing", { status: 500 });
  }
  const key = Array.isArray(params.path) ? params.path.join("/") : String(params.path || "");
  if (!key || key.includes("..")) {
    return new Response("Invalid media path", { status: 400 });
  }

  const obj = await env.MEDIA_BUCKET.get(key);
  if (!obj) {
    return new Response("Not found", { status: 404 });
  }

  const headers = new Headers();
  obj.writeHttpMetadata(headers);
  headers.set("ETag", obj.httpEtag);
  headers.set("Cache-Control", "public, max-age=31536000, immutable");
  return new Response(obj.body, { status: 200, headers });
}
