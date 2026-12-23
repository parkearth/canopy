from pathlib import Path
import json
buckets=[{} for _ in range(64)];sites=[]
def read(p):return json.loads(p.read_text('utf8'))
def dump(p,v):p.write_text(json.dumps(v,ensure_ascii=False,separators=(',',':')),'utf8')
base=Path('zones')
for i in range(1,13):
 f=base/str(i)
 d,trees=read(f/'trees.json')
 for x,y,kind,k,dist,place,species,*_ in trees:
  n=0
  for c in k.upper():n=(n*31+ord(c))%64
  buckets[n][k.upper()]=[i,x,-y,d[species],k]
 for j,(x,z,r) in enumerate(read(f/'fauna.json')):
  sites.append(dict(zone=i,num=j,x=x,z=z,rows=r))
(base/'id').mkdir(exist_ok=True)
for i,v in enumerate(buckets):dump(base/'id'/(str(i)+'.json'),v)
dump(base/'animals.json',sites)
