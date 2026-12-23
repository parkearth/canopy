import * as T from "./vendor/three.module.min.js";
import { catalog } from "./catalog.js";
const ink = "#131922",
  ivory = "#fff6df",
  gold = "#f0af32",
  red = "#dc4226";
const mat = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.79,
  side: T.DoubleSide,
});
const fineMaterials = new Map();
function detailed(p) {
  const kind =
    p.mode === "mammal"
      ? p.id === 74
        ? 4
        : 3
      : p.mode === "slither"
        ? 2
        : p.mode === "crawl"
          ? 1
          : 0;
  if (fineMaterials.has(kind)) return fineMaterials.get(kind);
  const surface = mat.clone();
  surface.customProgramCacheKey = () => "canopyWild" + kind;
  surface.roughness = [0.72, 0.55, 0.43, 0.89, 0.57][kind];
  surface.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying vec3 detailPoint;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\ndetailPoint=position;",
      );
    shader.fragmentShader =
      "varying vec3 detailPoint;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `
 #include <color_fragment>
 vec3 dP=detailPoint;
 vec2 pn=vec2(dP.x,dP.y+.47*dP.z);
 float detailWeight=1.-smoothstep(.003,.017,length(fwidth(pn)));
 float layer;
 #if SURFACE_TYPE == 0
 vec2 fuv=vec2(pn.x+.52*pn.y,pn.y-.22*pn.x)*vec2(11.,24.);
 fuv.x+=.5*mod(floor(fuv.y),2.);
 vec2 f=fract(fuv)-.5;
 float rachis=1.-smoothstep(.01,.06,abs(f.y));
 float rim=smoothstep(.29,.48,length(f*vec2(.76,1.)));
 float filament=sin((f.x-abs(f.y)*.82)*48.);
 float barbs=sin((f.x-.73*abs(f.y))*142.+sin(f.y*12.));
 layer=1.018+.105*rachis-.16*rim+.063*filament+.062*barbs;
 #elif SURFACE_TYPE == 3
 vec2 coat=vec2(dP.x+.21*dP.y,dP.y-.26*dP.x+.29*dP.z);
 float grain=sin(dot(coat,vec2(49.,520.))+sin(88.*coat.x+cos(coat.y*31.))*1.53);
 float strand=sin(825.*coat.y+2.3*sin(coat.x*98.+grain*.27));
 layer=.99+.122*grain+.082*strand+.051*sin(202.*coat.y+.9*grain);
 #elif SURFACE_TYPE == 4
 vec2 keratin=vec2(dP.x,dP.y+.36*dP.z);
 layer=.985+.082*sin(380.*keratin.y+sin(48.*keratin.x))+.05*cos(150.*keratin.x);
 #elif SURFACE_TYPE == 1
 vec2 plates=vec2(dP.x,dP.z+.22*dP.y);
 float ridges=length(fract(plates*vec2(4.1,3.9)+.5)-.5);
 layer=1.04+.095*sin(ridges*80.)-.12*smoothstep(.36,.51,ridges);
 #else
 vec2 sc=vec2(dP.x,dP.z+.41*dP.y)*vec2(40.,55.);
 sc.x+=.5*mod(floor(sc.y),2.);
 vec2 f=fract(sc)-.5;
 layer=1.06-.25*smoothstep(.31,.51,length(f))+.08*f.y;
 #endif
 diffuseColor.rgb*=mix(1.,layer,detailWeight);
 `.replaceAll("SURFACE_TYPE", String(kind)),
      );
  };
  fineMaterials.set(kind, surface);
  return surface;
}
const tau = 2 * Math.PI;
// Bake adjacent plumage, bill, iris and shell surfaces into one mesh per moving joint.
function batch(parent, fine) {
  const xyz = [],
    rgb = [],
    ix = [];
  function form(c, x, y, z, l, h, w, rz = 0, ry = 0, taper = 0, rx = 0) {
    const color = new T.Color(c),
      seg = fine ? 14 : 8,
      n = fine ? 10 : 6,
      base = xyz.length / 3;
    const e = new T.Euler(rx, ry, rz, "ZYX"),
      q = new T.Quaternion().setFromEuler(e),
      v = new T.Vector3();
    for (let i = 0; i <= n; i++) {
      let u = Math.cos((Math.PI * i) / n),
        r = Math.sin((Math.PI * i) / n) * (1 + taper * u);
      for (let j = 0; j <= seg; j++) {
        let angle = (j * tau) / seg;
        v.set(
          l * u,
          h * r * Math.cos(angle),
          w * r * Math.sin(angle),
        ).applyQuaternion(q);
        xyz.push(x + v.x, y + v.y, z + v.z);
        const tone =
          0.91 +
          0.08 * Math.cos(angle) +
          0.052 * Math.sin(i * 7 + (j % seg) * 9 + base);
        rgb.push(color.r * tone, color.g * tone, color.b * tone);
        if (i < n && j < seg) {
          const a = base + i * (seg + 1) + j,
            b = a + seg + 1;
          ix.push(a, b, a + 1, a + 1, b, b + 1);
        }
      }
    }
  }
  // Tapered tufts share the parent mesh, with no individual draw calls.
  form.tuft = (c, x, y, z, dx, dy, dz, w) => {
    const base = xyz.length / 3,
      tint = new T.Color(c);
    xyz.push(
      x,
      y - w,
      z - w * 0.4,
      x,
      y + w,
      z + w * 0.4,
      x + dx,
      y + dy,
      z + dz,
    );
    for (const tone of [0.73, 0.96, 1.24])
      rgb.push(tint.r * tone, tint.g * tone, tint.b * tone);
    ix.push(base, base + 1, base + 2);
  };
  form.build = () => {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
    g.setIndex(ix);
    g.computeVertexNormals();
    const mesh = new T.Mesh(g, mat);
    parent.add(mesh);
    return mesh;
  };
  return form;
}
function node(parent, x = 0, y = 0, z = 0) {
  const a = new T.Group();
  parent.add(a);
  a.position.set(x, y, z);
  return a;
}
function bird(p, root, fine) {
  const {
    id: i,
    mode,
    colors: [head, breast, back, bill],
    form: [neck, beak, leg, tail, span],
  } = p;
  const is = (...ids) => ids.includes(i),
    raptor = mode === "soar",
    owl = is(29, 30),
    duck = mode === "paddle",
    heron = mode === "wade",
    spoon = is(6, 9),
    hook = raptor || owl || i === 12,
    ground = is(16, 18, 34);
  const body = node(root, 0, 0.27 + leg, 0),
    chest = batch(body, fine),
    radius = duck ? 0.32 : owl ? 0.34 : heron ? 0.225 : 0.276;
  const wingInk = is(10, 35, 36, 53, 27, 1, 7, 6)
    ? ink
    : new T.Color(back).multiplyScalar(0.56);
  chest(back, 0, 0.035, 0, 0.55, radius, 0.26, duck ? 0.01 : 0.14, 0, 0.23);
  chest(breast, 0.084, -0.064, 0, 0.45, radius * 0.93, 0.248, 0.21, 0, 0.23);
  if (is(19, 50, 42, 43, 49, 13, 30, 55))
    chest(is(19, 30) ? ivory : ink, 0.31, 0.16, 0, 0.201, 0.144, 0.205, 0.41);
  if (is(51, 40, 41))
    chest(
      is(51) ? "#943e50" : "#a3633e",
      -0.02,
      0.19,
      0,
      0.38,
      0.106,
      0.19,
      0.17,
    );
  if (is(45, 47, 18, 16)) chest(ivory, -0.426, 0, 0, 0.167, 0.101, 0.17);
  const neckX = 0.327 + neck * 0.18,
    neckY = 0.15 + neck * 0.94,
    hr = owl ? 0.295 : heron ? 0.157 : duck ? 0.201 : raptor ? 0.183 : 0.208;
  chest(
    is(1, 12, 13, 14, 19, 21, 53) ? head : breast,
    0.318,
    0.116 + neck * 0.37,
    0,
    0.167 + neck * 0.45,
    hr * 0.84,
    hr * 0.83,
    1.29,
    0,
    -0.23,
  );
  if (heron && neck > 0.4)
    chest(
      i === 1 ? head : breast,
      neckX - 0.04,
      neckY - 0.17,
      0,
      0.234,
      0.096,
      0.099,
      1.17,
    );
  for (let side of [-1, 1]) {
    if (is(22, 26, 34, 23, 37, 44, 29, 30, 33, 8, 43, 55, 52)) {
      for (let j = 0; j < (fine ? 24 : 7); j++) {
        const a = j * 0.76,
          x = 0.12 + 0.23 * Math.cos(a),
          y = -0.108 + 0.099 * Math.sin(a * 2.4);
        chest(
          is(43, 52, 23) ? ivory : wingInk,
          x,
          y,
          side * (0.242 - 0.27 * (x - 0.12) ** 2 - 0.43 * (y + 0.07) ** 2),
          0.027,
          0.009,
          0.009,
          0.8,
        );
      }
    }
    if (i === 31)
      chest("#e9c331", 0.35, 0.146, 0.14 * side, 0.117, 0.09, 0.034, 0.29);
  }
  chest.build();
  const skull = node(body, neckX, neckY, 0),
    face = batch(skull, fine);
  face(head, 0, 0, 0, hr * 1.12, hr, hr * 0.99);
  const tip = hr * 0.82 + beak;
  face(
    bill,
    hr * 0.82 + beak * 0.46,
    -0.022,
    0,
    beak * 0.59,
    duck ? 0.043 : heron ? 0.034 : 0.054,
    duck ? 0.104 : 0.043,
    is(1, 37) ? -0.15 : 0.005,
    0,
    spoon ? 0.26 : -0.66,
  );
  if (spoon || i === 15)
    face(i === 6 ? gold : bill, tip - 0.05, -0.024, 0, 0.097, 0.022, 0.097);
  if (is(18, 20)) face(gold, tip - 0.02, -0.024, 0, 0.048, 0.021, 0.034);
  if (hook || is(1, 37))
    face(
      bill,
      tip - 0.024,
      is(1, 37) ? -0.091 : -0.049,
      0,
      0.066,
      0.018,
      0.02,
      -1.07,
    );
  if (is(2, 7, 26, 32, 45, 49, 23))
    face(
      head,
      -hr * 0.55,
      hr * 0.83,
      0,
      0.17,
      0.038,
      0.046,
      is(32, 45) ? 0.43 : -0.29,
    );
  if (is(18, 17)) face(bill, hr * 0.92, 0.048, 0, 0.062, 0.087, 0.069, 0.35);
  if (i === 31) {
    face(gold, 0.04, 0.16, 0, 0.135, 0.057, 0.134);
    face(red, -0.127, 0.12, 0, 0.088, 0.061, 0.13);
  }
  if (is(2, 8, 5, 21))
    face(
      [2, 8].includes(i) ? ink : "#f1c68a",
      -0.033,
      hr * 0.7,
      0,
      hr * 1.12,
      0.057,
      hr * 0.81,
    );
  if (owl) face(bill, 0.196, -0.072, 0, 0.083, 0.041, 0.038, -0.75);
  for (let side of [-1, 1]) {
    let z = hr * side,
      eye = is(2, 27, 54, 17)
        ? red
        : is(23, 31, 38, 53, 30, 12)
          ? gold
          : "#8f642d";
    if (owl) {
      face("#bfa88a", 0.14, 0.018, z * 0.57, 0.134, 0.167, 0.113, 0.22);
      face(head, -0.068, 0.255, z * 0.66, 0.144, 0.065, 0.063, -1.24);
    }
    if (is(7, 9, 13, 20, 24, 25, 27, 31, 40, 46, 37, 44, 16, 38, 5, 42, 23)) {
      const patch =
        i === 13 ? "#127166" : is(23, 38) ? gold : i === 16 ? ivory : ink;
      face(patch, -0.02, 0.024, z * 0.9, hr * 1.0, 0.055, 0.031, -0.06);
      if (is(20, 25, 46, 37, 44, 7))
        face(ivory, -0.015, 0.091, z * 0.81, hr * 0.88, 0.025, 0.024, -0.02);
      if (i === 24)
        face(ink, 0.055, -0.046, z * 0.9, 0.115, 0.04, 0.022, -1.34);
    }
    if (i === 31) face(red, 0.073, -0.056, z * 0.89, 0.048, 0.031, 0.02);
    const sz = owl ? 0.074 : 0.035,
      ex = owl ? 0.254 : hr * 0.367,
      ez = owl ? z * 0.54 : z * 0.96;
    face(eye, ex, 0.034, ez, sz, sz, sz * 0.65);
    face(
      ink,
      ex + (owl ? 0.017 : 0),
      0.034,
      ez + side * 0.009,
      sz * 0.71,
      sz * 0.74,
      sz * 0.61,
    );
    if (fine)
      face(
        "#ffffff",
        ex + 0.012,
        0.045,
        ez + 0.022 * side,
        0.008,
        0.008,
        0.007,
      );
  }
  if (fine) {
    for (const side of [-1, 1]) {
      if (is(43, 55, 39, 50, 51)) {
        const collar = i === 39 ? "#2a5855" : i === 51 ? "#d4b35e" : ink;
        face(collar, -0.107, -0.118, side * 0.112, 0.082, 0.043, 0.041, -0.72);
        if (is(43, 55))
          for (let j = 0; j < 9; j++)
            face(
              ivory,
              -0.145 + 0.026 * (j % 3),
              -0.129 + 0.019 * Math.floor(j / 3),
              side * 0.15,
              0.008,
              0.007,
              0.006,
            );
      }
      if (i === 53)
        face("#101821", -0.077, -0.11, side * 0.073, 0.115, 0.11, 0.078, 0.37);
      if (i === 2)
        face(ivory, -0.24, 0.114, side * 0.048, 0.193, 0.007, 0.008, 0.09);
      if (heron || duck)
        face(
          new T.Color(bill).multiplyScalar(0.55),
          tip * 0.75,
          -0.027,
          side * (duck ? 0.086 : 0.027),
          beak * 0.315,
          0.004,
          0.007,
        );
      if (is(29, 30))
        face(ivory, 0.198, 0.116, side * 0.128, 0.085, 0.025, 0.052, 0.24);
    }
  }
  face.build();
  const fan = node(body, -0.366, 0.03, 0),
    quills = batch(fan, fine);
  for (let j = -4; j <= 4; j++) {
    const r = Math.abs(j / 4),
      l =
        tail *
        (is(28, 36) ? 0.7 + 0.48 * r : i === 14 ? 1 - 0.63 * r : 1 - 0.38 * r);
    const c = is(35, 36) ? "#142b38" : i === 53 ? "#32579c" : back;
    quills(c, -l * 0.49, 0, j * 0.032, l * 0.55, 0.024, 0.043, 0.09, j * 0.032);
    if (is(53, 43, 45, 55, 41, 22, 26))
      quills(
        i === 41 ? ink : ivory,
        -l * 0.965,
        -0.08 * l,
        j * 0.032 + l * j * 0.015,
        l * 0.079,
        0.024,
        0.032,
        0.09,
        j * 0.032,
      );
  }
  quills.build();
  const wings = [],
    legs = [];
  for (let side of [-1, 1]) {
    const shoulder = node(body, 0, 0.115, 0.16 * side),
      wing = batch(shoulder, fine);
    wing(back, 0.01, 0.01, 0.235 * span * side, 0.29, 0.085, 0.37 * span);
    for (let j = 0; j < 11; j++) {
      const f = j / 10,
        l = span * (0.64 + 0.4 * Math.sin(f * 2.1) + 0.04 * Math.cos(j)),
        sweep = 0.14 + 0.35 * (1 - f);
      wing(
        j < 5 ? back : wingInk,
        -0.33 + 0.51 * f - sweep * 0.35,
        0,
        l * 0.58 * side,
        0.068,
        0.028,
        0.46 * l,
        0,
        -side * sweep,
      );
      if (is(19, 20, 15, 13, 21, 32, 38, 45, 35))
        wing(
          duck ? "#1554a1" : ivory,
          -0.31 + 0.46 * f,
          0.025,
          span * 0.52 * side,
          0.053,
          0.02,
          0.072,
        );
    }
    wing.build();
    const folded = node(body),
      f = batch(folded, fine);
    f(back, -0.089, 0.058, 0.218 * side, 0.405, 0.18, 0.086, 0.26, 0, 0.3);
    for (let j = 0; j < 8; j++) {
      const yy = 0.118 - j * 0.026;
      f(
        j < 3 ? back : wingInk,
        -0.235 - j * 0.019,
        yy,
        (0.275 - j * 0.003) * side,
        0.292,
        0.039,
        0.028,
        0.215 + j * 0.024,
        0,
        0.31,
      );
    }
    if (is(32, 35, 38, 42, 45, 27, 19, 20, 39, 55))
      for (let j = 0; j < (i === 39 ? 2 : 1); j++)
        f(
          i === 39 || i === 27 ? ink : duck ? "#266bb0" : ivory,
          -0.16 + j * 0.14,
          0.053,
          0.308 * side,
          0.042,
          0.123,
          0.012,
          -0.37,
        );
    if (fine)
      for (let j = 0; j < 35; j++) {
        const k = j % 7,
          r = Math.floor(j / 7);
        f(
          new T.Color(back).multiplyScalar(0.72 + 0.15 * ((k + r) % 4)),
          0.12 - 0.049 * k,
          0.163 - 0.04 * r - 0.008 * k,
          (0.289 + 0.006 * r) * side,
          0.067,
          0.028,
          0.015,
          0.32,
          0,
          0.4,
        );
      }
    if (fine) {
      for (let j = 0; j < 10; j++) {
        const x = -0.365 + 0.035 * j;
        f(
          new T.Color(wingInk).multiplyScalar(1.5),
          x,
          0.016 + 0.012 * j,
          0.305 * side,
          0.099,
          0.006,
          0.004,
          0.25,
        );
      }
      if (is(22, 23, 24, 25, 26, 28, 29, 30, 33, 34, 44, 47, 55))
        for (let j = 0; j < 16; j++) {
          f(
            new T.Color(back).multiplyScalar(j % 2 ? 0.48 : 1.57),
            -0.22 + (j % 4) * 0.067,
            0.03 + 0.038 * Math.floor(j / 4),
            0.312 * side,
            0.036,
            0.009,
            0.005,
            0.37,
          );
        }
      if (is(35, 32, 38, 45, 13, 19, 21, 20, 15))
        f(
          duck ? "#22699a" : ivory,
          -0.205,
          0.036,
          0.307 * side,
          0.115,
          0.031,
          0.013,
          0.4,
        );
      if (is(52, 53, 54, 36, 35))
        for (let j = 0; j < 7; j++)
          f(
            i === 54 ? "#276a56" : "#4264ad",
            -0.22 + j * 0.042,
            0.138,
            0.301 * side,
            0.034,
            0.012,
            0.01,
            0.4,
          );
    }
    f.build();
    wings.push([shoulder, folded, side]);
    const hip = node(body, -0.024, -0.185, side * 0.106),
      foot = batch(hip, fine);
    const skin = is(10, 49, 53, 39, 43, 50)
      ? "#d15344"
      : is(11, 16, 18, 47)
        ? "#96a342"
        : raptor || duck || is(5, 2, 38, 45)
          ? gold
          : "#403936";
    foot(skin, 0, -leg * 0.52, 0, 0.072 + leg * 0.5, 0.017, 0.017, 1.54);
    for (let k = -1; k <= 1; k++)
      foot(
        i === 4 ? gold : skin,
        0.058,
        -leg - 0.074,
        k * 0.023,
        0.092,
        0.011,
        0.012,
        0,
        k * 0.32,
      );
    foot.build();
    legs.push([hip, side]);
  }
  return (t, flying = 0, pace = 0, active = 1, swim = false) => {
    const wave = Math.sin(t * 4),
      phase = t * (6.4 / span + 1.8);
    body.rotation.z = flying * 0.08 + Math.sin(t * 2) * 0.02;
    body.position.y = 0.27 + leg + pace * 0.034 * Math.abs(wave);
    skull.rotation.y =
      (owl ? 1.1 : 0.46) * Math.sin(t * 1.7) * (1 - flying * 0.9);
    skull.rotation.z =
      0.09 * Math.cos(t * 2.7) -
      (ground || heron || mode === "forage" ? 0.45 : 0.16) *
        Math.pow(Math.max(0, Math.sin(t * 1.87)), 5) *
        (1 - flying);
    const tuck = (1 - active) * (1 - flying),
      dip = (1 - flying) * active * Math.max(0, Math.sin(t * 1.89)) ** 6;
    skull.rotation.y *= 1 - tuck * 0.88;
    skull.rotation.z -= 0.36 * tuck;
    if (spoon || i === 15) skull.rotation.y += 0.65 * Math.sin(3 * t) * active;
    if (ground || heron || mode === "forage" || swim)
      body.rotation.z -= dip * (swim ? 0.52 : 0.26);
    if (swim) body.position.y += 0.016 * Math.sin(t * 2.1);
    body.scale.y = 1 + 0.016 * Math.sin(t * 3.2) - 0.065 * tuck;
    fan.scale.z = 1 + 0.37 * flying + 0.048 * Math.sin(phase * 0.33);
    if (heron && flying) skull.rotation.z -= 0.12 * flying;
    if (swim && i === 12) body.rotation.z -= 0.37 * dip;
    fan.rotation.z = 0.086 * Math.sin(phase * 0.48) + flying * 0.12;
    for (const [joint, folded, side] of wings) {
      const open = T.MathUtils.smoothstep(flying, 0, 0.85);
      joint.visible = open > 0.01;
      folded.visible = open < 0.96;
      folded.scale.setScalar(1 - 0.7 * open);
      joint.scale.z = 0.25 + 0.75 * open;
      joint.rotation.x =
        side *
        (Math.sin(phase) * (raptor && Math.sin(t) < 0.38 ? 0.12 : 0.84) - 0.12);
      joint.rotation.y =
        -side * (0.18 + 1.24 * (1 - open) + 0.12 * Math.cos(phase));
      joint.rotation.z = 0.12 * Math.cos(phase - 0.38) * open;
    }
    for (const [hip, side] of legs) {
      hip.rotation.z =
        -flying * 1.38 +
        pace * 0.52 * wave * side -
        (swim ? 1.1 + 0.24 * Math.sin(t * 4) * side : 0);
      hip.position.y =
        -0.185 + pace * 0.05 * Math.max(0, Math.cos(t * 4) * side);
    }
  };
}
function turtle(p, root, fine) {
  const {
    id,
    colors: [skin, stripe, shell, trim],
    form: [rise, reach, height, tail, width],
  } = p;
  const soft = id === 60,
    body = node(root, 0, height * 0.72, 0),
    cap = batch(body, fine);
  cap(shell, 0, 0, 0, 0.69, rise, width * 0.62);
  cap(trim, 0, -0.051, 0, 0.696, 0.079, width * 0.63);
  cap(skin, -0.66, -0.072, 0, tail, 0.04, 0.04, 0, 0, 0.63);
  if (!soft) {
    for (let j = -2; j <= 2; j++)
      for (let k = -1; k <= 1; k++) {
        const z = k * 0.26,
          x = j * 0.246,
          y =
            rise *
            Math.sqrt(
              Math.max(0.05, 1 - (x / 0.7) ** 2 - (z / (width * 0.64)) ** 2),
            );
        cap(
          new T.Color(shell).multiplyScalar(
            1.2 + 0.12 * Math.sin(k * 32 + j * 4),
          ),
          x,
          y,
          z,
          0.138,
          0.037,
          0.156,
          -0.82 * x,
          0,
          0,
          z * 1.6,
        );
        if (fine)
          cap(
            trim,
            x,
            y + 0.023,
            z,
            0.061,
            0.015,
            0.053,
            -0.82 * x,
            0,
            0,
            z * 1.6,
          );
      }
    if (id === 57)
      for (let k = -1; k <= 1; k++)
        for (let m = -4; m <= 4; m++) {
          const x = m * 0.113,
            y = rise * Math.sqrt(1 - (x / 0.7) ** 2 - (k * 0.46) ** 2);
          cap("#493823", x, y + 0.028, 0.236 * k, 0.079, 0.025, 0.023, -x);
        }
  }
  cap.build();
  const head = node(body, 0.6, 0, 0),
    h = batch(head, fine);
  h(skin, 0.016, 0.016, 0, reach, 0.091, 0.091, 0.16);
  h(skin, reach * 0.73, 0.052, 0, 0.18, 0.124, 0.122);
  if (soft) h(skin, reach * 0.73 + 0.18, 0.074, 0, 0.104, 0.042, 0.048, 0.09);
  for (let s of [-1, 1]) {
    h(
      stripe,
      reach * 0.73 - 0.069,
      0.049,
      0.113 * s,
      id === 56 ? 0.086 : 0.115,
      id === 58 ? 0.052 : 0.027,
      0.012,
      0.15,
    );
    h(trim, reach * 0.73 + 0.075, 0.082, 0.097 * s, 0.037, 0.036, 0.025);
    h(ink, reach * 0.73 + 0.08, 0.083, 0.11 * s, 0.02, 0.023, 0.02);
    for (let j = 0; j < 3; j++)
      h(trim, 0.02, 0.019 - j * 0.028, 0.085 * s, 0.14, 0.007, 0.01, 0.11);
  }
  h.build();
  const feet = [];
  for (let s of [-1, 1])
    for (let f of [-1, 1]) {
      const limb = node(body, f * 0.39, -0.03, s * 0.254),
        l = batch(limb, fine);
      l(
        skin,
        0,
        -height * 0.34,
        s * 0.188,
        0.103,
        0.093,
        0.237,
        0,
        s * f * 0.21,
        0,
        s * 0.39,
      );
      l(skin, f * 0.04, -height * 0.56, s * 0.31, 0.113, 0.055, 0.096);
      for (let j = -1; j <= 1; j++)
        l(trim, 0.125, -height * 0.62, s * 0.32 + j * 0.04, 0.049, 0.012, 0.01);
      l.build();
      feet.push([limb, s * f]);
    }
  return (t, fly = 0, pace = 0.6, active = 1) => {
    const w = t * 3.4;
    head.position.x = 0.43 + 0.17 * active + 0.067 * Math.sin(w * 0.41);
    head.rotation.y = 0.22 * Math.cos(t);
    body.rotation.z = 0.034 * pace * Math.sin(w);
    head.rotation.z = 0.13 * active * Math.cos(t * 0.84);
    for (let [m, d] of feet) {
      m.position.y = -0.03 + 0.098 * pace * Math.max(0, d * Math.sin(w));
      m.rotation.y = pace * d * Math.cos(w) * 0.82 * Math.sign(m.position.z);
    }
  };
}
function snake(p, root, fine) {
  const {
    id,
    colors,
    form: [girth, snout, bands, bend, length],
  } = p;
  const N = fine ? 160 : 48,
    M = fine ? 14 : 8,
    pos = new Float32Array((N + 1) * M * 3),
    rgb = [],
    ix = [];
  const geometry = new T.BufferGeometry(),
    palette = colors.map((c) => new T.Color(c));
  for (let j = 0; j <= N; j++)
    for (let k = 0; k < M; k++) {
      const u = j / N,
        v = k / M,
        side = Math.sin(v * tau),
        dorsal = Math.cos(v * tau),
        ring = u * bands * 100;
      let spot = (ring + 0.17 * side) % 1 < 0.43;
      if ([62, 69, 64].includes(id))
        spot = Math.abs((ring % 1) - 0.5) * 2 + Math.abs(side) * 0.55 < 0.72;
      if (id === 70) spot = (Math.floor(ring) + Math.floor(v * 8)) % 2 === 0;
      if (id === 63 || id === 72) spot = false;
      const color =
        palette[
          id === 63 && u > 0.87
            ? 3
            : dorsal < -0.56 && id !== 65
              ? 2
              : spot
                ? 1
                : 0
        ];
      rgb.push(
        ...color
          .clone()
          .multiplyScalar(0.95 + 0.1 * ((j + k) % 2))
          .toArray(),
      );
      if (j < N) {
        let a = j * M + k,
          b = j * M + ((k + 1) % M);
        ix.push(a, b, a + M, b, b + M, a + M);
      }
    }
  geometry.setAttribute("position", new T.BufferAttribute(pos, 3));
  geometry.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
  geometry.setIndex(ix);
  const tube = new T.Mesh(geometry, mat);
  tube.frustumCulled = false;
  root.add(tube);
  const skull = node(root),
    head = batch(skull, fine);
  head(
    colors[0],
    0.027,
    0,
    0,
    snout * 0.47,
    girth * 0.91,
    girth * (id === 62 ? 1.63 : 1.28),
    0,
    0,
    -0.26,
  );
  for (let side of [-1, 1]) {
    head(gold, 0.084, 0.034, side * girth * 1.03, 0.027, 0.029, 0.021);
    head(ink, 0.086, 0.035, side * girth * 1.13, 0.014, 0.022, 0.016);
  }
  head.build();
  const flick = node(skull, snout * 0.43, 0, 0),
    tongue = batch(flick, false);
  for (const side of [-1, 1])
    tongue(
      "#93273c",
      0.068,
      0,
      0.014 * side,
      0.08,
      0.004,
      0.004,
      0,
      -0.21 * side,
    );
  tongue.build();
  return (t, fly = 0, pace = 0.65, active = 1) => {
    flick.scale.x =
      0.001 + active * Math.pow(Math.max(0, Math.sin(t * 3.54)), 12);
    flick.rotation.z = Math.sin(t * 24) * 0.12;
    const freq = bend * 13 + 1.1,
      phase = t * (id === 68 ? 1.35 : 2.45),
      len = 1.34 + length;
    for (let j = 0; j <= N; j++) {
      const u = j / N,
        x = (0.5 - u) * len,
        z = (0.115 + 0.095 * active) * Math.sin(phase - u * freq);
      const y =
        girth +
        0.012 +
        (id === 72
          ? 0.12 + 0.26 * Math.max(0, Math.sin(t * 0.9))
          : 0.057 + 0.019 * Math.sin(t * 1.7)) *
          Math.max(0, 1 - u * 5) ** 2;
      const angle = Math.atan2(
        (0.115 + 0.095 * active) * freq * Math.cos(phase - u * freq),
        len,
      );
      if (!j) {
        skull.position.set(x, y, z);
        skull.rotation.y = -angle;
      }
      const r =
          girth * (1 - 0.92 * u ** 3) * (0.78 + 0.22 * Math.min(1, 10 * u)),
        hood = id === 72 ? 1 + 1.38 * Math.exp(-((u - 0.09) ** 2) / 0.002) : 1;
      for (let k = 0; k < M; k++) {
        const v = (k * tau) / M,
          s = Math.sin(v) * r * hood,
          i = 3 * (j * M + k);
        pos[i] = x - s * Math.sin(angle);
        pos[i + 1] = y + r * Math.cos(v);
        pos[i + 2] = z + s * Math.cos(angle);
      }
    }
    geometry.attributes.position.needsUpdate = true;
    geometry.computeVertexNormals();
  };
}
function quadruped(p, root, fine) {
  const [fur, dark] = p.colors,
    id = p.id - 73,
    pang = id === 1,
    sq = id === 2,
    deer = id === 5,
    hog = id === 6,
    civet = id === 7,
    cream = "#ecdfbf",
    ink = "#211c1c",
    height = deer ? 0.69 : pang ? 0.28 : hog ? 0.49 : 0.35,
    depth = deer ? 0.2 : pang ? 0.29 : hog ? 0.31 : 0.177,
    width = hog || pang ? 0.235 : 0.16,
    torso = node(root, 0, height),
    body = batch(torso, fine),
    legs = [];
  body(fur, 0, 0, 0, 0.54, depth, width);
  if (!pang) {
    const base = new T.Color(fur),
      under = base
        .clone()
        .lerp(new T.Color(cream), hog ? 0.04 : deer ? 0.34 : 0.16);
    body(under, 0.07, -depth * 0.46, 0, 0.37, depth * 0.61, width * 0.88, 0.06);
    body(
      fur,
      -0.301,
      0.018,
      0,
      deer ? 0.219 : 0.202,
      depth * 0.96,
      width * 0.97,
      -0.29,
    );
    body(fur, 0.3, 0.016, 0, 0.196, depth * 0.94, width * 0.96, 0.34);
    body(
      base.clone().multiplyScalar(0.69),
      -0.076,
      depth * 0.77,
      0,
      0.34,
      depth * 0.26,
      width * 0.42,
      0.02,
    );
    if (deer) body(cream, -0.473, -0.029, 0, 0.074, 0.075, 0.125, -0.76);
    if (id === 3) body(cream, 0.26, 0.125, 0, 0.186, 0.025, 0.036, -0.27);
  }
  if (fine && !pang) {
    for (let j = 0; j < (hog ? 2400 : 1750); j++) {
      const a = j * 2.39996,
        x = 0.49 * Math.sin(j * 1.274),
        r = Math.sqrt(1 - (x / 0.54) ** 2),
        y = r * Math.sin(a) * depth,
        z = r * Math.cos(a) * width;
      const hue = new T.Color(sq && y < -0.07 ? dark : fur).multiplyScalar(
        0.66 + 0.55 * (0.5 + 0.5 * Math.cos(j * 3.91)),
      );
      body.tuft(
        hue,
        x,
        y,
        z,
        -0.024 - 0.014 * Math.cos(j),
        y * 0.081 + (hog ? 0.021 : 0),
        z * 0.081,
        0.0037,
      );
    }
  }
  if (sq) body(dark, 0.05, -0.076, 0, 0.41, 0.135, 0.148);
  if (pang) {
    const n = fine ? 15 : 8;
    for (let i = 1; i < n; i++)
      for (let j = -4; j <= 4; j++) {
        const u = ((i + (j % 2) * 0.32) / n) * Math.PI,
          v = j * 0.347;
        body(
          (i + j) % 3 ? fur : dark,
          0.535 * Math.cos(u),
          0.29 * Math.sin(u) * Math.cos(v),
          0.239 * Math.sin(u) * Math.sin(v),
          0.096,
          0.035,
          0.06,
          0.27 * Math.cos(v) + 0.48 * Math.cos(u),
          0,
          0.32,
          v,
        );
      }
  }
  if (hog) {
    body(fur, 0.24, 0.044, 0, 0.33, 0.33, 0.246);
    for (let i = 0; i < 19; i++)
      body(
        dark,
        0.38 - i * 0.034,
        0.303 - i * 0.003,
        0,
        0.026,
        0.112,
        0.036,
        0.56,
      );
  }
  if (deer) body(fur, 0.394, 0.154, 0, 0.311, 0.133, 0.124, 1.02);
  const head = node(
      torso,
      deer ? 0.55 : 0.46,
      deer ? 0.38 : hog ? 0.02 : pang ? -0.045 : 0.066,
    ),
    face = batch(head, fine),
    nose = sq ? 0.163 : hog ? 0.34 : 0.274;
  face(
    fur,
    0,
    0,
    0,
    hog ? 0.225 : 0.167,
    pang ? 0.102 : 0.151,
    pang ? 0.09 : 0.14,
  );
  face(
    pang ? dark : fur,
    nose * 0.5,
    -0.052,
    0,
    nose * 0.57,
    0.08,
    hog ? 0.099 : 0.075,
    -0.18,
    0,
    -0.38,
  );
  face(
    hog ? "#865b53" : ink,
    nose,
    -0.094,
    0,
    0.032,
    hog ? 0.06 : 0.023,
    hog ? 0.076 : 0.031,
  );
  for (const side of [-1, 1]) {
    if (!pang)
      face(
        fur,
        -0.045,
        0.126,
        side * 0.099,
        0.051,
        deer ? 0.149 : 0.068,
        0.039,
        0.51,
        0,
        -0.23,
        side * 0.32,
      );
    if ([0, 3, 7].includes(id))
      face(
        dark,
        0.073,
        0.017,
        side * 0.098,
        0.107,
        0.057,
        0.038,
        -0.23,
        side * 0.38,
      );
    if (id === 4 || id === 3 || id === 0)
      face(cream, -0.012, -0.051, side * 0.12, 0.11, 0.028, 0.023, -0.17);
    if (deer) face(dark, 0.08, 0.087, side * 0.072, 0.084, 0.019, 0.025, -0.68);
    if (civet)
      for (let j = 0; j < 3; j++)
        for (let k = 0; k < 8; k++) {
          let x = k * 0.102 - 0.364 + 0.028 * (j % 2),
            y = j * 0.073 - 0.064;
          body(
            dark,
            x,
            y,
            side * width * Math.sqrt(1 - (x / 0.54) ** 2 - (y / depth) ** 2),
            0.028,
            0.022,
            0.013,
          );
        }
    if (fine && !pang) {
      if (!hog && !deer)
        for (let j = 0; j < 6; j++)
          face.tuft(
            cream,
            nose * 0.63,
            -0.059 + j * 0.006,
            side * 0.062,
            0.025 + j * 0.008,
            (j - 3) * 0.027,
            side * 0.105,
            0.002,
          );
      face(
        deer ? "#9c6546" : "#875449",
        -0.024,
        0.137,
        side * 0.119,
        0.029,
        deer ? 0.092 : 0.038,
        0.022,
        0.46,
        0,
        0,
        side * 0.29,
      );
      if (id === 4)
        face(cream, -0.051, -0.005, side * 0.124, 0.129, 0.031, 0.021, 0.16);
      if (id === 0 || civet)
        face(cream, 0.098, 0.075, side * 0.094, 0.046, 0.014, 0.023, -0.38);
    }
    if (fine) {
      face(
        ink,
        nose * 0.8,
        -0.102,
        side * 0.035,
        nose * 0.217,
        0.005,
        0.009,
        -0.105,
      );
      face(
        ink,
        nose - 0.01,
        -0.086,
        side * (hog ? 0.066 : 0.024),
        0.015,
        0.01,
        0.009,
      );
      if (deer || id === 3 || id === 0)
        face(cream, 0.058, 0.095, side * 0.084, 0.051, 0.011, 0.017, -0.44);
      if (id === 3 || id === 0)
        face(
          ink,
          0.038,
          0.03,
          side * 0.124,
          0.094,
          0.034,
          0.024,
          -0.23,
          side * 0.35,
        );
      if (id === 4 || civet)
        face(cream, 0.015, -0.065, side * 0.114, 0.088, 0.017, 0.024, -0.25);
      if (!pang)
        for (let k = 0; k < 40; k++) {
          const a = k * 0.145,
            r = 0.09 + 0.028 * Math.sin(a * 4.3);
          face.tuft(
            fur,
            r * Math.cos(a) - 0.021,
            r * Math.sin(a),
            side * 0.11,
            -0.028,
            0.014 * Math.sin(a),
            side * 0.026,
            0.003,
          );
        }
    }
    const ez = side * (pang ? 0.076 : 0.131);
    if (fine) face("#926234", 0.094, 0.026, ez, 0.028, 0.028, 0.019);
    face(ink, 0.095, 0.026, ez + 0.007 * side, 0.022, 0.023, 0.015);
    if (fine)
      face("#fff", 0.105, 0.037, ez + side * 0.022, 0.006, 0.006, 0.005);
    for (const end of [-1, 1]) {
      const limb = node(root, end * 0.307, height, side * width * 0.64),
        leg = batch(limb, fine),
        r = deer ? 0.04 : hog ? 0.086 : 0.06;
      leg(
        fur,
        0,
        -height * 0.234,
        0,
        r * 1.42,
        height * 0.36,
        r * 1.13,
        0.12 * end,
      );
      leg(
        deer || pang ? fur : ink,
        0,
        -height * 0.705,
        0,
        r * 0.78,
        height * 0.237,
        r * 0.78,
        -0.12 * end,
      );
      leg(ink, 0.035, -height + 0.038, 0, r * 1.31, 0.039, r);
      if (!pang)
        leg(
          fur,
          end * 0.019,
          -height * 0.14,
          0,
          r * (deer ? 1.98 : 1.61),
          height * 0.37,
          r * 1.32,
          -0.17 * end,
        );
      if (fine)
        for (let i = -1; i <= 1; i++)
          leg(
            deer || hog ? ink : "#ccb183",
            r * 1.5,
            0.022 - height,
            i * r * 0.38,
            pang ? 0.059 : 0.025,
            0.009,
            0.008,
            -0.21,
            0,
            -0.48,
          );
      leg.build();
      legs.push([limb, side * end]);
    }
  }
  if (id === 0 || id === 3) {
    face(cream, 0.075, 0.105, 0, 0.118, 0.026, 0.028, -0.57);
    face(cream, 0.183, 0.029, 0, 0.101, 0.025, 0.021, -0.44);
  }
  if (civet)
    for (const j of [-1, 0, 1])
      body(dark, 0, 0.146 - Math.abs(j) * 0.014, j * 0.075, 0.46, 0.04, 0.023);
  const tail = node(torso, -0.413, 0.038),
    brush = batch(tail, fine),
    length = [0.96, 0.87, 0.86, 0.43, 0.77, 0.19, 0.22, 0.94][id];
  for (let i = 0; i < 16; i++) {
    const u = i / 15,
      r = sq
        ? 0.065 + 0.088 * Math.sin(u * 3)
        : pang
          ? 0.176 * (1 - u) + 0.015
          : hog
            ? 0.016
            : 0.074 * (1 - 0.56 * u);
    brush(
      civet
        ? i % 4 < 2
          ? dark
          : cream
        : pang
          ? i % 2
            ? fur
            : dark
          : id === 0 && u > 0.57
            ? dark
            : fur,
      sq ? -0.346 * Math.sin(3.74 * u) : -u * length,
      sq
        ? 0.73 * u
        : deer
          ? 0.08 * u
          : pang
            ? -0.23 * u
            : -0.186 * Math.sin(u * 2),
      0,
      length * 0.078 + r * 0.43,
      r,
      r,
    );
  }
  if (fine && sq)
    for (let j = 1; j < 810; j++) {
      const u = j / 810,
        a = j * 2.4,
        w = 0.055 + 0.079 * Math.sin(u * 3.14);
      brush.tuft(
        j % 4 ? fur : "#ae8972",
        -0.346 * Math.sin(3.74 * u) + w * Math.cos(a),
        0.73 * u,
        w * Math.sin(a),
        0.075 * Math.cos(a),
        0.05,
        0.075 * Math.sin(a),
        0.006,
      );
    }
  body.build();
  face.build();
  brush.build();
  return (t, fly, pace = 0.65, active = 1) => {
    const step = t * (sq ? 9 : pang ? 3.8 : 5.6),
      amp = Math.min(1, pace * 1.5);
    for (const [limb, k] of legs) {
      const stride = Math.sin(step) * k;
      limb.rotation.z = amp * (deer ? 0.49 : 0.36) * stride;
      limb.position.y =
        height + amp * (sq ? 0.086 : 0.046) * Math.max(0, k * Math.cos(step));
    }
    torso.position.y =
      height + 0.012 * Math.sin(2 * t) + 0.016 * amp * Math.abs(Math.sin(step));
    head.rotation.z =
      -0.134 +
      0.12 * Math.cos(t * 2.1) -
      0.21 * Math.max(0, Math.sin(t * 0.78));
    const probe = Math.max(0, Math.sin(t * 1.32)) ** 4;
    head.rotation.z -=
      (1 - active) * 0.23 + (hog || pang || id === 3 ? 0.29 : 0.1) * probe;
    head.rotation.y = (deer ? 0.46 : 0.21) * Math.sin(1.48 * t) * active;
    torso.rotation.z = deer ? 0.042 * Math.sin(t) : -0.048 * probe;
    if (sq) torso.position.y += amp * 0.078 * Math.max(0, Math.sin(step));
    tail.rotation.y = (pang ? 0.094 : 0.31) * Math.sin(t * 1.9);
    tail.rotation.z = sq ? 0.18 * Math.sin(t * 3) : 0;
  };
}
export function specimen(name, fine = false) {
  const p = catalog[name],
    root = new T.Group();
  if (!p) throw Error(name);
  root.name = name;
  const motion =
    p.mode === "mammal"
      ? quadruped(p, root, fine)
      : p.mode === "crawl"
        ? turtle(p, root, fine)
        : p.mode === "slither"
          ? snake(p, root, fine)
          : bird(p, root, fine);
  if (fine)
    root.traverse((m) => {
      if (m.isMesh) m.material = detailed(p);
    });
  motion(0);
  return {
    root,
    p,
    motion,
    dispose() {
      root.removeFromParent();
      root.traverse((o) => o.geometry?.dispose());
    },
  };
}
