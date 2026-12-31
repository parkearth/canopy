import {clamp} from './util.js';
export function cityAtlas(zones,zone,ctx,paint){
 const bounds=zones.map(d=>d.bounds);
 const [l,t,r,b]=[0,1,2,3].map(i=>(i<2?Math.min:Math.max)(...bounds.map(p=>p[i])));
 const center=[(l+r)/2,(t+b)/2];
 const all=new Path2D();
 for(const d of zones) all.addPath(new Path2D("M"+d.ring.join(" ")+"Z"));
 const maps={};let labels=[];
 function load(three){
   const name=three?'relief':'plan';
   if(!maps[name]){
     const img=maps[name]=new Image();
     img.decoding='async';img.onload=paint;
     img.onerror=()=>{maps[name]=false};
     img.src='zones/'+name+'315.webp';
   }
   return maps[name];
 }
 function layout(w,h){
   const top=h<560?60:90,foot=h<560?76:140;
   const scale=Math.min((w-42)/(r-l),Math.max(115,h-top-foot)/(b-t));
   return {scale,top,foot,x:center[0],z:center[1]+(foot-top)/2/scale};
 }
 function render(w,h,m,pixel,three,active){
   const img=load(three);
   ctx.save();ctx.clip(all);
   if(img?.naturalWidth)ctx.drawImage(img,l,t,r-l,b-t);
   ctx.fillStyle='#ffc34a44';ctx.fill(active);
   ctx.restore();
   ctx.lineWidth=2.4/m;ctx.strokeStyle='#ffffffda';ctx.stroke(all);
   ctx.lineWidth=.95/m;ctx.strokeStyle='#335f5c';ctx.stroke(all);
   ctx.lineWidth=2/m;ctx.strokeStyle='#bc571c';ctx.stroke(active);
 }
 function names(w,h,m,pixel){
   labels=[];
   const {top,foot,scale}=layout(w,h),compact=w<365||h<530;
   const sw=compact?35:w<600?41:49,sh=compact?22:26;
   const lo=top-5,hi=h-foot+10;
   for(const d of zones){
     const [X,Y]=pixel({x:d.center[0],z:d.center[1]});
     if(m>scale*1.15&&(X<0||X>w||Y<lo-40||Y>hi+40))continue;
     let best=Infinity,x,y;
     for(let j=-5;j<=5;j++)for(let i=-6;i<=6;i++){
       const u=clamp(X+i*sw/3,sw/2+5,w-sw/2-5),v=clamp(Y+j*sh/2,lo,hi);
       const cost=(u-X)**2+(v-Y)**2;
       if(cost>=best||labels.some(p=>Math.abs(p.x-u)<sw+2&&Math.abs(p.y-v)<sh+1))continue;
       best=cost;x=u;y=v;
     }
     if(!Number.isFinite(best))continue;
     labels.push({x,y,d,sw,sh});
     if(best>sh*sh*.5){
       ctx.beginPath();ctx.moveTo(X,Y);ctx.lineTo(x,y);
       ctx.lineWidth=2.8;ctx.strokeStyle='#ffffffbf';ctx.stroke();
       ctx.lineWidth=1;ctx.strokeStyle='#3b6868';ctx.stroke();
     }
   }
   ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';
   ctx.font='700 '+(compact?12:w<600?13:15)+'px system-ui';
   for(const {x,y,d} of labels){
     const hot=d===zone;
     ctx.beginPath();ctx.roundRect(x-sw/2,y-sh/2,sw,sh,sh/2);
     ctx.fillStyle=hot?'#974214':'#ffffffdc';ctx.fill();
     ctx.strokeStyle=hot?'#fff':'#335c5b64';ctx.lineWidth=1;ctx.stroke();
     ctx.fillStyle=hot?'white':'#113f40';ctx.fillText(d.name.replace(/區$/,''),x,y+.5);
   }
   ctx.restore();
 }
 function hit(a,b){
   let d=null,dist=Infinity;
   for(const p of labels){
     const dx=p.x-a,dy=p.y-b,r=dx*dx+dy*dy;
     if(Math.abs(dx)<p.sw/2+3&&Math.abs(dy)<p.sh/2+4&&r<dist){dist=r;d=p.d}
   }
   return d;
 }
 return {layout,render,names,hit,l,t,r,b};
}
