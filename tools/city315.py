"""Pre-bake a city overview. Run from website root with numpy scipy pillow."""
import json
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw
from scipy.ndimage import gaussian_filter,map_coordinates
zones=json.load(open('zones/index.json'))
x0,z0=min(d['bounds'][0] for d in zones),min(d['bounds'][1] for d in zones)
x1,z1=max(d['bounds'][2] for d in zones),max(d['bounds'][3] for d in zones)
W,H=round((x1-x0)/25),round((z1-z0)/25)
kx,kz=W/(x1-x0),H/(z1-z0)
def pt(x,z):return round((x-x0)*kx),round((z-z0)*kz)
def line(a):return [pt(x,z) for x,z in zip(a[::2],a[1::2])]
height=np.zeros((H,W));density=np.zeros_like(height)
land=Image.new('L',(W,H));road=Image.new('L',(W,H))
for d in zones:
 p=Path('zones')/str(d['id'])
 mask=Image.new('L',(W,H));ImageDraw.Draw(mask).polygon(line(d['ring']),1)
 v,u=np.nonzero(np.asarray(mask))
 x,z,w,h,_=json.load(open(p/'grade.json'))
 a=np.fromfile(p/'dtm313.bin','<u2').reshape(h,w).astype(float)/40-150
 height[v,u]=map_coordinates(a,[(z0+v/kz-z)/20,(x0+u/kx-x)/20],order=1,mode='nearest')
 _,features,areas=json.load(open(p/'map.json'))
 for water,points in areas:
  if len(points)>=6:ImageDraw.Draw(land).polygon(line(points),2 if water else 1)
 for kind,points in features:
  if kind==2 and len(points)>=4:ImageDraw.Draw(road).line(line(points),1,1)
 for X,Z,k,*_ in json.load(open(p/'trees.json'))[1]:
  c,r=pt(X,-Z)
  if k!=2 and 0<=r<H and 0<=c<W:density[r,c]+=1
land=np.asarray(land);road=np.asarray(road)
cover=np.clip(gaussian_filter(density,1.1)*.17,0,.65)
y,x=np.gradient(gaussian_filter(height,.85),25)
light=np.clip((.9+.63*x+.43*y)/np.sqrt(1+x*x+y*y),.22,1.25)
for mode in ('relief','plan'):
 a=np.full((H,W,3),[229,233,219],float)
 a[land==1]=[171,211,172]
 if mode=='relief':
  for low,high,tint in [(22,145,[140,188,156]),(145,540,[83,149,127]),(540,980,[189,211,165])]:
   a+=np.clip((height-low)/(high-low),0,1)[:,:,None]*(tint-a)
  a*=np.clip(.39+.7*light,.52,1.19)[:,:,None]
 a[road==1]=a[road==1]*.31+[171,173,163]
 a+=cover[:,:,None]*([0,108,94]-a)
 a[land==2]=[103,183,203]
 Image.fromarray(np.clip(a,0,255).astype('uint8')).save('zones/'+mode+'315.webp',quality=77,method=6)
 print(mode,W,H,Path('zones/'+mode+'315.webp').stat().st_size)
