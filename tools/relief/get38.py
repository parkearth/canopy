import math,concurrent.futures,subprocess,os,json
from PIL import Image
def xy(x,z):
 return (int((121.53+x/100900+180)/360*8192),int((1-math.asinh(math.tan(math.radians(25.03-z/110800)))/math.pi)*4096))
tiles=set()
for d in json.load(open('v380/zones/index.json')):
 l,t,r,b=d['bounds'];i,j=xy(l-750,t-750);m,n=xy(r+750,b+750)
 for a in range(i,m+1):
  for c in range(j,n+1):tiles.add((a,c))
def download(t):
 x,y=t;p=f'dem38/{x}-{y}.png'
 for host in ['s3.amazonaws.com/elevation-tiles-prod','elevation-tiles-prod.s3.amazonaws.com']:
  if not os.path.exists(p) or os.stat(p).st_size<100:
   subprocess.run(['curl','-sL','--retry','1','--max-time','26','https://'+host+f'/terrarium/13/{x}/{y}.png','-o',p])
  try:Image.open(p).verify();return
  except:pass
  if os.path.exists(p):os.remove(p)
 print('missing',t,flush=True)
print(len(tiles),flush=True)
with concurrent.futures.ThreadPoolExecutor(9) as ex:list(ex.map(download,tiles))
