import * as T from "./vendor/three.module.min.js";
import { OrbitControls } from "./vendor/OrbitControls.js";
import { $, clamp, deg } from "./util.js";
export function view(s, ground, tap, moved) {
  const root = $("scene"),
    canvas = document.createElement("canvas");
  root.append(canvas);
  let shift = 0,
    w,
    h,
    start,
    dirty = true,
    angle = -0.42,
    tilt = 0.94,
    len = 254,
    flight,
    trees,
    bld,
    ring;
  const routeCanvas = document.createElement("canvas"),
    line = routeCanvas.getContext("2d");
  routeCanvas.style.cssText = "position:absolute;inset:0;pointer-events:none";
  root.append(routeCanvas);
  let gl = canvas.getContext("webgl2", { antialias: true, alpha: false });
  s.gl = !!gl;
  let scene,
    renderer,
    cam,
    controls,
    plane,
    tex,
    light,
    ambient,
    ctx,
    ray = new T.Raycaster();
  const target = new T.Vector3(),
    obj = new T.Object3D();
  if (gl) {
    renderer = new T.WebGLRenderer({ canvas, context: gl, antialias: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65));
    scene = new T.Scene();
    cam = new T.PerspectiveCamera(44, 1, 1, 3500);
    scene.background = new T.Color(0xa8c9d0);
    scene.fog = new T.FogExp2(0xb4d1d0, 0.0019);
    tex = new T.CanvasTexture(ground.canvas);
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = 4;
    plane = new T.Mesh(
      new T.PlaneGeometry(1050, 1050),
      new T.MeshLambertMaterial({ map: tex }),
    );
    plane.rotation.x = -Math.PI / 2;
    light = new T.DirectionalLight(0xffe4b5, 2);
    ambient = new T.HemisphereLight(0xe3ffff, 0x91aaa0, 1.65);
    ring = new T.Mesh(
      new T.TorusGeometry(1, 0.05, 6, 48),
      new T.MeshBasicMaterial({ color: 0xffce62, depthTest: false }),
    );
    ring.rotation.x = Math.PI / 2;
    ring.renderOrder = 10;
    ring.visible = false;
    scene.add(light, ambient, plane, ring);
    controls = new OrbitControls(cam, canvas);
    controls.screenSpacePanning = false;
    controls.maxPolarAngle = 1.28;
    controls.minPolarAngle = 0.02;
    controls.enableDamping = true;
    controls.dampingFactor = 0.13;
    controls.minDistance = 36;
    controls.maxDistance = 1300;
    controls.mouseButtons.LEFT = T.MOUSE.PAN;
    controls.mouseButtons.RIGHT = T.MOUSE.ROTATE;
    controls.touches.ONE = T.TOUCH.PAN;
    controls.touches.TWO = T.TOUCH.DOLLY_ROTATE;
    controls.addEventListener("start", () => (flight = null));
    controls.addEventListener("change", () => {
      dirty = true;
      len = controls.getDistance();
      angle = controls.getAzimuthalAngle();
      tilt = controls.getPolarAngle();
    });
  } else {
    ctx = canvas.getContext("2d");
    $("flat").hidden = $("orbit").hidden = true;
  }
  function size() {
    w = innerWidth;
    h = innerHeight;
    routeCanvas.width = w;
    routeCanvas.height = h;
    if (gl) {
      renderer.setSize(w, h);
      cam.aspect = w / h;
      cam.updateProjectionMatrix();
    } else {
      canvas.width = w;
      canvas.height = h;
    }
    dirty = true;
  }
  addEventListener("resize", size);
  size();
  function position(x, z, d = len, a = angle, t = tilt) {
    target.set(x, 0, z);
    len = d;
    angle = a;
    tilt = t;
    if (gl) {
      controls.target.copy(target);
      cam.position.set(
        x + d * Math.sin(a) * Math.sin(t),
        d * Math.cos(t),
        z + d * Math.cos(a) * Math.sin(t),
      );
      controls.update();
    }
    dirty = true;
  }
  function fly(p, d = len, a = angle, t = tilt, instant = false) {
    d = clamp(d, 40, 1280);
    if (instant || Math.hypot(target.x - p.x, target.z - p.z) > 800) {
      flight = null;
      position(p.x, p.z, d, a, t);
      return;
    }
    let old = [target.x, target.z, len, angle, tilt],
      to = [p.x, p.z, d, a, t],
      now = performance.now();
    flight = (time) => {
      let f = clamp((time - now) / 580, 0, 1);
      position(...old.map((v, i) => v + (to[i] - v) * (1 - (1 - f) ** 3)));
      if (f === 1) flight = null;
    };
  }
  function clear(group) {
    if (!group) return;
    scene.remove(group);
    group.traverse((m) => {
      m.geometry?.dispose();
      m.material?.dispose();
      if (m.isInstancedMesh) m.dispose();
    });
  }
  function buildings() {
    if (!gl) return;
    clear(bld);
    let pos = [],
      colors = [],
      idx = [];
    for (let [id, height, k, p] of s.bld) {
      if (!s.build || (!k && !s.guess) || p.length < 8) continue;
      let pts = [],
        col = new T.Color(k === 2 ? "#c6c9c0" : k ? "#a3b8b8" : "#759499"),
        off = pos.length / 3;
      for (let i = 0; i < p.length - 2; i += 2) {
        let x = p[i],
          z = p[i + 1];
        pts.push(new T.Vector2(x, z));
        pos.push(x, height, z, x, 0, z);
        colors.push(
          col.r,
          col.g,
          col.b,
          col.r * 0.56,
          col.g * 0.56,
          col.b * 0.56,
        );
        let a = off + i,
          b = off + ((i + 2) % (p.length - 2));
        idx.push(a, a + 1, b, b, a + 1, b + 1);
      }
      for (let [a, b, c] of T.ShapeUtils.triangulateShape(pts, []))
        idx.push(off + a * 2, off + b * 2, off + c * 2);
    }
    let geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    geo.setIndex(idx);
    bld = new T.Mesh(
      geo,
      new T.MeshStandardMaterial({
        flatShading: true,
        side: T.DoubleSide,
        vertexColors: true,
        roughness: 0.92,
      }),
    );
    bld.material.onBeforeCompile = (shader) => {
      shader.vertexShader =
        "varying vec3 facade;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\nfacade=position;",
        );
      shader.fragmentShader =
        "varying vec3 facade;\n" +
        shader.fragmentShader.replace(
          "#include <color_fragment>",
          `
 #include <color_fragment>
 vec3 wall=normalize(cross(dFdx(facade),dFdy(facade)));
 if(abs(wall.y)<0.35){
 float a=abs(wall.x)>abs(wall.z)?facade.z:facade.x;
 vec2 uv=vec2(a/3.3,facade.y/3.2);
 float fade=1.-smoothstep(.18,.65,length(fwidth(uv)));
 vec2 f=fract(uv);
 float windowPane=step(.17,f.x)*step(f.x,.81)*step(.24,f.y)*step(f.y,.76);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.065,.16,.20),fade*windowPane*.64);
 diffuseColor.rgb*=1.-.18*step(.92,f.y)*fade;
 }`,
        );
    };
    scene.add(bld);
  }
  function vegetation() {
    if (!gl) return;
    clear(trees);
    trees = new T.Group();
    scene.add(trees);
    let n = s.trees.length,
      mat = () =>
        new T.MeshStandardMaterial({ flatShading: true, roughness: 0.94 });
    let bark = new T.InstancedMesh(
      new T.CylinderGeometry(0.7, 1, 1, 6),
      new T.MeshLambertMaterial({ color: 0x78543c }),
      n,
    );
    let crown = new T.InstancedMesh(
      new T.IcosahedronGeometry(1, 1),
      mat(),
      n * 3,
    );
    s.trees.forEach((t, i) => {
      let r = t.r,
        h = t.h,
        a = (t.x + t.z) * 1.71;
      obj.position.set(t.x, h * 0.36, t.z);
      obj.rotation.set(0, 0, 0);
      obj.scale.set(t.w, h * 0.72, t.w);
      obj.updateMatrix();
      bark.setMatrixAt(i, obj.matrix);
      for (let j = 0; j < 3; j++) {
        let k = a + j * 2.094;
        obj.position.set(
          t.x + r * 0.32 * Math.cos(k),
          h * (0.76 - j * 0.047),
          t.z + r * 0.32 * Math.sin(k),
        );
        obj.scale.set(0.76 * r, 0.245 * h, 0.73 * r);
        obj.rotation.set(0, k, 0);
        obj.updateMatrix();
        crown.setMatrixAt(i * 3 + j, obj.matrix);
        crown.setColorAt(
          i * 3 + j,
          new T.Color(t.color).multiplyScalar(
            1 - 0.09 * j + 0.12 * Math.sin(a),
          ),
        );
      }
    });
    trees.add(bark, crown);
    dirty = true;
  }
  function draw() {
    if (gl) {
      plane.position.set(s.cx, 0, s.cz);
      tex.needsUpdate = true;
      let u = s.sun;
      light.position.set(u.x, Math.max(u.y, 0.05), u.z);
      light.intensity = clamp(u.y * 7, 0, 2.5);
      light.color.set(u.alt < 23 ? 0xffbd7b : 0xffedcf);
      ambient.intensity = u.y > 0 ? 1.64 : 0.63;
      scene.background.set(
        u.y <= 0 ? 0x193448 : u.alt < 23 ? 0xf7d5b7 : 0xb3d6dd,
      );
      scene.fog.color.copy(scene.background);
      ring.visible = !!s.sel;
      if (s.sel) {
        ring.position.set(s.sel.x, 0.5, s.sel.z);
        ring.scale.setScalar(Math.max(4, s.sel.r || 0) + 1);
      }
    }
    dirty = true;
  }
  function screen(p) {
    if (gl) {
      let v = new T.Vector3(p.x, p.h || 0, p.z).project(cam);
      return [((v.x + 1) * w) / 2, ((1 - v.y) * h) / 2, v.z < 1 && v.z > 0];
    }
    return [
      w / 2 + ((p.x - target.x) * h) / len,
      h / 2 - shift + ((p.z - target.z) * h) / len,
      true,
    ];
  }
  function frame(time) {
    requestAnimationFrame(frame);
    if (flight) flight(time);
    if (gl) {
      controls.update();
      target.copy(controls.target);
    }
    if (!dirty) return;
    dirty = false;
    shift =
      w <= 880 && h > 580 && !$("panel").hidden ? Math.min(175, h * 0.2) : 0;
    if (gl) {
      if (shift) cam.setViewOffset(w, h, 0, shift, w, h);
      else cam.clearViewOffset();
      scene.fog.density = 0.38 / Math.max(260, len);
      renderer.render(scene, cam);
    } else {
      ctx.fillStyle = "#173431";
      ctx.fillRect(0, 0, w, h);
      let [x, y] = screen({ x: s.cx - 525, z: s.cz - 525 });
      ctx.drawImage(ground.canvas, x, y, (1050 * h) / len, (1050 * h) / len);
    }
    line.clearRect(0, 0, w, h);
    if (s.routes[s.ri]) {
      let points = s.routes[s.ri].path.map(([x, z]) => screen({ x, z }));
      line.beginPath();
      line.lineJoin = line.lineCap = "round";
      for (let [x, y, ok] of points) if (ok) line.lineTo(x, y);
      line.strokeStyle = "#173747";
      line.lineWidth = 8;
      line.stroke();
      line.strokeStyle = ["#ffe7bc", "#74dcff", "#87ffab"][s.ri];
      line.lineWidth = 4;
      line.stroke();
      [points[0], points.at(-1)].forEach(([x, y, ok], i) => {
        if (!ok) return;
        line.fillStyle = i ? "#ffae8a" : "#98ffd3";
        line.beginPath();
        line.arc(x, y, 12, 0, 7);
        line.fill();
        line.fillStyle = "#0d272b";
        line.font = "bold 14px sans-serif";
        line.textAlign = "center";
        line.fillText(i ? "B" : "A", x, y + 5);
      });
    }
    $("north").style.transform = "rotate(" + -angle + "rad)";
    if (s.sel) {
      let [x, y, ok] = screen(s.sel);
      $("mark").hidden = !ok || x < 0 || y < 0 || x > w || y > h;
      $("mark").style.left = x + "px";
      $("mark").style.top = y - 4 + "px";
    } else $("mark").hidden = true;
    moved(target);
  }
  canvas.addEventListener("pointerdown", (e) => {
    if (!e.isPrimary) {
      start = null;
      return;
    }
    start = [e.clientX, e.clientY, target.x, target.z];
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!gl && start && e.buttons)
      position(
        start[2] - ((e.clientX - start[0]) * len) / h,
        start[3] - ((e.clientY - start[1]) * len) / h,
      );
  });
  if (!gl)
    canvas.onwheel = (e) => fly(target, len * Math.exp(e.deltaY * 0.002));
  canvas.addEventListener("pointerup", (e) => {
    if (!start) return;
    let d = Math.hypot(start[0] - e.clientX, start[1] - e.clientY);
    start = null;
    if (d > 6 || e.button !== 0) return;
    if (gl) {
      ray.setFromCamera(
        new T.Vector2((e.clientX / w) * 2 - 1, 1 - (e.clientY / h) * 2),
        cam,
      );
      let p = ray.ray.intersectPlane(
        new T.Plane(new T.Vector3(0, 1, 0), 0),
        new T.Vector3(),
      );
      if (!p) return;
      let hit = trees && ray.intersectObjects(trees.children)[0],
        t = hit
          ? s.trees[
              Math.floor(
                hit.instanceId / (hit.object === trees.children[1] ? 3 : 1),
              )
            ]
          : null;
      tap({ x: p.x, z: p.z }, t);
    } else
      tap({
        x: target.x + ((e.clientX - w / 2) * len) / h,
        z: target.z + ((e.clientY + shift - h / 2) * len) / h,
      });
  });
  $("zoom").onclick = () => fly(target, len / 1.5);
  $("out").onclick = () => fly(target, len * 1.5);
  $("orbit").onclick = () => fly(target, len, angle + 0.65);
  $("flat").onclick = () => {
    let f = tilt > 0.15;
    fly(target, len, f ? 0 : -0.42, f ? 0.025 : 0.94);
    $("flat").textContent = f ? "3D" : "2D";
  };
  $("north").onclick = () => fly(target, len, 0);
  position(s.cx, s.cz);
  requestAnimationFrame(frame);
  return { fly, draw, vegetation, buildings, target };
}
