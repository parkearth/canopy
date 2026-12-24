from PIL import Image
import numpy as np,glob,json,struct
from scipy.ndimage import map_coordinates
for f in glob.glob('v390/zones/*/cover.png'):
 p=f[:-9];x,z,w,h,_=json.load(open(p+'grade.json'))
 a=np.fromfile(p+'terrain.bin','<i2').reshape(h,w).astype(float)/10
 W,H=w*10//4,h*10//4
 v,u=np.mgrid[:H,:W]*.4+.2
 y=map_coordinates(a,[v,u],order=1,mode='nearest')
 a,b=np.gradient(y)
 hill=(y>155)|((y>57)&((np.abs(a)+np.abs(b))>1.6))
 cut=np.array(Image.open(f).resize((W,H),Image.Resampling.NEAREST))
 forest=(cut==255)|((cut==0)&hill)
 with open(p+'canopy.bin','wb')as out:
  out.write(struct.pack('<ffII',x,z,W,H));out.write(np.packbits(forest).tobytes())
 print(p,forest.sum())
