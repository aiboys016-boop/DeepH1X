const CACHE_NAME = "deeph1x-shell-v1";
const STATIC_ASSETS = [
  "/manifest.webmanifest",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/apple-touch-icon.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  // Never intercept cross-origin requests (Supabase auth/rest, Google Fonts, etc.)
  if (url.origin !== self.location.origin) return;

  // Cache-first only for static icons and manifest
  if (
    url.pathname.startsWith("/icons/") ||
    url.pathname === "/manifest.webmanifest"
  ) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
            }
            return res;
          })
      )
    );
    return;
  }

  // Network-first for navigations so fresh Rule 65 data & auth always load
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(() =>
        new Response(
          "<!doctype html><html lang='en'><head><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'><title>DeepH1X — Offline</title><style>body{font-family:system-ui,sans-serif;background:#f3f7f6;color:#112726;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;padding:24px;text-align:center}button{margin-top:16px;padding:10px 18px;border:0;border-radius:8px;background:#112726;color:#fff;font-weight:600;cursor:pointer}</style></head><body><main><h1>You are offline</h1><p>Reconnect to the internet to open DeepH1X and sync your pharmacy registers.</p><button onclick='location.reload()'>Retry</button></main></body></html>",
          { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } }
        )
      )
    );
  }
});
