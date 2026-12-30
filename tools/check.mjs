import fs from "node:fs";
import assert from "node:assert/strict";
import { solar, route, contains } from "../util.js";
const data = (n) => JSON.parse(fs.readFileSync(n + ".json"));
let [dict, trees] = data("trees");
assert.ok(trees.length > 100000);
let ids = [new Set(), new Set(), new Set()];
for (let r of trees) {
  assert.ok(Number.isFinite(r[0] + r[1]));
  ids[r[2]].add(r[3]);
}
let buildings = new Map(),
  streets = new Map();
for (let k of data("city/index")) {
  let [b, r, l] = data("city/" + k);
  for (let [i, h, src, p] of b) {
    assert.ok(h > 0 && p.length >= 8);
    buildings.set(i, src);
  }
  for (let row of r)
    if (["-1_-1", "-1_0", "0_-1", "0_0", "1_-1", "1_0"].includes(k)) {
      row[4] = row[4].map((n) => n / 10);
      streets.set(row[0], row);
    }
}
console.log(
  "IDs by category",
  ids.map((a) => a.size),
  "building ways",
  buildings.size,
  [0, 1, 2].map((i) => [...buildings.values()].filter((k) => k === i).length),
);
assert.ok(solar("2026-06-21", 720).alt > 85);
assert.ok(solar("2026-12-22", 0).alt < 0);
assert.ok(solar("2026-12-22", 540).x > 0 && solar("2026-12-22", 900).x < 0);
assert.ok(contains([0, 0, 10, 0, 10, 10, 0, 10], 2, 2));
let sample = route(
  [...streets.values()],
  { x: 310, z: -330 },
  { x: 620, z: -30 },
  () => 1,
  0,
);
console.log(sample.length, sample.cover);
assert.ok(sample.length > 420 && sample.cover === 1);
console.log("Sample distance", sample.length, "m");
const lightTiles = data("lamps/index");
let lights = 0,
  fallback = 0;
for (const key of lightTiles)
  for (const [x, z, id, dist, count, height] of data("lamps/" + key)) {
    assert.equal(key, Math.floor(x / 2000) + "_" + Math.floor(z / 2000));
    assert.ok(Number.isFinite(height));
    lights++;
    if (height < 2 || height > 35) fallback++;
  }
console.log({ lights, fallback, lightTiles: lightTiles.length });
assert.ok(lights > 100000);
for (let file of [
  "white.js",
  "vendor/draco_decoder.wasm",
  "vendor/draco_wasm_wrapper.js",
  "lighting.js",
  "climate.js",
])
  assert.ok(fs.existsSync(file));
assert.deepEqual(data("start"), [
  dict,
  trees.filter((r) => Math.abs(r[0] - 310) < 525 && Math.abs(r[1] - 317) < 525),
]);
assert.deepEqual(
  data("lamps/start"),
  ["-1_-1", "-1_0", "0_-1", "0_0"]
    .flatMap((k) => data("lamps/" + k))
    .filter(([x, z]) => Math.abs(x - 310) < 525 && Math.abs(z + 317) < 525),
);
const audit = data("tools/report");
assert.equal(lights, audit.total["保留"] + audit.total["保留估高"]);
assert.equal(fallback, audit.total["保留估高"]);
const sampleLamps = lightTiles
  .flatMap((k) => data("lamps/" + k))
  .filter(
    ([x, z]) => Math.abs(x - 3525.9) <= 525 && Math.abs(z + 694.34) <= 525,
  );
assert.equal(
  sampleLamps.length,
  audit.treeArea["保留"] + audit.treeArea["保留估高"],
);
console.log("SYT005001641", sampleLamps.length, "ground lights");
for (const f of ["deck.js", "style.css", "index.html"])
  assert.ok(fs.existsSync(f));
if (Object.values(audit.total).reduce((a, b) => a + b, 0) === 145919) {
  assert.equal(lights, 138606);
  assert.equal(sampleLamps.length, 1229);
  assert.equal(data("lamps/start").length, 1721);
}
const excluded = data("tools/omitted");
assert.equal(excluded.length, audit.total.路廊密集列);
assert.ok(excluded.every((r) => r[4] || r[5]));
const bio = data("fauna"),
  obs = bio.flatMap((a) => a[2]);
assert.equal(bio.length, 281);
assert.equal(obs.length, 5109);
assert.equal(new Set(obs.map((r) => r[0])).size, 73);
assert.ok(
  obs.every(
    (r) =>
      ["2024","2025"].includes(r[2].slice(0,4)) &&
      ["bird", "hawk", "egret", "duck", "snake", "turtle"].includes(r[1]),
  ),
);
assert.ok(
  bio.every(([x, z]) => x >= -7100 && x <= 10000 && z >= -19000 && z <= 7400),
);
const atlas = data("photos");
for (const [file, author, license, source] of Object.values(atlas)) {
  assert.ok(
    fs.existsSync(file) &&
      author &&
      license &&
      source.startsWith("https://commons.wikimedia.org/"),
  );
}
console.log(
  "Photo entries",
  Object.keys(atlas).length,
  "tree records covered",
  trees.filter(
    (r) => r[2] !== 2 && atlas[dict[r[6]] === "欖仁" ? "欖仁樹" : dict[r[6]]],
  ).length,
);
console.log("Wildlife records", obs.length);
const names = [...new Set(obs.map((r) => r[0]))];
assert.equal(new Set(names.map((n) => atlas[n][0])).size, 73);
for (const n of names) assert.match(atlas[n][2], /^(CC|Public domain)/);
