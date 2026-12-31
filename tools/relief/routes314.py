import json,glob,sys,math
from shapely import LineString,MultiLineString,Polygon,Point,line_merge,get_parts,STRtree
from collections import defaultdict,Counter
A=json.load(open(sys.argv[1]))
net={r[1]:r for f in glob.glob('zones/*/net313.json') for r in json.load(open(f)) if r[0] in 'bul'}
zones=json.load(open('zones/index.json'))
area=[Polygon(list(zip(d['ring'][::2],d['ring'][1::2]))) for d in zones]
banks=[LineString(r[4]) for r in net.values() if r[0]=='l'];tree=STRtree(banks)
groups=defaultdict(list);meta={};ends=defaultdict(list)
for id,h,name,count,p in A:
 g=LineString(p)
 if g.length<.5:continue
 k=net[id][0] if id in net else ''
 if not k and h=='steps':
  for e in [p[0],p[-1]]: ends[tuple(e)].append(p)
 if not k and g.length>=16 and g.length<1500 and h in ['footway','path','cycleway','track','pedestrian']:
  if all(tree.query(g.interpolate(v,normalized=True),predicate="dwithin",distance=9).size for v in [0,.25,.5,.75,1]):k='l'
 if not k:continue
 groups[k].append(g)
 for a,b in zip(p,p[1:]):
  meta[tuple(a),tuple(b)]=meta[tuple(b),tuple(a)]=(id,h,name,net[id][2] if id in net else 2.6)
out=[[] for _ in area]
for k,lines in groups.items():
 for g in get_parts(line_merge(MultiLineString(lines))):
  if g.length<10 or not g.is_simple or g.is_ring:continue
  p=list(g.coords);tags=[meta[a,b] for a,b in zip(p,p[1:]) if (a,b) in meta]
  if not tags:continue
  name=next((t[2] for t in tags if t[2]),'')
  if any(bad in name for bad in ["機車道","汽車專用","快速道路","高速公路","匝道"]):continue
  w=max(2.15,min(5,min(t[3] for t in tags)))
  if k!='l':
   for _ in range(2):
    extra=ends[p[-1]]
    if len(extra)==1:
     e=list(map(tuple,extra[0]))
     if e[0]!=p[-1]:e.reverse()
     if LineString(e).length<65 and LineString(p+e[1:]).is_simple:p+=e[1:]
    p.reverse()
  g=LineString(p)
  if g.length<14 or g.length>2200:continue
  steps=[];at=0
  for a,b in zip(p,p[1:]):
   length=math.dist(a,b)
   if meta.get((a,b),(0,'steps'))[1]=='steps':steps.append([round(at,2),round(at+length,2)])
   at+=length
  if k=='b' and sum(b-a for a,b in steps)>.85*g.length:continue
  for i,poly in enumerate(area):
   if poly.contains(g):
    out[i].append(dict(id=k+str(tags[0][0]),k=k,name=name,w=w,points=p,steps=steps,ids=list(set(t[0] for t in tags)),length=round(g.length,1)))
for d,rows in zip(zones,out):
 rows.sort(key=lambda r: (not bool(r['name']),-r['length']))
 print(d['name'],Counter(r['k'] for r in rows),[(r['id'],r['name'],r['length']) for k in 'bul' for r in [next((v for v in rows if v['k']==k),{})] if r])
 json.dump(rows,open('zones/%d/walk314.json'%d['id'],'w'),ensure_ascii=False,separators=(',',':'))
