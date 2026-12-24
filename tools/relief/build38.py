import os,json,math,numpy as np,glob
from PIL import Image
from scipy.ndimage import map_coordinates,gaussian_filter
tiles={}
for f in glob.glob('dem38/*.png'):
 x,y=map(int,os.path.basename(f)[:-4].split('-'))
 a=np.array(Image.open(f)).astype(float);tiles[x,y]=a[:,:,0]*256+a[:,:,1]+a[:,:,2]/256-32768
x0,y0=map(min,zip(*tiles));W,H=map(max,zip(*tiles))
dem=np.zeros(((H-y0+1)*256,(W-x0+1)*256))+np.nan
for (x,y),a in tiles.items():dem[(y-y0)*256:(y-y0+1)*256,(x-x0)*256:(x-x0+1)*256]=a
ways=json.load(open('ways38.json'))
zones=json.load(open('v380/zones/index.json'))
for d in zones:
 l,t,r,b=d['bounds'];l-=650;t-=650;r+=650;b+=650
 u,v=np.meshgrid(np.arange(l,r+21,20),np.arange(t,b+21,20))
 X=((121.53+u/100900+180)/360*8192-x0)*256-.5;Y=((1-np.arcsinh(np.tan(np.radians(25.03-v/110800)))/np.pi)*4096-y0)*256-.5
 grid=map_coordinates(dem,[Y,X],order=1,mode='nearest')
 assert np.isfinite(grid).all(),d['id']
 grid=gaussian_filter(grid,.53)
 path='v380/zones/%s/'%d['id']
 np.round(grid*10).astype('<i2').tofile(path+'terrain.bin')
 def height(x,z):return grid[max(0,min(grid.shape[0]-1,round((z-t)/20))),max(0,min(grid.shape[1]-1,round((x-l)/20)))]
 seg=[]
 for id,typ,num,width,inc,ramp,pts in ways:
  x,z=pts[0]
  if not l<x<r or not t<z<b:continue
  length=sum(math.dist(p,q) for p,q in zip(pts,pts[1:]))
  if length<.6:continue
  h=height(*pts[-1])-height(x,z)
  if typ!='steps' and (not inc and ramp!='yes') and (abs(h)<1.5 or abs(h)/length<.045 or typ in ['service','residential']):continue
  try:w=float(width)
  except:w=1.8 if typ=='steps' else 2.1
  seg.append([id,1 if typ=='steps' else 0,int(num) if num and num.isdigit() else 0,min(5,max(.9,w)),inc,pts])
 json.dump([l,t,len(grid[0]),len(grid),seg],open(path+'grade.json','w'),separators=(',',':'))
 print(d['id'],round(grid.min()),round(grid.max()),len(seg),sum(i[1] for i in seg),flush=True)
