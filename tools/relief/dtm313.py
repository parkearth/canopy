"""From site root: python tools/relief/dtm313.py <MOI DEM zip> roads.json"""
import sys,json,zipfile,hashlib
from pathlib import Path
import numpy as np
from pyproj import Transformer
from scipy.ndimage import map_coordinates,gaussian_filter,distance_transform_edt
from shapely import Polygon,contains_xy
src=Path(sys.argv[1])
meta=dict(sha256=hashlib.sha256(src.read_bytes()).hexdigest(),sheets=[],zones=[])
pts=[]
with zipfile.ZipFile(src) as z:
 for f in sorted(z.namelist()):
  if not f.endswith('.hdr'):continue
  r=z.read(f).decode('cp950').splitlines()
  assert r[2:7]==['TWD97[2020]','TWVD2001','5000','20','20']
  xyz=np.loadtxt(z.open(f[:-3]+'grd'))
  assert np.isfinite(xyz).all()
  if len(xyz)!=int(r[7]):print(f,len(xyz),r[7],len(np.unique(xyz[:,0])),len(np.unique(xyz[:,1])))
  assert (xyz[:,:2]%20==0).all()
  meta['sheets'].append([r[i] for i in [1,0,13,14,19,20,21]]+[len(xyz)])
  pts.append(xyz)
X,Y,H=np.concatenate(pts).T
print(len(X),H.min(),H.max())
x0,y0=X.min(),Y.min()
i=((X-x0)/20).astype(int);j=((Y-y0)/20).astype(int)
shape=(j.max()+1,i.max()+1)
sumZ=np.zeros(shape);n=np.zeros(shape)
ok=(H>-50)&(H<1500)
np.add.at(sumZ,(j[ok],i[ok]),H[ok]);np.add.at(n,(j[ok],i[ok]),1)
dem=sumZ/np.maximum(n,1)
print('overlap',np.count_nonzero(n>1),'valid',np.count_nonzero(n))
# Fill gaps only to make interpolation well-defined. Outside source use explicit fallback.
dem=dem[tuple(distance_transform_edt(n==0,return_distances=False,return_indices=True))]
# Limit noise on broad, flat ground. Retain abrupt changes and embankments.
smooth=gaussian_filter(dem,.85)
local=np.sqrt(np.maximum(0,gaussian_filter(dem**2,1.25)-gaussian_filter(dem,1.25)**2))
dem+=(smooth-dem)*np.clip((1.35-local)/1.1,0,1)*.65
proj=Transformer.from_crs(4326,3826,always_xy=True)
# Adjust only the immediate roadbed, protecting banks and steep hillsides.
from PIL import Image,ImageDraw
roads,banks=json.load(open(sys.argv[2]))
def trace(lines):
 im=Image.new('L',(shape[1],shape[0]))
 draw=ImageDraw.Draw(im)
 for line in lines:
  vx,vy=np.array(line).T
  xx,yy=proj.transform(121.53+vx/100900,25.03-vy/110800)
  draw.line(list(zip((xx-x0)/20+.5,(yy-y0)/20+.5)),fill=255,width=1)
 return np.array(im)>0
road=trace(roads);bank=trace(banks)
protection=np.clip(distance_transform_edt(~bank)-.5,0,1)
# Avoid averaging hillsides into road alignments. Limit single-point correction.
weight=road.astype(float)*np.clip((2.6-local)/1.8,0,1)*protection
trend=gaussian_filter(weight*dem,1.6)/np.maximum(gaussian_filter(weight,1.6),1e-7)
dem+=weight*np.clip(trend-dem,-.45,.45)*.85
meta['roadGrid']=int(np.count_nonzero(weight))
meta['bankGrid']=int(bank.sum())
for d in json.load(open('zones/index.json')):
 p=Path('zones')/str(d['id'])
 x,z,w,h,_=json.load(open(p/'grade.json'))
 v,u=np.indices((h,w));u=x+u*20;v=z+v*20
 E,N=proj.transform(121.53+u/100900,25.03-v/110800)
 ij=[(N-y0)/20,(E-x0)/20]
 a=map_coordinates(dem,ij,order=1,mode='nearest')
 quality=map_coordinates((n>0).astype(float),ij,order=1,mode='constant')
 inside=contains_xy(Polygon(np.array(d['ring']).reshape(-1,2)),u,v)
 mask=quality>.99999
 blend=np.minimum(distance_transform_edt(mask)/5,1)
 blend[inside & mask]=1
 old=np.fromfile(p/'ground312.bin','<i2').reshape(h,w)*.1
 a=a*blend+old*(1-blend)
 assert a.min()>-150 and a.max()<1350
 # 2.5 cm storage increments. Height accuracy is determined by the source.
 np.rint(a*40+6000).astype('<u2').tofile(p/'dtm313.bin')
 np.packbits((blend>=1).ravel(),bitorder='little').tofile(p/'valid313.bin')
 info=[d['name'],int(inside.sum()),int((inside & mask).sum()),round(a[inside].min(),2),round(a[inside].max(),2)]
 meta['zones'].append(info);print(info)
Path('zones/dtm313.json').write_text(json.dumps(meta,ensure_ascii=False,indent=1))
