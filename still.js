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
  const uniforms = { picture: { value: null }, zMap: { value: null } };
  const quad = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      depthFunc: T.AlwaysDepth,
      depthWrite: true,
      vertexShader:
        "varying vec2 vUV;void main(){vUV=uv;gl_Position=vec4(position.xy,0.,1.);}",
      fragmentShader:
        "varying vec2 vUV;uniform sampler2D picture;uniform sampler2D zMap;void main(){gl_FragColor=texture2D(picture,vUV);\n#include <colorspace_fragment>\ngl_FragDepth=texture2D(zMap,vUV).r;}",
    }),
  );
  quadScene.add(quad);
  let rt,
    valid = false;
  function draw(active, rest, updated, key, hemi) {
    if (updated) valid = false;
    if (!active) {
      if (rt) {
        rt.dispose();
        rt = null;
        valid = false;
      }
      renderer.render(city, camera);
      return;
    }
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
    if(city.userData.inside){
      valid=false;
      renderer.render(city.userData.inside,camera);
    }else if (rest) {
      if (!valid) {
        renderer.getDrawingBufferSize(dims);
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
    } else renderer.render(city, camera);
    renderer.autoClear = false;
    renderer.render(actors, camera);
    renderer.autoClear = true;
  }
  return draw;
}
