import { GLTFLoader } from "../vendor/GLTFLoader.js";
import * as T from "../vendor/three.module.min.js";
import { footing } from "../footing.js";
import assert from "node:assert/strict";
import fs from "node:fs";
// Strip texture references only for this headless test. Keep original buffers and skin.
for (const direction of [1, -1])
  for (const name of ["deer", "male", "female", "herbalist"]) {
    const b = fs.readFileSync("players/" + name + ".glb"),
      n = b.readUInt32LE(12);
    const j = JSON.parse(b.subarray(20, 20 + n));
    j.materials = [{}];
    delete j.images;
    delete j.textures;
    b.fill(32, 20, 20 + n);
    b.write(JSON.stringify(j), 20, n);
    const { scene, animations } = await new GLTFLoader().parseAsync(
      b.buffer.slice(b.byteOffset, b.byteOffset + b.length),
      "",
    );
    const pivot = new T.Group(),
      deer = name === "deer",
      skin = scene.getObjectByProperty("isSkinnedMesh", true);
    pivot.add(scene);
    if (deer) scene.rotation.y = Math.PI;
    const mix = new T.AnimationMixer(scene);
    mix.clipAction(animations.find((a) => a.name === "Walk")).play();
    const ground = {
      nearest: (x, z) => ({
        x: 0,
        z: Math.floor(z / 0.38) * 0.38,
        dx: 0,
        dz: 1,
        stairs: 1,
        L: 0.38,
      }),
      floor: (x, z) => 18 + direction * Math.floor(z / 0.38) * 0.12,
    };
    const place = footing(pivot, scene, skin, deer, ground);
    const a = skin.geometry.attributes.position,
      idx = [];
    for (let i = 0; i < a.count; i++) if (a.getY(i) < 0.07) idx.push(i);
    let worst = 0,
      high = 0;
    const v = new T.Vector3();
    for (let i = 0; i < 90; i++) {
      const z = i * 0.03;
      pivot.position.set(0, ground.floor(0, z), z);
      if (!deer) {
        place.restore();
        mix.update(1 / 60);
        scene.rotation.x = 0.08 * direction;
      }
      place(1 / 60, 1.8, 0.03, 1, direction * 0.32);
      pivot.updateMatrixWorld(true);
      let gap = Infinity;
      for (const k of idx) {
        skin.getVertexPosition(k, v);
        skin.localToWorld(v);
        gap = Math.min(gap, v.y - ground.floor(v.x, v.z));
      }
      worst = Math.min(worst, gap);
      high = Math.max(high, gap);
    }
    console.log(
      name,
      "stair sole range (m)",
      worst.toFixed(3),
      high.toFixed(3),
    );
    assert.ok(worst > -0.03 && high < 0.02);
  }
