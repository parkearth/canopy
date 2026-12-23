import { profiles, byName, species } from "../botany.js";
import { botanical } from "../arbor.js";
import assert from "node:assert/strict";
import fs from "node:fs";
const [dict, rows] = JSON.parse(fs.readFileSync("trees.json"));
const counts = new Map();
for (const row of rows)
  if (row[2] !== 2) {
    let name = dict[row[6]];
    counts.set(name, (counts.get(name) || 0) + 1);
  }
assert.equal(byName.size, 480);
assert.deepEqual(
  [...counts.values()].sort((a, b) => b - a).slice(0, 100),
  profiles.slice(0, 100).map((p) => counts.get(p.name)),
);
const sum = profiles.reduce((n, p) => n + counts.get(p.name), 0);
assert.equal(sum, 174744);
const frames = JSON.parse(fs.readFileSync("plates/frames.json"));
assert.equal(frames.length, 480);
for (const [i, p] of frames.entries()) {
  const area =
    Math.abs(
      p.reduce(
        (s, x, j) =>
          j % 2
            ? s
            : s + x * p[(j + 3) % p.length] - p[j + 1] * p[(j + 2) % p.length],
        0,
      ),
    ) / 2;
  assert(area > 50000 && area < 120000, "Plate " + i + ": " + area);
}
const noop = new Proxy({}, { get: () => () => noop });
globalThis.document = { createElement: () => ({ getContext: () => noop }) };
let num = 0,
  peak = 0;
for (const p of profiles) {
  assert(p.mark && p.leaf && p.radius && p.stem);
  const phases = new Set();
  for (let m = 1; m <= 12; m++) {
    const t = species({ name: p.name, x: 0, z: 0, h: 10, w: 0.25 }, m);
    phases.add(t.ph.label);
    assert(t.shade > 0 && t.shade <= 1 && /^#[a-f0-9]{6}$/i.test(t.color));
    const g = botanical([t], undefined, m === 4);
    let total = 0;
    for (const mesh of g.children) {
      assert(mesh.instanceMatrix.array.every(Number.isFinite));
      assert(mesh.instanceColor.array.every(Number.isFinite));
      total += mesh.count;
      mesh.dispose();
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
    assert(total > 20);
    peak = Math.max(peak, total);
    num++;
  }
  assert(phases.size > 1);
}
console.log({ sum, num, peak, frames: frames.length });
