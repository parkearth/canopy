import { GLTFLoader } from "../vendor/GLTFLoader.js";
import * as T from "../vendor/three.module.min.js";
import { footing } from "../footing.js";
import assert from "node:assert/strict";
import fs from "node:fs";
// Strip texture references only for this headless test. Keep original buffers and skin.
import {drive,advance,posture} from "../stride.js";
import {contacts} from "../contact.js";
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
let maxErr=0,committed=0,turns=0;
for(const hz of [15,30,60,120])for(const deer of [true,false])for(const yaw of [0,.67,-2.4,Math.PI]){
 const dt=1/hz,m={speed:0},p={x:0,z:0};
 let heading=yaw+Math.PI;
 for(const [r,f,s] of [[0,1,1.65],[0,-1,5.6],[1,1,1.65],[-1,-1,5.6],[-1,0,5.6],[1,0,1.65],[0,1,1.65]]){
  const begin=committed;
  for(let i=0;i<hz;i++){
   const X=p.x,Z=p.z;
   drive(m,heading,Math.sin(yaw),Math.cos(yaw),r,f,s/Math.hypot(r,f),1-Math.exp(-dt*10));
   heading=advance(p,{x:X+m.x*dt,z:Z+m.z*dt},heading,dt,m,deer);
   if(m.pivot){turns++;assert.equal(p.speed,0)}
   if(p.speed){
    committed++;
    const angle=Math.atan2(p.x-X,p.z-Z);
    assert(Math.abs(wrap(angle-yaw-Math.atan2(r,-f)))<1e-6);
    maxErr=Math.max(maxErr,Math.abs(wrap(angle-heading)));
   }
  }
  assert(committed>begin);
 }
}
console.log({maxErrDegrees:maxErr*180/Math.PI,committed,turns});
assert(maxErr<=.10501);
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
    if(deer)continue;
    const body=posture(scene),mix=new T.AnimationMixer(scene);
    const loc=n=>scene.getObjectByName("mixamorig"+n).getWorldPosition(new T.Vector3());
    const shoulder=()=>{
      const a=loc('LeftArm'),b=loc('RightArm');
      return Math.abs(wrap(Math.atan2(b.z-a.z,a.x-b.x)-pivot.rotation.y))*180/Math.PI;
    };
    const head=()=>scene.getObjectByName('mixamorigHead').getWorldQuaternion(new T.Quaternion()).normalize();
    for(const clip of animations.filter(c=>/^(Walk|Run)$/.test(c.name))){
      mix.stopAllAction();mix.clipAction(clip).play();
      let before=0,after=0;
      for(let i=0;i<120;i++){
        pivot.rotation.y=i*.08;
        mix.update(clip.duration/120);
        const y=shoulder(),q=head();
        body.apply(pivot.rotation.y);
        before=Math.max(before,y);after=Math.max(after,shoulder());
        assert(q.angleTo(head())<.0001);
        body.restore();assert(Math.abs(shoulder()-y)<.001);
      }
      assert(after<11);
      console.log(name,clip.name,before,after);
    }
  }
for(const dt of [1/15,1/30,1/60,1/120]){
 const env={bld:[[1,15,1,[2,-10,9,-10,9,10,2,10,2,-10]]],land:[],roads:[],trees:[],lamps:[]};
 const nav=contacts(env);nav.refresh(0,0);
 const p={x:0,z:0},m={speed:0};let h=0;
 for(let i=0;i<2/dt;i++){
   const probe={x:p.x,z:p.z},X=p.x,Z=p.z;
   drive(m,h,0,1,1,-1,2,1-Math.exp(-11*dt));
   nav.move(probe,m.x*dt,m.z*dt,.43);
   h=advance(p,probe,h,dt,m,false);
   if(p.speed)assert(Math.abs(wrap(Math.atan2(p.x-X,p.z-Z)-h))<.106);
   assert(p.x<=1.57);
 }
 console.log('wall',dt,p);assert(p.z>2);
}
