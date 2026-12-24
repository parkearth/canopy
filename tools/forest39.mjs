import fs from "node:fs";
import assert from "node:assert/strict";
import { woodlandMap, readCanopy } from "../sylvan.js";
globalThis.fetch = async (path) => new Response(fs.readFileSync(path));
for (let d = 1; d <= 12; d++) {
  const p = "zones/" + d + "/",
    [x, z, w, h] = JSON.parse(fs.readFileSync(p + "grade.json"));
  const sky = await readCanopy(p),
    ground = await woodlandMap(p);
  assert.equal(sky.x, x);
  assert.equal(sky.z, z);
  assert.equal(sky.w, Math.floor(w * 2.5));
  assert.equal(sky.h, Math.floor(h * 2.5));
  assert.equal(sky.bits.length, Math.ceil((sky.w * sky.h) / 8));
  const pixels = new Uint8ClampedArray(250 * 250 * 4);
  for (let t = 0; t < 4; t++) {
    pixels.fill(0);
    ground(
      Math.floor(((w * 10 - 250) * t) / 3),
      Math.floor(((h * 10 - 250) * t) / 3),
      pixels,
    );
    for (let j = 0; j < pixels.length; j += 4)
      assert.ok([0, 50, 255].includes(pixels[j]));
  }
  const b = fs.readFileSync(p + "cover.bin");
  assert.equal(b.readUInt32LE(0), 10 * w);
  assert.equal(b.readUInt32LE(4), 10 * h);
  for (let row = 0; row < 10 * h; row++) {
    const offset = 8 + h * 40 + b.readUInt32LE(8 + row * 4) * 2;
    assert.equal(b.readUInt16LE(offset) >> 2, 0);
  }
}
console.log(
  "12 district canopy grids, coverage rows and 48 local patches verified",
);
