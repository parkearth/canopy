from pathlib import Path
import csv,json,collections,math
root=Path(__file__).resolve().parents[2]
def load(f):return json.loads((root/f).read_text(encoding='utf8'))
source={v[0]:v for v in list(csv.reader((root/'tools/protected/source.csv').open(encoding='utf-8-sig')))[1:]}
idx=load('zones/protected-index.json');seen=set();ids=set();base=set();counts=collections.Counter()
for z in load('zones/index.json'):
 d=z['id'];D,R=load(f'zones/{d}/trees.json')
 trees={r[3]:r for r in R if r[2]!=2}
 assert len(trees)==z['n'] and not base.intersection(trees)
 base.update(trees)
 recs=load(f'zones/{d}/protected.json')
 assert len(recs)==z['protected'] and z['extra']==sum(p['status']=='new' for p in recs)
 for p in recs:
  a=p['a'];n=a[0];tid=p['id'];kind=p['status']
  assert n not in seen and source[n]==a and len(a)==11
  assert idx[n]==[d,p['x'],p['z'],a[1],tid]
  seen.add(n);counts[kind]+=1
  if tid:assert tid not in ids;ids.add(tid)
  if kind=='match':
   r=trees[tid];assert [r[0],-r[1]]==[p['x'],p['z']] and p['delta']<=21
  elif kind=='review':assert not tid
  else:assert kind=='new' and tid=='TP-P-'+n
assert seen==set(source)==set(idx)
assert len(base)==174807 and len(ids-base)==counts['new']
print('Verified',len(seen),'records,',counts,'models',len(ids|base))
