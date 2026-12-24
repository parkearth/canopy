import assert from "node:assert/strict";
import { specimen } from "../specimen.js";
import { habitat, aerial } from "../habitat.js";
import { catalog } from "../catalog.js";
globalThis.matchMedia = () => ({ matches: false });
const { update } = await import("../wild.js");
for (const [name, p] of Object.entries(catalog)) {
  const s = { sun: { y: 0.75 }, bld: [], land: [], roads: [], trees: [] };
  const home = habitat({ x: 0, z: 0, index: 0, rows: [[name]] }, s, p);
  const m = { model: specimen(name), home, s };
  update(m, 0.03);
  const pos = m.model.root.position.clone();
  s.player = {
    x: pos.x - 1,
    z: pos.z,
    speed: 3,
    blocked: () => false,
    inWater: () => true,
  };
  for (let i = 0; i < 20; i++) update(m, 0.04);
  assert(m.escape, name);
  assert(m.model.root.position.distanceTo(pos) > 2, name);
  s.player.x += 150;
  for (let i = 0; i < 190; i++) update(m, 0.04);
  assert(!m.escape, name);
  m.model.dispose();
}
console.log("All species escaped and resumed.");
