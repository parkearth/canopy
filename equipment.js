import * as T from './vendor/three.module.min.js';
import {apparatus} from './apparatus.js';
import {OrbitControls} from './vendor/OrbitControls.js';
// Per-vertex finish avoids a separate draw call for each material.
export function finish(m){
 const original=m.onBeforeCompile, key=m.customProgramCacheKey();
 m.customProgramCacheKey=()=>key+'311';
 m.onBeforeCompile=function(shader,renderer){
  original.call(this,shader,renderer);
  shader.vertexShader='attribute float finish; varying float surface311; varying vec3 pos311;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n surface311=finish;pos311=position;');
  shader.fragmentShader='varying float surface311; varying vec3 pos311;\n'+shader.fragmentShader.replace('#include <metalnessmap_fragment>', `
  #include <metalnessmap_fragment>
  float t311=surface311;
  float grain311=fract(sin(dot(floor(pos311*230.),vec3(3.7,8.2,1.61)))*138.12);
  if(t311>3.5){
    diffuseColor.rgb*=.87+.23*grain311;
    roughnessFactor=.76;metalnessFactor=0.;
  }else if(t311>2.5){
    float w311=pos311.z*430.+sin(pos311.x*5.+pos311.y*8.)*5.;
    diffuseColor.rgb*=.91+.075*sin(w311)+.055*grain311;
    roughnessFactor=.62;metalnessFactor=0.;
  }else if(t311>1.5){
    roughnessFactor=.84;metalnessFactor=0.;diffuseColor.rgb*=.88+.19*grain311;
  }else if(t311>.5){metalnessFactor=.54;roughnessFactor=.26+.06*grain311;}
  `);
 };
 return m
}
export function equipment(s,scene,renderer,patch,mobile,wake){
 const pool=new Map(),active=[],grid=new Map(),tmp=new T.Object3D();
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.43,metalness:.22});
 const badge=mat.clone();badge.emissive.setHex(0x152744);badge.emissiveIntensity=.46;
 for(const m of [mat,badge]){patch(m,'apparatus');finish(m)}
 let using=null,lastX=Infinity,lastZ=Infinity,prevRange=-1,foot,center,queued=false;
 const tile=(x,z)=>Math.floor(x/80)+':'+Math.floor(z/80);
 function set(data){
  for(let a of data)for(let o of a.objs){
   o.a=a;const key=tile(o.x,o.z);if(!grid.has(key))grid.set(key,[]);grid.get(key).push(o)
  }
  s.props=data.flatMap(a=>a.objs);lastX=Infinity;wake()
 }
 function update(target,len){
  if(!grid.size)return;
  if(using!==s.using){using=s.using;lastX=Infinity}
  const {x,z}=s.player||target,range=s.player?85:len>430?0:len>145?235:135;
  if(!queued&&range===prevRange&&foot===!!s.player&&center===s.cx+':'+s.cz&&Math.hypot(x-lastX,z-lastZ)<(s.player?3:7))return;
  queued=false;prevRange=range;foot=!!s.player;center=s.cx+':'+s.cz;lastX=x;lastZ=z;
  for(let m of active)m.visible=false;
  active.length=0;
  const near=[],groups=new Map();
  if(range)for(let i=Math.floor((x-range)/80);i<=Math.floor((x+range)/80);i++)for(let j=Math.floor((z-range)/80);j<=Math.floor((z+range)/80);j++){
   for(let o of grid.get(i+':'+j)||[]){
    const d=Math.hypot(o.x-x,o.z-z);
    if(o!==using&&d<=range)near.push({o,d})
   }
  }
  near.sort((a,b)=>a.d-b.d);
  let built=0,tri=0;
  for(let [i,{o,d}] of near.slice(0,mobile?54:100).entries()){
   let hi=i<(mobile?10:20)&&d<(foot?25:34)&&(foot||len<68);
   let key=o.name+Number(hi);
   let m=pool.get(key);
   if(!m){
    if(built>=(mobile?2:4)){queued=true;continue}
    const geo=apparatus(o.name,hi);
    m=new T.InstancedMesh(geo,o.a.kind==='g'?badge:mat,mobile?54:100);
    m.receiveShadow=true;m.userData.hi=hi;m.visible=false;
    scene.add(m);pool.set(key,m);built++
   }
   tri+=m.geometry.index.count/3;
   if(tri>(mobile?125000:245000))break;
   if(!groups.has(m))groups.set(m,[]);
   groups.get(m).push(o)
  }
  for(const [m,arr] of groups){
   m.visible=true;m.count=arr.length;m.userData.rows=arr;m.castShadow=m.userData.hi||foot;
   for(let i=0;i<arr.length;i++){
    const o=arr[i];tmp.position.set(o.x,s.ground.surfaceFloor(o.x,o.z)+.015,o.z);
    tmp.rotation.y=o.a.kind==='g'?-.22:0;tmp.updateMatrix();m.setMatrixAt(i,tmp.matrix)
   }
   m.instanceMatrix.needsUpdate=true;m.computeBoundingSphere();active.push(m)
  }
  // Release old types after moving between parks.
  if(pool.size>36)for(let [k,m] of pool){
   if(m.visible)continue;m.removeFromParent();m.geometry.dispose();m.dispose();pool.delete(k);if(pool.size<=30)break
  }
  renderer.shadowMap.needsUpdate=true;
  if(queued)requestAnimationFrame(wake)
 }
 function pick(ray,wall=Infinity,touch=false){
  const hit=ray.intersectObjects(active,false)[0];
  let best=hit&&hit.distance<wall?{distance:hit.distance,o:hit.object.userData.rows[hit.instanceId]}:null;
  // Open frames (ladders, chains, rails) can have several pixels of air between bars.
  if(touch){
   const pt=new T.Vector3(),box=new T.Box3(),mx=new T.Matrix4();
   for(const m of active)for(let i=0;i<m.count;i++){
    m.getMatrixAt(i,mx);
    const d=pt.setFromMatrixPosition(mx).distanceTo(ray.ray.origin);
    if(d>36)continue;
    box.copy(m.geometry.boundingBox).applyMatrix4(mx);
    box.expandByScalar(Math.min(.26,.016*d));
    if(box.containsPoint(ray.ray.origin)||!ray.ray.intersectBox(box,pt))continue;
    const depth=pt.distanceTo(ray.ray.origin);
    if(depth<wall&&depth+.65<(best?.distance??Infinity))best={distance:depth+.15,o:m.userData.rows[i]}
   }
  }
  return best;
 }
 return {set,update,pick}
}
// A single, demand-rendered inspection view. No animation loop while idle.
export function inspectEquipment(name,modal){
 modal(name+' · 模型近看','<div id="exhibit311" style="height:min(46vh,420px);overflow:hidden;border-radius:20px;background:radial-gradient(ellipse at 50% 28%,#fff,#d9e8e3)"></div><p>拖曳旋轉，雙指縮放。造型與配色為類型示意。</p>');
 const el=document.getElementById('exhibit311'),dlg=el.closest('dialog');
 const r=new T.WebGLRenderer({alpha:true,antialias:true}),world=new T.Scene(),cam=new T.PerspectiveCamera(38,1,.03,60);
 el.append(r.domElement);r.setPixelRatio(Math.min(devicePixelRatio,1.7));
 const model=new T.Mesh(apparatus(name),new T.MeshStandardMaterial({vertexColors:true,roughness:.39,metalness:.18}));
 finish(model.material);
 const {center,radius}=model.geometry.boundingSphere;
 model.position.copy(center).negate();
 const light=new T.DirectionalLight(0xffedce,2.25);light.position.set(4,6,4);
 world.add(model,light,new T.HemisphereLight(0xf0faff,0xc8bca9,1.8));
 const control=new OrbitControls(cam,r.domElement);control.enablePan=false;control.minDistance=radius*1.2;control.maxDistance=radius*9;
 const draw=()=>r.render(world,cam);
 function size(){
  const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;
  r.setSize(w,h);cam.aspect=w/h;cam.updateProjectionMatrix();
  cam.position.set(.59,.44,1).normalize().multiplyScalar(radius*3.2/Math.min(1,cam.aspect));control.update();draw()
 }
 control.addEventListener('change',draw);size();const obs=new ResizeObserver(size);obs.observe(el);
 dlg.addEventListener('close',()=>{obs.disconnect();control.dispose();model.geometry.dispose();model.material.dispose();r.dispose();r.forceContextLoss();r.domElement.remove()},{once:true})
}
