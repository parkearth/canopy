"""Estimate shared bridge/tunnel profiles on a 5 m graph. Run after dtm313."""
import numpy as np,json,math
from pathlib import Path
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra
from scipy.ndimage import map_coordinates
from collections import defaultdict
files=sorted(Path('zones').glob('*/net313.json'))
items={};parts={}
for f in files:
 rows=json.loads(f.read_text());parts[f]=rows
 for r in rows:
  if r[0] in ('b','u','l'):items[r[1]]=r
coords={};paths={};edges={};rise=defaultdict(list);rate=defaultdict(list)
for id,(k,_,width,layer,pts,walk,name,*_) in items.items():
 path=[]
 for a,b in zip(pts,pts[1:]):
  length=math.dist(a,b)
  if length==0:continue
  n=math.ceil(length/5-1e-8)
  for j in range(n+1):
   if path and j==0:continue
   key=(k,*(round(x+(y-x)*j/n,3) for x,y in zip(a,b)))
   i=coords.setdefault(key,len(coords))
   if path:
    e=tuple(sorted((path[-1],i)));edges[e]=length/n
   path.append(i)
   rise[i].append((2.9 if walk else 5.2)*layer if k=='b' else -(3.4 if walk else 5.1)*layer if k=='u' else 0)
   rate[i].append(.105 if walk else .067)
 paths[id]=path
X,Z=np.array([p[1:] for p in coords]).T;H=np.zeros(len(X));margin=np.full(len(X),-1.)
for f in files:
 x,z,w,h,_=json.load(open(f.parent/'grade.json'));a=np.fromfile(f.parent/'dtm313.bin','<u2').reshape(h,w)/40-150
 u=(X-x)/20;v=(Z-z)/20
 m=np.minimum.reduce([u,v,w-1-u,h-1-v]);valid=m>margin
 H[valid]=map_coordinates(a,[v[valid],u[valid]],order=1,mode='nearest');margin[valid]=m[valid]
# Shared endpoints, tapered approaches, smooth short vertical oscillations.
u,v=np.array(list(edges)).T
M=coo_matrix((list(edges.values()),(u,v)),shape=(len(X),len(X))).tocsr();M=M+M.T
degree=M.getnnz(axis=1)
D=dijkstra(M,indices=np.where(degree==1)[0],min_only=True)
R=np.array([np.median(rise[i]) for i in range(len(X))]);S=np.array([min(rate[i]) for i in range(len(X))])
delta=np.sign(R)*np.minimum(abs(R),D*S)
Y=H+delta
B=M.copy();B.data[:]=1
for _ in range(30):
 mean=B.dot(Y)/np.maximum(degree,1)
 Y=np.where((degree==1)|(R==0),H,.54*Y+.46*mean)
# Preserve a continuous clearance across depressions and avoid tunnel roofs surfacing.
Y=np.where(R>0,np.maximum(Y,H+.4*delta),np.minimum(Y,H+.4*delta))
for f,rows in parts.items():
 for row in rows:
  if row[0] in ('b','u'):
   ii=paths[row[1]]
   row[7:]=[np.round(Y[ii],2).tolist()]
 f.write_text(json.dumps(rows,ensure_ascii=False,separators=(',',':')))
print('profile nodes',len(X),'shared',sum(degree>=3),'outside buffer',sum(margin<0))
