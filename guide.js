import {activities} from './activities.js';
const $=s=>document.querySelector(s),html=(s,h)=>$(s).innerHTML=h,esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;'),
ds='松山 信義 大安 中山 中正 大同 萬華 文山 南港 內湖 士林 北投'.split(' ').map(d=>d+'區'),
tabs=['無障礙入口','兒童遊戲','固定體健','機械體健'],keys='gkbm',
icons=['M11 7V5m0 4v4h6l3 6 2-1M8 11a6 6 0 1 0 7 7M11 10h5M13 4a2 2 0 1 1-4 0 2 2 0 1 1 4 0','M3 21V6h6v15M3 11h6m-6 5h6M9 7c5 0 5 12 12 12M3 3h6','M2 12h2m0-5v10h4V7zM8 12h8m0-5v10h4V7zM20 12h2','M7 7a2 2 0 1 1 4 0 2 2 0 1 1-4 0M3 11l5 4h6l3 6M8 15l3-5 5 1 2-5m-15 9 3 4h6M6 19v3'],
dialog=$('dialog'),standalone=location.protocol==='file:',link=(p,r)=>standalone?'https://parkearth.github.io/canopy/forest.html?':'forest.html?';
let i,t,j,z=1,p,A;
const rowsOf=(p,k)=>k?p[keys[k]].flatMap(([x,y,...rs])=>rs.map(([n,v])=>[x,y,n,v])):p.g;
const stat=(p,k)=>k?new Set(rowsOf(p,k).map(r=>r[2])).size:p.g.length;
const dst=r=>edge[r.slice(0,2).join()]??(ds.indexOf(p.d)+1);
function goto3(r){
 const idx=equipmentIndex[[i,keys[t],r[0].toFixed(1),r[1].toFixed(1),r[2]].join('|')];
 return link(p,r)+'d='+dst(r)+'#x='+r[0]+'&z='+r[1]+'&len=95&parkPoint='+encodeURIComponent(p.n+' · '+(r[2]||'參考點'))+(idx?'&equip='+idx.join('.'):'')
}
if(standalone)$('#home').href='https://parkearth.github.io/canopy/';
function openPark(n,k){
 i=n;p=parks[i];j=0;z=1;t=k??Math.max(0,[0,1,2,3].findIndex(m=>stat(p,m)));
 const title='<div id="tag">'+p.d+'　/　'+p.t+'</div><h1>'+esc(p.n)+'</h1><div id="meta">'+[+p.a?(+p.a/10000).toLocaleString('zh-TW',{maximumFractionDigits:3})+' 公頃':'',p.h.every(Boolean)?p.h.join(' – '):'',p.play&&p.play!=='無'?esc(p.play)+'遊戲場':''].filter(Boolean).join('　·　')+'</div>';
 html('#title',title);html('#mob',title.replaceAll('id="','class="'));
 html('#about','<p>'+esc(p.l||'未提供地址')+'</p><p>'+esc(p.s||'服務項目未列載')+'</p>'+esc(p.u)+' '+esc(p.tel)+(p.t==='獨立點位'?'<p>未能確定對應的公園基本資料，依原檔名稱獨立列示。</p>':''));
 $('details').open=false;$('#order').selectedIndex=0;choose(t);window.scrollTo(0,0)
}
function choose(k){
 t=k;z=1;j=0;A=rowsOf(p,t);$('#order').hidden=!!t;
 if(!t&&$('#order').selectedIndex)A=[...A].sort($('#order').selectedIndex===1?(a,b)=>a[4]-b[4]:(a,b)=>b[3]-a[3]);
 html('nav',tabs.map((s,m)=>'<button aria-pressed="'+(m===t)+'"><svg viewBox="0 0 24 24"><path d="'+icons[m]+'"/></svg>'+s+'<b>'+(stat(p,m)+(m?' 種':' 處')||'—')+'</b></button>').join('').replaceAll('0 種</b>','0 種</b>'));
 document.querySelectorAll('nav button').forEach((b,m)=>{if(!stat(p,m))b.lastChild.textContent='未列';b.onclick=()=>choose(m)});
 html('#topic',tabs[t]);html('#legend',A.length?tabs[t]+'　·　'+new Set(A.map(r=>r.slice(0,2).join())).size+' 點':'公園參考點');
 html('#labels',A.length?'<div class="line head">'+(t?'<span>設施</span><span>清單序號</span><span>列載數量</span>':'<span>出入口</span><span>最小淨寬</span><span>坡度</span>')+'</div>':'');
 html('#rows',A.map((r,l)=>'<button class="line"><span>'+esc(r[2])+'</span><span>'+(t?'#'+(l+1):'<span class="meter"><i style="width:'+Math.min(100,100*r[3]/Math.max(...A.map(a=>+a[3])))+'%"></i></span>'+r[3]+' m')+'</span><span>'+r[t?3:4]+(t?'':'%')+'</span></button>').join(''));
 $('#rows').scrollTop=0;document.querySelectorAll('#rows button').forEach((b,m)=>b.onclick=()=>select(m));
 html('#note',!A.length?'本檔未列此類點位，園內仍可能設有相關設施。':t?'相同資料列已合併，每列顯示原始數量。點選名稱可在圖上定位。':'淨寬指人行道最小淨寬。坡度為入口資料，無法據此判斷全程是否無障礙。');
 select(0)
}
function select(m){
 j=m;const r=A[j]||p.c,at=A.filter(a=>a[0]===r[0]&&a[1]===r[1]);
 html('#choice','<div class="choice"><div><strong>'+esc(A.length?r[2]:'公園參考點')+'</strong><br>'+(A.length?(t?'列載數量 '+r[3]:'淨寬 '+r[3]+' m　坡度 '+r[4]+'%'):'此類資料未列')+(at.length>1?'<br><small>'+at.length+' 筆共用座標</small>':'')+'</div>'+(dst(r)?'<a class="cta" href="'+goto3(r)+'">'+(ds[dst(r)-1]===p.d?'進入':ds[dst(r)-1])+' 3D ↗</a>':'區界待核對')+'</div>');
 if(t&&activities[r[2]]&&dst(r))$('#choice').insertAdjacentHTML('beforeend','<a class="try312" href="'+goto3(r)+'&play=1"><div><small>第三人稱體驗</small><br><b>'+activities[r[2]]+'</b></div><span>選角色 ▶</span></a>');
 document.querySelectorAll('#rows button').forEach((b,h)=>b.classList.toggle('active',j===h));draw()
}
function draw(){
 const cv=$('canvas'),w=cv.clientWidth,h=cv.clientHeight,c=cv.getContext('2d'),[ox,oy,span,...paths]=maps[i],r=A[j]||p.c;
 cv.width=w*2;cv.height=h*2;const sc=Math.min(w*.78,h*.8)*z/(2*span),X=w/2-(z>1?r[0]-ox:0)*sc,Y=h/2+6-(z>1?r[1]-oy:0)*sc;
 c.setTransform(2*sc,0,0,2*sc,2*X,2*Y);c.lineCap='round';c.lineJoin='round';
 paths.forEach((d,m)=>{const path=new Path2D(d);if(m<2){c.fillStyle=m?'#8fced7':'#a5d0ab';c.fill(path)}else{c.lineWidth=[0,0,1.25,3,6][m]/sc;c.strokeStyle=m===2?'#f6f6dc':'#fffefa';c.stroke(path)}});
 html('#pins','');let seen=[];
 for(let idx of [j,...A.map((_,m)=>m).filter(m=>m!==j)]){
  let m=idx;const a=A[m]||p.c,x=X+(a[0]-ox)*sc,y=Y+(a[1]-oy)*sc;
  if(x<5||y<5||x>w-5||y>h-5||seen.some(b=>Math.hypot(x-b[0],y-b[1])<24))continue;
  seen.push([x,y]);let b=document.createElement('button');b.className='pin'+(m===j?' sel':'');b.style.cssText='left:'+x+'px;top:'+y+'px';b.textContent=!A.length?'◎':t?m+1:(a[2].match(/^\d+/)?.[0]||m+1);
  if(!t&&A.length){
   const same=A.filter(r=>r[0]===a[0]&&r[1]===a[1]);
   if(same.length>1)b.textContent=same.map(r=>parseInt(r[2])).join('·')
  }
  b.setAttribute('aria-label',A.length?a[2]:'公園參考點');b.onclick=()=>{
  const same=A.map((r,h)=>r[0]===a[0]&&r[1]===a[1]?h:-1).filter(h=>h>=0);
  if(j===m&&same.length>1)m=same[(same.indexOf(m)+1)%same.length];
  select(m);const list=$('#rows');if(list.children[m])list.scrollTop=list.children[m].offsetTop-list.children[0].offsetTop};$('#pins').append(b)
 }
}
document.querySelectorAll('#zoom button').forEach((b,m)=>b.onclick=()=>{z=m===0?Math.min(z*2,32):m===1?Math.max(1,z/2):1;draw()});
$('#order').onchange=()=>choose(0);addEventListener('resize',draw);
html('#district','<option>全部行政區</option>'+ds.map(d=>'<option>'+d+'</option>').join(''));
function list(){
 const q=$('#q').value.trim().replaceAll('台','臺').split(/\s+/),d=$('#district').selectedIndex,f=$('#filter').selectedIndex;
 html('#found','');let cnt=0;
 parks.forEach((a,n)=>{
  if(d&&a.d!==ds[d-1]||f&&![true,a.g.length,a.k.length,a.b.length+a.m.length,a.s.includes('無障礙廁所'),[1,2,3].some(k=>rowsOf(a,k).some(r=>activities[r[2]]))][f])return;
  const text=[a.d,a.n,a.l,a.s,a.b,a.m,a.k].join(' ').replaceAll('台','臺');if(!q.every(w=>text.includes(w)))return;
  const b=document.createElement('button');b.innerHTML=esc(a.n)+'<small>'+a.d+' · '+a.t+(a.g.length?' · '+a.g.length+' 處無障礙入口':'')+'</small>';
  const hits=[];
  for(const k of (f===1?[0]:f===2?[1]:f===3?[2,3]:[1,2,3])){
   rowsOf(a,k).forEach((r,j)=>{
    if(f===5&&!activities[r[2]])return;
    const exact=q.some(w=>w&&r[2].includes(w));if(exact||f===5)hits.push({k,j,exact})
   })
  }
  const first=hits.find(h=>h.exact)||hits[0];
  b.onclick=()=>{dialog.close();openPark(n,first?.k??(f===1?0:f===2?1:f===3?(a.b.length?2:3):undefined));if(first)select(first.j)};$('#found').append(b);cnt++
 });$('#count').textContent=cnt+' 筆 · 含獨立列示點位';$('#found').scrollTop=0
}
$('#q').oninput=$('#district').onchange=$('#filter').onchange=list;$('#find').onclick=()=>{list();dialog.showModal()};$('#close').onclick=()=>dialog.close();
const district=+new URLSearchParams(location.search).get('d');
$('#district').selectedIndex=district||0;
openPark(parks.findIndex(a=>a.n==='大安森林公園'));
if(district)$('#find').click()
