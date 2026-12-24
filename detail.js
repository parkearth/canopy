import * as T from "./vendor/three.module.min.js";
import { clamp, contains } from "./util.js";
const V = T.Vector3,
  up = new V(0, 1, 0);
function random(seed) {
  let n = seed >>> 0;
  return () => (n = (Math.imul(1664525, n) + 1013904223) >>> 0) / 4294967296;
}
// Leaf sprays share a texture. Veins, secondary twigs and leaf shapes are drawn once.
let texture;
function spray() {
  if (texture) return texture;
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  let g = c.getContext("2d"),
    rand = random(49);
  function branch(x, y, r, a, d) {
    let X = x + r * Math.sin(a),
      Y = y - r * Math.cos(a);
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(X, Y);
    g.lineWidth = d + 0.7;
    g.strokeStyle = "#887258";
    g.stroke();
    if (d > 0) {
      for (let k = -1; k <= 1; k++)
        branch(
          X,
          Y,
          r * (0.58 + rand() * 0.22),
          a + k * (0.57 + rand() * 0.38),
          d - 1,
        );
    } else {
      for (let j = 0; j < 12; j++) {
        g.save();
        g.translate(X + (rand() - 0.5) * 58, Y + (rand() - 0.5) * 51);
        g.rotate(a + (rand() - 0.5) * 4.8);
        let l = 15 + rand() * 23,
          w = l * (0.27 + rand() * 0.16),
          val = 120 + rand() * 134;
        let grad = g.createLinearGradient(-w, 0, w, 0);
        grad.addColorStop(0, "rgb(" + val + "," + val + "," + val * 0.8 + ")");
        grad.addColorStop(
          1,
          "rgb(" + val * 0.55 + "," + val * 0.63 + "," + val * 0.44 + ")",
        );
        g.fillStyle = grad;
        g.beginPath();
        g.moveTo(0, 0);
        g.quadraticCurveTo(w, -l * 0.5, 0, -l);
        g.quadraticCurveTo(-w, -l * 0.56, 0, 0);
        g.fill();
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(0, -l * 0.92);
        g.lineWidth = 0.85;
        g.strokeStyle = "#f2ffcca1";
        g.stroke();
        g.restore();
      }
    }
  }
  for (let a of [-0.34, 0.34, 0]) branch(256, 504, 131, a, 3);
  texture = new T.CanvasTexture(c);
  texture.anisotropy = 3;
  return texture;
}
// Limit the detailed, branching representation to trees around the viewpoint.
export function grove(trees, patch) {
  let wood = [],
    leaf = [],
    group = new T.Group(),
    dummy = new T.Object3D();
  for (let t of trees) {
    let h = t.h,
      r = t.r,
      w = clamp(t.w, 0.07, 0.85),
      rand = random((t.x * 71 + t.z * 171) | 0),
      color = new T.Color(t.color),
      palm = /椰|棕/.test(t.name),
      needle = /松|杉|柏/.test(t.name);
    const pt = (x, y, z) => new V(x + t.x, y + (t.baseY || 0), z + t.z);
    const limb = (a, b, w) => {
      let delta = b.clone().sub(a);
      dummy.position.lerpVectors(a, b, 0.5);
      dummy.scale.set(w, delta.length() * 1.06, w);
      dummy.quaternion.setFromUnitVectors(up, delta.normalize());
      dummy.updateMatrix();
      wood.push(dummy.matrix.clone());
    };
    const foliage = (a, b, width, len, lum) => {
      let axis = b.clone().sub(a).normalize();
      dummy.position.copy(b).addScaledVector(axis, len * 0.39);
      dummy.quaternion.setFromUnitVectors(up, axis);
      dummy.rotateY(rand() * Math.PI * 2);
      dummy.scale.set(width, len, 1);
      dummy.updateMatrix();
      leaf.push([dummy.matrix.clone(), color.clone().multiplyScalar(lum)]);
    };
    let prev = pt(0, 0, 0),
      stems = [prev];
    for (let i = 1; i <= 7; i++) {
      let f = i / 7,
        b = pt(
          (rand() - 0.5) * r * 0.12 * f,
          h * f * (palm ? 0.87 : 0.78),
          (rand() - 0.5) * r * 0.15 * f,
        );
      limb(prev, b, w * (1.23 - 0.6 * f));
      stems.push(b);
      prev = b;
    }
    for (let i = 0; i < 7; i++) {
      let a = i * 2.4;
      limb(pt(w * 2 * Math.sin(a), 0, w * 2 * Math.cos(a)), stems[1], w * 0.53);
    }
    const levels = palm ? 15 : needle ? 22 : 16;
    for (let j = 0; j < levels; j++) {
      let a = j * 2.399 + rand() * 0.31,
        k = j / (levels - 1),
        cos = Math.cos(a),
        sin = Math.sin(a),
        spread =
          r *
          (0.8 + rand() * 0.23) *
          (needle ? 1 - k * 0.86 : palm ? 1 : Math.sqrt(1 - k * k * 0.95));
      let start = palm ? prev : stems[3 + Math.floor(k * 4)];
      let mid = pt(
        cos * spread * 0.38,
        h * (palm ? 0.94 : 0.45 + 0.36 * k),
        sin * spread * 0.38,
      );
      let end = pt(
        cos * spread * 0.79,
        h * (palm ? 0.86 : 0.56 + k * 0.36 + rand() * 0.045),
        sin * spread * 0.79,
      );
      limb(start, mid, w * 0.51);
      limb(mid, end, w * 0.31);
      for (let j = 0; j < 5; j++) {
        let o = mid.clone().lerp(end, j / 5),
          side = (rand() - 0.5) * r * 0.56;
        let b = o
          .clone()
          .add(
            new V(
              cos * r * 0.12 - sin * side,
              (palm ? -0.04 : 0.035 + rand() * 0.07) * h,
              sin * r * 0.12 + cos * side,
            ),
          );
        limb(o, b, Math.max(0.012, w * 0.13));
        for (let m = 0; m < 4; m++) {
          let c = b
            .clone()
            .add(
              new V(
                (rand() - 0.5) * r * 0.35,
                (rand() - 0.3) * r * 0.38,
                (rand() - 0.5) * r * 0.35,
              ),
            );
          if (m === 0) limb(b, c, 0.018);
          foliage(
            b,
            c,
            r * (palm ? 0.21 : 0.62),
            r * (0.38 + rand() * 0.35),
            0.85 + rand() * 0.82 + k * 0.38,
          );
        }
      }
    }
  }
  let bark = new T.InstancedMesh(
    new T.CylinderGeometry(0.65, 1, 1, 8),
    new T.MeshStandardMaterial({ color: 0x765338, roughness: 0.94 }),
    wood.length,
  );
  let leaves = new T.InstancedMesh(
    new T.PlaneGeometry(),
    new T.MeshLambertMaterial({
      map: spray(),
      side: T.DoubleSide,
      alphaTest: 0.41,
      alphaToCoverage: true,
    }),
    leaf.length,
  );
  patch(bark.material, "trunk");
  patch(leaves.material, "spray");
  wood.forEach((m, i) => bark.setMatrixAt(i, m));
  leaf.forEach(([m, c], i) => {
    leaves.setMatrixAt(i, m);
    leaves.setColorAt(i, c);
  });
  leaves.receiveShadow = bark.receiveShadow = true;
  leaves.castShadow = bark.castShadow = true;
  group.add(bark, leaves);
  return group;
}
export function openAngle(t, d, s) {
  let score = Infinity,
    best = 0;
  const blocks = s.build
    ? s.bld.filter((b) => Math.hypot(b[3][0] - t.x, b[3][1] - t.z) < 110)
    : [];
  for (let i = 0; i < 16; i++) {
    let a = (i * Math.PI) / 8,
      sin = Math.sin(a),
      cos = Math.cos(a),
      cost = 0;
    for (let u of s.trees) {
      if (t === u) continue;
      let x = u.x - t.x,
        z = u.z - t.z,
        f = x * sin + z * cos;
      if (f > 0 && f < d + 2)
        cost += Math.max(0, 1.4 * u.r - Math.abs(x * cos - z * sin));
    }
    for (let f = 3; f < d + 2; f += 2.5)
      if (blocks.some((b) => contains(b[3], t.x + sin * f, t.z + cos * f)))
        cost += 150;
    if (cost < score) {
      score = cost;
      best = a;
    }
  }
  return best;
}
export function wall(b, s) {
  const p = b[3],
    y = clamp(b[1] * 0.48, 2.2, 18);
  let best,
    score = -Infinity;
  const nearby = s.bld.filter(
    (r) =>
      r[1] >= y &&
      (r[2] || s.guess) &&
      Math.hypot(r[3][0] - p[0], r[3][1] - p[1]) < 165,
  );
  const trees = s.trees.filter(
    (t) => t.h > y && Math.hypot(t.x - p[0], t.z - p[1]) < 120,
  );
  for (let i = 2; i < p.length; i += 2) {
    const dx = p[i] - p[i - 2],
      dz = p[i + 1] - p[i - 1],
      l = Math.hypot(dx, dz);
    if (!l) continue;
    const x = (p[i] + p[i - 2]) / 2,
      z = (p[i + 1] + p[i - 1]) / 2;
    let a = Math.atan2(dz, -dx);
    if (contains(p, x + 0.25 * Math.sin(a), z + 0.25 * Math.cos(a)))
      a += Math.PI;
    const u = Math.sin(a),
      v = Math.cos(a);
    let d = clamp(l * 0.83, 9, 19);
    for (let j = 1; j <= d + 1; j++) {
      if (
        nearby.some((r) => contains(r[3], x + j * u, z + j * v)) ||
        trees.some((t) => Math.hypot(t.x - x - j * u, t.z - z - j * v) < t.r)
      ) {
        d = j - 2;
        break;
      }
    }
    const merit = Math.min(24, l) + d * 2 - (d < 6 ? 80 : 0);
    if (merit > score) {
      score = merit;
      best = { x, z, a, d: Math.max(5, d), y };
    }
  }
  return best || { x: p[0], z: p[1], a: 0, d: 9, y };
}
