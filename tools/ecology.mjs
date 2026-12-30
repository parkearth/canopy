import assert from 'node:assert/strict'
import fs from 'node:fs'
import {references} from '../ecology.js'
import {contains} from '../util.js'
import {catalog} from '../catalog.js'
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'))
const zones=read('zones/index.json')
const a=references(p=>zones.find(d=>contains(d.ring,p.x,p.z)))
assert.deepEqual(a.map(x=>x.zone),[9,10])
const local=zones.map(d=>read('zones/'+d.id+'/fauna.json'))
const global=read('zones/animals.json')
for(const site of global){
 const [x,z,rows]=local[site.zone-1][site.num]
 assert.deepEqual([x,z,rows],[site.x,site.z,site.rows])
}
const records=[...a,...global].flatMap(site=>site.rows)
assert.equal(records.length,5118)
assert.equal(new Set(records.map(r=>r[0])).size,81)
assert(records.every(r=>catalog[r[0]]))
for(const icon of read('app.webmanifest').icons)assert(fs.existsSync(icon.src))
console.log('12 districts, 81 species, 5109 survey rows + 9 area references, icon paths OK')
const extra=read('zones/survey.json')
for(const site of extra){
 const [x,z]=local[site.zone-1][site.num]
 assert.deepEqual([x,z],[site.x,site.z])
 assert(site.survey && site.rows.every(r=>r[1]==='survey' && !catalog[r[0]]))
}
const fresh=[...global,...extra].flatMap(s=>s.rows).filter(r=>r[2].startsWith('2025'))
assert.equal(fresh.length,3369)
assert.equal(new Set(fresh.map(r=>r[0])).size,81)
assert.deepEqual([0,1].map(i=>fresh.filter(r=>r[9]===i).reduce((n,r)=>n+r[8],0)),[349,4896])
console.log('2025 birds: 5245 source rows, 3369 distinct rows, 81 species, 90 sites')
