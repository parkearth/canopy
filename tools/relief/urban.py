"""Run from app root. Retain source grids; bake smoothed basin terrain for WebGL."""
from pathlib import Path
import json
import numpy as np
from scipy.ndimage import gaussian_filter as blur, map_coordinates, median_filter

def ease(v):
    t=np.clip(v,0,1)
    return t*t*(3-2*t)

grids=[]
for d in json.load(open("zones/index.json")):
    p=Path("zones")/str(d["id"])
    x,z,w,h,_=json.loads((p/"grade.json").read_text())
    a=np.fromfile(p/"terrain.bin","<i2").reshape(h,w)/10
    grids.append((p,x,z,a))

# Align district buffers on a single 20 m mosaic; feather the edge of each buffer.
x0=min(x for p,x,z,a in grids)
z0=min(z for p,x,z,a in grids)
W=max(int((x-x0)/20)+a.shape[1]+2 for p,x,z,a in grids)
H=max(int((z-z0)/20)+a.shape[0]+2 for p,x,z,a in grids)
y=np.zeros((H,W))
weights=np.zeros_like(y)
for p,x,z,a in grids:
    h,w=a.shape
    u,v=(x-x0)/20,(z-z0)/20
    j,i=int(v),int(u)
    r,c=np.indices(a.shape)
    weight=np.clip(np.minimum.reduce([r+1,c+1,h-r,w-c])/24,.01,1)
    tile=np.s_[j:j+h,i:i+w]
    y[tile]+=weight*map_coordinates(a,[r+j-v,c+i-u],order=1,mode="nearest")
    weights[tile]+=weight
valid=weights>0
y/=np.maximum(weights,1e-8)
def smooth(a,s):
    return blur(a*valid,s)/np.maximum(blur(valid.astype(float),s),1e-9)
# Robust basin trend: remove isolated spikes before estimating broad grades.
mid=median_filter(y,5)
local=smooth(mid,4)
basin=smooth(np.clip(mid,local-4,local+4),11)
hill=ease((local-26)/27)
rough=smooth(y,1.8)
blend=basin+(rough-basin)*hill
retain=ease((local-47)/33)
for p,x,z,a in grids:
    r,c=np.indices(a.shape)
    def sample(g):
        return map_coordinates(g,[r+(z-z0)/20,c+(x-x0)/20],order=1,mode="nearest")
    b=sample(blend)
    out=b+(a-b)*sample(retain)
    assert np.isfinite(out).all()
    np.rint(out*10).astype("<i2").tofile(p/"ground312.bin")
