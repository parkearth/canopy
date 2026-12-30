"""Run from app root with both data.taipei CSVs in publication order (2024下, 2025上)."""
import csv,json,sys,hashlib
from collections import Counter,defaultdict
from pathlib import Path
def read(p):return json.loads(Path(p).read_text('utf8'))
def save(p,v):Path(p).write_text(json.dumps(v,ensure_ascii=False,separators=(',',':')),'utf8')
meta=read('zones/index.json')
base={};model={};buckets={};extra=[];report=[]
for d in meta:
 i=d['id'];buckets[i]=[]
 for x,z,rows in read(f'zones/{i}/fauna.json'):
  old=[r for r in rows if r[2].startswith('2024')]
  if old:
   base[x,z]=i,old
   buckets[i].append([x,z,old])
   model.update({r[0]:r[1] for r in old})
assert len(base)==281 and len(model)==73
def locate(x,z):
 if (x,z) in base:return base[x,z][0]
 closest=[]
 for d in meta:
  p=list(zip(*[iter(d['ring'])]*2));inside=False;dist=1e20
  for (a,b),(c,e) in zip(p,p[1:]+p[:1]):
   u,v=c-a,e-b
   if (b>z)!=(e>z) and x<a+(z-b)*u/v:inside=not inside
   t=min(1,max(0,((x-a)*u+(z-b)*v)/(u*u+v*v or 1)))
   dist=min(dist,((x-a-u*t)**2+(z-b-v*t)**2)**.5)
  if inside:return d['id']
  closest.append((dist,d['id']))
 print('border',x,z,min(closest))
 return min(closest)[1]
A=defaultdict(list);B=defaultdict(list)
assert len(sys.argv)==3
for idx,path in enumerate(sys.argv[1:]):
 rows=list(csv.reader(open(path,encoding='utf-8-sig')))[1:]
 birds=Counter(tuple(r) for r in rows if r[4]=='鳥綱')
 assert sum(birds.values())==[349,4896][idx]
 report.append(dict(source=['2024下','2025上'][idx],sha256=hashlib.sha256(Path(path).read_bytes()).hexdigest(),raw=len(rows),birds=sum(birds.values()),unique=len(birds)))
 for r,n in birds.items():
  assert r[2].startswith('2025') and r[6].isdigit()
  pos=round((float(r[0])-121.53)*100900,2),round((25.03-float(r[1]))*110800,2)
  (A if r[5] in model else B)[pos].append([r[5],model.get(r[5],'survey'),r[2],int(r[6]),r[9],r[10],r[3],r[11],n,idx])
assert set(B)<=set(A)
mixed=0
for (x,z),rows in A.items():
 combined=rows+B.get((x,z),[])
 if len({r[7].split('。')[0] for r in combined})>1:
  mixed+=1
  for r in combined:r.append(True)
 i=locate(x,z)
 if (x,z) in base:base[x,z][1].extend(rows)
 else:buckets[i].append([x,z,rows])
allrows=[];index=[]
for d in meta:
 i=d['id'];sites=buckets[i];d['sites']=len(sites)
 save(f'zones/{i}/fauna.json',sites)
 for num,(x,z,rows) in enumerate(sites):
  index.append(dict(zone=i,num=num,x=x,z=z,rows=rows))
  if (x,z) in B:extra.append(dict(zone=i,num=num,x=x,z=z,rows=B[x,z],survey=True))
 allrows+=sites
 print(i,d['name'],len(sites),sum(1 for x,z,r in sites if (x,z) in A))
save('zones/index.json',meta);save('zones/animals.json',index);save('zones/survey.json',extra);save('fauna.json',allrows)
print('mixed',mixed);print(len(allrows),sum(len(r) for x,z,r in allrows),len(A),len(B))
save('tools/sources392.json',report)
