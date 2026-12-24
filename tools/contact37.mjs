import assert from "node:assert/strict";
import { contacts } from "../contact.js";
const env = {
  trees: [{ x: -4, z: 0, h: 12, w: 0.4 }],
  bld: [[1, 15, 1, [2, -10, 9, -10, 9, 10, 2, 10, 2, -10]]],
  land: [[1, 1, 0, [-5, 6, 1, 6, 1, 9, -5, 9, -5, 6]]],
  roads: [],
  lights: true,
  lamps: [{ x: 0, z: -3 }],
};
const nav = contacts(env);
nav.refresh(0, 0);
assert(nav.blocked(3, 0));
assert(nav.boom(0, 0, 1, 0, 5) < 1.9);
assert.equal(nav.boom(0, 0, -1, 0, 5), 5);
for (const r of [0.43, 1.01]) {
  const p = { x: 0, z: 0 };
  nav.move(p, 4, 2, r);
  assert(p.x <= 2 - r && p.z > 1.9);
  for (const [x, z, limit] of [
    [-10, 0, 3.56 - r],
    [0, 10, 6 - r],
    [0, -10, 2.86 - r],
  ]) {
    const p = { x: 0, z: 0 };
    nav.move(p, x, z, r);
    assert(Math.hypot(p.x, p.z) <= limit + 0.001);
  }
  const a = { x: -1, z: 1 };
  for (let i = 0; i < 500; i++) {
    nav.move(a, 0.6 * Math.cos(i * 0.41), 0.58 * Math.sin(i * 0.19), r);
    assert(!nav.blocked(a.x, a.z, true, r - 0.005));
  }
}
console.log(
  "Passed: walls, water, lamps, trunks, 1,000 mixed steps and camera boom.",
);
