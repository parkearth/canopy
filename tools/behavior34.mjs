import fs from "node:fs";
import assert from "node:assert/strict";
import { profiles, activity } from "../rhythm.js";
import { catalog } from "../catalog.js";
import { specimen } from "../specimen.js";
import { habitat } from "../habitat.js";
globalThis.matchMedia = () => ({ matches: false });
const { update } = await import("../wild.js");
const atlas = JSON.parse(fs.readFileSync("photos.json"));
assert.equal(Object.keys(profiles).length, 81);
assert.equal(
  new Set(Object.keys(profiles).map((name) => atlas[name][0])).size,
  81,
);
const s = {
  bld: [[1, 13, 1, [-2, -2, 2, -2, 2, 2, -2, 2]]],
  land: [[2, 1, 0, [6, -12, 25, -12, 25, 18, 6, 18]]],
  roads: [[1, 1, 0, 0, [-16, -12, -16, 20]]],
  trees: [
    { x: -4, z: -2, h: 8, r: 2 },
    { x: -5, z: 10, h: 13, r: 2 },
  ],
  sun: { y: 1 },
};
let count = 0;
for (const [name, p] of Object.entries(catalog)) {
  const pr = profiles[name];
  assert(pr, name);
  assert(fs.existsSync(atlas[name][0]), name);
  if (p.mode === "mammal")
    assert(atlas[name][4].startsWith("https://creativecommons.org/"));
  if (pr.light === "N") assert(activity(pr, -0.7) > activity(pr, 0.7));
  if (pr.light === "D") assert(activity(pr, -0.7) < activity(pr, 0.7));
  const a = { x: 0, z: 0, index: 0, rows: [[name]] };
  const h = habitat(a, s, p);
  assert(h.valid);
  if (pr.habitat === "water") assert(h.swim, name);
  if (name === "赤腹松鼠") assert(h.trunk);
  if (name === "五色鳥") assert(h.from.y > 5 && h.to.y > 5);
  const m = { s, home: h, model: specimen(name) };
  for (const y of [0.8, 0.01, -0.7]) {
    s.sun.y = y;
    for (let i = 0; i < 180; i++) {
      update(m, 0.1);
      const root = m.model.root;
      assert(
        [...root.position.toArray(), ...root.quaternion.toArray()].every(
          Number.isFinite,
        ),
        name,
      );
      if (Math.abs(root.position.x) < 1.95 && Math.abs(root.position.z) < 1.95)
        assert(root.position.y >= 13, name + " roof");
      count++;
    }
  }
  m.model.dispose();
}
console.log("81 species, three light levels, checked samples", count);
