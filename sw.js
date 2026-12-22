const prefix = "canopy2-" + self.registration.scope + "-",
  cache = prefix + "250";
const files = [
  "./",
  "index.html",
  "app.js",
  "deck.js",
  "wild.js",
  "specimen.js",
  "catalog.js",
  "still.js",
  "fauna.json",
  "atlas.js",
  "photos.json",
  "climate.js",
  "lighting.js",
  "white.js",
  "vendor/draco_decoder.wasm",
  "vendor/draco_wasm_wrapper.js",
  "lamps/index.json",

  "util.js",
  "terrain.js",
  "render.js",
  "style.css",
  "app.webmanifest",
  "512.png",
  "192.png",
  "start.json",
  "detail.js",
  "lamps/start.json",
  "city/index.json",
  "city/-1_-1.json",
  "city/-1_0.json",
  "city/0_-1.json",
  "city/0_0.json",
  "vendor/three.module.min.js",
  "vendor/OrbitControls.js",
];
self.addEventListener("install", (e) =>
  e.waitUntil(caches.open(cache).then((c) => c.addAll(files))),
);
self.addEventListener("activate", (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((a) =>
        Promise.all(
          a
            .filter((k) => k.startsWith(prefix) && k !== cache)
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  ),
);
self.addEventListener("fetch", (e) => {
  let u = e.request.url;
  if (!u.startsWith(self.registration.scope) || e.request.method !== "GET")
    return;
  e.respondWith(
    (async () => {
      let c = await caches.open(cache),
        r = await c.match(e.request);
      if (r) return r;
      let res = await fetch(e.request);
      if (
        res.ok &&
        (u.endsWith("/trees.json") ||
          u.includes("/city/") ||
          u.includes("/photos/") ||
          u.includes("/lamps/"))
      )
        await c.put(e.request, res.clone()).catch(() => {});
      return res;
    })(),
  );
});
