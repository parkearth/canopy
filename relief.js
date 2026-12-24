import * as T from "./vendor/three.module.min.js";
import { clamp } from "./util.js";
export async function loadRelief(path) {
  const read = async (file) => {
    const r = await fetch(path + file);
    if (!r.ok) throw Error(file);
    return r;
  };
  const [[x0, z0, w, h, ways], buf] = await Promise.all([
    read("grade.json").then((r) => r.json()),
    read("terrain.bin").then((r) => r.arrayBuffer()),
  ]);
  const H = new Int16Array(buf);
  if (H.length !== w * h) throw Error("terrain");
  const at = (x, z) => H[clamp(z, 0, h - 1) * w + clamp(x, 0, w - 1)] * 0.1;
  function height(x, z) {
    const u = (x - x0) / 20,
      v = (z - z0) / 20,
      i = Math.floor(u),
      j = Math.floor(v),
      a = u - i,
      b = v - j;
    return (
      (1 - b) * ((1 - a) * at(i, j) + a * at(i + 1, j)) +
      b * ((1 - a) * at(i, j + 1) + a * at(i + 1, j + 1))
    );
  }
  const cells = new Map();
  for (const [id, stairs, count, width, incline, pts] of ways) {
    let total = 0;
    for (let i = 1; i < pts.length; i++)
      total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    for (let i = 1; i < pts.length; i++) {
      const [x, z] = pts[i - 1],
        [X, Z] = pts[i],
        len = Math.hypot(X - x, Z - z);
      if (len < 0.15) continue;
      const seg = {
        id,
        stairs,
        count: count ? Math.round((count * len) / total) : 0,
        r: width / 2,
        x,
        z,
        len,
        dx: (X - x) / len,
        dz: (Z - z) / len,
        incline,
      };
      for (
        let a = Math.floor(Math.min(x, X) / 64);
        a <= Math.floor(Math.max(x, X) / 64);
        a++
      )
        for (
          let b = Math.floor(Math.min(z, Z) / 64);
          b <= Math.floor(Math.max(z, Z) / 64);
          b++
        ) {
          const key = a + ":" + b;
          if (!cells.has(key)) cells.set(key, []);
          cells.get(key).push(seg);
        }
    }
  }
  return { height, cells };
}
export function terrain(s, plane, scene) {
  const flat = plane.geometry;
  let mesh;
  const pathMat = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  });
  const paths = new T.Mesh(new T.BufferGeometry(), pathMat);
  paths.receiveShadow = true;
  paths.visible = false;
  scene.add(paths);
  let ox,
    oz,
    last,
    patch = [],
    near = [],
    anchor,
    detailed = false;
  function base(x, z) {
    if (!s.player || !s.relief) return 0;
    if (ox !== s.cx || oz !== s.cz) return s.relief.height(x, z);
    const u = (x - ox) / 5 + 105,
      v = (z - oz) / 5 + 105,
      i = Math.floor(u),
      j = Math.floor(v),
      a = u - i,
      b = v - j;
    if (i < 0 || i >= 210 || j < 0 || j >= 210) return s.relief.height(x, z);
    const q = mesh.attributes.position,
      k = j * 211 + i;
    return a + b <= 1
      ? q.getZ(k) * (1 - a - b) + a * q.getZ(k + 1) + b * q.getZ(k + 211)
      : (a + b - 1) * q.getZ(k + 212) +
          (1 - a) * q.getZ(k + 211) +
          (1 - b) * q.getZ(k + 1);
  }
  function rebuild() {
    const use = !!s.player;
    if (use && !mesh) mesh = new T.PlaneGeometry(1050, 1050, 210, 210);
    plane.geometry = use ? mesh : flat;
    paths.visible = use;
    if (!use) {
      near = [];
      patch = [];
      last = anchor = null;
      ox = oz = undefined;
      return;
    }
    if (ox === s.cx && oz === s.cz) return;
    ox = s.cx;
    oz = s.cz;
    last = anchor = null;
    const pos = mesh.attributes.position;
    for (let i = 0; i < pos.count; i++)
      pos.setZ(i, s.relief.height(ox + pos.getX(i), oz - pos.getY(i)));
    pos.needsUpdate = true;
    mesh.computeVertexNormals();
    mesh.computeBoundingSphere();
  }
  function update(x, z) {
    rebuild();
    if (!last || Math.hypot(last.x - x, last.z - z) > 27) {
      last = { x, z };
      anchor = null;
      patch = [];
      const found = new Set(),
        points = [],
        colors = [];
      for (let i = Math.floor(x / 64) - 2; i <= Math.floor(x / 64) + 2; i++)
        for (let j = Math.floor(z / 64) - 2; j <= Math.floor(z / 64) + 2; j++)
          for (const item of s.relief.cells.get(i + ":" + j) || [])
            found.add(item);
      const quad = (a, b, c, d, t) => {
        points.push(...a, ...b, ...c, ...a, ...c, ...d);
        for (let n = 0; n < 6; n++) colors.push(t, t * 0.98, t * 0.91);
      };
      for (const seg of found) {
        const { x: X, z: Z, len, dx, dz, stairs, count, r } = seg;
        if (Math.hypot(x - X, z - Z) > len + 108) continue;
        const steps = stairs
          ? clamp(count || Math.round(len / 0.37), 1, Math.ceil(len / 0.21))
          : Math.ceil(len / 1.1);
        const L = len / steps;
        const yAt = (t) => base(X + dx * t, Z + dz * t);
        for (let i = 0; i < steps; i++) {
          const l = i * L,
            u = l + L,
            m = (u + l) * 0.5;
          if (Math.hypot(X + m * dx - x, Z + m * dz - z) > 100) continue;
          const left = (t, y) => [X + dx * t - dz * r, y, Z + dz * t + dx * r],
            right = (t, y) => [X + dx * t + dz * r, y, Z + dz * t - dx * r];
          const edge = (t) =>
            Math.max(
              yAt(t),
              base(X + dx * t - dz * r, Z + dz * t + dx * r),
              base(X + dx * t + dz * r, Z + dz * t - dx * r),
            );
          let a = edge(l) + 0.032,
            b = edge(u) + 0.032;
          if (stairs) a = b = Math.max(a, b) + 0.022;
          const t = stairs ? 0.43 + (i % 2) * 0.045 : 0.32;
          quad(left(l, a), right(l, a), right(u, b), left(u, b), t);
          const low = Math.min(yAt(l), yAt(u), a, b) - 1.7;
          for (const side of [left, right])
            quad(side(l, a), side(u, b), side(u, low), side(l, low), 0.18);
          if (stairs) {
            quad(left(l, a), right(l, a), right(l, low), left(l, low), 0.21);
            quad(left(u, b), right(u, b), right(u, low), left(u, low), 0.21);
            quad(
              left(l, a + 0.003),
              right(l, a + 0.003),
              right(l + 0.028, a + 0.003),
              left(l + 0.028, a + 0.003),
              0.67,
            );
          }
          patch.push({
            x: X + dx * l,
            z: Z + dz * l,
            dx,
            dz,
            r,
            L,
            a,
            b,
            stairs,
          });
        }
      }
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(points, 3));
      g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
      g.computeVertexNormals();
      paths.geometry.dispose();
      paths.geometry = g;
    }
    if (!anchor || Math.hypot(anchor.x - x, anchor.z - z) > 5) {
      anchor = { x, z };
      near = patch.filter((p) => Math.hypot(p.x - x, p.z - z) < 16);
      detailed = near.some((p) => Math.hypot(p.x - x, p.z - z) < 10);
    }
  }
  function floor(x, z) {
    let y = base(x, z);
    for (const p of near) {
      const u = x - p.x,
        v = z - p.z,
        t = u * p.dx + v * p.dz;
      if (t >= -1e-6 && t <= p.L + 1e-6 && Math.abs(u * p.dz - v * p.dx) <= p.r)
        y = Math.max(y, p.a + ((p.b - p.a) * t) / p.L);
    }
    return y;
  }
  return {
    base,
    rebuild,
    update,
    floor,
    paths,
    get detailed() {
      return detailed;
    },
  };
}
