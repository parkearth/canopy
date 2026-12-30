import fs from 'node:fs';
import {loadRelief} from '../relief.js';
import {foundation} from '../foundation.js';
import {contains} from '../util.js';
import assert from 'node:assert/strict';
const read=f=>JSON.parse(fs.readFileSync(f));
let old=true;
global.fetch=async f=>new Response(fs.readFileSync(old?f.replace('ground312.bin','terrain.bin'):f));
const dir='zones/3/', ring=read('zones/index.json')[2].ring;
const a=(await loadRelief(dir)).height;
old=false;
const b=(await loadRelief(dir)).height;
const seen=new Set(),road=[],bld=[];
const inside=(x,z)=>contains(ring,x,z)&&z<1200;
for(let tile of read(dir+'city/index.json')){
 const [walls,roads]=read(dir+'city/'+tile+'.json');
 for(const [id,k,,name,pts] of roads){
   if(k!==2||!name||seen.has(id))continue;
   seen.add(id);
   let next=0,prev;
   for(let i=2;i<pts.length;i+=2){
     const x=pts[i-2]/10,z=pts[i-1]/10,dx=pts[i]/10-x,dz=pts[i+1]/10-z,L=Math.hypot(dx,dz);
     if(!L)continue;
     for(;next<=L;next+=20){
       const X=x+dx*next/L,Z=z+dz*next/L,cur=inside(X,Z)?[a(X,Z),b(X,Z)]:null;
       if(prev&&cur)road.push([Math.abs(prev[0]-cur[0]),Math.abs(prev[1]-cur[1]),name]);
       prev=cur;
     }
     next-=L;
   }
 }
 for(const [id,h,k,pts] of walls){
   if(seen.has('w'+id)||!k)continue;
   seen.add('w'+id);
   const p=pts.map(v=>v/10);
   if(!inside(p[0],p[1]))continue;
   const A=foundation(p,a),B=foundation(p,b);
   bld.push([A.floor-.06-a(p[0],p[1]),B.floor-.06-b(p[0],p[1])]);
 }
}
function report(t){
 const q=i=>t.map(r=>r[i]).sort((a,b)=>a-b)[Math.floor(t.length*.95)];
 return [t.length,q(0),q(1),t.filter(r=>r[0]>.5).length,t.filter(r=>r[1]>.5).length];
}
console.log('N, p95 before/after, >0.5m before/after');
console.log('roads',report(road),'buildings',report(bld));
for(const n of ['仁愛路','信義路','和平東路','建國南路','新生南路','復興南路']) console.log(n,report(road.filter(r=>r[2].includes(n))));
assert(report(road)[2]<.4);
assert(report(bld)[2]<.4);
if(process.argv[2]){
 const pts=read(dir+'city/0_-1.json')[1].find(row=>row[0]===1458697056)[4];
 let d=0,next=0,out='distance,old,new\n';
 for(let i=2;i<pts.length;i+=2){
   const x=pts[i-2]/10,z=pts[i-1]/10,dx=pts[i]/10-x,dz=pts[i+1]/10-z,L=Math.hypot(dx,dz);
   if(!L) continue;
   for(;next<=d+L;next+=5){
     const X=x+dx*(next-d)/L,Z=z+dz*(next-d)/L;
     out+=[next,a(X,Z),b(X,Z)].join(',')+'\n';
   }
   d+=L;
 }
 fs.writeFileSync(process.argv[2],out);
}
