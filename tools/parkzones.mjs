import fs from 'fs'
import {contains} from '../util.js'
const parks=JSON.parse(fs.readFileSync('parks.js','utf8').slice(12,-1)),zones=JSON.parse(fs.readFileSync('zones/index.json'))
const edge={}
for(let a of parks)for(let r of [a.c,...a.g,...a.k,...a.m,...a.b]){
 const d=zones.find(d=>contains(d.ring,r[0],r[1]))
 if(d?.name!==a.d)edge[r.slice(0,2).join()]=d?.id||0
}
fs.writeFileSync('parkzones.js','const edge='+JSON.stringify(edge)+';')
