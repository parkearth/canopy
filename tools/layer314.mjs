import fs from "node:fs";
import assert from "node:assert/strict";
import {loadRelief} from "../relief.js";
import {track,ribbon} from "../path314.js";
import {horizon,contact} from "../sun314.js";
import {drive,advance} from "../stride.js";
global.fetch=async file=>new Response(fs.readFileSync(file));
const counts={b:0,l:0,u:0};let tested=0,steps=0,bad=[],worst=0;
for(let i=1;i<=12;i++){
 const dir='zones/'+i+'/',R=await loadRelief(dir);
 const routes=JSON.parse(fs.readFileSync(dir+'walk314.json'));
 for(const r of routes){
   counts[r.k]++;
   for(const rev of [false,true]){
     const t=track(r,R.height,rev);
     if(!rev){
       const mesh=ribbon(t);assert(mesh.geometry.attributes.position.array.every(Number.isFinite));
       mesh.geometry.dispose();mesh.material.dispose();
       if(t.nodes.some(n=>n.stairs))steps++;
     }
     const p=t.get(0),m={speed:0};let angle=Math.atan2(p.dx,p.dz);
     for(let j=0;j<t.L*10+60 && t.at<t.L-.0001;j++){
       const q=t.get(t.at),dt=1/15;
       drive(m,angle,-q.dx,-q.dz,0,1,5,.4);
       const trial=t.probe(m.speed*dt,0,.36);
       const h=t.floor(p.x,p.z);
       angle=advance(p,trial,angle,dt,m,false);
       if(p.speed>0)t.commit(trial);
       const ny=t.floor(p.x,p.z);
       assert(Number.isFinite(ny));worst=Math.max(worst,Math.abs(ny-h));
       const edge=t.probe(0,6,.36);assert(edge.u<=t.w-.47);
       tested++;
     }
     if(t.at<t.L-.001)bad.push([r.id,rev,t.at,t.L]);
   }
 }
}
console.log({counts,tested,steps,worst,bad:bad.length},bad.slice(0,5));
assert.equal(bad.length,0);
const sun={x:1,z:0,y:.2};
assert(!horizon(()=>0,0,0,sun));assert(horizon(x=>x>=50?25:0,0,0,sun));
assert(!horizon(x=>x>=50?25:0,0,0,{...sun,x:-1}));
assert.equal(contact(()=>0,0,0,10,1,0),10);
assert(contact(x=>.2*x,0,0,10,1,0)<9);
assert(contact(x=>-.2*x,0,0,10,1,0)>12);
