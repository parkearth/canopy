import { contains } from "./util.js";
export const params = new URLSearchParams(location.search);
for (const [n, v] of new URLSearchParams(location.hash.slice(1)))
  if (n !== "d") params.set(n, v);
export const key = +params.get("d");
export const path = "zones/" + key + "/";
export async function json(url) {
  const r = await fetch(url);
  if (!r.ok) throw Error(url);
  return r.json();
}
export const zones = await json("zones/index.json");
export const zone = zones[key - 1];
export const inside = (d, p) => contains(d.ring, p.x, p.z);
export const region = (p) =>
  zones.find(
    (d) =>
      p.x >= d.bounds[0] &&
      p.x <= d.bounds[2] &&
      p.z >= d.bounds[1] &&
      p.z <= d.bounds[3] &&
      inside(d, p),
  );
export function home(d) {
  return { x: d.home[0], z: d.home[1] };
}
export function initial() {
  if (!zone) {
    location.replace("./");
    throw Error("請先選區");
  }
  const p = { x: +params.get("x"), z: +params.get("z") };
  return params.has("x") &&
    params.has("z") &&
    Number.isFinite(p.x + p.z) &&
    p.x > zone.bounds[0] - 200 &&
    p.x < zone.bounds[2] + 200 &&
    p.z > zone.bounds[1] - 200 &&
    p.z < zone.bounds[3] + 200
    ? p
    : home(zone);
}
let busy = false;
export async function enter(d, p = home(d), opts = {}) {
  if (busy) return;
  busy = true;
  try {
    const base = "zones/" + d.id + "/";
    const urls = [
      "trees.json",
      "protected.json",
      "city/index.json",
      "fauna.json",
      "equipment.json",
      "lamps/index.json",
      "../../forest.html",
    ];
    const offline = !navigator.onLine;
    async function resource(k) {
      const url = new URL(base + k, location.href);
      const r = offline ? await caches.match(url.href) : await fetch(url.href);
      if (!r?.ok) throw Error(k);
      return r;
    }
    if (offline) {
      const [city, lamps] = await Promise.all(
        ["city", "lamps"].map((k) =>
          resource(k + "/index.json").then((r) => r.json()),
        ),
      );
      for (const [kind, keys, size] of [
        ["city", city, 1000],
        ["lamps", lamps, 2000],
      ])
        for (const k of keys) {
          const [x, z] = k.split("_").map(Number);
          if (
            x * size <= p.x + 560 &&
            (x + 1) * size >= p.x - 560 &&
            z * size <= p.z + 560 &&
            (z + 1) * size >= p.z - 560
          )
            urls.push(kind + "/" + k + ".json");
        }
    }
    await Promise.all(
      urls.map(async (k) => {
        const r = await resource(k);
        if (!r.ok) throw Error(k);
        await r.arrayBuffer();
      }),
    );
    const q = new URLSearchParams({
      x: p.x.toFixed(1),
      z: p.z.toFixed(1),
      ...opts,
    });
    location.assign("./forest.html?d=" + d.id + "#" + q);
  } catch (e) {
    busy = false;
    throw e;
  }
}
addEventListener("pageshow", () => (busy = false));
if ("serviceWorker" in navigator)
  navigator.serviceWorker.register("./sw.js").catch(() => {});
