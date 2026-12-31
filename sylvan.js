import * as T from "./vendor/three.module.min.js";

// Only read a small neighbourhood of the land-cover mask on mobile.
export async function woodlandMap(path) {
  const response = await fetch(path + "cover.bin");
  if (!response.ok) throw Error("cover");
  const buf = await response.arrayBuffer(),
    [w, h] = new Uint32Array(buf, 0, 2),
    rows = new Uint32Array(buf, 8, h),
    a = new Uint16Array(buf, 8 + 4 * h);
  return (X, Z, pixels) => {
    for (let j = 0; j < 250; j++) {
      const z = Z + j;
      if (z < 0 || z >= h) continue;
      let k = rows[z],
        end = rows[z + 1] ?? a.length;
      for (let i = 0; i < 250; i++) {
        const x = X + i;
        while (k + 1 < end && a[k + 1] >> 2 <= x) k++;
        const at = (j * 250 + i) * 4;
        if (pixels[at + 3] > 20) pixels[at] = 50;
        else pixels[at] = [0, 50, 255][a[k] & 3];
      }
    }
  };
}
function randomAt(x, z) {
  let n = Math.imul(x, 92837111) ^ Math.imul(z, 689287499) ^ 0x91ad;
  return () => {
    n = (n + 0x6d2b79f5) | 0;
    let h = Math.imul(n ^ (n >>> 15), 1 | n);
    h ^= h + Math.imul(h ^ (h >>> 7), 61 | h);
    return ((h ^ (h >>> 14)) >>> 0) / 4294967296;
  };
}
function foliage() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d"),
    r = randomAt(31, 12);
  function twig(x, y, a, len, depth) {
    const X = x + Math.cos(a) * len,
      Y = y + Math.sin(a) * len;
    g.lineWidth = depth * 1.17;
    g.strokeStyle = "#43301c";
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(X, Y);
    g.stroke();
    if (depth > 1)
      for (let i = -1; i <= 1; i++)
        twig(
          X,
          Y,
          a + i * 0.81 + r() * 0.54 - 0.27,
          len * (0.55 + r() * 0.29),
          depth - 1,
        );
    if (depth < 3)
      for (let i = 0; i < 28; i++) {
        const ang = r() * 6.28,
          d = Math.sqrt(r()) * 36,
          lum = Math.round(38 + r() * 45 + (256 - Y) * 0.055);
        g.fillStyle = "hsl(" + (55 + r() * 35) + ",29%," + lum + "%)";
        g.beginPath();
        g.ellipse(
          X + Math.sin(ang) * d,
          Y + Math.cos(ang) * d,
          4 + r() * 9,
          2 + r() * 4,
          ang,
          0,
          6.29,
        );
        g.fill();
      }
  }
  for (let i = 0; i < 7; i++) twig(256, 267, i * 0.898, 67, 4);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 2;
  return tex;
}
function fern() {
  const points = [],
    colors = [];
  for (let j = 0; j < 8; j++) {
    const t = j * 2.4,
      dx = Math.sin(t),
      dz = Math.cos(t),
      len = 0.63 + 0.35 * Math.sin(j * 63);
    function p(u, w = 0, y = 0) {
      return [
        dx * len * u - dz * w,
        1.7 * u * (1 - u * 0.84) + y + j * 0.028 * u,
        dz * len * u + dx * w,
      ];
    }
    for (let i = 0; i < 10; i++) {
      const f = i / 10,
        w = 0.098 * Math.sin(f * 3.14) + 0.012;
      for (const k of [-1, 1]) {
        points.push(
          ...p(f),
          ...p(f + 0.1),
          ...p(f + 0.13, k * w, 0.026),
          ...p(f),
          ...p(f + 0.13, k * w, 0.026),
          ...p(f + 0.035, k * w * 0.65),
        );
        for (let a = 0; a < 6; a++)
          colors.push(0.35 + f * 0.41, 0.42 + f * 0.55, 0.22 + f * 0.32);
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}
export function forest(s, scene, patch, mobile) {
  const group = new T.Group();
  scene.add(group);
  let anchor,
    mask,
    root,
    branch,
    spray,
    fernMesh,
    stones,
    far,
    origin,
    litter,
    brush;
  const o = new T.Object3D(),
    tint = new T.Color(),
    up = new T.Vector3(0, 1, 0),
    dir = new T.Vector3();
  const c = document.createElement("canvas");
  c.width = c.height = 250;
  const g = c.getContext("2d", { willReadFrequently: true });
  function init() {
    const texture = foliage();
    function batch(geo, n, kind, opts = {}, shadow = true) {
      const mat = new T.MeshLambertMaterial(opts);
      if (kind) patch(mat, kind);
      const mesh = new T.InstancedMesh(geo, mat, n);
      mesh.count = 0;
      mesh.frustumCulled = false;
      mesh.castShadow = shadow;
      mesh.receiveShadow = true;
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      group.add(mesh);
      return mesh;
    }
    root = batch(new T.CylinderGeometry(0.43, 1, 1, 8), 1400, "trunk");
    branch = batch(new T.CylinderGeometry(0.18, 1, 1, 6), 2300, "trunk");
    spray = batch(new T.PlaneGeometry(), 6900, "spray", {
      map: texture,
      alphaTest: 0.42,
      side: T.DoubleSide,
    });
    far = batch(new T.IcosahedronGeometry(1, 0), 4800, "leaf", {}, false);
    fernMesh = batch(
      fern(),
      mobile ? 355 : 580,
      "spray",
      { side: T.DoubleSide, vertexColors: true },
      false,
    );
    stones = batch(new T.DodecahedronGeometry(1, 0), 550, null, {}, false);
    litter = batch(new T.OctahedronGeometry(1, 0), 800, null, {}, false);
    brush = batch(
      new T.PlaneGeometry(),
      1100,
      "spray",
      { map: texture, alphaTest: 0.46, side: T.DoubleSide },
      false,
    );
  }
  function put(mesh, x, y, z, w, h, d, a, col, b = 0) {
    if (mesh.count >= mesh.instanceMatrix.count) return;
    o.position.set(x, y, z);
    o.scale.set(w, h, d);
    o.rotation.set(b, a, 0, "YXZ");
    o.updateMatrix();
    mesh.setMatrixAt(mesh.count, o.matrix);
    mesh.setColorAt(mesh.count++, col);
  }
  function rod(x, y, z, u, v, w, r) {
    if (branch.count >= branch.instanceMatrix.count) return;
    dir.set(u, v, w);
    o.position.set(x + u * 0.5, y + v * 0.5, z + w * 0.5);
    o.scale.set(r, dir.length(), r);
    o.quaternion.setFromUnitVectors(up, dir.normalize());
    o.updateMatrix();
    branch.setMatrixAt(branch.count, o.matrix);
    branch.setColorAt(branch.count++, tint.set(0x645039));
  }
  function buildMask(x, z) {
    const { x0, z0 } = s.relief;
    const X = Math.round((x - x0) / 2) - 125,
      Z = Math.round((z - z0) / 2) - 125;
    origin = [x0 + X * 2, z0 + Z * 2];
    g.resetTransform();
    g.clearRect(0, 0, 250, 250);

    g.setTransform(0.5, 0, 0, 0.5, -origin[0] / 2, -origin[1] / 2);
    g.fillStyle = g.strokeStyle = "#323232";
    g.lineCap = "round";
    function mark(p, width) {
      g.beginPath();
      g.moveTo(p[0], p[1]);
      for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
      if (!width) g.fill();
      g.lineWidth = width || 2;
      g.stroke();
    }
    for (const [, water, , p] of s.land) if (water) mark(p);
    for (const [, , , p] of s.bld) mark(p);
    for (const [, type, , , p] of s.roads) mark(p, [3.6, 7, 15][type]);
    for (let i = Math.floor(x / 64) - 4; i <= Math.floor(x / 64) + 4; i++)
      for (let j = Math.floor(z / 64) - 4; j <= Math.floor(z / 64) + 4; j++)
        for (const a of s.relief.cells.get(i + ":" + j) || [])
          mark([a.x, a.z, a.x + a.dx * a.len, a.z + a.dz * a.len], a.r * 2 + 2);
    for (const t of s.trees)
      if (Math.abs(t.x - x) < 250 && Math.abs(t.z - z) < 250)
        g.fillRect(t.x - 2, t.z - 2, 4, 4);
    mask = g.getImageData(0, 0, 250, 250).data;
    s.woods?.(X, Z, mask);
  }
  function cover(x, z) {
    if (!mask) return false;
    const u = Math.floor((x - origin[0]) / 2),
      v = Math.floor((z - origin[1]) / 2);
    if (u < 0 || v < 0 || u >= 250 || v >= 250) return false;
    const value = mask[4 * (v * 250 + u)];
    if (value > 180) return true;
    if (value > 15) return false;
    const y = s.ground.base(x, z);
    return (
      y > 155 ||
      (y > 57 &&
        Math.abs(s.ground.base(x + 7, z) - y) +
          Math.abs(s.ground.base(x, z + 7) - y) >
          1.45)
    );
  }
  s.woodAt = cover;
  return function refresh() {
    group.visible = !!s.player;
    if (!s.player) {
      anchor = null;
      s.grove = [];
      mask = null;
      return;
    }
    const { x, z } = s.player;
    if (
      anchor &&
      anchor.b === s.bld &&
      anchor.t === s.trees &&
      Math.hypot(x - anchor.x, z - anchor.z) < 8
    )
      return;
    anchor = { x, z, b: s.bld, t: s.trees };
    buildMask(x, z);
    for (const m of group.children) m.count = 0;
    const grove = (s.grove = []),
      radius = mobile ? 158 : 205,
      cell = 5.6;
    for (let i = Math.floor((x - radius) / cell); i <= (x + radius) / cell; i++)
      for (
        let j = Math.floor((z - radius) / cell);
        j <= (z + radius) / cell;
        j++
      ) {
        const rand = randomAt(i, j),
          X = (i + 0.1 + 0.8 * rand()) * cell,
          Z = (j + 0.1 + 0.8 * rand()) * cell,
          d = Math.hypot(X - x, Z - z);
        if (d > radius || !cover(X, Z) || (d > 98 && rand() < 0.42)) continue;
        if (!root) init();
        const Y = s.ground.base(X, Z),
          h = 6.4 + rand() * 10,
          w = 0.12 + 0.013 * h * rand(),
          r = 2.2 + rand() * 2.4,
          a = rand() * 6.28;
        const green = 0.21 + 0.1 * rand(),
          l = 0.2 + rand() * 0.17;
        if (d > 74) {
          put(
            far,
            X,
            Y + h * 0.71,
            Z,
            r * 1.2,
            h * 0.365,
            r,
            a,
            tint.setHSL(green, 0.4, l * 0.58),
          );
          continue;
        }
        grove.push({ x: X, z: Z, h, w, r });
        put(
          root,
          X,
          Y + h * 0.32 - 0.27,
          Z,
          w,
          h * 0.69 + 0.56,
          w,
          a,
          tint.setHSL(0.084, 0.24, 0.085 + rand() * 0.067),
        );
        const close = d < (mobile ? 31 : 48);
        for (let k = 0; k < (close ? 7 : 3); k++) {
          const t = a + k * 2.4,
            rad = k === 0 ? 0 : r * (0.38 + rand() * 0.38),
            u = Math.sin(t) * rad,
            v = h * (0.84 - 0.052 * k + rand() * 0.06),
            b = Math.cos(t) * rad;
          if (close && k > 0)
            rod(X, Y + h * 0.33, Z, u, v - h * 0.33, b, w * 0.55);
          const size = r * (1.37 + rand() * 0.68);
          tint.setHSL(green, 0.47, l * (1.15 - k * 0.066));
          for (let q = 0; q < (close ? 3 : 2); q++)
            put(
              spray,
              X + u,
              Y + v,
              Z + b,
              size,
              size * 0.89,
              1,
              t + q * 1.58,
              tint,
              q === 2 ? 1.28 : (rand() - 0.5) * 1.2,
            );
        }
        if (close)
          for (let k = 0; k < 4; k++)
            rod(
              X,
              Y + h * 0.13,
              Z,
              Math.sin(a + 1.57 * k) * w * 4,
              -h * 0.13 - 0.35,
              Math.cos(a + 1.57 * k) * w * 4,
              w * 0.54,
            );
      }
    if (root) {
      for (let i = Math.floor(x) - 20; i <= x + 20; i++)
        for (let j = Math.floor(z) - 20; j <= z + 20; j++) {
          const r = randomAt(i + 712, j),
            X = i + r(),
            Z = j + r(),
            d = Math.hypot(X - x, Z - z);
          if (d > 20 || !cover(X, Z)) continue;
          const y = s.ground.base(X, Z),
            size = 0.45 + r() * 0.97;
          if (r() < 0.16)
            put(
              fernMesh,
              X,
              y - 0.05,
              Z,
              size,
              size,
              size,
              r() * 6.28,
              tint.setHSL(0.2 + r() * 0.11, 0.6, 0.19 + r() * 0.17),
            );
          else if (r() < 0.26)
            put(
              stones,
              X,
              y - 0.085,
              Z,
              size * 0.48,
              size * 0.29,
              size * 0.33,
              r() * 6.28,
              tint.setHSL(0.14, 0.18, 0.1 + r() * 0.09),
              r() * 0.6,
            );
        }
      // Understory hugs real trail margins, independent of the coarse forest exclusion buffer.
      if (grove.length > 8) {
        const visited = new Set();
        for (let i = Math.floor(x / 64) - 1; i <= Math.floor(x / 64) + 1; i++)
          for (let j = Math.floor(z / 64) - 1; j <= Math.floor(z / 64) + 1; j++)
            for (const seg of s.relief.cells.get(i + ":" + j) || []) {
              if (visited.has(seg) || seg.r > 2.2) continue;
              visited.add(seg);
              for (let t = 0; t < seg.len; t += 0.53) {
                const cx = seg.x + t * seg.dx,
                  cz = seg.z + t * seg.dz;
                if (Math.hypot(cx - x, cz - z) > 29) continue;
                const rand = randomAt(Math.round(cx * 43), Math.round(cz * 43));
                for (const side of [-1, 1]) {
                  const offset = side * (seg.r + 0.22 + rand() * 0.62);
                  const X = cx + seg.dz * offset,
                    Z = cz - seg.dx * offset,
                    y = s.ground.base(X, Z);
                  const sz = 0.35 + rand() * 0.54,
                    ang = rand() * 6.28;
                  put(
                    stones,
                    X,
                    y - 0.053,
                    Z,
                    sz * 0.48,
                    sz * 0.28,
                    sz * 0.47,
                    ang,
                    tint.setHSL(0.17, 0.24, 0.055 + 0.105 * rand()),
                    rand() * 0.41,
                  );
                  if (rand() > 0.22)
                    put(
                      fernMesh,
                      X,
                      y - 0.01,
                      Z,
                      sz,
                      sz,
                      sz,
                      ang,
                      tint.setHSL(
                        0.2 + rand() * 0.09,
                        0.63,
                        0.24 + rand() * 0.21,
                      ),
                    );
                  for (let q = 0; q < 3; q++) {
                    const R = side * (seg.r + 0.42 + rand() * 2.7),
                      u = cx + seg.dz * R,
                      v = cz - seg.dx * R,
                      h = s.ground.base(u, v),
                      w = 0.68 + rand() * 1.52;
                    for (let l = 0; l < 2; l++)
                      put(
                        brush,
                        u,
                        h + w * 0.19,
                        v,
                        w,
                        w * 0.81,
                        1,
                        ang + l * 1.57,
                        tint.setHSL(
                          0.19 + rand() * 0.1,
                          0.6,
                          0.29 + rand() * 0.28,
                        ),
                        0.2 + rand() * 0.58,
                      );
                  }
                  if (Math.hypot(cx - x, cz - z) < 11)
                    for (let q = 0; q < 6; q++) {
                      const R =
                          side * (0.26 + 0.74 * Math.sqrt(rand())) * seg.r,
                        f = rand() * 0.52;
                      const u = cx + seg.dz * R + seg.dx * f,
                        v = cz - seg.dx * R + seg.dz * f;
                      put(
                        litter,
                        u,
                        s.ground.surfaceFloor(u, v) + 0.009,
                        v,
                        0.028 + rand() * 0.065,
                        0.006,
                        0.02 + rand() * 0.023,
                        rand() * 6.28,
                        tint.setHSL(
                          0.05 + rand() * 0.085,
                          0.58,
                          0.09 + rand() * 0.33,
                        ),
                        rand() * 0.24,
                      );
                    }
                }
              }
            }
      }
      for (const m of group.children) {
        m.visible = m.count > 0;
        for (const attr of [m.instanceMatrix, m.instanceColor])
          if (attr && m.visible) {
            attr.clearUpdateRanges();
            attr.addUpdateRange(0, m.count * attr.itemSize);
            attr.needsUpdate = true;
          }
      }
    }
  };
}
// One bit per 8-m cell for the flat city view. Keep these separate from inventory trees.
export async function readCanopy(path) {
  const response = await fetch(path + "canopy.bin");
  if (!response.ok) return null;
  const b = await response.arrayBuffer();
  const [x, z] = new Float32Array(b, 0, 2),
    [w, h] = new Uint32Array(b, 8, 2);
  return { x, z, w, h, bits: new Uint8Array(b, 16) };
}
export function canopyView(s, patch) {
  if (!s.canopy || s.player) return null;
  const { x, z, w, h, bits } = s.canopy,
    spots = [];
  const cx = Math.round((s.cx - x) / 8),
    cz = Math.round((s.cz - z) / 8);
  const occupied = new Set();
  const key = (X, Z) =>
    Math.floor((X - x) / 8) * 65536 + Math.floor((Z - z) / 8);
  for (const t of s.trees) occupied.add(key(t.x, t.z));
  for (let j = Math.max(0, cz - 65); j < Math.min(h, cz + 65); j++)
    for (let i = Math.max(0, cx - 65); i < Math.min(w, cx + 65); i++) {
      const k = i + w * j;
      if (!(bits[k >> 3] & (128 >> (k & 7))) || occupied.has(i * 65536 + j))
        continue;
      const rand = randomAt(i, j),
        X = x + (i + 0.5) * 8,
        Z = z + (j + 0.5) * 8;
      if (Math.hypot(X - s.cx, Z - s.cz) > 225 && rand() > 0.63) continue;
      const n = Math.hypot(X - s.cx, Z - s.cz) < 135 ? 2 : 1;
      for (let l = 0; l < n; l++)
        spots.push([
          X + 5 * (rand() - 0.5),
          Z + 5 * (rand() - 0.5),
          2.45 + rand() * 2.65,
          4 + rand() * 6,
          rand(),
        ]);
    }
  if (!spots.length) return null;
  const geo = new T.IcosahedronGeometry(1, 1),
    P = geo.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const a = P.getX(i),
      b = P.getY(i),
      c = P.getZ(i),
      f = 0.95 + 0.105 * Math.sin(8 * a + 3 * c) * Math.sin(9 * b - 4 * c);
    P.setXYZ(i, a * f, b * f, c * f);
  }
  geo.computeVertexNormals();
  const m = new T.InstancedMesh(geo, new T.MeshLambertMaterial(), spots.length);
  const o = new T.Object3D(),
    tint = new T.Color();
  patch(m.material, "leaf");
  m.receiveShadow = m.castShadow = true;
  spots.forEach(([u, v, r, a, b], i) => {
    o.position.set(u, s.ground.base(u,v)+a * 0.54, v);
    o.rotation.set(0.19, b * 6.28, 0.21);
    o.scale.set(r, a * 0.62, r * 1.07);
    o.updateMatrix();
    m.setMatrixAt(i, o.matrix);
    m.setColorAt(
      i,
      tint.setHSL(0.21 + b * 0.087, 0.43, 0.07 + (0.117 * (r - 2.7)) / 2.8),
    );
  });
  return m;
}
