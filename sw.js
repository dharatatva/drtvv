/**
 * Dharatatva PWA Service Worker (v27)
 * - Bypass /api/admin/*, /api/orders, /api/razorpay-webhook, and all non-GET requests
 * - Network-First with cache fallback for HTML & /api/catalog (fresh prices + offline resilience)
 * - Cache-First for static assets (css/, js/, assets/, /api/media/) for 0 KB repeat loads
 */
const CACHE_STATIC = "dt-static-v27";
const CACHE_RUNTIME = "dt-runtime-v27";

const PRECACHE_URLS = [
  "/",
  "/index.html",
  "/manifest.json",
  "/css/step1.css?v=27",
  "/js/data.js?v=14",
  "/js/audio.js?v=14",
  "/js/step1.js?v=27",
  "/assets/logo.svg",
  "/assets/icons/icon-192.png",
  "/assets/images/parchment-bg.webp",
  "/assets/images/ayurveda-roots-bg.webp"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_STATIC)
      .then((cache) => cache.addAll(PRECACHE_URLS).catch(() => {}))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k !== CACHE_STATIC && k !== CACHE_RUNTIME)
          .map((k) => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Never cache Admin, Orders, or Webhooks
  if (
    url.pathname.startsWith("/admin") ||
    url.pathname.startsWith("/api/admin") ||
    url.pathname.startsWith("/api/orders") ||
    url.pathname.startsWith("/api/razorpay") ||
    url.pathname.startsWith("/p/")
  ) {
    return;
  }

  // Network-First for HTML navigations & live /api/catalog
  if (
    req.mode === "navigate" ||
    url.pathname === "/" ||
    url.pathname.endsWith(".html") ||
    url.pathname === "/api/catalog"
  ) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_RUNTIME).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match(req).then((hit) => hit || caches.match("/index.html")))
    );
    return;
  }

  // Cache-First for CSS, JS, WebP/PNG/SVG assets, and Cloudflare R2 /api/media/
  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE_RUNTIME).then((c) => c.put(req, copy));
        }
        return res;
      });
    })
  );
});
