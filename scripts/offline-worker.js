/* global release */
const root = self.registration.scope;
const prefix = "archmage-" + root + "-";
const name = prefix + release.version;
const urls = new Set(release.files.map((path) => new URL(path, root).href));
self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      if (!urls.size) return;
      try {
        const cache = await caches.open(name);
        // Limit the number of simultaneous requests on mobile connections.
        const files = [...urls];
        for (let i = 0; i < files.length; i += 8) {
          await cache.addAll(
            files
              .slice(i, i + 8)
              .map((u) => new Request(u, { cache: "reload" })),
          );
        }
      } catch (error) {
        await caches.delete(name);
        throw error;
      }
    })(),
  );
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) {
        if (key.startsWith(prefix) && key !== name) await caches.delete(key);
      }
      if (urls.size) await self.clients.claim();
      else await self.registration.unregister();
    })(),
  );
});
self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET" || !urls.size || request.headers.has("range"))
    return;
  const url = new URL(request.url);
  url.search = "";
  if (url.href === root && request.mode === "navigate")
    url.pathname += "index.html";
  if (!urls.has(url.href)) return;
  event.respondWith(
    (async () => {
      const cached = await caches.match(url.href, { cacheName: name });
      if (request.mode !== "navigate" && cached) return cached;
      try {
        return await fetch(request);
      } catch (err) {
        if (cached) return cached;
        throw err;
      }
    })(),
  );
});
