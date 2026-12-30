const result={};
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
for(const n of ['磨石滑梯','組合遊具']){
 const m=machinery(n),r=rider(pivot,scene,n,m,true),points=[];
 const v=new T.Vector3(),top=n==='組合遊具'?1.45:1.32,z0=n==='組合遊具'?.47:-.53;
 const P=skin.geometry.attributes.position;
 for(let i=0;i<=48;i++){
  const t=.48+2.35*i/48;
  r.update(t);pivot.updateMatrixWorld(true);let delta=-1;
  for(let j=0;j<P.count;j+=3){
   if(P.getY(j)>1.12)continue;
   skin.getVertexPosition(j,v).applyMatrix4(skin.matrixWorld)
   if(v.z>z0+2.45||Math.abs(v.x)>.38)continue;
   const h=.24+(top-.24)*(.5+.5*Math.cos(Math.PI*Math.max(0,(v.z-z0)/2.45)))+.04;
   delta=Math.max(delta,h-v.y)
  }
  points.push(Math.round(1000*(delta+.008)))
 }
 result[n+name]=points;
 r.reset();m.dispose()
}
}
fs.writeFileSync('slides.js','export const clearance='+JSON.stringify(result)+';\n')
import {machinery,rider} from '../motion312.js'
