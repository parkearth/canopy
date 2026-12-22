from pathlib import Path
import json
catalog={}
for i,l in enumerate(Path('tools/traits.txt').read_text('utf8').splitlines()):
 name,mode,*values=l.split()
 colors=['#'+s for s in values[:4]]
 catalog[name]=dict(id=i,mode=mode,colors=colors,form=[int(s)/100 for s in values[4:9]],field=values[9])
Path('catalog.js').write_text('export const catalog='+json.dumps(catalog,ensure_ascii=False,indent=1)+';\n','utf8')
