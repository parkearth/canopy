import numpy as np,struct,glob
from PIL import Image
for f in glob.glob('v390/zones/*/cover.png'):
 img=Image.open(f)
 w,h=img.size
 assert w<16384
 chunks=[]
 for i in range(0,h,512):
  m=np.array(img.crop((0,i,w,min(h,i+512))))
  r,x=np.where(m!=np.pad(m[:,:-1],((0,0),(1,0)),constant_values=1))
  a=(x*4+np.where(m[r,x]==255,2,m[r,x]>0)).astype('<u2')
  chunks.append(a)
 a=np.concatenate(chunks)
 o=np.flatnonzero(a<4).astype('<u4')
 assert len(o)==h
 with open(f[:-3]+'bin','wb')as dst:
  dst.write(struct.pack('<II',w,h));dst.write(o.tobytes());dst.write(a.tobytes())
 print(f,w,h,len(a),flush=True)
