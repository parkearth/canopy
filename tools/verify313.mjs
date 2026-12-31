import fs from "node:fs";
import assert from "node:assert/strict";
import * as T from "../vendor/three.module.min.js";
import {loadRelief,terrain} from "../relief.js";
import {section} from "../layers313.js";
import {foundation} from "../foundation.js";
global.fetch=async path=>new Response(fs.readFileSync(path));
const read=f=>JSON.parse(fs.readFileSync(f));
let samples=0,sites=0,maxTri=0,n=0,entries=0,valid=0;
for(const d of read("zones/index.json")){
 const path="zones/"+d.id+"/",relief=await loadRelief(path),net=relief.net;
 assert(relief.official(...d.home));
 const scene=new T.Scene(),plane=new T.Mesh(new T.PlaneGeometry(1050,1050)),s={player:{},relief};
 const g=terrain(s,plane,scene);
 const seen=new Set();
 for(const row of read(path+"net313.json")){
   const [k,id,,,line]=row;
   if(k==='e'){
     assert(net.door(...line)); continue;
   }
   if(k==='b'||k==='u'){
     let steps=1;
     for(let i=1;i<line.length;i++)steps+=Math.ceil(Math.hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1])/5-1e-8);
     assert.equal(row[7].length,steps);
     assert(net.masked.has(id));samples+=steps;
   }
   if(seen.has(k))continue;
   seen.add(k);
   const [x,z]=line[0];s.cx=x;s.cz=z;g.update(x,z);
   assert(Number.isFinite(g.floor(x,z)));
   const body=scene.children[0],xray=scene.children[1];
   const attr=body.geometry.attributes.position;assert(attr.count>0);
   assert(attr.array.every(Number.isFinite));maxTri=Math.max(maxTri,attr.count/3);
   if(k==='u'){g.toggle();assert(xray.visible && xray.geometry.attributes.position.count>0);g.toggle()}
   for(const r of net.nearby(x,z,85)){
     const ground=relief.height(r.x,r.z);
     const h=section(r,0,ground);
     assert(Number.isFinite(h));
     if(r.kind==='b')assert(h>ground);
     if(r.kind==='u')assert(h<ground);
     if(r.kind==='s')assert(h-ground>.10);
   }
   sites++;
 }
 s.player=null;g.rebuild();assert(!scene.children[0].visible);
 const keys=new Set();
 for(const key of read(path+'city/index.json')){
   for(const [id,,,p] of read(path+'city/'+key+'.json')[0]){
     if(keys.has(id))continue;keys.add(id);
     const X=p[0]/10,Z=p[1]/10;
     if(!relief.official(X,Z))continue;
     const F=foundation(p.map(v=>v/10),relief.height,net.door);
     if(F.entry)entries++;
     assert(Number.isFinite(F.floor)&&F.floor>F.bottom);n++;
   }
 }
}
console.log({samples,sites,maxTri,n,entries});
