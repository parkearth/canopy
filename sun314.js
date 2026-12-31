// March the solar ray against the district grid; use a separate terrain
// horizon for occlusion and a finer contact search for nearby objects.
export function horizon(height,x,z,sun,limit=2500){
 const h=height(x,z)+.18;
 if(sun.y<=0)return false;
 const mag=Math.hypot(sun.x,sun.z);
 if(mag<1e-6)return false;
 const dx=sun.x/mag,dz=sun.z/mag,rise=sun.y/mag;
 for(let d=12;d<=limit;d+=d<350?18:d<1000?36:60){
   const y=h+d*rise;
   if(y>1130)break;
   if(height(x+dx*d,z+dz*d)>y)return true;
 }
 return false;
}
export function shadeTerrain(ctx,s,sun){
 if(!s.relief||sun.y<=0)return;
 const grid=s.relief.height;
 const size=55,step=20;
 let cache=s.terrainMask;
 if(!cache){
   const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
   cache=s.terrainMask={canvas,g:canvas.getContext('2d')};
 }
 const sig=[s.cx,s.cz,sun.x,sun.y,sun.z].join(',');
 if(cache.sig!==sig){
   const c=cache.g;c.clearRect(0,0,size,size);c.fillStyle='#000';
   for(let j=0;j<size;j++)for(let i=0;i<size;i++)
    if(horizon(grid,s.cx+(i-27)*step,s.cz+(j-27)*step,sun))c.fillRect(i,j,1,1);
   cache.sig=sig;
 }
 ctx.drawImage(cache.canvas,s.cx-550,s.cz-550,1100,1100);
}
// Height bounded by the existing low-sun shadow length limit and loaded patch.
export function contact(base,x,z,h,dx,dz){
 if(!base||h<.15)return h;
 const start=base(x,z)+h,slope=Math.hypot(dx,dz);
 if(slope<.01)return h;
 const limit=Math.min(620/slope,h*3+5);
 let lo=0,hi=Math.min(h,limit);
 const gap=u=>start-u-base(x+u*dx,z+u*dz);
 if(Math.abs(gap(hi))<.08)return hi;
 const steps=Math.max(2,Math.min(18,Math.ceil(limit*slope/10)));
 for(let i=1;i<=steps;i++){
   hi=i*limit/steps;
   if(gap(hi)<=0){
     for(let j=0;j<6;j++){
       const m=(hi+lo)/2;
       if(gap(m)>0)lo=m;else hi=m;
     }
     return (lo+hi)/2;
   }
   lo=hi;
 }
 return limit;
}
