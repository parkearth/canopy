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
const a=skin.geometry.attributes
const samples=[]
for(let j=0;j<a.position.count;j+=8)if(a.position.getY(j)<1.05)samples.push(j);
for(const n of ['鞦韆','組合遊具','磨石滑梯','漫步機','扭腰器','健康椅','單槓','雙槓']){
 const m=machinery(n),r=rider(pivot,scene,n,m);let mn=1,mx=-1;let issue=null;
 const v=new T.Vector3(),foot=new T.Vector3();
 for(let i=0;i<=24;i++){
  let time=i*(n.includes('滑梯')||n==='組合遊具'?.125:.244)
  r.update(time);pivot.updateMatrixWorld(true);let min=1;
  for(let j of samples){
   skin.getVertexPosition(j,v).applyMatrix4(skin.matrixWorld)
   let h=0,top=n==='組合遊具'?1.45:1.32,z0=n==='組合遊具'?.47:-.53;
   if(n==='組合遊具'||n==='磨石滑梯'){
     if(v.z<=z0+2.45)h=.24+(top-.24)*(.5+.5*Math.cos(Math.PI*Math.max(0,(v.z-z0)/2.45)))+.04;
   }else if(n==='鞦韆'){
    let a=.61*Math.sin(time*2.14)*((t)=>t*t*(3-2*t))(Math.min(1,time/3));
    v.y-=2.51;v.applyAxisAngle(new T.Vector3(1,0,0),a);v.y+=2.51
    if(Math.abs(v.z)<.195)h=.5325;
   }else if(n==='健康椅'&&Math.abs(v.z)<.30)h=.52
   else if(n==='漫步機'){
    const d=Math.sign(v.x);let t=Math.min(1,time/1.3),w=Math.sin(time*2.62)*t*t*(3-2*t)
    v.y-=1.14;v.applyAxisAngle(new T.Vector3(1,0,0),-.292*w*d);v.y+=1.14;h=.225
   }else if(n==='扭腰器')h=.225;
   if(v.y-h<min)min=v.y-h
   if(v.y-h<mn){mn=v.y-h;issue=[time,...v.toArray()].map(q=>q.toFixed(2))}
  }
  mx=Math.max(mx,min);
 }
 assert(mn>-.035,name+" "+n+" minimum clearance "+mn);console.log(name,n,mn.toFixed(3),mx.toFixed(3),issue.join(' '));r.reset();m.dispose()
}
}
import {machinery,rider} from '../motion312.js'
