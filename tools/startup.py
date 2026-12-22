"""Run after regenerating trees.json or lamp tiles to refresh the initial viewport."""
import json, pathlib
read=lambda n:json.loads(pathlib.Path(n+'.json').read_text('utf-8'))
def write(name,x):
 pathlib.Path(name+'.json').write_text(json.dumps(x,ensure_ascii=False,separators=(',',':')),'utf-8')
def here(x,z):return abs(x-310)<525 and abs(z+317)<525
d,a=read('trees')
t=[r for r in a if here(r[0],-r[1])]
l=[r for k in ['-1_-1','-1_0','0_-1','0_0'] for r in read('lamps/'+k) if here(*r[:2])]
write('start',[d,t])
write('lamps/start',l)
print(len(t),len(l))
