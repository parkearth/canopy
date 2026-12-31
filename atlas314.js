import * as T from './vendor/three.module.min.js';
export const tilt=.57;
// Oblique parallel projection. The mesh retains physical height for lighting
// and depth testing. Cache one draped render, then pan/zoom it in 2D.
export function atlas3D(img,zone,relief,sun){
 const [l,t,r,b]=zone.bounds,W=r-l,H=b-t,pad=700;
 const NX=Math.ceil(W/Math.max(20,W/420)),NZ=Math.ceil(H/Math.max(20,H/480));
 const g=new T.PlaneGeometry(W,H,NX,NZ);
 g.rotateX(-Math.PI/2);
 const pos=g.attributes.position;
 for(let i=0;i<pos.count;i++)pos.setY(i,relief.height(pos.getX(i)+(l+r)/2,pos.getZ(i)+(t+b)/2));
 g.computeVertexNormals();
 for(let i=0;i<pos.count;i++)pos.setZ(i,pos.getZ(i)-tilt*pos.getY(i));
 const tex=new T.CanvasTexture(img);tex.colorSpace=T.SRGBColorSpace;
 const material=new T.MeshLambertMaterial({map:tex,side:T.DoubleSide,alphaTest:.4});
 const scene=new T.Scene(),mesh=new T.Mesh(g,material);
 scene.add(mesh);
 const light=new T.DirectionalLight(0xfffaef,2.5);
 if(sun?.y>.12)light.position.set(sun.x,sun.y,sun.z);
 else light.position.set(-.8,.45,-.35);
 scene.add(light,new T.AmbientLight(0xedf9ff,1.35));
 const camera=new T.OrthographicCamera(-W/2,W/2,H/2+pad,-H/2-40,.1,4100);
 camera.up.set(0,0,-1);camera.position.set(0,2400,0);camera.lookAt(0,0,0);
 const renderer=new T.WebGLRenderer({alpha:true,antialias:false});
 const out=document.createElement('canvas');
 const scale=Math.min(1,1760/Math.max(img.width,img.height));
 out.width=Math.ceil(img.width*scale);out.height=Math.ceil(img.height*scale*(H+pad+40)/H);
 try{
   renderer.setSize(out.width,out.height,false);renderer.render(scene,camera);
   out.getContext('2d').drawImage(renderer.domElement,0,0);
 }finally{
   g.dispose();tex.dispose();material.dispose();renderer.dispose();renderer.forceContextLoss();
 }
 return {out,pad};
}
