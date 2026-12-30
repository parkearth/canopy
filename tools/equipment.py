"""Run after parks.py & parkzones.mjs. Coordinates in local metres."""
import json,math,collections
from pathlib import Path
def data(name):return json.loads(Path(name).read_text())
parks=json.loads(Path('parks.js').read_text()[12:-1])
edge=json.loads(Path('parkzones.js').read_text()[11:-1])
zones=data('zones/index.json')
ids={d['name']:d['id'] for d in zones}
D=collections.defaultdict(list);index={};sites={}
for i,p in enumerate(parks):
 for k in 'gkmb':
  for r in p[k]:
   X,Z=r[:2];zone=edge.get(f'{X:g},{Z:g}',ids[p['d']]) or ids[p['d']]
   key=(zone,i,k,X,Z)
   site=sites.setdefault(key,dict(park=p['n'],pid=i,zone=zone,kind=k,X=X,Z=Z,items=[]))
   site['items'].extend([r[2:]] if k=='g' else r[2:])
def radius(n):
 if n=='組合遊具':return 2.75
 if n in ['磨石滑梯','鞦韆','戲沙坑','攀爬組','翻山越嶺']:return 2.1
 if n in ['其他','無障礙入口']:return .38
 if n in '單槓 雙槓 攀爬架 平衡木 上下階梯 平行梯 水平吊梯'.split():return 1.55
 return 1.22
grid=collections.defaultdict(list)
def cell(x,z):return math.floor(x/8),math.floor(z/8)
def add(x,z,r):grid[cell(x,z)].append((x,z,r))
for x,z,k,*_ in data('trees.json')[1]:
 if k!=2:add(x,-z,.35)
for file in data('lamps/index.json'):
 for x,z,*_ in data('lamps/'+file+'.json'):add(x,z,.18)
objects=[]
for a in sites.values():
 for l,item in enumerate(a['items']):
  name,qty=('無障礙入口',1) if a['kind']=='g' else item
  if name=='無障礙入口' and l:continue
  for b in range(1 if name=='其他' else qty):
   objects.append((a,l,name,b))
for a,l,n,b in sorted(objects,key=lambda r: (r[2]!='無障礙入口',-radius(r[2]))):
 X,Z=a['X'],a['Z'];r=radius(n);best=1e8
 for j in range(1 if a['kind']=='g' else 170):
  t=j*2.399963;d=.94*math.sqrt(j)
  x=X+math.cos(t)*d;z=Z+math.sin(t)*d
  u,v=cell(x,z)
  cost=d+sum(max(0,r+rr+.1-math.hypot(x-xx,z-zz))**2*70 for ii in range(u-1,u+2) for jj in range(v-1,v+2) for xx,zz,rr in grid[ii,jj])
  if cost<best:best=cost;point=(round(x,2),round(z,2))
  if best<=d:break
 x,z=point;add(x,z,r)
 o=dict(x=x,z=z,name=n,site=a['id'] if 'id' in a else -1,item=l,part=b,rad=r)
 a.setdefault('objs',[]).append(o)
for a in sites.values():
 group=D[a['zone']];i=len(group)
 for o in a['objs']:
  o.pop('site')
  if not o['part']:
   for name in ([v[0] for v in a['items']] if a['kind']=='g' else [o['name']]):
    key='|'.join([str(a['pid']),a['kind'],format(a['X'],'.1f'),format(a['Z'],'.1f'),name])
    index[key]=[i,a['objs'].index(o)]
 group.append(a)
for i in range(1,13):
 Path('zones/%s/equipment.json'%i).write_text(json.dumps(D[i],ensure_ascii=False,separators=(',',':')))
Path('equipment-index.js').write_text('const equipmentIndex='+json.dumps(index,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')+';')
print(len(objects),len(sites),len(index),collections.Counter(a['kind'] for a,_,_,_ in objects))
print([a for a in D[3] if a['park']=='大安森林公園' and a['kind']=='k'][:1])
