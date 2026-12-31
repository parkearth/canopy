const prefix = "canopy2-" + self.registration.scope + "-",
  version = prefix + "3150";
const files = [
  "./",
  "index.html",
  "activities.js","slides.js","motion312.js", "equipment.js", "apparatus.js",
  "zones/protected-index.json",
  "protected.js",
  "footing.js",
  "relief.js",
  "layers313.js",
  "path314.js","sun314.js","atlas314.js",
  "city315.js",
  "foundation.js",
  "sylvan.js",
  "protected.css",
  ...["male", "female", "deer", "herbalist"].map(
    (n) => "players/" + n + ".webp",
  ),
  "entry.js",
  "roam.css",
  "roam.js",
  "stride.js",
  "contact.js",
  "micro.js",
  "vendor/GLTFLoader.js",
  "vendor/BufferGeometryUtils.js",
  "entry.css",
  "canopy330-180.png",
  "ink.css",
  "metal33.css",
  "ecology.js",
  "habitat.js",
  "rhythm.js",
  "photos.json",
  ...Array.from({ length: 8 }, (_, i) => "photos/mammal" + i + ".webp"),
  "street.webp",
  "geo.js",
  "util.js",
  "zones/index.json",
  "canopy330-192.png",
  "canopy330-512.png",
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
