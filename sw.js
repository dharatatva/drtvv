const CACHE_NAME = "dharatatva-v3";
const CORE = [
  "./",
  "./index.html",
  "./css/style.css?v=3",
  "./js/config.js?v=3",
  "./js/data.js?v=3",
  "./js/audio.js?v=3",
  "./js/app.js?v=3",
  "./assets/logo.svg",
  "./assets/images/parchment-bg.webp"
];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME)
      .then((c) => c.addAll(CORE).catch(() => {}))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return;

  const isAsset = /\.(webp|png|jpg|jpeg|svg|woff2?|mp3|mp4)$/i.test(url.pathname);
  if (isAsset) {
    // Cache-first for static media
    e.respondWith(
      caches.match(e.request).then((cached) => cached || fetch(e.request).then((res) => {
        if (res && res.status === 200) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(e.request, clone));
        }
        return res;
      }))
    );
  } else {
    // Network-first for HTML/CSS/JS so updates reflect immediately!
    e.respondWith(
      fetch(e.request).then((res) => {
        if (res && res.status === 200) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(e.request, clone));
        }
        return res;
      }).catch(() => caches.match(e.request))
    );
  }
});
