const STATIC_CACHE = "madar-static-v3";
const RUNTIME_MEDIA_CACHE = "madar-public-media-v3";
const OFFLINE_URL = "/offline";
const PRECACHE_URLS = [
  OFFLINE_URL,
  "/brand/madar_app_icon_192.png",
  "/brand/madar_app_icon_512.png",
  "/brand/madar_logo_primary.png",
  "/brand/madar_logo_dark.png",
];

const PRIVATE_PREFIXES = ["/admin", "/dashboard", "/auth"];
const PUBLIC_ORDER_IMAGE_RE = /^\/api\/orders\/[^/]+\/image$/;

function isPrivateOrDynamicApi(pathname) {
  if (
    PRIVATE_PREFIXES.some(
      (prefix) => pathname === prefix || pathname.startsWith(prefix + "/"),
    )
  ) {
    return true;
  }
  if (pathname === "/api" || pathname.startsWith("/api/")) {
    return !PUBLIC_ORDER_IMAGE_RE.test(pathname);
  }
  return false;
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter(
              (key) => key !== STATIC_CACHE && key !== RUNTIME_MEDIA_CACHE,
            )
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("message", (event) => {
  const data = event.data;
  if (!data || typeof data !== "object") return;
  if (data.type === "SKIP_WAITING") {
    self.skipWaiting();
  } else if (data.type === "CLEAR_USER_CACHE") {
    // Purge runtime caches while preserving the versioned static shell.
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== STATIC_CACHE)
          .map((key) => caches.delete(key)),
      ),
    );
  }
});

async function staleWhileRevalidate(cacheName, request) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  const networkPromise = fetch(request)
    .then((response) => {
      if (response.ok && response.type === "basic") {
        cache.put(request, response.clone());
      }
      return response;
    })
    .catch(() => null);

  if (cached) {
    return cached;
  }
  const fresh = await networkPromise;
  return fresh || Response.error();
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Strictly bypass private, authenticated, admin, dashboard, auth, and non-public API routes.
  if (isPrivateOrDynamicApi(url.pathname)) {
    return;
  }

  // Public navigation: network-first with safe offline fallback page.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(async () => {
        const cached = await caches.match(OFFLINE_URL);
        return cached || Response.error();
      }),
    );
    return;
  }

  // Immutable Next.js build assets & optimized brand imagery.
  const isStaticAsset =
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/brand/");

  if (isStaticAsset) {
    event.respondWith(staleWhileRevalidate(STATIC_CACHE, request));
    return;
  }

  // Public order thumbnails: stale-while-revalidate for fast repeat views on weak mobile networks.
  if (PUBLIC_ORDER_IMAGE_RE.test(url.pathname)) {
    event.respondWith(staleWhileRevalidate(RUNTIME_MEDIA_CACHE, request));
  }
});
