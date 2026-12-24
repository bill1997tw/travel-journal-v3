const CACHE_NAME = "voyage-book-shell-v120";
const APP_SHELL = [
  "./",
  "./index.html",
  "./index.css?v=v59",
  "./cloud-sync.css?v=v40",
  "./app-entry.css?v=v35",
  "./mobile-viewport.css?v=v6",
  "./favorites-v2.css?v=v3",
  "./daily-tools.js?v=v1",
  "./workspace-memory.js?v=v2",
  "./app.js?v=v67",
  "./media-uploader.js?v=v4",
  "./account-cloud-share.js?v=v18",
  "./account-favorites.js?v=v12",
  "./assistant.js?v=v9",
  "./assistant.css?v=v1",
  "./tag-chips.js?v=v1",
  "./itinerary-time.js?v=v1",
  "./app-entry.js?v=v42",
  "./mobile-viewport.js?v=v5",
  "./trip-identity.js?v=v1",
  "./local-account-vault.js?v=v3",
  "./cloud-sync.js?v=v51",
  "./exchange-rate.js?v=v2",
  "./itinerary-print.js?v=v1",
  "./sample-trip.js?v=v1",
  "./appearance-sync.js?v=v1",
  "./trip-backup.js?v=v1",
  "./supabase-config.js",
  "./manifest.webmanifest",
  "./assets/app-icon.svg",
  "./assets/kyoto_street.png",
  "./assets/paris_cafe.png",
  "./assets/swiss_alps.png"
];

const NETWORK_FIRST_EXTENSIONS = new Set([
  ".html",
  ".css",
  ".js",
  ".json",
  ".webmanifest"
]);

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;

  const requestUrl = new URL(event.request.url);
  const pathname = requestUrl.pathname || "";
  if (requestUrl.origin !== self.location.origin || pathname.startsWith("/api/") ||
      event.request.headers.has("authorization") || event.request.headers.has("x-api-key")) return;
  const extensionMatch = pathname.match(/\.[a-z0-9]+$/i);
  const extension = extensionMatch ? extensionMatch[0].toLowerCase() : "";
  const isNavigationRequest = event.request.mode === "navigate";
  const shouldUseNetworkFirst = isNavigationRequest || NETWORK_FIRST_EXTENSIONS.has(extension);

  if (shouldUseNetworkFirst) {
    event.respondWith(
      fetch(new Request(event.request, { cache: "reload" }))
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const responseClone = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(event.request, responseClone);
            });
          }
          return networkResponse;
        })
        .catch(async () => {
          const cachedResponse = await caches.match(event.request);
          return cachedResponse || caches.match("./index.html");
        })
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      if (cachedResponse) {
        return cachedResponse;
      }

      return fetch(event.request)
        .then((networkResponse) => {
          if (!networkResponse || networkResponse.status !== 200 || networkResponse.type !== "basic") {
            return networkResponse;
          }

          const responseClone = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseClone);
          });
          return networkResponse;
        })
        .catch(() => caches.match("./index.html"));
    })
  );
});
