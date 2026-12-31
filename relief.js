import {ribbon} from "./path314.js";
import {layers,structures} from "./layers313.js";
import * as T from "./vendor/three.module.min.js";
import { clamp } from "./util.js";
export async function loadRelief(path,legacy="") {
  const read = async (file) => {
    const r = await fetch(path + file);
    if (!r.ok) throw Error(file);
    return r;
  };
  const [[x0, z0, w, h, ways], buf, rows, bits] = await Promise.all([
    read("grade.json").then((r) => r.json()),
    read(legacy || "dtm313.bin").then((r) => r.arrayBuffer()),
    legacy ? [] : read("net313.json").then(r=>r.json()),
    legacy ? null : read("valid313.bin").then(r=>r.arrayBuffer()),
  ]);
  const H = legacy ? new Int16Array(buf) : new Uint16Array(buf);
  const flags=new Uint8Array(bits);
  function official(x,z){
    const i=Math.floor((x-x0)/20),j=Math.floor((z-z0)/20);
    if(i<0||j<0||i>=w-1||j>=h-1)return false;
    const test=k=>flags[k>>3]&(1<<(k&7)),k=j*w+i;
    return !!(test(k)&&test(k+1)&&test(k+w)&&test(k+w+1))
  }
  if (H.length !== w * h) throw Error("terrain");
  const at = (x,z) => {
    const h0=H[clamp(z,0,h-1)*w+clamp(x,0,w-1)];
    return legacy ? h0*.1 : (h0-6000)/40;
  };
  // Monotone Hermite slopes avoid extra peaks and pits between DEM samples.
  const tangent = (l, r) => (l * r <= 0 ? 0 : (2 * l * r) / (l + r));
  function cubic(p, a, b, q, t) {
    const m = tangent(a - p, b - a),
      n = tangent(b - a, q - b);
    return (
      a + t * (m + t * (3 * (b - a) - 2 * m - n + t * (2 * (a - b) + m + n)))
    );
  }
  function height(x, z) {
    const u = (x - x0) / 20,
      v = (z - z0) / 20,
      i = Math.floor(u),
      j = Math.floor(v),
      a = u - i,
      b = v - j;
    const row = (k) =>
      cubic(at(i - 1, k), at(i, k), at(i + 1, k), at(i + 2, k), a);
    return cubic(row(j - 1), row(j), row(j + 1), row(j + 2), b);
  }
  const net=layers(rows,height);
  const cells = new Map();
  for (const [id, stairs, count, width, incline, pts] of ways) {
    if(net.masked.has(id))continue;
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
  return { height:net.terrain, cells, x0, z0,net,official };
}
export function terrain(s, plane, scene) {
  const flat = plane.geometry, overlay=structures(scene);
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
    if (!s.relief) return 0;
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
    const use=!!s.relief;
    if(!s.player){overlay.show(false);last=null;patch=[];near=[];buckets.clear();anchor=null;}
    if (use && !mesh) mesh = new T.PlaneGeometry(1050, 1050, 210, 210);
    plane.geometry = use ? mesh : flat;
    paths.visible = !!s.player;
    if (!use) {
      overlay.show(false);
      buckets.clear();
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
  const buckets = new Map(),
    none = [];
  const key = (x, z) => Math.floor(x) * 65536 + Math.floor(z);
  function update(x, z) {
    rebuild();
    if (!last || Math.hypot(last.x - x, last.z - z) > 27) {
      last = { x, z };
      anchor = null;
      patch = [];
      const found = new Set(),
        uvs = [],
        points = [],
        colors = [];
      for (let i = Math.floor(x / 64) - 2; i <= Math.floor(x / 64) + 2; i++)
        for (let j = Math.floor(z / 64) - 2; j <= Math.floor(z / 64) + 2; j++)
          for (const item of s.relief.cells.get(i + ":" + j) || [])
            found.add(item);
      const quad = (a, b, c, d, t) => {
        uvs.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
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
          const t = stairs
            ? 0.28 + 0.093 * (0.5 + 0.5 * Math.sin(i * 239.56 + X))
            : 0.26;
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
              0.43,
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
      overlay.build(s.relief.net,x,z,base,patch,s.track?.row.ids);
      const g = new T.BufferGeometry();
      g.setAttribute("uv", new T.Float32BufferAttribute(uvs, 2));
      g.setAttribute("position", new T.Float32BufferAttribute(points, 3));
      g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
      g.computeVertexNormals();
      paths.geometry.dispose();
      paths.geometry = g;
    }
    if (!anchor || Math.hypot(anchor.x - x, anchor.z - z) > 5) {
      anchor = { x, z };
      near = patch.filter((p) => Math.hypot(p.x - x, p.z - z) < 16);
      buckets.clear();
      for (const p of near) {
        const cx = p.x + 0.5 * p.L * p.dx,
          cz = p.z + 0.5 * p.L * p.dz;
        const rx = Math.abs(p.dx) * p.L * 0.5 + Math.abs(p.dz) * p.r + 0.001,
          rz = Math.abs(p.dz) * p.L * 0.5 + Math.abs(p.dx) * p.r + 0.001;
        for (let u = Math.floor(cx - rx); u <= cx + rx; u++)
          for (let v = Math.floor(cz - rz); v <= cz + rz; v++) {
            const k = key(u, v);
            if (!buckets.has(k)) buckets.set(k, []);
            buckets.get(k).push(p);
          }
      }
      detailed = near.some((p) => Math.hypot(p.x - x, p.z - z) < 10);
    }
  }
  function surfaceFloor(x, z) {
    let y = base(x, z);
    for (const p of buckets.get(key(x, z)) || none) {
      const u = x - p.x,
        v = z - p.z,
        t = u * p.dx + v * p.dz;
      if (t >= -1e-6 && t <= p.L + 1e-6 && Math.abs(u * p.dz - v * p.dx) <= p.r)
        y = Math.max(y, p.a + ((p.b - p.a) * t) / p.L);
    }
    return y;
  }
  function floor(x,z){return s.track?s.track.floor(x,z):surfaceFloor(x,z)}
  let deck;
  function activate(tr){
    if(deck){deck.removeFromParent();deck.geometry.dispose();deck.material.dispose();deck=null}
    scene.userData.inside=null;
    s.track=tr;last=null;anchor=null;
    if(!tr)return;
    deck=ribbon(tr);
    if(tr.row.k==='u'){
      const hall=new T.Scene();hall.background=new T.Color(0xabcacf);
      hall.fog=new T.FogExp2(0x9cbbc1,.023);hall.add(deck);scene.userData.inside=hall;
    }else scene.add(deck);
  }
  return {
    surfaceFloor,activate,
    base, toggle:overlay.toggle,
    nearest(x, z) {
      if(s.track)return s.track.nearest(x,z);
      let best = Infinity,
        step = null;
      for (const p of near) {
        const dx = x - p.x,
          dz = z - p.z,
          t = dx * p.dx + dz * p.dz;
        const d = Math.hypot(
          Math.max(0, -t, t - p.L),
          Math.max(0, Math.abs(dx * p.dz - dz * p.dx) - p.r),
        );
        if (d < best) {
          best = d;
          step = p;
        }
      }
      return best < 0.18 ? step : null;
    },
    rebuild,
    update,
    floor,
    paths,
    get detailed() {
      return detailed;
    },
  };
}
