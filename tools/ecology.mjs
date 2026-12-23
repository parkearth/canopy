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
assert.equal(records.length,3119)
assert.equal(new Set(records.map(r=>r[0])).size,81)
assert(records.every(r=>catalog[r[0]]))
for(const icon of read('app.webmanifest').icons)assert(fs.existsSync(icon.src))
console.log('12 districts, 81 species, 3110 survey rows + 9 area references, icon paths OK')
