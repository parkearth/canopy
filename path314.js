import * as T from './vendor/three.module.min.js';
const clamp=(a,l,h)=>Math.max(l,Math.min(a,h));
export const kinds={b:'橋上步道',u:'地下通道',l:'堤岸步道'};
export const label=r=>r.name||kinds[r.k]+' · '+r.id.slice(-5);
export function track(row,base,reverse=false){
 const line=reverse?[...row.points].reverse():row.points;
 const D=[0];
 for(let i=1;i<line.length;i++)D.push(D.at(-1)+Math.hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1]));
 const L=D.at(-1),w=row.w/2,N=Math.ceil(L/.36),step=L/N;
 let j=1;
 function source(t){
   while(j<D.length-1&&D[j]<t)j++;
   const a=line[j-1],b=line[j],f=(t-D[j-1])/Math.max(.001,D[j]-D[j-1]);
   return [a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f];
 }
 const nodes=Array.from({length:N+1},(_,i)=>{
   const d=i*step,[x,z]=source(d),u=reverse?L-d:d;
   return {x,z,d,g:base(x,z),stairs:row.steps.some(([a,b])=>u>=a-.1&&u<=b+.1)};
 });
 // Smooth abrupt corners before constructing joined left and right pavement edges.
 for(let pass=0;pass<4;pass++){
   const prev=nodes.map(o=>[o.x,o.z]);
   for(let i=1;i<N;i++){
     nodes[i].x=(prev[i-1][0]+2*prev[i][0]+prev[i+1][0])/4;
     nodes[i].z=(prev[i-1][1]+2*prev[i][1]+prev[i+1][1])/4;
   }
 }
 for(let i=0;i<=N;i++){
   const o=nodes[i],a=nodes[Math.max(0,i-2)],b=nodes[Math.min(N,i+2)];
   const len=Math.max(.001,Math.hypot(b.x-a.x,b.z-a.z));
   o.dx=(b.x-a.x)/len;o.dz=(b.z-a.z)/len;
   const t=Math.min(o.d,L-o.d),k=o.d/L;
   const g=Math.max(o.g,base(o.x+w*o.dz,o.z-w*o.dx),base(o.x-w*o.dz,o.z+w*o.dx));
   const h=nodes[0].g*(1-k)+nodes[N].g*k;
   o.y=row.k==='u'?Math.min(o.g,h)-Math.min(3.4,.17*t):
       row.k==='b'?Math.max(g,h)+Math.min(3.15,.125*t)+.1:g+.12;
 }
 // Smooth the profile while keeping the terminal elevations fixed.
 for(let pass=0;pass<36;pass++){
   const y=nodes.map(n=>n.y);
   for(let i=1;i<N;i++)nodes[i].y=(y[i-1]+2*y[i]+y[i+1])*.25;
 }
 for(let i=0;i<N;i++){
   const o=nodes[i],b=nodes[i+1];
   o.stairs=o.stairs||Math.abs(b.y-o.y)>.245*step;
   o.a=o.y;o.b=o.stairs?o.y:b.y;
 }
 let at=0,side=0;
 function get(t,offset=0){
   t=clamp(t,0,L);
   const i=Math.min(N-1,Math.floor(t/step)),f=t/step-i,a=nodes[i],b=nodes[i+1];
   const dx=a.dx*(1-f)+b.dx*f,dz=a.dz*(1-f)+b.dz*f;
   return {x:a.x*(1-f)+b.x*f-offset*dz,z:a.z*(1-f)+b.z*f+offset*dx,
     y:t>=L?b.y:a.a+(a.b-a.a)*f,dx,dz,stairs:a.stairs,L:step};
 }
 function project(x,z){
   // Only nearby chainage can be reached. Crossings never switch levels.
   const mid=Math.floor(at/step);let best=Infinity,t=at;
   for(let i=Math.max(0,mid-6);i<Math.min(N,mid+7);i++){
     const a=nodes[i],b=nodes[i+1],dx=b.x-a.x,dz=b.z-a.z;
     const f=clamp(((x-a.x)*dx+(z-a.z)*dz)/Math.max(1e-8,dx*dx+dz*dz),0,1);
     const err=(a.x+dx*f-x)**2+(a.z+dz*f-z)**2;
     if(err<best){best=err;t=(i+f)*step}
   }
   return t;
 }
 function probe(distance,lateral,radius){
   let t=clamp(at+distance,0,L);
   if(distance>0&&L-t<.012)t=L;
   if(distance<0&&t<.012)t=0;
   const margin=Math.max(0,w-radius-.12),u=clamp(side+lateral,-margin,margin);
   return {...get(t,u),t,u}
 }
 return {row,nodes,w,L,step,get,project,probe,commit(p){at=p.t;side=p.u},get at(){return at},
   floor(x,z){return get(project(x,z)).y},
   nearest(x,z){const t=project(x,z);return get(Math.floor(t/step)*step)}};
}
export function ribbon(track){
 const {nodes:A,w,row}=track,under=row.k==='u';
 const coords=[],colors=[],palette={};
 function quad(a,b,c,d,h){
   const color=palette[h]??=new T.Color(h);
   for(const p of [a,b,c,a,c,d]){coords.push(...p);colors.push(color.r,color.g,color.b)}
 }
 for(let i=0;i<A.length-1;i++){
   const a=A[i],b=A[i+1],y=a.a,z=a.b;
   const p=(j,u=0)=>[a.x-j*a.dz,y+u,a.z+j*a.dx],q=(j,u=0)=>[b.x-j*b.dz,z+u,b.z+j*b.dx];
   quad(p(-w),p(w),q(w),q(-w),i%4===0?0x868c89:0x999e99);
   if(a.stairs){
     quad(q(-w),q(w),q(w,b.y-z),q(-w,b.y-z),0x52605f);
     const stripe=j=>{const P=p(j),Q=q(j);return [P[0]*.1+Q[0]*.9,z+.008,P[2]*.1+Q[2]*.9]};
     quad(stripe(-w),stripe(w),q(w,.008),q(-w,.008),0xffda80);
   }
   for(const sign of [-1,1]){
     const j=w*sign,k=j-sign*.11;
     quad(p(j,.008),p(k,.008),q(k,.008),q(j,.008),0xe6ba68);
     quad(p(j,-.36),p(j,under?3.7:.16),q(j,under?3.7:.16),q(j,-.36),under?(i%5?0x769896:0x668280):0x405860);
     quad(p(k,.89),p(k,.96),q(k,.96),q(k,.89),0xc9d5d0);
     quad(p(k,.96),p(j,.96),q(j,.96),q(k,.96),0xdfecea);
     if(!under&&i%3===0)quad(p(j),p(k),p(k,.93),p(j,.93),0x325059);
   }
   if(under){
     quad(p(-w,3.6),p(w,3.6),q(w,3.6),q(-w,3.6),0x415457);
     if(i%12<3)quad(p(-.25,3.54),p(.25,3.54),q(.25,3.54),q(-.25,3.54),0xfff4c4);
   }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(coords,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();
 const opts={vertexColors:true,side:T.DoubleSide};
 return new T.Mesh(g,under?new T.MeshBasicMaterial(opts):new T.MeshLambertMaterial(opts));
}
