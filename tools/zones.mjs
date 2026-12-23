import fs from "node:fs";
import assert from "node:assert/strict";
import { contains } from "../util.js";
const read = (f) => JSON.parse(fs.readFileSync(f + ".json"));
const list = read("zones/index");
assert.equal(list.length, 12);
const source = read("trees")[1];
const keys = new Set(source.map((r) => JSON.stringify(r.slice(0, 4))));
let total = 0,
  lamps = 0,
  sites = 0,
  animals = 0,
  tiles = 0;
for (const z of list) {
  const base = "zones/" + z.id + "/",
    [d, rows] = read(base + "trees");
  assert(contains(z.ring, ...z.home), z.name);
  assert(rows.some((r) => d[r[5]] === z.park && r[2] === 1));
  for (const r of rows) assert(keys.delete(JSON.stringify(r.slice(0, 4))));
  assert.equal(z.n, rows.filter((r) => r[2] !== 2).length);
  total += z.n;
  for (const i of z.adj) assert(list[i - 1].adj.includes(z.id));
  let n = 0;
  for (const k of read(base + "lamps/index"))
    n += read(base + "lamps/" + k).length;
  assert.equal(z.lamps, n);
  lamps += n;
  const a = read(base + "fauna");
  assert.equal(a.length, z.sites);
  sites += a.length;
  animals += a.reduce((p, r) => p + r[2].length, 0);
  assert.equal(read(base + "map").length, 3);
  for (const k of read(base + "city/index")) {
    assert.equal(read(base + "city/" + k).length, 3);
    tiles++;
  }
}
assert.equal(keys.size, 0);
assert.deepEqual([total, lamps, sites, animals], [174807, 138606, 281, 3110]);
const roads = read("address/roads");
let addresses = 0;
const ds = new Set();
for (const i of new Set(Object.values(roads))) {
  const group = read("address/" + i);
  for (const [r, arr] of Object.entries(group)) {
    assert.equal(roads[r], i);
    for (const [d, n, x, z] of arr) {
      assert(n && Number.isFinite(x + z) && list[d - 1]);
      ds.add(d);
      addresses++;
    }
  }
}
assert.equal(ds.size, 12);
assert.equal(addresses, 255360);
assert(
  read("address/" + roads["市府路"])["市府路"].some(
    ([i, n]) => i === 2 && n === "1",
  ),
);
for (let i = 0; i < 64; i++) read("zones/id/" + i);
console.log({ total, lamps, sites, animals, tiles, addresses });
