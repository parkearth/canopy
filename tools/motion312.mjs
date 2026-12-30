import { GLTFLoader } from "../vendor/GLTFLoader.js";
import * as T from "../vendor/three.module.min.js";
import { footing } from "../footing.js";
import assert from "node:assert/strict";
import fs from "node:fs";
// Strip texture references only for this headless test. Keep original buffers and skin.
for (const direction of [1])
  for (const name of ["male", "female", "herbalist"]) {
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
 for(const n of Object.keys(activities)){
 const m=machinery(n),r=rider(pivot,scene,n,m);let h=0,f=0;
 for(let i=0;i<=100;i++){
  const e=r.update(i*.053);h=Math.max(h,e.hand);f=Math.max(f,e.ankle);
 }
 r.reset();m.dispose();
 assert(h<.005&&f<.005,name+" "+n+" hand="+h+" foot="+f);console.log(name,n,h.toFixed(4),f.toFixed(4))
 }
}
import {rider,activities,machinery} from '../motion312.js'
