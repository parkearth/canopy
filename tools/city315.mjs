import {cityAtlas} from '../city315.js';
import fs from 'node:fs';
import assert from 'node:assert/strict';
global.Path2D=class{addPath(){}};
const zones=JSON.parse(fs.readFileSync("zones/index.json"));
for(const [w,h] of [[320,568],[375,667],[393,752],[393,852],[430,932],[768,1024],[844,390],[667,375],[1440,900]]){
 let seen=[];
 const ctx=new Proxy({fillText:(text,x,y)=>seen.push([text,x,y])},{get:(t,k)=>t[k]??(()=>{})});
 const city=cityAtlas(zones,zones[2],ctx,()=>{});
 const {scale,x,z}=city.layout(w,h);
 city.names(w,h,scale,p=>[w/2+(p.x-x)*scale,h/2+(p.z-z)*scale]);
 console.log(w,h,seen.length);
 for(const [label,u,v] of seen)assert.equal(city.hit(u,v).name,label+"區");
 assert.equal(seen.length,12);
 for(const d of zones){
   const [l,t,r,b]=d.bounds;
   assert(w/2+(l-x)*scale>=0&&w/2+(r-x)*scale<=w);
   assert(h/2+(t-z)*scale>=0&&h/2+(b-z)*scale<=h);
 }
}
