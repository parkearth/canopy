import * as T from "./vendor/three.module.min.js";
const wrap = a => Math.atan2(Math.sin(a),Math.cos(a));
// Keep acceleration scalar. Blending two opposing vectors makes a U-turn
// travel backwards before the avatar has had time to face its destination.
export function drive(out,heading,sin,cos,r,f,speed,alpha) {
  const power=Math.hypot(r,f);
  if(!power && out.pivot)out.speed=0;
  const v=out.speed+(power*speed-out.speed)*alpha;
  out.speed=v<.07 && power*speed<.07 ? 0:v;
  const u=power ? (r*cos-f*sin)/power:Math.sin(heading);
  const w=power ? (-r*sin-f*cos)/power:Math.cos(heading);
  out.x=u*out.speed;out.z=w*out.speed;
}
// Commit only a forward sweep. Probe positions have already passed the wall,
// boundary and step checks. Do not interpolate across an obstacle.
export function advance(p,probe,heading,dt,drive,deer){
  const dx=probe.x-p.x,dz=probe.z-p.z,d=Math.hypot(dx,dz);
  const useful=d>Math.max(.00001,dt*.035);
  const angle=useful ? Math.atan2(dx,dz):Math.atan2(drive.x,drive.z);
  const error=drive.speed ? wrap(angle-heading):0;
  const limit=(deer?8:11)*dt;
  const rotate=Math.max(-limit,Math.min(limit,error));
  const align=Math.abs(error-rotate);
  drive.turn=rotate;
  drive.pivot=align>.105;
  p.speed=0;
  if(drive.pivot){
    drive.speed=Math.min(drive.speed,.45);
  }else if(useful && dt>0 && dx*drive.x+dz*drive.z>0){
    p.x=probe.x;p.z=probe.z;p.speed=d/dt;
    drive.turn=error;
    return heading+error;
  }
  return heading+rotate;
}

// Reduce excessive shoulder yaw in the source clips. Preserve head pose
// with a counter-rotation at the neck. Never accumulate across mixer ticks.
export function posture(model){
  const bone=s=>model.getObjectByName("mixamorig"+s);
  const spine=bone("Spine"),neck=bone("Neck"),L=bone("LeftArm"),R=bone("RightArm");
  if(!spine||!neck||!L||!R)return null;
  const a=new T.Quaternion(),b=new T.Quaternion(),tmp=new T.Quaternion(),
    q=new T.Quaternion(),axis=new T.Vector3(),l=new T.Vector3(),r=new T.Vector3();
  let active=false;
  function twist(joint,angle){
    joint.parent.getWorldQuaternion(tmp);
    axis.set(0,1,0).applyQuaternion(tmp.invert());
    joint.quaternion.premultiply(q.setFromAxisAngle(axis,angle));
  }
  return {
    restore(){if(active){spine.quaternion.copy(a);neck.quaternion.copy(b);active=false}},
    apply(heading){
      L.getWorldPosition(l);R.getWorldPosition(r);
      const yaw=wrap(Math.atan2(r.z-l.z,l.x-r.x)-heading);
      if(Math.abs(yaw)<.08)return;
      const correction=-Math.sign(yaw)*(Math.abs(yaw)-.08)*.76;
      a.copy(spine.quaternion);b.copy(neck.quaternion);active=true;
      twist(spine,correction);twist(neck,-correction);
    }
  }
}

// Quaternion -> XYZ can represent a yaw beyond 90° with X=Z=π.
// Replace the whole rotation so locomotion never inherits those axes.
export function faceForward(root, heading){
  root.rotation.set(0,heading,0,'YXZ');
}
export function resumeWalking(root,model,heading,mixer,actions){
  faceForward(root,heading);
  model.position.set(0,0,0);
  model.rotation.set(0,0,0);
  mixer.stopAllAction();
  actions.Idle.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).play();
  mixer.update(0);
  root.updateMatrixWorld(true);
}
