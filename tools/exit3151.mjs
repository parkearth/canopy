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
    const mixer=new T.AnimationMixer(scene),actions={};
    for(const clip of animations)actions[clip.name]=mixer.clipAction(clip);
    const feet=footing(pivot,scene,skin,false,{floor:()=>0,detailed:false});
    const reset=heading=>{
      resumeWalking(pivot,scene,heading,mixer,actions);
      feet(0,0,0);pivot.updateMatrixWorld(true);
    };
    const samples=()=> {
      const out=[];
      for(let i=0;i<skin.geometry.attributes.position.count;i+=19)
        out.push(skin.getVertexPosition(i,new T.Vector3()));
      return out
    };
    reset(0);
    const ref=samples(),uv=skin.geometry.attributes.uv.array.slice();
    let count=0,maxDistance=0;
    for(const n of Object.keys(activities)){
      const machine=machinery(n);
      for(const heading of [Math.PI,1.74,-2.82,0,.89]){
        feet.restore();feet.clearSupport();
        actions.Idle.fadeOut(.21);actions[count%2?'Walk':'Run'].reset().fadeIn(.21).play();
        mixer.update(.12);faceForward(pivot,heading);
        const rig=rider(pivot,scene,n,machine);
        for(const t of [.1,1.45,2.87])rig.update(t);
        rig.reset();reset(heading);
        samples().forEach((v,i)=>{maxDistance=Math.max(maxDistance,v.distanceTo(ref[i]))});
        assert(maxDistance<1e-5,String(maxDistance));
        for(const a of [heading,heading+1,heading+Math.PI]){
          faceForward(pivot,a);
          assert(pivot.getWorldDirection(new T.Vector3()).dot(new T.Vector3(Math.sin(a),0,Math.cos(a)))>.999999);
        }
        count++;
      }
      machine.dispose();
    }
    assert.deepEqual(skin.geometry.attributes.uv.array,uv);
    console.log({name,count,maxDistance,vertices:ref.length})
  }
import {rider,machinery,activities} from '../motion312.js';
import {faceForward,resumeWalking} from '../stride.js';
