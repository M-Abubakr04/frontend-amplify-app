// Very small service worker for basic PWA installability and
// offline support for already visited pages.

const CACHE_NAME = "trainer-metrics-cache-v2";

// Core routes/assets pre-cached on install for offline support.
const CORE_ASSETS = [
  "/",
  "/offline-demo",
  "/groups",
  "/profile-list",
  "/favicon.ico",
  "/favicon.svg",
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)),
        ),
      ),
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const request = event.request;

  // Only handle GET requests for same-origin.
  if (request.method !== "GET" || new URL(request.url).origin !== self.origin) {
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) {
        // Return cached response and update in background.
        event.waitUntil(
          fetch(request)
            .then((response) =>
              caches.open(CACHE_NAME).then((cache) => {
                cache.put(request, response.clone());
              }),
            )
            .catch(() => {
              // Ignore network errors during background update.
            }),
        );
        return cached;
      }

      // Network-first, then cache the response.
      return fetch(request)
        .then((response) => {
          const clone = response.clone();
          caches
            .open(CACHE_NAME)
            .then((cache) => cache.put(request, clone))
            .catch(() => {});
          return response;
        })
        .catch(() => {
          // If offline and not cached, just fail silently.
          return caches.match("/");
        });
    }),
  );
});
