import * as T from "./vendor/three.module.min.js";
// Retain city colour and depth while the camera rests. Only the small actor
// scene is animated. Rebuild after any camera, light, terrain or layer change.
export function stillPass(renderer, city, camera, actors) {
  const dims = new T.Vector2(),
    light = new T.DirectionalLight(),
    sky = new T.HemisphereLight();
  actors.add(light, light.target, sky);
  const quadScene = new T.Scene(),
    quadCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const uniforms = {
    picture: { value: null },
    zMap: { value: null },
    stepUV: { value: new T.Vector2() },
    day: { value: 1 },
  };
  const quad = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      depthFunc: T.AlwaysDepth,
      depthWrite: true,
      vertexShader:
        "varying vec2 vUV;void main(){vUV=uv;gl_Position=vec4(position.xy,0.,1.);}",
      fragmentShader: `// A single post-process on the cached city. Preserve the original depth for fauna.
varying vec2 vUV;
uniform sampler2D picture,zMap;
uniform vec2 stepUV;
uniform float day;
float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.0058388))));}
void main(){
 vec2 u=vUV;
 vec2 px=gl_FragCoord.xy;
 float grain=hash(px)-.5;
 vec2 j=stepUV*(1.12+grain*.42);
 float z=texture2D(zMap,u).r;
 vec3 c=texture2D(picture,u).rgb;
 vec3 a=texture2D(picture,u+vec2(j.x,0.)).rgb;
 vec3 b=texture2D(picture,u+vec2(0.,j.y)).rgb;
 vec3 l=texture2D(picture,u-vec2(j.x,0.)).rgb;
 vec3 d=texture2D(picture,u-vec2(0.,j.y)).rgb;
 float line=length(a-l)+length(d-b);
 float depthLine=length(vec2(dFdx(z),dFdy(z)))/max(1.-z,.00015);
 float edge=max(smoothstep(.12,.77,line)*.78,smoothstep(.012,.085,depthLine));
 vec3 color=(c*6.+a+b+l+d)*.1;
 vec3 paper=vec3(.99,.94,.815);
 vec3 wash=mix(pow(color,vec3(.74)),paper,.145);
 wash=mix(wash,vec3(.09,.38,.28),smoothstep(.01,.11,color.g-color.r)*.29);
 float ink=clamp(edge*(.78+grain*.34),0.,.9);
 vec3 result=mix(color*vec3(.94,1.03,1.05)+vec3(.015,.022,.034),wash,day);
 result=mix(result,vec3(.016,.042,.046),ink*mix(.32,.94,day));
 result+=grain*(.013+.032*day);
 gl_FragColor=vec4(max(result,vec3(0.)),1.);
 #include <colorspace_fragment>
 gl_FragDepth=z;
}
`,
    }),
  );
  quadScene.add(quad);
  let rt,
    valid = false;
  function draw(active, rest, updated, key, hemi) {
    if (updated) valid = false;
    if (updated) {
      light.position.copy(key.position);
      light.target.position.copy(key.target.position);
      light.color.copy(key.color);
      light.intensity = key.intensity;
      sky.color.copy(hemi.color);
      sky.groundColor.copy(hemi.groundColor);
      sky.intensity = hemi.intensity;
      actors.fog = city.fog;
    }
    {
      if (!valid) {
        renderer.getDrawingBufferSize(dims);
        uniforms.stepUV.value.set(1 / dims.x, 1 / dims.y);
        uniforms.day.value = T.MathUtils.clamp(
          (hemi.intensity - 0.33) / 1.15,
          0,
          1,
        );
        if (!rt || rt.width !== dims.x || rt.height !== dims.y) {
          rt?.dispose();
          rt = new T.WebGLRenderTarget(dims.x, dims.y, {
            depthTexture: new T.DepthTexture(dims.x, dims.y, T.UnsignedIntType),
            minFilter: T.NearestFilter,
            magFilter: T.NearestFilter,
          });
          rt.texture.colorSpace = T.SRGBColorSpace;
          uniforms.picture.value = rt.texture;
          uniforms.zMap.value = rt.depthTexture;
        }
        renderer.setRenderTarget(rt);
        renderer.render(city, camera);
        renderer.setRenderTarget(null);
        valid = true;
      }
      renderer.render(quadScene, quadCam);
    }
    if (!active) return;
    renderer.autoClear = false;
    renderer.render(actors, camera);
    renderer.autoClear = true;
  }
  return draw;
}
