import fs from 'node:fs';
import assert from 'node:assert/strict';
import {apparatus} from '../apparatus.js';
let kinds=new Set(),objs=[],gates=0,all=[];
for(let i=1;i<=12;i++){
 const a=JSON.parse(fs.readFileSync('zones/'+i+'/equipment.json'));all.push(a)
 for(const s of a){
  assert.equal(s.zone,i);if(s.kind==='g')gates+=s.items.length
  for(let o of s.objs){
   kinds.add(o.name);objs.push(o);assert(Number.isFinite(o.x+o.z));assert(s.items[o.item])
  }
 }
}
const idx=JSON.parse(fs.readFileSync('equipment-index.js','utf8').split('Index=')[1].slice(0,-1))
for(const [k,[i,j]] of Object.entries(idx)){
 const [p,t,x,z,n]=k.split('|');assert(all.some(a=>a[i]?.pid==+p&&a[i].kind===t&&a[i].X===+x&&a[i].Z===+z&&(t==='g'?a[i].items.some(b=>b[0]===n):a[i].objs[j].name===n)),k)
}
assert.equal(gates,736);assert.equal(kinds.size,63);
for(let hi of [false,true]){
 let max=0
 for(let n of kinds){
  const g=apparatus(n,hi);assert(g.attributes.position.array.every(Number.isFinite));
  assert(g.index.count>0&&g.boundingSphere.radius<6);max=Math.max(max,g.index.count/3)
 }
 console.log({hi,max})
}
console.log({objects:objs.length,kinds:kinds.size,gates,links:Object.keys(idx).length})
