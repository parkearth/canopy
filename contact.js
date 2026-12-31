import {section,project} from "./layers313.js";
import { geometry } from "./habitat.js";
import { contains } from "./util.js";

// Local collision set, rebuilt only when travelling or replacing tiles.
export function contacts(s) {
  let props,wood,
    anchor,
    world,
    trees,
    lamps,
    segments = [],
    solids = [],
    circles = [];
  function refresh(x, z) {
    const g = geometry(s);
    if (
      props === s.props && wood === s.grove &&
      world === g &&
      trees === s.trees &&
      lamps === s.lamps &&
      Math.hypot(x - anchor.x, z - anchor.z) < 9
    )
      return;
    props=s.props;
    wood = s.grove;
    world = g;
    trees = s.trees;
    lamps = s.lamps;
    anchor = { x, z };
    segments = [];
    solids = [];
    circles = [];
    const range = 34;
    function poly(p, water) {
      const edges = [];
      for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
        const a = p[j],
          b = p[j + 1],
          u = p[i],
          v = p[i + 1];
        if (
          Math.min(a, u) > x + range ||
          Math.max(a, u) < x - range ||
          Math.min(b, v) > z + range ||
          Math.max(b, v) < z - range
        )
          continue;
        const dx = u - a,
          dz = v - b,
          sq = dx * dx + dz * dz;
        if (sq > 1e-9) edges.push({ a, b, dx, dz, inv: 1 / sq, water });
      }
      if (edges.length || contains(p, x, z)) {
        segments.push(...edges);
        solids.push({ p, water });
      }
    }
    if (s.build !== false)
      for (const b of g.boxes)
        if (
          b.x1 < x + range &&
          b.x2 > x - range &&
          b.z1 < z + range &&
          b.z2 > z - range
        )
          poly(b.path, false);
    // Ground clearance follows the same support spacing as the bridge mesh.
    if(s.relief?.net)for(const seg of s.relief.net.nearby(x,z,range)){
      if(seg.kind!=="b"||seg.walk)continue;
      const step=seg.len/seg.steps,at=project(seg,x,z);
      for(let i=3;i<seg.steps;i+=6){
        const t=i*step;if(Math.abs(t-at)>range)continue;
        const X=seg.x+t*seg.dx,Z=seg.z+t*seg.dz,y=s.ground.base(X,Z);
        if(section(seg,t,y)-y<=2)continue;
        const corners=[];
        for(const [u,v] of [[-.6,-.9],[-.6,.9],[.6,.9],[.6,-.9],[-.6,-.9]])
          corners.push(X+seg.dx*u-seg.dz*v,Z+seg.dz*u+seg.dx*v);
        poly(corners,false)
      }
    }
    for (const p of g.waters) poly(p, true);
    for (const t of trees)
      if (Math.hypot(t.x - x, t.z - z) < range) {
        const w =
          t.p?.form === "giant" ? 2.8 : t.p?.form === "bottle" ? 1.58 : 1;
        circles.push({
          x: t.x,
          z: t.z,
          r: Math.max(t.w, Math.min(t.w, 0.082 * t.h) * w, 0.008 * t.h) + 0.05,
        });
      }
    for(const o of props||[])if(Math.hypot(o.x-x,o.z-z)<range && o.name!=='戲沙坑' && o.name!=='健康步道')
      circles.push({x:o.x,z:o.z,r:o.rad<.5?.11:o.rad*.68});
    for (const t of wood || [])
      if (Math.hypot(t.x - x, t.z - z) < range)
        circles.push({ x: t.x, z: t.z, r: t.w + 0.04 });
    if (s.lights)
      for (const l of lamps || [])
        if (Math.hypot(l.x - x, l.z - z) < range)
          circles.push({ x: l.x, z: l.z, r: 0.15 });
  }
  function hit(x, z, r, water = true, wallOnly = false) {
    let best = 0,
      normal;
    function test(dx, dz, d) {
      const q = dx * dx + dz * dz;
      if (q >= d * d) return;
      const len = Math.sqrt(q) || 0.00001;
      if (d - len > best) {
        best = d - len;
        normal = { x: dx / len, z: dz / len, depth: best };
      }
    }
    if (!wallOnly) for (const c of circles) test(x - c.x, z - c.z, r + c.r);
    for (const e of segments) {
      if (!water && e.water) continue;
      const dx = x - e.a,
        dz = z - e.b,
        t = Math.max(0, Math.min(1, (dx * e.dx + dz * e.dz) * e.inv));
      test(dx - t * e.dx, dz - t * e.dz, r);
    }
    return normal;
  }
  function blocked(x, z, water = true, r = 0.34) {
    return (
      !!hit(x, z, r, water) ||
      solids.some((q) => (water || !q.water) && contains(q.p, x, z))
    );
  }
  function move(p, dx, dz, r) {
    // Sweep in short increments; project remaining movement onto wall tangents.
    const count = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.105));
    for (let i = 0; i < count; i++) {
      let x = p.x + dx / count,
        z = p.z + dz / count;
      for (let pass = 0; pass < 4; pass++) {
        const h = hit(x, z, r);
        if (!h) break;
        x += h.x * (h.depth + 0.001);
        z += h.z * (h.depth + 0.001);
      }
      if (hit(x, z, r - 0.002) || Math.hypot(x - p.x, z - p.z) > 0.19) break;
      if (
        s.player &&
        s.ground &&
        Math.abs(s.ground.floor(x, z) - s.ground.floor(p.x, p.z)) > 0.38
      )
        break;
      p.x = x;
      p.z = z;
    }
  }
  // A sphere swept along the boom keeps the near plane away from walls.
  function boom(x, z, sn, cs, limit) {
    for (let k = 0.16; k < limit + 0.15; k += 0.14)
      if (hit(x + k * sn, z + k * cs, 0.22, false, true))
        return Math.max(0.12, k - 0.17);
    return limit;
  }
  return { refresh, blocked, move, boom };
}
