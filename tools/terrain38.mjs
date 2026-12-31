import fs from "node:fs";
import assert from "node:assert/strict";
import * as T from "../vendor/three.module.min.js";
import { loadRelief, terrain } from "../relief.js";
import { contains } from "../util.js";
global.fetch = async (file) => new Response(fs.readFileSync(file));
const zones = JSON.parse(fs.readFileSync("zones/index.json"));
let hits = 0;
for (const zone of zones) {
  const relief = await loadRelief("zones/" + zone.id + "/");
  const ways = [...new Set([...relief.cells.values()].flat())];
  const pool = ways.filter((a) => a.len > 9 && contains(zone.ring, a.x, a.z));
  const slope = (a) =>
    (relief.height(a.x + a.len * a.dx, a.z + a.len * a.dz) -
      relief.height(a.x, a.z)) /
    a.len;
  const stairs =
    pool
      .filter((a) => a.stairs && Math.abs(slope(a)) <= 0.4)
      .sort((a, b) => Math.abs(slope(b)) - Math.abs(slope(a)))[0] ||
    ways.find((a) => a.stairs);
  const ramp = pool.find((a) => !a.stairs) || ways.find((a) => !a.stairs);
  const plane = new T.Mesh(new T.PlaneGeometry(1050, 1050)),
    scene = new T.Scene();
  const s = { player: {}, relief },
    g = terrain(s, plane, scene);
  for (const a of [stairs, ramp]) {
    const flip = slope(a) < 0 ? -1 : 1;
    s.cx = a.x + a.dx * (flip < 0 ? a.len - 1 : 1);
    s.cz = a.z + a.dz * (flip < 0 ? a.len - 1 : 1);
    g.update(s.cx, s.cz);
    assert.ok(g.paths.geometry.attributes.position.count > 0);
    for (let i = 0; i < 70; i++) {
      const x = s.cx + a.dx * flip * i * 0.1,
        z = s.cz + a.dz * flip * i * 0.1;
      const y = g.floor(x, z);
      assert.ok(Number.isFinite(y) && y >= g.base(x, z));
      const ray = new T.Raycaster(
        new T.Vector3(x, y + 2, z),
        new T.Vector3(0, -1, 0),
        0,
        5,
      );
      const pt = ray.intersectObject(g.paths)[0]?.point;
      if (pt && Math.abs(pt.y - y) < 0.01) hits++;
    }
    if (a.stairs)
      console.log(
        zone.name,
        a.id,
        "x=" +
          s.cx.toFixed(2) +
          "&z=" +
          s.cz.toFixed(2) +
          "&angle=" +
          Math.atan2(-a.dx * flip, -a.dz * flip).toFixed(4),
        slope(a).toFixed(2),
        a.len.toFixed(1),
      );
  }
  s.player = null;
  g.rebuild();
  assert.ok(Math.abs(g.base(s.cx,s.cz)-relief.height(s.cx,s.cz))<.001);
  assert.ok(!g.paths.visible);
}
console.log(hits, "walk surface samples within 1cm of geometry");
assert.ok(hits > 1450);
