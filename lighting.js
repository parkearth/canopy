import { path } from "./geo.js";
import * as T from "./vendor/three.module.min.js";
import { clamp } from "./util.js";
const cache = new Map();
async function file(k) {
  if (!cache.has(k)) {
    const r = await fetch(path + "lamps/" + k + ".json");
    if (!r.ok) throw Error("lamps");
    cache.set(k, await r.json());
    if (cache.size > 12) cache.delete(cache.keys().next().value);
  }
  return cache.get(k);
}
export async function nearby(x, z) {
  const keys = await file("index"),
    out = [];
  for (
    let i = Math.floor((x - 528) / 2000);
    i <= Math.floor((x + 528) / 2000);
    i++
  )
    for (
      let j = Math.floor((z - 528) / 2000);
      j <= Math.floor((z + 528) / 2000);
      j++
    ) {
      let key = i + "_" + j;
      if (!keys.includes(key)) continue;
      for (let [a, b, id, dist, n, height, kinds, year, updated] of await file(
        key,
      )) {
        if (Math.abs(a - x) > 525 || Math.abs(b - z) > 525) continue;
        let watt = kinds[0]?.[1] || 75,
          ok = height >= 2 && height <= 35;
        // The lamp tiles have already passed the spatial and spacing test.
        let h = ok ? height : watt >= 130 ? 9 : 5;
        let count = clamp(n, 1, 30),
          sum = 0;
        for (let k = 0; k < count; k++) sum += kinds[k]?.[1] || watt;
        let color =
          kinds[0]?.[0] === "鈉光燈"
            ? "#ff973a"
            : h < 5
              ? "#ffd194"
              : "#ffebc7";
        out.push({
          x: a,
          z: b,
          id,
          dist,
          n,
          h,
          ok,
          kinds,
          year,
          updated,
          color,
          sum,
          power: clamp((Math.sqrt(sum / 75) * 5) / h, 0.36, 1.9),
        });
      }
    }
  return out;
}
export const darkness = (s) =>
  s.lights ? clamp((2 - s.sun.alt) / 6, 0, 1) : 0;
