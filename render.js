import {foundation} from "./foundation.js";
import { equipment } from "./equipment.js";
import { micro } from "./micro.js";
import { starLayer } from "./protected.js";
import { roaming } from "./roam.js";
import { botanical } from "./arbor.js";
import { barkTone } from "./botany.js";
import { stillPass } from "./still.js";
import { wildlife } from "./wild.js";
import { grove, openAngle, wall } from "./detail.js";
import { street, material, darkness } from "./lighting.js";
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
  let closeTarget = null,
    fine,
    fineAnchor,
    fineIds = [],
    medium = [],
    tipsList = [],
    saved = [],
    settle,
    previousFrame = 0,
    moveQuality = 1;
  const mobile = matchMedia("(pointer:coarse)").matches || innerWidth < 850;
  const resting = Math.min(devicePixelRatio, mobile ? 2 : 1.8);
  let gl = canvas.getContext("webgl2", { antialias: true, alpha: false });
  s.gl = !!gl;
  let previousRevision = 0,
    lights,
    lightTexture,
    lastRatio = 1,
    dragging = false;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let windFrame = 0;
  const uniforms = {
    uEye: { value: new T.Vector4() },
    uAnchor: { value: new T.Vector2() },
    uPatch: { value: null },
    uSunDir: { value: new T.Vector3() },
    uWind: { value: 0 },
    uPhase: { value: 0 },
    uLamp: { value: null },
    uNight: { value: 0 },
    uDusk: { value: 0 },
    uOrigin: { value: new T.Vector2() },
    uWet: { value: 0 },
  };
  const patch = (m, kind) => {
    m.onBeforeCompile = (shader) => material(shader, uniforms, kind);
    m.customProgramCacheKey = () => kind;
  };
  function lampGeometry() {
    if (!gl) return;
    clear(lights);
    lightTexture?.dispose();
    lightTexture = new T.CanvasTexture(s.pool);
    lightTexture.generateMipmaps = false;
    lightTexture.minFilter = T.LinearFilter;
    uniforms.uLamp.value = lightTexture;
    uniforms.uOrigin.value.set(s.cx, s.cz);
    lights = street(s, uniforms);
    scene.add(lights);
  }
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
    renderer.setPixelRatio((lastRatio = resting));
    scene = new T.Scene();
    cam = new T.PerspectiveCamera(44, 1, 0.18, 3500);
    scene.background = new T.Color(0xa8c9d0);
    scene.fog = new T.FogExp2(0xb4d1d0, 0.0019);
    tex = new T.CanvasTexture(ground.canvas);
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = 4;
    plane = new T.Mesh(
      new T.PlaneGeometry(1050, 1050),
      new T.MeshLambertMaterial({ map: tex }),
    );
    patch(plane.material, "ground");
    plane.receiveShadow = true;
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
    scene.add(light, ambient, plane, ring, light.target);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false;
    light.castShadow = true;
    light.shadow.mapSize.setScalar(innerWidth < 800 ? 1024 : 2048);
    Object.assign(light.shadow.camera, {
      left: -365,
      right: 365,
      top: 365,
      bottom: -365,
      near: 8,
      far: 2450,
    });
    light.shadow.camera.updateProjectionMatrix();
    light.shadow.bias = -0.00021;
    light.shadow.normalBias = 0.23;

    controls = new OrbitControls(cam, canvas);
    controls.screenSpacePanning = false;
    controls.maxPolarAngle = 1.46;
    controls.minPolarAngle = 0.02;
    controls.enableDamping = true;
    controls.dampingFactor = 0.13;
    controls.minDistance = 5;
    controls.maxDistance = 1300;
    controls.mouseButtons.LEFT = T.MOUSE.PAN;
    controls.mouseButtons.RIGHT = T.MOUSE.ROTATE;
    controls.touches.ONE = T.TOUCH.PAN;
    controls.touches.TWO = T.TOUCH.DOLLY_ROTATE;
    controls.addEventListener("start", () => {
      flight = null;
      clearTimeout(settle);
      dragging = true;
      previousFrame = 0;
      dirty = true;
    });
    controls.addEventListener("end", () => {
      if (len > 690 && s.overview) {
        s.overview(false);
        position(target.x, target.z, 460, angle, 0.45);
      }

      settle = setTimeout(() => {
        dragging = false;
        dirty = true;
      }, 135);
    });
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
  function position(x, z, d = len, a = angle, t = tilt, level = 0) {
    level+=s.ground?.base(x,z)||0;
    target.set(x, level, z);
    len = d;
    angle = a;
    tilt = t;
    if (gl) {
      controls.target.copy(target);
      cam.position.set(
        x + d * Math.sin(a) * Math.sin(t),
        level + d * Math.cos(t),
        z + d * Math.cos(a) * Math.sin(t),
      );
      controls.update();
    }
    dirty = true;
  }
  function fly(p, d = len, a = angle, t = tilt, instant = false) {
    if (!instant && d > 690 && d > len && s.overview) {
      s.overview(false);
      return;
    }
    d = clamp(d, 5, 1280);
    let level = p===target ? 0 : p.y || 0;
    if (d > 72 || instant) {
      closeTarget = null;
      level = 0;
      $("macro").textContent = "近看";
    }

    if (instant || Math.hypot(target.x - p.x, target.z - p.z) > 800) {
      flight = null;
      position(p.x, p.z, d, a, t, level);
      return;
    }
    let old = [target.x, target.z, len, angle, tilt, target.y-(s.ground?.base(target.x,target.z)||0)],
      to = [p.x, p.z, d, a, t, level],
      now = performance.now();
    flight = (time) => {
      let f = clamp((time - now) / 680, 0, 1);
      position(...old.map((v, i) => v + (to[i] - v) * (1 - (1 - f) ** 3)));
      if (f === 1) flight = null;
    };
  }
  function inspect(t) {
    const d = clamp(Math.max(t.r * (w < h ? 5.4 : 2.9), t.h * 1.45), 8, 52);
    closeTarget = t;
    $("macro").textContent = "返回";
    fly({ x: t.x, z: t.z, y: t.h * 0.51 }, d, openAngle(t, d, s), 1.32);
  }
  function facade(b) {
    let p = wall(b, s);
    closeTarget = b;
    $("macro").textContent = "返回";
    fly(p, p.d, p.a, 1.46);
  }
  function back() {
    closeTarget = null;
    $("macro").textContent = "近看";
    fly({ x: target.x, z: target.z }, 218, -0.42, 0.88);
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
    previousRevision = 0;
    clear(bld);
    const count = s.build
      ? s.bld.reduce((a, b) => a + (b[4]?.length || 0), 0)
      : 0;
    if (count) {
      const floors = new Float32Array(count/3), data = new Float32Array(count),
        color = new Float32Array(count);
      let offset = 0;
      for (let [id, h, k, p, mesh] of s.bld) {
        if (!mesh) continue;
        data.set(mesh, offset);
        if (s.relief) {
          const {floor,bottom}=foundation(p,s.ground.base,s.relief.net.door);
          floors.fill(floor,offset/3,(offset+mesh.length)/3);
          for(let j=1;j<mesh.length;j+=3)
            data[offset+j]=mesh[j]<.2 ? bottom : floor+mesh[j];
        }
        const tint = 0.83 + 0.17 * Math.abs(Math.sin(p[0] * 0.88 + p[1]));
        for (let j = 0; j < mesh.length; j += 3) {
          let m =
            tint * (0.57 + 0.43 * Math.min(1, mesh[j + 1] / Math.max(12, h)));
          color[offset++] = 0.65 * m;
          color[offset++] = 0.665 * m;
          color[offset++] = 0.645 * m;
        }
      }
      let geometry = new T.BufferGeometry();
      geometry.setAttribute("position", new T.BufferAttribute(data, 3));
      geometry.setAttribute("datum", new T.BufferAttribute(floors,1));
      geometry.setAttribute("color", new T.BufferAttribute(color, 3));
      geometry.computeVertexNormals();
      bld = new T.Mesh(
        geometry,
        new T.MeshStandardMaterial({
          side: T.DoubleSide,
          vertexColors: true,
          flatShading: true,
          roughness: 0.82,
        }),
      );
      bld.receiveShadow = bld.castShadow = true;
      patch(bld.material, "building");
      scene.add(bld);
      dirty = true;
      return;
    }
    let pos = [], floors=[],
      colors = [],
      idx = [];
    for (let [id, height, k, p] of s.bld) {
      if (!s.build || (!k && !s.guess) || p.length < 8) continue;
      const {floor,bottom}=s.relief?foundation(p,s.ground.base,s.relief.net.door):{floor:0,bottom:-.1};
      let pts = [],
        col = new T.Color(k === 2 ? "#c6c9c0" : k ? "#a3b8b8" : "#759499"),
        off = pos.length / 3;
      for (let i = 0; i < p.length - 2; i += 2) {
        let x = p[i],
          z = p[i + 1];
        pts.push(new T.Vector2(x, z));
        floors.push(floor,floor);
        pos.push(
          x,
          height + floor,
          z,
          x,
          bottom,
          z,
        );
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
    geo.setAttribute("datum",new T.Float32BufferAttribute(floors,1));
    geo.setIndex(idx);
    geo = geo.toNonIndexed();
    geo.computeVertexNormals();
    bld = new T.Mesh(
      geo,
      new T.MeshStandardMaterial({
        flatShading: true,
        side: T.DoubleSide,
        vertexColors: true,
        roughness: 0.92,
      }),
    );
    bld.receiveShadow = bld.castShadow = true;
    patch(bld.material, "building");
    scene.add(bld);
  }
  let distantWoods;
  function vegetation() {
    if (!gl) return;
    clear(fine);
    fine = null;
    saved = [];
    fineAnchor = null;
    clear(trees);
    clear(distantWoods);
    distantWoods = canopyView(s, patch);
    if (distantWoods) scene.add(distantWoods);
    medium = s.trees.filter(
      (t) => Math.abs(t.x - s.cx) < 300 && Math.abs(t.z - s.cz) < 300,
    );
    for (const t of medium) t.baseY = s.ground.base(t.x, t.z);
    const lookup = new Set(medium);
    trees = new T.Group();
    scene.add(trees);
    let n = medium.length,
      mat = () =>
        new T.MeshStandardMaterial({ flatShading: true, roughness: 0.94 });
    let bark = new T.InstancedMesh(
      new T.CylinderGeometry(0.7, 1, 1, 6),
      new T.MeshLambertMaterial({ color: 0xffffff }),
      n,
    );
    let geo = new T.IcosahedronGeometry(1, 1),
      attr = geo.getAttribute("position");
    for (let i = 0; i < attr.count; i++) {
      let x = attr.getX(i),
        y = attr.getY(i),
        z = attr.getZ(i);
      let r = 0.98 + 0.085 * Math.cos(x * 9 + z * 4) * Math.cos(y * 8 - z * 4);
      attr.setXYZ(i, r * x, r * y, r * z);
    }
    let crown = new T.InstancedMesh(geo, mat(), n * 3);
    patch(crown.material, "leaf");
    patch(bark.material, "trunk");
    const far = new T.InstancedMesh(
      new T.IcosahedronGeometry(1, 0),
      new T.MeshLambertMaterial({ flatShading: true }),
      s.trees.length,
    );
    s.trees.forEach((t, i) => {
      obj.position.set(t.x, t.h * (t.cy ?? 0.68), t.z);
      obj.rotation.set(0, 0, 0);
      obj.scale.set(
        t.r * (t.shade ?? 1),
        t.h * (t.ry ?? 0.34) * (t.shade ?? 1),
        t.r * (t.shade ?? 1),
      );
      obj.updateMatrix();
      far.setMatrixAt(i, obj.matrix);
      far.setColorAt(i, new T.Color(t.color));
    });
    const distant = s.trees.filter((t) => !lookup.has(t));
    let edge = new T.InstancedMesh(
      far.geometry.clone(),
      far.material.clone(),
      distant.length,
    );
    distant.forEach((t, i) => {
      obj.position.set(t.x, t.h * (t.cy ?? 0.68), t.z);
      obj.scale.set(
        t.r * (t.shade ?? 1),
        t.h * (t.ry ?? 0.34) * (t.shade ?? 1),
        t.r * (t.shade ?? 1),
      );
      obj.updateMatrix();
      edge.setMatrixAt(i, obj.matrix);
      edge.setColorAt(i, new T.Color(t.color));
    });
    medium.forEach((t, i) => {
      let r = t.r,
        h = t.h,
        a = (t.x + t.z) * 1.71;
      const half = t.p?.palm ? h * 0.425 : h * 0.36;
      obj.position.set(t.x, half, t.z);
      obj.rotation.set(0, 0, 0);
      obj.scale.set(t.w, half * 2, t.w);
      obj.updateMatrix();
      bark.setMatrixAt(i, obj.matrix);
      bark.setColorAt(i, new T.Color(t.p ? barkTone[t.p.bark] : 0x78543c));
      obj.position.y = h * 0.68;
      obj.scale.set(r, h * 0.34, r);
      obj.updateMatrix();

      for (let j = 0; j < 3; j++) {
        let k = a + j * 2.094;
        obj.position.set(
          t.x + r * 0.32 * Math.cos(k),
          h * (0.76 - j * 0.047),
          t.z + r * 0.32 * Math.sin(k),
        );
        obj.scale.set(0.76 * r, 0.245 * h, 0.73 * r);
        if (t.p) {
          const { form, palm, conifer } = t.p,
            layer = form === "tier" || form === "cone" || form === "spire",
            col = conifer || layer;
          const y = col
            ? t.cy + (1 - j) * t.ry * 0.62
            : t.cy + (1 - j) * t.ry * 0.21;
          const offset = col ? 0.045 : 0.29,
            span = col ? 0.55 + j * 0.205 : 0.78;
          obj.position.set(
            t.x + r * offset * Math.cos(k),
            h * y,
            t.z + r * offset * Math.sin(k),
          );
          obj.scale
            .set(
              span * r,
              h * t.ry * (col ? 0.49 : palm ? 0.54 : 0.81),
              span * r * (palm ? 0.56 : 0.96),
            )
            .multiplyScalar(t.shade);
        }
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
    bark.receiveShadow = crown.receiveShadow = true;
    crown.castShadow = true;
    trees.add(bark, crown, far);
    // Fine branch tips break up the silhouette without loading a model per tree.
    const near = s.trees.filter(
      (t) => Math.abs(t.x - s.cx) < 185 && Math.abs(t.z - s.cz) < 185,
    );
    const tips = new T.InstancedMesh(
      new T.IcosahedronGeometry(1, 0),
      new T.MeshLambertMaterial({ flatShading: true }),
      near.length * 9,
    );
    patch(tips.material, "leaf");
    near.forEach((t, i) => {
      for (let j = 0; j < 9; j++) {
        const a = t.x * 1.3 + t.z + j * 2.4,
          k = (j + 1) / 10,
          r = t.r * (0.65 + 0.1 * Math.sin(a * 9)) * Math.sqrt(1 - k * k);
        obj.position.set(
          t.x + r * Math.cos(a),
          t.h * (0.62 + 0.3 * k),
          t.z + r * Math.sin(a),
        );
        obj.rotation.set(0.4, a, k);
        obj.scale.set(t.r * 0.43, t.h * 0.136, t.r * 0.38);
        obj.updateMatrix();
        if (t.p) {
          const level = (j % 3) - 1,
            tier = t.p.form === "tier",
            radius = t.r * (t.p.conifer ? 0.49 - 0.26 * level : 0.73) * t.shade;
          obj.position.set(
            t.x + radius * Math.cos(a),
            t.h * (t.cy + level * t.ry * (t.p.palm ? 0.3 : 0.56)),
            t.z + radius * Math.sin(a),
          );
          obj.scale
            .set(
              t.r * 0.44,
              t.h * (tier ? 0.046 : t.p.palm ? 0.043 : t.ry * 0.45),
              t.r * (t.p.palm ? 0.19 : 0.37),
            )
            .multiplyScalar(t.shade);
          obj.rotation.set(0, -a, t.p.palm ? 0.18 : 0);
          obj.updateMatrix();
        }
        tips.setMatrixAt(i * 9 + j, obj.matrix);
        tips.setColorAt(
          i * 9 + j,
          new T.Color(t.color).multiplyScalar(
            0.68 + 0.55 * k + 0.12 * Math.cos(a),
          ),
        );
      }
    });
    tips.receiveShadow = true;
    tipsList = near;
    trees.add(tips, edge);
    if (s.relief)
      trees.traverse((o) => {
        if (!o.isInstancedMesh) return;
        const a = o.instanceMatrix.array;
        for (let i = 12; i < a.length; i += 16)
          a[i + 1] += s.ground.base(a[i], a[i + 2]);
        o.instanceMatrix.needsUpdate = true;
        o.boundingSphere = null;
      });
    dirty = true;
  }
  function closeDetail() {
    const desired = len < 64 && !flight && !dragging;
    if (!desired && (!fine || (!s.player && len < 74))) return;
    if (
      desired &&
      fineAnchor &&
      Math.hypot(fineAnchor.x - target.x, fineAnchor.z - target.z) <
        (s.player ? 6 : 5)
    )
      return;
    clear(fine);
    fine = null;
    fineAnchor = null;
    for (let [mesh, id, m] of saved) {
      mesh.setMatrixAt(id, m);
      mesh.instanceMatrix.needsUpdate = true;
    }
    saved = [];
    if (desired) {
      const metric = (t) =>
        Math.min(
          Math.hypot(t.x - target.x, t.z - target.z),
          Math.hypot(t.x - cam.position.x, t.z - cam.position.z) + 3,
        );
      const focus =
        closeTarget?.id &&
        Math.hypot(target.x - closeTarget.x, target.z - closeTarget.z) < 4;
      const between = new Set();
      if (focus) {
        const dx = cam.position.x - target.x,
          dz = cam.position.z - target.z,
          dd = dx * dx + dz * dz;
        for (const u of medium) {
          if (u.id === closeTarget.id) continue;
          const x = u.x - target.x,
            z = u.z - target.z,
            k = (x * dx + z * dz) / Math.max(dd, 0.01);
          if (
            k <= 0.02 ||
            k > 1.2 ||
            Math.hypot(x - k * dx, z - k * dz) > u.r + 0.47 * closeTarget.r
          )
            continue;
          const y = target.y + (cam.position.y - target.y) * k;
          if (u.h > (y-(u.baseY||0))*0.51) between.add(u);
        }
      }
      const close = medium
        .filter((t) => metric(t) < 42 && !between.has(t))
        .sort((a, b) => metric(a) - metric(b))
        .slice(0, s.player ? (mobile ? 7 : 13) : mobile ? 6 : 12);
      const mid = s.player
        ? medium
            .filter((t) => !close.includes(t) && metric(t) < 34)
            .sort((a, b) => metric(a) - metric(b))
            .slice(0, mobile ? 12 : 22)
        : [];
      const zero = new T.Matrix4().makeScale(0, 0, 0);
      function hide(mesh, i) {
        let m = new T.Matrix4();
        mesh.getMatrixAt(i, m);
        saved.push([mesh, i, m]);
        mesh.setMatrixAt(i, zero);
        mesh.instanceMatrix.needsUpdate = true;
      }
      for (let t of [...close, ...mid, ...between]) {
        let i = medium.indexOf(t),
          j = tipsList.indexOf(t);
        hide(trees.children[0], i);
        for (let k = 0; k < 3; k++) hide(trees.children[1], i * 3 + k);
        if (j >= 0)
          for (let k = 0; k < 9; k++) hide(trees.children[3], j * 9 + k);
      }
      fine = new T.Group();
      const others = close.filter((t) => !t.p).concat(mid);
      if (others.length) fine.add(grove(others, patch));
      fine.add(
        botanical(
          close.filter((t) => t.p),
          patch,
        ),
      );
      scene.add(fine);
      fineAnchor = target.clone();
    }
    renderer.shadowMap.needsUpdate = s.sun.y > 0;
  }
  function draw() {
    if (gl) {
      plane.position.set(s.cx, 0, s.cz);
      tex.needsUpdate = true;
      let u = s.sun;
      const datum=s.ground.base(s.cx,s.cz);
      light.target.position.set(s.cx, datum, s.cz);
      light.position.set(
        s.cx + u.x * 1230,
        datum+Math.max(u.y, 0.001) * 1230,
        s.cz + u.z * 1230,
      );
      shadowAnchor = s.player ? null : shadowAnchor;
      if (previousRevision !== s.shadowRevision) {
        renderer.shadowMap.needsUpdate = u.y > 0;
        previousRevision = s.shadowRevision;
      }
      const day = clamp((u.alt + 7) / 13, 0, 1),
        cloud = s.cloud;
      uniforms.uNight.value = darkness(s);
      uniforms.uDusk.value = clamp((3 - s.sun.alt) / 9, 0, 1);
      uniforms.uWet.value = s.wet;
      if (lights) {
        lights.visible = s.lights;
        lights.userData.glow.visible = uniforms.uNight.value > 0.001;
        lights.userData.bulb.material.color.setScalar(
          0.28 + uniforms.uNight.value * 0.92,
        );
      }
      light.intensity = clamp(u.y * 9, 0, 2.7) * (1 - 0.77 * cloud);
      light.color
        .set(0xffa761)
        .lerp(new T.Color(0xfff5e1), clamp((u.alt - 4) / 34, 0, 1));
      ambient.intensity = 0.33 + day * (1.15 + 0.42 * cloud);
      ambient.color.set(0x759cea).lerp(new T.Color(0xe1f4ff), day);
      ambient.groundColor.set(0x424a78).lerp(new T.Color(0x91a994), day);
      scene.background
        .set(0x0a1732)
        .lerp(new T.Color(0xf1bd93), clamp((u.alt + 7) / 11, 0, 1))
        .lerp(new T.Color(0xa9d4eb), clamp((u.alt - 4) / 21, 0, 1))
        .lerp(new T.Color(0xb3c2c8), day * cloud);
      scene.fog.color.copy(scene.background);
      const focus = s.sel || s.parkPoint;
      ring.visible = !!focus;
      if (focus) {
        ring.position.set(focus.x, s.ground.base(focus.x,focus.z)+.12, focus.z);
        ring.scale.setScalar(Math.max(4, focus.r || 0) + 1);
      }
    }
    dirty = true;
  }
  function screen(p) {
    if (gl) {
      let v = new T.Vector3(p.x, (p.h || 0)+(p.absolute?0:s.ground.base(p.x,p.z)), p.z).project(cam);
      return [((v.x + 1) * w) / 2, ((1 - v.y) * h) / 2, v.z < 1 && v.z > 0];
    }
    return [
      w / 2 + ((p.x - target.x) * h) / len,
      h / 2 - shift + ((p.z - target.z) * h) / len,
      true,
    ];
  }
  const stars = starLayer(root, s, screen);
  const actors = gl ? new T.Scene() : null;
  s.ground = gl && terrain(s, plane, scene);
  if (gl) patch(s.ground.paths.material, "steps38");
  const updateWoods = gl && forest(s, scene, patch, mobile);
  s.switchSurface = () => {
    updateWoods();
    s.ground.rebuild();
    buildings();
    vegetation();
    lampGeometry();
    dirty = true;
  };
  const props=gl && equipment(s,scene,renderer,patch,mobile,()=>{dirty=true});
  if(gl)s.installEquipment=props.set;
  s.pickGround = (X, Y) => {
    if (!$("panel").hidden) return s.prepareGround();
    if (stars.pick(X, Y)) return;
    ray.setFromCamera({ x: (2 * X) / w - 1, y: 1 - (2 * Y) / h }, cam);
    const wall = bld?.visible
      ? (ray.intersectObject(bld, false)[0]?.distance ?? Infinity)
      : Infinity;
    const d = ray.ray.direction,
      c = cam.position;
    let best = Infinity,
      hit;
    for (const a of s.wild ? s.animalHits || [] : []) {
      if (
        a.distance < wall &&
        Math.hypot(X - a.x, Y - a.y) <
          Math.max(22, Math.min(60, (h * 0.42) / a.distance))
      ) {
        hit = () => s.footCards.animal(a.a);
        best = 0;
        break;
      }
    }
    function test(t, kind) {
      const dx = t.x - c.x,
        dz = t.z - c.z,
        dist = (dx * d.x + dz * d.z) / Math.max(0.001, d.x * d.x + d.z * d.z);
      if (dist < 0.2 || dist > 125 || dist > wall + 0.25 || dist >= best)
        return;
      const y = c.y + dist * d.y - s.ground.base(t.x, t.z);
      const error = Math.hypot(dx - d.x * dist, dz - d.z * dist);
      const pole = kind === "lamp",
        r = pole ? 0.11 : Math.max(0.14, t.w || 0.2),
        pad = Math.min(1.15, (17 * dist) / h);
      if (y < -pad || y > t.h + pad) return;
      let score = dist + Math.max(0, error - r) * 5;
      if (error > r + pad) {
        if (pole || y < t.h * 0.39 || error > Math.min(6, t.h * 0.32) + pad)
          return;
        score += 6;
      }
      if (score < best) {
        best = score;
        hit = () => s.footCards[kind](t);
      }
    }
    const prop=props.pick(ray,Math.min(wall,125),true);
    if(prop && prop.distance < best) {best=prop.distance; hit=()=>s.footCards.equipment(prop.o)}
    if (s.lights) for (const l of s.lamps) test(l, "lamp");
    for (const t of medium) test(t, "tree");
    for (const t of s.grove || []) test(t, "woodland");
    hit?.();
  };
  const compose = gl ? stillPass(renderer, scene, cam, actors) : null;
  const wildlifeLayout = wildlife(s, (a) => s.visit(a), actors);
  let savedPose,
    loadingGround = false;
  const localSurface = gl && micro(s, mobile, uniforms, scene);
  let shadowAnchor,
    frameAvg = 22,
    lastTick = 0,
    budget = mobile ? 1.17 : 1.6,
    adjustAt = 0;
  function footLight() {
    const on = !!s.player;
    uniforms.uEye.value.set(target.x, target.y, target.z, on ? 1 : 0);
    localSurface(target.x, target.z);
    const u = s.sun;
    if (!u) return;
    uniforms.uSunDir.value.set(u.x, u.y, u.z).normalize();
    if (!on && !shadowAnchor) return;
    if (
      on &&
      shadowAnchor &&
      Math.hypot(target.x - shadowAnchor.x, target.z - shadowAnchor.z) < 9 &&
      shadowAnchor.u === u
    )
      return;
    const r = on ? 39 : 365,
      x = on ? Math.round(target.x) : s.cx,
      z = on ? Math.round(target.z) : s.cz;
    Object.assign(light.shadow.camera, {
      left: -r,
      right: r,
      top: r,
      bottom: -r,
    });
    light.shadow.camera.updateProjectionMatrix();
    light.shadow.normalBias = on ? 0.046 : 0.23;
    light.shadow.bias = on ? -0.000024 : -0.00021;
    const level = s.ground.base(x, z);
    light.target.position.set(x, level, z);
    light.position.set(x + u.x * 1230, level + u.y * 1230, z + u.z * 1230);
    shadowAnchor = on ? { x, z, u } : null;
    renderer.shadowMap.needsUpdate = u.y > 0;
  }
  const step = roaming(
    s,
    actors,
    cam,
    target,
    () => {
      s.prepareGround();
      savedPose = { d: Math.max(len, 100), tilt };
      flight = null;
      dragging = false;
      closeTarget = null;
      controls.enabled = false;
      cam.fov = 55;
      cam.near = 0.07;
      cam.far = 620;
      cam.updateProjectionMatrix();
      len = 5;
      dirty = true;
      if(s.equipFocus && s.player && Math.hypot(s.player.x-s.equipFocus.x,s.player.z-s.equipFocus.z)<10)
        return Math.atan2(s.player.x-s.equipFocus.x,s.player.z-s.equipFocus.z);
      return angle;
    },
    (a) => {
      cam.fov = 44;
      cam.near = 0.18;
      cam.far = 3500;
      cam.updateProjectionMatrix();
      controls.enabled = true;
      position(target.x, target.z, savedPose.d, a, savedPose.tilt, 0);
    },
  );
  function frame(time) {
    requestAnimationFrame(frame);
    if (s.over) return;
    if (flight) flight(time);
    if (s.player) updateWoods();
    const foot = s.player && step(time);
    if (s.player) {
      if (foot?.changed) {
        dirty = true;
        angle = foot.yaw;
      }
      if (
        !loadingGround &&
        Math.max(Math.abs(s.player.x - s.cx), Math.abs(s.player.z - s.cz)) > 178
      ) {
        loadingGround = true;
        s.loadGround(s.player.x, s.player.z).finally(
          () => (loadingGround = false),
        );
      }
    } else if (gl) {
      controls.update();
      if(!closeTarget&&!flight){
        const dy=s.ground.base(controls.target.x,controls.target.z)-controls.target.y;
        cam.position.y+=dy;controls.target.y+=dy;
      }
      const minHeight=s.ground.base(cam.position.x,cam.position.z)+1.7;
      if(cam.position.y<minHeight){cam.position.y=minHeight;cam.lookAt(controls.target)}
      target.copy(controls.target);
    }
    const modalOpen = document.querySelector("dialog").open;
    if (
      gl &&
      !document.hidden &&
      !modalOpen &&
      time - windFrame > (mobile ? 66 : 43)
    ) {
      const t = time * 0.001,
        phase = (t + 1.2 + 1.4 * Math.sin(0.29 * t)) % 12;
      const breeze =
        !s.using && s.breeze &&
        !reduced.matches &&
        !dragging &&
        !flight &&
        len < 410 &&
        phase < 3.6
          ? Math.sin((phase * Math.PI) / 3.6) ** 2 *
            Math.min(1, (410 - len) / 100)
          : 0;
      if (breeze > 0.015 || uniforms.uWind.value) {
        uniforms.uWind.value =
          (breeze > 0.015 ? breeze : 0) *
          clamp(0.65 + (s.weather?.wind_speed_10m ?? 10) * 0.035, 0.65, 1.25);
        uniforms.uPhase.value = t * 2.36;
        dirty = true;
      }
      windFrame = time;
    }
    if (!dirty) {
      if (!document.hidden && !modalOpen) stars.paint(time);
      if (
        gl &&
        !document.hidden &&
        !modalOpen &&
        (wildlifeLayout(screen, w, h, len, time, false) || foot)
      )
        compose(true, true, false, light, ambient);
      return;
    }
    dirty = false;
    shift =
      !s.player && w <= 880 && h > 580 && !$("panel").hidden
        ? Math.min(175, h * 0.2)
        : 0;
    if (gl) {
      props.update(target,len);
      if (shift) cam.setViewOffset(w, h, 0, shift, w, h);
      else cam.clearViewOffset();
      scene.fog.density =
        (0.16 + 0.06 * s.cloud + 0.18 * s.wet) / Math.max(260, len);
      if (s.player)
        scene.fog.density = 0.0042 + 0.002 * s.cloud + 0.003 * s.wet;
      const moving = dragging || Boolean(flight) || !!foot?.moving;
      if (moving && previousFrame && time - previousFrame > 45) moveQuality = 1;
      previousFrame = moving ? time : 0;
      footLight();
      if (s.player && moving && lastTick && time - lastTick < 1000) {
        frameAvg = 0.91 * frameAvg + 0.09 * Math.min(time - lastTick, 120);
        if (time > adjustAt) {
          budget = clamp(
            budget + (frameAvg > 31 ? -0.14 : frameAvg < 20 ? 0.08 : 0),
            mobile ? 0.86 : 1.15,
            mobile ? 1.4 : 1.8,
          );
          adjustAt = time + 1500;
        }
      }
      lastTick = moving ? time : 0;
      const ratio = s.player
        ? Math.min(devicePixelRatio, budget)
        : moving
          ? Math.min(moveQuality, devicePixelRatio)
          : resting;
      if (ratio !== lastRatio) renderer.setPixelRatio((lastRatio = ratio));
      if (trees) {
        closeDetail();
        if (closeTarget && len > 74 && !flight) {
          closeTarget = null;
          $("macro").textContent = "近看";
          controls.target.y = s.ground.base(target.x,target.z);
        }
        let low = (moving && len >= 64) || len > 625;
        trees.children[4].visible = !low;
        if (fine) fine.visible = !low;
        trees.children[0].visible = trees.children[1].visible = !low;
        trees.children[2].visible = low;
        trees.children[3].visible = !low && len < 485;
      }
      ring.visible = !s.player && (s.sel ? len >= 64 : !!s.parkPoint && len >= 30);
      cam.updateMatrixWorld();
      const active = wildlifeLayout(screen, w, h, len, time, true);
      compose(active || !!s.player, !moving, true, light, ambient);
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
    if (s.sel && len >= 64) {
      let [x, y, ok] = screen(s.sel);
      $("mark").hidden = !ok || x < 0 || y < 0 || x > w || y > h;
      $("mark").style.left =
        (s.sel.gold ? x + (x > w / 2 ? -72 : 72) : x) + "px";
      $("mark").style.top = y - 4 + "px";
    } else $("mark").hidden = true;
    if (!gl) wildlifeLayout(screen, w, h, len, time, true);
    const pin = $("pin30");
    pin.hidden = true;
    if (s.pin) {
      const [u, y, ok] = screen(s.pin);
      pin.hidden = !ok || u < 0 || u > w || y < 90 || y > h;
      pin.style.left = u + "px";
      pin.style.top = y + "px";
    }
    stars.layout(w, h);
    if(s.track?.row.k==="u")$("goldStars").style.visibility="hidden";else $("goldStars").style.visibility="";
    if (!s.player) {
      moved(target);
    }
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
    if (stars.pick(e.clientX, e.clientY)) return;
    if (gl) {
      ray.setFromCamera(
        new T.Vector2((e.clientX / w) * 2 - 1, 1 - (e.clientY / h) * 2),
        cam,
      );
      let p = ray.intersectObject(plane,false)[0]?.point;
      if (!p) return;
      // Cheap analytic picking avoids raycasting every triangle in the forest.
      let hit, t;
      const sphere = new T.Sphere(),
        at = new T.Vector3();
      for (let tree of s.trees) {
        sphere.center.set(tree.x, s.ground.base(tree.x,tree.z)+tree.h * (tree.cy ?? 0.72), tree.z);
        sphere.radius = Math.max(0.9, tree.r * 0.92);
        if (!ray.ray.intersectSphere(sphere, at)) continue;
        const distance = at.distanceTo(cam.position);
        if (!hit || distance < hit.distance) {
          hit = { distance };
          t = tree;
        }
      }
      let lamp =
        s.lights &&
        lights &&
        ray.intersectObjects(lights.children.slice(0, 2))[0];
      const prop=props.pick(ray,Math.min(hit?.distance??Infinity,lamp?.distance??Infinity));
      if(prop && (!bld?.visible || (ray.intersectObject(bld,false)[0]?.distance??Infinity)>prop.distance))
        return s.footCards.equipment(prop.o);
      if (lamp && (!hit || lamp.distance < hit.distance))
        return tap({ x: p.x, z: p.z }, null, s.lamps[lamp.instanceId]);
      if (s.lights && !dragging) {
        let best = innerWidth < 880 ? 10 : 6,
          candidate;
        for (let l of s.lamps) {
          let [x, y, visible] = screen(l);
          if (!visible) continue;
          let d = Math.hypot(x - e.clientX, y - e.clientY);
          if (d < best) {
            best = d;
            candidate = l;
          }
        }
        if (candidate) return tap(p, null, candidate);
      }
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
  return {
    pose: () => ({
      len: Math.round(len),
      angle: angle.toFixed(3),
      tilt: tilt.toFixed(3),
    }),
    inspect,
    facade,
    back,
    closeUp: () => !!closeTarget,
    lampGeometry,
    fly,
    draw,
    vegetation,
    buildings,
    target,
  };
}

import { terrain } from "./relief.js";

import { forest, canopyView } from "./sylvan.js";
