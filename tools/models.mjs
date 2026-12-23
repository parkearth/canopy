import { catalog } from "../catalog.js";
import { specimen } from "../specimen.js";
import fs from "node:fs";
import assert from "node:assert/strict";
const set = new Set(
  JSON.parse(fs.readFileSync("fauna.json")).flatMap((a) =>
    a[2].map((r) => r[0]),
  ),
);
assert.equal(set.size, 73);
import { areas } from "../ecology.js";
for (const a of areas) for (const n of a.species) set.add(n);
assert.equal(set.size, 81);
for (const name of set) {
  assert.ok(catalog[name]);
  for (const lod of [false, true]) {
    const m = specimen(name, lod);
    for (let t of [0, 1, 2.8]) {
      m.motion(t, +(t > 1), 0.7);
      m.root.updateMatrixWorld();
      m.root.traverse((o) => {
        assert.ok(o.matrixWorld.elements.every(Number.isFinite));
        if (o.geometry)
          assert.ok(
            o.geometry.attributes.position.array.every(Number.isFinite),
          );
      });
    }
    m.dispose();
  }
}
console.log("81 species, 2 detail levels, 3 motion samples OK");
