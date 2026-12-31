import * as T from "./vendor/three.module.min.js";
const gridKey=(x,z)=>Math.floor(x/64)*65536+Math.floor(z/64);
const length=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
export function layers(rows,height) {
  const cells=new Map(),masked=new Set(),doors=new Map();
  const add=(map,k,o)=>{if(!map.has(k))map.set(k,[]);map.get(k).push(o)};
  for(const [kind,id,width,level,line,walk,name,profile] of rows){
    if(kind==='e'){add(doors,gridKey(...line),[...line,width]);continue}
    if(kind==='b'||kind==='u')masked.add(id);
    let dist=0;
    for(let i=1;i<line.length;i++)dist+=length(line[i-1],line[i]);
    if(!dist)continue;
    const a=height(...line[0]),b=height(...line.at(-1));
    let offset=0,idx=0;
    const rise=kind==='b'?(walk?2.9:5.2)*level:kind==='u'?-(walk?3.4:5.1)*level:0;
    for(let i=1;i<line.length;i++){
      const [x,z]=line[i-1],[X,Z]=line[i],len=length(line[i-1],line[i]);
      if(!len)continue;
      const steps=Math.ceil(len/5-1e-8);
      const item={steps,profile,idx,kind,id,name,width,level,walk,x,z,len,dx:(X-x)/len,dz:(Z-z)/len,a,b,dist,offset,rise};
      for(let u=Math.floor(Math.min(x,X)/64);u<=Math.floor(Math.max(x,X)/64);u++)
        for(let v=Math.floor(Math.min(z,Z)/64);v<=Math.floor(Math.max(z,Z)/64);v++)add(cells,u*65536+v,item);
      offset+=len;idx+=steps;
    }
  }
  function nearby(x,z,range){
    const found=new Set();
    for(let u=Math.floor((x-range)/64);u<=Math.floor((x+range)/64);u++)
      for(let v=Math.floor((z-range)/64);v<=Math.floor((z+range)/64);v++)
        for(const s of cells.get(u*65536+v)||[])found.add(s);
    return found;
  }
  function door(x,z){
    let best=null,D=2.25;
    for(let u=Math.floor((x-2)/64);u<=Math.floor((x+2)/64);u++)
      for(let v=Math.floor((z-2)/64);v<=Math.floor((z+2)/64);v++)
        for(const p of doors.get(u*65536+v)||[]){
          const d=(p[0]-x)**2+(p[1]-z)**2;
          if(d<D){best=p;D=d}
        }
    return best;
  }
  // Only recover a crest supported by adjacent terrain samples.
  const ridges=new Map();
  for(const [key,items] of cells)for(const item of items)if(item.kind==='l'){
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)add(ridges,key+i*65536+j,item);
  }
  function terrain(x,z){
    const h=height(x,z),lines=ridges.get(gridKey(x,z));
    if(!lines)return h;
    let crest=h;
    for(const s of lines){
      const u=project(s,x,z),X=s.x+s.dx*u,Z=s.z+s.dz*u,d=Math.hypot(x-X,z-Z);
      if(d>=12)continue;
      const y=height(X,Z),a=height(X+12*s.dz,Z-12*s.dx),b=height(X-12*s.dz,Z+12*s.dx);
      if(y<Math.min(a,b))continue;
      const lift=Math.min(.65,Math.max(a,b,y)-y);
      crest=Math.max(crest,h+lift*.5*(1+Math.cos(Math.PI*d/12)));
    }
    return crest;
  }
  return {nearby,door,masked,terrain};
}
export function section(s,t,ground){
  if(s.profile){
    const v=Math.min(s.steps,Math.max(0,t/s.len*s.steps));
    const i=Math.min(s.steps-1,Math.floor(v)),j=s.idx+i;
    const y=s.profile[j]+(v-i)*(s.profile[j+1]-s.profile[j]);
    return s.kind==='b'?Math.max(ground+.085,y):Math.min(ground-.12,y);
  }
  const k=(s.offset+t)/s.dist, chord=s.a+(s.b-s.a)*k;
  if(s.kind==='b')return Math.max(ground+1.2,chord+s.rise);
  if(s.kind==='u')return Math.min(ground-1.8,chord+s.rise);
  return ground+(s.kind==='s'?.105:0);
}
export function project(s,x,z){
  return Math.max(0,Math.min(s.len,(x-s.x)*s.dx+(z-s.z)*s.dz))
}
// Single local draw call for structures and one optional subsurface overlay.
export function structures(scene){
 const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.87});
 const body=new T.Mesh(new T.BufferGeometry(),mat);
 const ink=new T.Mesh(new T.BufferGeometry(),new T.MeshBasicMaterial({color:0x28d7fa,transparent:true,opacity:.52,side:T.DoubleSide,depthTest:false,depthWrite:false}));
 ink.renderOrder=12;body.receiveShadow=true;scene.add(body,ink);
 let under=false;
 function show(on){body.visible=on;ink.visible=on&&under}
 show(false);
 function build(net,x,z,base,patch,exclude){
   const xyz=[],rgb=[],ghost=[];
   function quad(a,b,c,d,color,tunnel=false){
     for(const p of [a,b,c,a,c,d]){
       xyz.push(...p);rgb.push(...color);
       if(tunnel)ghost.push(...p);
     }
   }
   const concrete=[.37,.39,.38],edge=[.57,.58,.54],asphalt=[.115,.13,.14],green=[.18,.27,.15];
   for(const s of net.nearby(x,z,155)){
     if(exclude?.includes(s.id))continue;
     const {kind:k,dx,dz,len}=s,t=project(s,x,z);
     if(Math.hypot(x-s.x-t*dx,z-s.z-t*dz)>145)continue;
     const w=k==='s'?Math.min(2.1,s.width/2):k==='l'?.23:s.width/2;
     const N=k==='s'?Math.ceil(len/1.8):s.steps,L=len/N;
     const point=(u,j=0,h=0)=>[s.x+dx*u-dz*j,h,s.z+dz*u+dx*j];
     const at=(u,j=0)=>{const [a,,b]=point(u,j);return base(a,b)};
     function level(u){
       if(k==='s')return Math.max(at(u),at(u,w),at(u,-w))+.105;
       return section(s,u,at(u));
     }
     for(let i=Math.max(0,Math.floor((t-148)/L));i<Math.min(N,(t+148)/L);i++){
       const l=i*L,r=l+L,a=level(l),b=level(r);
       if(k==='l'){
         // Mark the mapped dyke alignment without inventing a surveyed crest.
         quad(point(l,-w,a+.05),point(l,w,a+.05),point(r,w,b+.05),point(r,-w,b+.05),green);
         continue;
       }
       const tunnel=k==='u';
       quad(point(l,-w,a),point(l,w,a),point(r,w,b),point(r,-w,b),k==='s'?edge:asphalt,tunnel);
       if(k==='s'){
         patch.push({x:s.x+dx*l,z:s.z+dz*l,dx,dz,r:w,L,a,b,stairs:0});
       }
       const thick=k==='s'?.33:.56;
       for(const j of [-w,w]){
         const lip=k==='b'?.74:tunnel?Math.min(2.7,Math.max(0,Math.min(at(l)-a,at(r)-b)-.25)):0;
         quad(point(l,j,a-thick),point(l,j,a+lip),point(r,j,b+lip),point(r,j,b-thick),concrete);
         if(k==='b')quad(point(l,j,a+lip),point(l,j*.93,a+lip),point(r,j*.93,b+lip),point(r,j,b+lip),edge);
       }
       if(k==='b'){
         quad(point(l,-w,a-thick),point(r,-w,b-thick),point(r,w,b-thick),point(l,w,a-thick),concrete);
         if(!s.walk && i%6!==5)quad(point(l,-.065,a+.014),point(l,.065,a+.014),point(r,.065,b+.014),point(r,-.065,b+.014),edge);
         if(!s.walk&&i%6===3&&a-at(l)>2){
           const col=[[-.6,-.9],[-.6,.9],[.6,.9],[.6,-.9]];
           for(let m=0;m<4;m++){
             const v=(j,y)=>point(l+col[j][0],col[j][1],y);
             const g=at(l)-1,n=(m+1)%4;
             quad(v(m,g),v(n,g),v(n,a-.5),v(m,a-.5),concrete);
           }
         }
       }
     }
   }
   for(const [o,pos] of [[body,xyz],[ink,ghost]]){
     const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
     if(o===body){g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.computeVertexNormals()}
     o.geometry.dispose();o.geometry=g;
   }
   show(true);
 }
 return {show,build,toggle(){under=!under;show(true);return under}};
}
