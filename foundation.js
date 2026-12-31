// Sample walls, including between the corners of long facades. The plinth
// spans the relief; floor and window lines remain horizontal per feature.
export function foundation(p,base,door) {
  let low=Infinity,high=-Infinity,entry=null;
  for(let i=0;i<p.length;i+=2){
    const j=(i+2)%p.length,x=p[i],z=p[i+1],dx=p[j]-x,dz=p[j+1]-z;
    const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/(door?2.4:4)));
    for(let k=0;k<n;k++){
      const X=x+dx*k/n,Z=z+dz*k/n;
      const y=base(X,Z);
      if(door && !entry?.[2]){
        const point=door(X,Z);
        if(point&&(!entry||point[2]>entry[2]))entry=point;
      }
      low=Math.min(low,y);high=Math.max(high,y);
    }
  }
  // Clamp hillside exposure where a single datum cannot represent split levels.
  const threshold=entry?base(entry[0],entry[1])+.15:high+.06;
  return {floor:Math.max(high-.24,threshold),bottom:low-.25,entry};
}
