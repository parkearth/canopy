import {clearance} from './slides.js';
// All attachment targets are in the apparatus frame, in metres.
import * as T from './vendor/three.module.min.js';
import {apparatus} from './apparatus.js';
import {finish} from './equipment.js';
const V=(...v)=>new T.Vector3(...v), Q=()=>new T.Quaternion(), X=V(1,0,0),Y=V(0,1,0),Z=V(0,0,1),
  pi=Math.PI,{sin,cos}=Math,clamp=(a,l,h)=>Math.max(l,Math.min(h,a)),
  ease=t=>(t=clamp(t,0,1),t*t*(3-2*t)),rot=(axis,r)=>Q().setFromAxisAngle(axis,r);
import {activities} from './activities.js';
export {activities};
export function machinery(n){
 const mesh=new T.Group(),g=apparatus(n,true),mat=finish(new T.MeshStandardMaterial({vertexColors:true,roughness:.4,metalness:.22}));
 let start=0;
 const parts=g.userData.spans.map(count=>{
   if(!count)return null;
   const sub=new T.BufferGeometry();
   for(const [k,a] of Object.entries(g.attributes))sub.setAttribute(k,a);
   sub.setIndex(new T.BufferAttribute(g.index.array.slice(start,start+count),1));start+=count;
   const m=new T.Mesh(sub,mat);mesh.add(m);return m
 });
 function spin(i,axis,angle,x,y,z){
   const m=parts[i];if(!m)return;
   m.quaternion.setFromAxisAngle(axis,angle);
   m.position.set(x,y,z).sub(V(x,y,z).applyQuaternion(m.quaternion))
 }
 return {mesh,spin,dispose(){mesh.removeFromParent();for(const m of mesh.children)m.geometry.dispose();mat.dispose();g.dispose()}}
}
const pos=b=>b.getWorldPosition(V()),ori=b=>b.getWorldQuaternion(Q());
function point(b,q){
 b.quaternion.copy(ori(b.parent).invert().multiply(q));b.updateWorldMatrix(false,true)
}
// Analytic two-link IK. Keep both lengths constant and bias elbows/knees toward pole.
function solve(chain,end,pole,attitude){
 const [a,b,c]=chain,origin=pos(a),elbow=pos(b),wrist=pos(c),u=origin.distanceTo(elbow),v=elbow.distanceTo(wrist);
 const dir=end.clone().sub(origin),d=clamp(dir.length(),Math.abs(u-v)+.0001,u+v-.0001);
 dir.normalize();
 const along=(u*u-v*v+d*d)/(2*d),high=Math.sqrt(Math.max(0,u*u-along*along));
 pole.addScaledVector(dir,-pole.dot(dir)).normalize();
 const goal=dir.clone().multiplyScalar(along).addScaledVector(pole,high);
 const swing=Q().setFromUnitVectors(elbow.sub(origin).normalize(),goal.clone().normalize());
 point(a,swing.multiply(ori(a)));
 const toC=pos(c).sub(pos(b)).normalize();
 point(b,Q().setFromUnitVectors(toC,dir.multiplyScalar(d).sub(goal).normalize()).multiply(ori(b)));
 point(c,attitude);
 return pos(c).distanceTo(end)
}
export function rider(pivot,model,n,machine,raw=false){
 const skin=model.getObjectByProperty('isSkinnedMesh',true),bones=skin.skeleton.bones;
 const bone=s=>bones.find(b=>b.name.endsWith(s));
 const snapshot=()=>[pivot,model,...bones].map(b=>[b,b.position.clone(),b.quaternion.clone(),b.scale.clone()]);
 const apply=list=>{for(const [b,p,q,k] of list){b.position.copy(p);b.quaternion.copy(q);b.scale.copy(k)}};
 const saved=snapshot();
 pivot.position.set(0,0,0);pivot.quaternion.identity();model.position.set(0,0,0);model.quaternion.identity();
 skin.skeleton.pose();pivot.updateMatrixWorld(true);
 const bind=snapshot(),hips=bone('Hips'),spine=bone('Spine'),head=bone('Head'),H=pos(hips).y;
 const limbs=['Left','Right'].map((side,i)=>{
  const leg=['UpLeg','Leg','Foot'].map(k=>bone(side+k)),arm=['Arm','ForeArm','Hand'].map(k=>bone(side+k));
  return {leg,arm,d:i?-1:1,ankle:pos(leg[2]).y,footQ:ori(leg[2]),handQ:ori(arm[2])}
 });
 const slide=activities[n]==='溜滑梯',swing=n==='鞦韆',walker=['漫步機','滑雪器'].includes(n),twist=n==='扭腰器',
  wheel=n.includes('轉輪')||n.includes('手部')||n.includes('肩關節'),bar=n==='單槓',dip=n==='雙槓'||n==='撐體向上';
 const spin=machine.spin;
 const errors={hand:0,ankle:0};
 function update(time){
  apply(bind);
  const f=time,amp=ease(time/1.3),phase=f*2.62,w=sin(phase)*amp;
  let yaw=0,lean=0,bend=0,hip=V(0,H,0),turn=0;
  let poleAngle=0,foot,grip,palm=()=>V(0,-1,0),ankleTilt=0;
  if(swing){
   const a=.61*sin(f*2.14)*ease(f/3),base=V(-.65,2.51,0),at=(x,y,z)=>V(x,y,z).applyAxisAngle(X,-a).add(base);
   spin(1,X,-a,-.65,2.51,0);
   poleAngle=-a-.47;hip=at(0,H<.84?-1.752:-1.825,H<.84?.095:-.026);lean=-a*.76-.08-.09*sin(f*2.14+.4);
   grip=d=>at(.272*d,-1.265,.005);palm=d=>V(.22*d,.85,.47);
   foot=(d,h)=>at(.122*d,-2.17+.125*sin(f*2.14),.50+.05*sin(f*2.14));
   ankleTilt=-.28-a*.7;
  }else if(slide){
   const u=clamp((f-.48)/2.35,0,1),v=u*u*u*(10+u*(-15+6*u)),top=n==='組合遊具'?1.45:1.32,
    start=n==='組合遊具'?.47:-.53;
   const y=t=>.24+(top-.24)*(.5+.5*cos(pi*clamp(t,0,1)));
   const z=start+v*2.44;poleAngle=-.72;
   hip=V(0,y(v)+.202+.048*sin(v*pi)**2+(H<.84?.067:0),z);lean=-.18-.18*sin(pi*v);
   foot=(d,h)=>V(.106*d,Math.max(y(v+.216)+h+.068,hip.y-.369),z+.509);
   grip=d=>V(d*.291,hip.y+.095,z+.21);palm=()=>V(0,-.74,.67);
   ankleTilt=-.48;
  }else if(walker){
   yaw=pi;hip=V(.014*w,H+.205-.027*w*w,.045);lean=.095;
   for(let d of [-1,1])spin(d<0?1:2,X,.292*w*d,0,1.14,0);
   foot=(d,h)=>V(-d*.158,h+.233-1.14,.038).applyAxisAngle(X,-d*.292*w).add(V(0,1.14,0));
   ankleTilt=d=>-d*.292*w;
   grip=d=>V(-d*.235,1.33,-.39);palm=()=>V(0,-.38,-.92)
  }else if(twist){
   const a=.57*sin(f*2.36)*amp;
   turn=a;yaw=pi+a;lean=.23;hip=V(0,H+.162+.012*cos(phase*2),.775);
   spin(1,Y,a,0,0,.83);
   foot=(d,h)=>V(-d*.115,h+.234,.055).applyAxisAngle(Y,a).add(V(0,0,.83));
   grip=d=>V(-d*.18,1.05,.368);palm=()=>V(0,-.53,-.85);
  }else if(wheel){
   yaw=pi;const big=n==='大轉輪',a=.48*sin(1.8*f),r=big?.53:n.includes('手部')?.218:.312;
   const loc=d=>V(-d*r*(big?1:-1),0,0).applyAxisAngle(Z,big?a:d*a).add(V(big?0:-d*.385,1.36,.274));
   spin(1,Z,a,big?0:-.385,1.36,.25);if(!big)spin(2,Z,-a,.385,1.36,.25);
   hip=V(.02*w,H-.033,big?.54:.642);lean=.08;
   foot=(d,h)=>V(-d*.17,h+.008,big?.59:.68);
   grip=loc;palm=d=>V(-d*.32,.12,-1)
  }else if(bar||dip){
   const lift=(1-cos(f*2.18))*.5;
   hip=bar?V(0,2.14-H*.98-.13+.397*lift,-.155):V(0,1.03+.165*lift,.03);
   lean=bar?-.06:.17;
   grip=d=>V((bar?.246:.33)*d,bar?2.14:1.18,0);
   palm=()=>bar?V(0,.72,.68):V(0,-1,.26);
   foot=(d,h)=>V(d*.13,hip.y-.602,hip.z-.236);ankleTilt=.46
  }else{
   hip=V(0,H<.84?.756:.699,H<.84?.30:.162);lean=.06+.026*sin(f*2.2);
   foot=(d,h)=>V(.138*d,h+.008,H<.84?.46:.49);
   grip=d=>V(d*.14,.782,.327);palm=()=>V(0,-.3,.95)
  }
  pivot.quaternion.setFromEuler(new T.Euler(lean,yaw,0,'YXZ'));
  pivot.position.copy(hip).sub(hips.position.clone().applyQuaternion(pivot.quaternion));
  pivot.updateMatrixWorld(true);
  if(turn)point(spine,rot(Y,-turn*.97).multiply(ori(spine)));
  point(head,rot(X,-lean*.61+.025*sin(f*2.6)).multiply(ori(head)));
  errors.hand=errors.ankle=0;
  for(const L of limbs){
   const d=L.d,q=rot(Y,yaw),pitch=typeof ankleTilt==='function'?ankleTilt(d):ankleTilt;
   const fq=rot(X,pitch).multiply(q).multiply(L.footQ);
   const target=foot(d,L.ankle);
   errors.ankle=Math.max(errors.ankle,solve(L.leg,target,V(.07*d,0,1).applyAxisAngle(X,poleAngle).applyQuaternion(q),fq));
   const dir=palm(d).normalize(),handRot=Q().setFromUnitVectors(V(0,-1,0),dir);
   const wrist=grip(d).addScaledVector(dir,-.073);
   const hq=handRot.multiply(rot(Y,yaw-turn)).multiply(L.handQ);
   errors.hand=Math.max(errors.hand,solve(L.arm,wrist,V(.72*d,-.78,-.72).applyAxisAngle(Y,yaw-turn),hq))
  }
  if(slide&&!raw){
   const table=clearance[n+(H<.84?'herbalist':H<.88?'female':'male')];
   const u=clamp((f-.48)/2.35,0,1)*48,i=Math.min(47,Math.floor(u));
   pivot.position.y+=(table[i]+(table[i+1]-table[i])*(u-i))*.001;
  }
  return errors
 }
 return {update,reset(){apply(saved);pivot.updateMatrixWorld(true)},duration:slide?3.28:Infinity}
}
