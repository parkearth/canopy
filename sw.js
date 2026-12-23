const prefix = "canopy2-" + self.registration.scope + "-",
  version = prefix + "321";
const files = [
  "./",
  "index.html",
  "entry.js",
  "entry.css",
  "180.png",
  "ink.css",
  "paper.svg",
  "taipei.webp",
  "geo.js",
  "util.js",
  "zones/index.json",
  "192.png",
  "512.png",
  "app.webmanifest",
];
self.addEventListener("install", (e) =>
  e.waitUntil(
    caches
      .open(version)
      .then((c) => c.addAll(files))
      .then(() => self.skipWaiting()),
  ),
);
self.addEventListener("activate", (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith(prefix) && k !== version)
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  ),
);
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (!u.href.startsWith(self.registration.scope) || e.request.method !== "GET")
    return;
  if (u.pathname.endsWith("/forest.html")) u.search = "";
  e.respondWith(
    (async () => {
      const cache = await caches.open(version),
        old = await cache.match(u.href);
      if (old) return old;
      const res = await fetch(u.href);
      if (res.ok) await cache.put(u.href, res.clone()).catch(() => {});
      return res;
    })(),
  );
});