export function field(s) {
  const c = document.createElement("canvas");
  c.width = c.height = innerWidth < 850 ? 1024 : 1536;
  const g = c.getContext("2d");
  g.fillStyle = "#000";
  g.fillRect(0, 0, c.width, c.height);
  g.globalCompositeOperation = "lighter";
  const f = c.width / 1050;
  for (let t of s.lamps) {
    let x = (t.x - s.cx + 525) * f,
      y = (t.z - s.cz + 525) * f,
      r = clamp(t.h * 2.15 + Math.sqrt(t.sum) * 0.2, 7, 32) * f;
    let gradient = g.createRadialGradient(x, y, 0, x, y, r);
    for (let [v, strength] of [
      [0, 0.86],
      [0.18, 0.63],
      [0.46, 0.24],
      [0.72, 0.07],
      [1, 0],
    ])
      gradient.addColorStop(
        v,
        t.color +
          Math.round(255 * Math.min(1, t.power * strength))
            .toString(16)
            .padStart(2, "0"),
      );
    g.fillStyle = gradient;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  return c;
}
export function street(s, uniforms) {
  const group = new T.Group(),
    n = s.lamps.length,
    transform = new T.Object3D();
  const pole = new T.InstancedMesh(
    new T.CylinderGeometry(0.065, 0.105, 1, 6),
    new T.MeshLambertMaterial({ color: 0x707e85 }),
    n,
  );
  const bulb = new T.InstancedMesh(
    new T.SphereGeometry(1, 6, 4),
    new T.MeshBasicMaterial(),
    n,
  );
  const positions = [],
    colors = [],
    flux = [];
  s.lamps.forEach((t, i) => {
    const y = s.ground?.base(t.x, t.z) || 0;
    transform.position.set(t.x, y + t.h / 2, t.z);
    transform.scale.set(1, t.h, 1);
    transform.updateMatrix();
    pole.setMatrixAt(i, transform.matrix);
    transform.position.y = y + t.h;
    transform.scale.set(0.25, 0.16, 0.25);
    transform.updateMatrix();
    bulb.setMatrixAt(i, transform.matrix);
    let color = new T.Color(t.color);
    bulb.setColorAt(i, color);
    positions.push(t.x, y + t.h, t.z);
    colors.push(color.r, color.g, color.b);
    flux.push(t.power);
  });
  let geo = new T.BufferGeometry();
  for (let [k, a, n] of [
    ["position", positions, 3],
    ["rgb", colors, 3],
    ["flux", flux, 1],
  ])
    geo.setAttribute(k, new T.Float32BufferAttribute(a, n));
  const glow = new T.Points(
    geo,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `attribute float flux;attribute vec3 rgb; varying vec3 col;varying float outputPower;
 void main(){vec4 p=modelViewMatrix*vec4(position,1.);col=rgb;outputPower=flux;gl_Position=projectionMatrix*p;gl_PointSize=clamp(5800.*sqrt(flux)/max(1.,-p.z),6.,119.);}`,
      fragmentShader: `uniform float uNight;varying vec3 col;varying float outputPower;
 void main(){float d=length(gl_PointCoord-.5)*2.;float a=max(0.,exp(-5.7*d)-.004)+1.6*exp(-225.*d*d)+.07*exp(-abs(gl_PointCoord.y-.5)*100.-3.*d);gl_FragColor=vec4(col,a*uNight*outputPower);}`,
    }),
  );
  const cap = new T.InstancedMesh(
    new T.CylinderGeometry(0.17, 0.33, 0.14, 10),
    new T.MeshStandardMaterial({
      color: 0x37494f,
      roughness: 0.45,
      metalness: 0.48,
    }),
    n,
  );
  s.lamps.forEach((t, i) => {
    const y = s.ground?.base(t.x, t.z) || 0;
    transform.position.set(t.x, y + t.h + 0.135, t.z);
    transform.scale.set(1, 1, 1);
    transform.updateMatrix();
    cap.setMatrixAt(i, transform.matrix);
  });
  group.add(pole, bulb, glow, cap);
  group.userData = { bulb, glow };
  return group;
}
export function material(shader, uniforms, kind) {
  Object.assign(shader.uniforms, uniforms);
  if (kind === "steps38") {
    shader.vertexShader =
      "varying vec2 tread;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n tread=uv;",
      );
    shader.fragmentShader = "varying vec2 tread;\n" + shader.fragmentShader;
  }
  if (kind === "leaf" || kind === "spray") {
    const projection = T.ShaderChunk.project_vertex.replace(
      "mvPosition = modelViewMatrix",
      `
 float phase=dot(mvPosition.xz, vec2(.137,.081)) - uPhase;
 float drift=sin(phase)+.23*sin(2.41*phase+mvPosition.y*.9);
 mvPosition.xz+=vec2(1.,.38)*clamp(mvPosition.y*.011,0.,.15)*uWind*drift;
 worldPoint=(modelMatrix*mvPosition).xyz;
 mvPosition = modelViewMatrix`,
    );
    shader.vertexShader =
      "uniform float uWind,uPhase;\n" +
      shader.vertexShader.replace("#include <project_vertex>", projection);
  }

  if (kind === "building") {
    shader.vertexShader =
      "attribute float datum; flat out float floorDatum; flat out vec3 canopyFacadeNormal;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nfloorDatum=datum; canopyFacadeNormal=normal;",
      );
    shader.fragmentShader =
      "flat in float floorDatum; flat in vec3 canopyFacadeNormal;\n" + shader.fragmentShader;
  }
  shader.vertexShader =
    "varying vec3 worldPoint;\n" +
    shader.vertexShader.replace(
      "#include <project_vertex>",
      `
 vec4 globalPos=vec4(transformed,1.);
 #ifdef USE_INSTANCING
 globalPos=instanceMatrix*globalPos;
 #endif
 worldPoint=(modelMatrix*globalPos).xyz;
 #include <project_vertex>`,
    );
  shader.fragmentShader =
    `uniform sampler2D uLamp;uniform float uNight,uWet; uniform vec2 uOrigin;
 varying vec3 worldPoint;
uniform float uDusk;
uniform vec4 uEye;
uniform vec3 uSunDir;
uniform vec2 uAnchor;
uniform sampler2D uPatch;
float noise21(vec2 p){
 vec3 h=fract(p.xyx*vec3(.1031,.11369,.13787));
 h+=dot(h,h.yzx+19.19);
 return fract((h.x+h.y)*h.z);
}
float stone(vec2 p){
 vec2 f=fract(p),i=floor(p);
 f=f*f*(3.-2.*f);
 return mix(mix(noise21(i),noise21(i+vec2(1.,0.)),f.x),mix(noise21(i+vec2(0.,1.)),noise21(i+1.),f.x),f.y);
}
float band(float v,float center,float width,float aa){return 1.-smoothstep(width,width+aa,abs(v-center));}
 ` +
    shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `
 float near37=uEye.w*(1.-smoothstep(14.,32.,distance(cameraPosition,worldPoint)));
 ${
   ["leaf", "trunk", "spray", "building"].includes(kind)
     ? `
 if(near37>.01){
  vec3 ray37=uEye.xyz-cameraPosition;
  float t37=dot(worldPoint-cameraPosition,ray37)/max(.01,dot(ray37,ray37));
  if(t37>0.&&t37<1.02){
   float dist37=length(worldPoint-(cameraPosition+ray37*t37));
   float hole37=smoothstep(.62,1.26,dist37);
   if(hole37<.001||hole37<noise21(floor(gl_FragCoord.xy)))discard;
  }
 }`
     : ""
 }
 vec2 lUV=(worldPoint.xz-uOrigin)/1050.+.5;
 vec3 pool=texture2D(uLamp,vec2(lUV.x,1.-lUV.y)).rgb;
 float lampStrength=uNight*exp(-max(0.,worldPoint.y-uEye.y*uEye.w-4.)*.19);
 outgoingLight+=pool*lampStrength*(.14+diffuseColor.rgb*1.25)*${kind === "ground" ? "1.4" : ".84"};
 ${
   kind === "ground"
     ? `float grit=noise21(floor(worldPoint.xz*24.));
 if(near37>0.){
  vec2 coord37=(worldPoint.xz-uAnchor)/64.;
  float fade37=1.-smoothstep(.35,.49,max(abs(coord37.x-.5),abs(coord37.y-.5)));
  vec3 mat37=texture2D(uPatch,vec2(coord37.x,1.-coord37.y)).rgb;
  vec2 uv37=worldPoint.xz;
  float lawn=smoothstep(.035,.1,mat37.g-mat37.r)*(1.-step(mat37.g,mat37.b));
  float patch37=stone(uv37*.75)*.38+stone(uv37*5.)*.42+stone(uv37*18.)*.2;
  float paving37=smoothstep(.028,.05,mat37.r-mat37.g)*step(.52,mat37.r);
  vec2 tile37=uv37*vec2(1.65,3.3);tile37.x+=floor(tile37.y)*.5;
  vec2 seam37=abs(fract(tile37)-.5);
  float joint37=smoothstep(.46,.5,max(seam37.x,seam37.y));
  vec3 pigment37=pow(mat37,vec3(2.15))*(.79+.42*patch37);
  pigment37*=mix(1.,.58+patch37*.77+grit*.17,lawn);
  pigment37*=1.-paving37*joint37*.34;
  float dryLeaf37=smoothstep(.84,.94,stone(uv37*vec2(7.,14.)))*smoothstep(.4,.7,stone(uv37*.92));
  pigment37=mix(pigment37,vec3(.49,.241,.054),dryLeaf37*lawn);
  vec3 lux37=outgoingLight/max(diffuseColor.rgb,vec3(.06));
  vec3 shaded37=pigment37*clamp(lux37,vec3(.04),vec3(2.)) + pool*lampStrength*.31;
  outgoingLight=mix(outgoingLight,shaded37,near37*fade37*.91);
 }outgoingLight*=.89+.14*grit+.1*stone(worldPoint.xz*1.5);
 vec2 off=normalize((cameraPosition-worldPoint).xz+vec2(1.e-5))*vec2(.008,-.008);
 vec2 uvR=vec2(lUV.x,1.-lUV.y);
 vec3 smear=texture2D(uLamp,uvR-off).rgb+texture2D(uLamp,uvR-2.*off).rgb;
 outgoingLight+=smear*uNight*(.026+.52*uWet)*pow(max(0.,1.-abs(normal.z)),2.)*(.42+grit);
 outgoingLight+=uWet*(pool*uNight+.05)*pow(max(0.,1.-abs(normal.z)),2.)*(.45+grit);`
     : ""
 }
 ${
   kind === "building"
     ? ` vec3 nWall=normalize(canopyFacadeNormal)*(gl_FrontFacing?1.:-1.);
 vec3 eye=normalize(cameraPosition-worldPoint);
 vec2 horiz=normalize(nWall.zx*vec2(1.,-1.)+vec2(1.e-6));
 vec2 uv=vec2(dot(worldPoint.xz,horiz),worldPoint.y-floorDatum);
 float identity=noise21(floor(nWall.xz*18.+.5)+floor(dot(nWall,worldPoint)*.25+.04));
 float tint=fract(identity*31.);
 vec2 grid=vec2(2.65+.72*identity,3.18);
 vec2 st=uv/grid;
 vec2 cell=fract(st),id=floor(st);
 vec2 aa=clamp(fwidth(st)*.55,vec2(.001),vec2(.18));
 float detail=1.-smoothstep(.055,.31,length(aa));
 float grain=noise21(floor(worldPoint.xz*42.+worldPoint.y*37.));
 if(abs(nWall.y)<.36){
 float seed=noise21(id+floor(identity*100.));
 vec2 edge=min(cell,1.-cell);
 float x0=.10+.1*step(.62,tint), y0=.16+.065*tint;
 float glass=smoothstep(x0,x0+aa.x,edge.x)*smoothstep(y0,y0+aa.y,edge.y);
 float inset=smoothstep(x0-.023,x0-.023+aa.x,edge.x)*smoothstep(y0-.026,y0-.026+aa.y,edge.y);
 float frame=max(band(cell.x,.5,.007,aa.x),band(cell.y,.695,.007,aa.y));
 frame=max(frame,band(cell.x,.27,.004,aa.x)*step(.6,tint));
 float viewDot=clamp(abs(dot(eye,nWall)),0.,1.);
 vec2 interior=cell-vec2(dot(eye.xz,horiz),eye.y)*.052/max(.25,viewDot);
 vec2 ie=min(interior,1.-interior);
 float reveal=smoothstep(x0,x0+aa.x,ie.x)*smoothstep(y0,y0+aa.y,ie.y);
 float curtain=step(.56,seed)*smoothstep(.27,.29,abs(interior.x-.5));
 float blind=step(.48,fract(seed*8.))*step(.74-seed*.29,interior.y);
 float slats=.82+.18*cos(uv.y*108.)*(1.-smoothstep(.003,.014,aa.y));
 vec3 ref=reflect(-eye,nWall);
 float sky=smoothstep(-.22,.56,ref.y+.12*noise21(vec2(floor(ref.x*22.),2.)));
 float fres=pow(1.-viewDot,4.);
 vec3 reflection=mix(vec3(.018,.042,.055),vec3(.24,.41,.55),sky);
 vec3 paneColor=reflection*(.38+.32*seed+fres*.6)*(1.-.91*uDusk);
 paneColor+=vec3(.05,.064,.065)*max(curtain,blind*slats)*(1.-.86*uDusk);
 float lit=smoothstep(.68,.73,seed);
 vec3 lamp=mix(vec3(1.,.46,.16),vec3(.85,.94,1.),pow(fract(seed*17.),2.));
 float lampTop=band(interior.y,.73,.012,aa.y)*band(interior.x,.52,.12,aa.x);
 paneColor+=lamp*lit*uDusk*(.19+.43*interior.y+.55*lampTop)*(1.-.45*curtain)*(1.-.38*blind)*slats;
 paneColor+=vec3(.22,.23,.26)*fres*(1.-uDusk);
 paneColor*=mix(.33,1.,reveal);
 vec3 base=outgoingLight*mix(vec3(1.05,.93,.78),vec3(.7,.86,.97),tint);
 vec2 grout=abs(fract(uv*vec2(2.5,5.)+.5)-.5);
 float seam=1.-smoothstep(.012,.045,min(grout.x,grout.y));
 float age=stone(uv*vec2(3.,.47));
 base*=.93+.12*grain+.11*(age-.5)-seam*.19*(1.-smoothstep(.002,.026,aa.y));
 base*=1.-.20*band(cell.y,.05,.018,aa.y)*detail;
 float sill=band(cell.y,y0-.034,.013,aa.y)*step(x0-.04,edge.x);
 base*=1.+.21*sill-.32*band(cell.y,y0-.062,.017,aa.y);
 if(near37>0.){
  vec2 wall37=uv*vec2(2.5,5.);
  vec2 seam=abs(fract(wall37)-.5);
  float grout=smoothstep(.463,.499,max(seam.x,seam.y));
  float tileTone=noise21(floor(wall37));
  float weathering=stone(uv*vec2(2.2,.32))*.12+stone(uv*12.)*.07;
  base*=mix(1.,.79+tileTone*.16+weathering-grout*.19,near37);
  base*=1.-.34*near37*exp(-max(0.,worldPoint.y-(uEye.y-1.2)*uEye.w)*1.75);
  float sill=band(cell.y,y0-.034,.009,aa.y)*step(x0-.04,edge.x);
  base+=vec3(.125,.12,.096)*sill*near37*(1.-uDusk);
  base*=1.-.33*band(cell.y,y0-.055,.013,aa.y)*near37;
  float frameEdge=band(cell.x,.509,.002,aa.x)+band(cell.y,.703,.002,aa.y);
  paneColor+=near37*vec3(.105,.128,.14)*(frameEdge+.26*stone(interior*vec2(4.,24.)))*(1.-uDusk);
  paneColor*=1.-.32*near37*exp(-abs(cell.y-1.+y0)*18.);
 }
 vec3 metal=mix(base*.22,vec3(.13,.15,.16)*(1.-uDusk*.8),.35);
 vec3 windowColor=mix(metal,paneColor,glass*(1.-frame));
 outgoingLight=mix(base,mix(base,windowColor,inset),detail*smoothstep(.0,.12,uv.y));
 }else{
 vec2 slab=abs(fract(worldPoint.xz*.57)-.5);
 outgoingLight*=.86+.14*grain+.12*stone(worldPoint.xz*.37)-.18*step(.49,max(slab.x,slab.y))*detail;
 }`
     : ""
 }
 ${
   kind === "leaf"
     ? `vec2 detail=worldPoint.xz+worldPoint.y*vec2(.55,.78);
 float grain=noise21(floor(detail*4.1));
 float silhouette=abs(normal.z);
 if(grain<.26 && silhouette<.31)discard;
 outgoingLight*=.72+.42*grain+.15*noise21(floor(detail*1.3));
 outgoingLight+=vec3(.078,.12,.028)*(1.-uNight)*pow(max(0.,1.-abs(normal.z)),3.)*grain;`
     : ""
 }
 ${
   kind === "trunk"
     ? `
 vec2 grainUV=vec2((worldPoint.x+.67*worldPoint.z)*15.,worldPoint.y*1.3);
 grainUV.x+=stone(grainUV*.5)*.9;
 float fissure=stone(grainUV*vec2(3.5,1.4));
 outgoingLight*=1.-uEye.w*.34*(1.-near37);
 float moss37=smoothstep(.49,.72,stone(worldPoint.xz*6.+worldPoint.y*1.3))*exp(-max(0.,worldPoint.y-(uEye.y-1.2)*uEye.w)*.75);
 outgoingLight*=mix(1.,.71+.57*fissure,near37);
 outgoingLight=mix(outgoingLight,outgoingLight*vec3(.63,1.22,.46),moss37*near37);
 float furrow=abs(stone(grainUV)-.5);
 outgoingLight*=.54+.72*smoothstep(.0,.14,furrow)+.32*stone(grainUV*3.8);
 outgoingLight+=vec3(.032,.04,.014)*smoothstep(.58,.78,stone(worldPoint.xz*8.+worldPoint.y*.32))*(1.-uDusk);`
     : ""
 }
 ${
   kind === "spray"
     ? `
 float translucency37=pow(max(0.,dot(normalize(worldPoint-cameraPosition),uSunDir)),3.);
 outgoingLight+=diffuseColor.rgb*vec3(1.12,1.,.46)*translucency37*.75*near37*(1.-uDusk);
 outgoingLight+=diffuseColor.rgb*(.055+.17*(1.-uDusk))*(1.-abs(normal.z));
 outgoingLight*=.83+.32*noise21(floor(worldPoint.xz*3.+worldPoint.y));
 `
     : ""
 }
 ${
   kind === "steps38"
     ? `
 vec2 stoneUV=worldPoint.xz+worldPoint.y*vec2(.14,.39);
 float grit38=noise21(floor(stoneUV*92.));
 float grain38=stone(stoneUV*8.);
 float damp38=smoothstep(.47,.82,stone(stoneUV*1.55)*.7+grain38*.3);
 float rim=abs(2.*tread.x-1.);
 float coarse=stone(stoneUV*2.3);
 float grit2=stone(stoneUV*36.);
 float moss=smoothstep(.89,1.25,rim+.50*(coarse-.25)+.17*grain38+.18*grit2);
 float seam=abs(fract(tread.x*3.+.006*grain38)-.5);
 float joint=smoothstep(.48,.50,seam)*.47+smoothstep(.87,1.,tread.y)*.23;
 outgoingLight*=vec3(1.06,.98,.87)*(.59+.28*grit38+.37*grain38+.21*grit2-joint);
 outgoingLight*=mix(vec3(1.),vec3(.24,.43,.11),moss);
 outgoingLight*=1.-.42*smoothstep(.73,1.,rim);
 float chips=smoothstep(.76,.92,grit2)*smoothstep(.48,.85,grain38);
 outgoingLight*=mix(vec3(1.),vec3(.38,.31,.19),chips);
 outgoingLight*=mix(vec3(1.),vec3(.58,.66,.52),damp38);
 outgoingLight+=uWet*(pool*uNight+.03)*pow(max(0.,1.-abs(normal.z)),3.);
 `
     : ""
 }
 #include <opaque_fragment>`,
    );
}
