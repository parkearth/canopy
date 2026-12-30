// Sample walls, including between the corners of long facades. The plinth
// spans the relief; floor and window lines remain horizontal per feature.
export function foundation(p,base) {
  let low=Infinity,high=-Infinity;
  for(let i=0;i<p.length;i+=2){
    const j=(i+2)%p.length,x=p[i],z=p[i+1],dx=p[j]-x,dz=p[j+1]-z;
    const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/4));
    for(let k=0;k<n;k++){
      const y=base(x+dx*k/n,z+dz*k/n);
      low=Math.min(low,y);high=Math.max(high,y);
    }
  }
  return {floor:high+.06, bottom:low-.25};
}
