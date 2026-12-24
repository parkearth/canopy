import * as T from "./vendor/three.module.min.js";
import { contains } from "./util.js";
import { profiles } from "./rhythm.js";
export const aerial = (p) =>
  ["perch", "night", "soar", "forage"].includes(p.mode);
const cache = new WeakMap();
export function geometry(s) {
  const prev = cache.get(s);
  if (prev && prev.b === s.bld && prev.l === s.land && prev.r === s.roads)
    return prev;
  const boxes = [];
  for (const [, h, , path] of s.bld) {
    let x1 = Infinity,
      z1 = Infinity,
      x2 = -Infinity,
      z2 = -Infinity;
    for (let j = 0; j < path.length; j += 2) {
      x1 = Math.min(x1, path[j]);
      x2 = Math.max(x2, path[j]);
      z1 = Math.min(z1, path[j + 1]);
      z2 = Math.max(z2, path[j + 1]);
    }
    boxes.push({ x1, x2, z1, z2, path, h });
  }
  const g = {
    b: s.bld,
    l: s.land,
    r: s.roads,
    boxes,
    waters: s.land.filter((l) => l[1]).map((l) => l[3]),
  };
  cache.set(s, g);
  return g;
}
export function habitat(a, s, p) {
  const pref = profiles[a.rows[a.index][0]].habitat,
    { boxes, waters } = geometry(s);
  const nearby = boxes.filter(
    (b) =>
      b.x1 < a.x + 65 && b.x2 > a.x - 65 && b.z1 < a.z + 65 && b.z2 > a.z - 65,
  );
  const trees = s.trees
    .filter(
      (t) => Math.abs(t.x - a.x) < 50 && Math.abs(t.z - a.z) < 50 && t.h > 1,
    )
    .sort(
      (t, u) =>
        (t.x - a.x) ** 2 +
        (t.z - a.z) ** 2 -
        ((u.x - a.x) ** 2 + (u.z - a.z) ** 2),
    );
  const collision = (b, x, z) =>
    x >= b.x1 && x <= b.x2 && z >= b.z1 && z <= b.z2 && contains(b.path, x, z);
  const wet = (x, z) => waters.some((poly) => contains(poly, x, z));
  const trunks = trees.filter(
    (t) => t.h > 2.5 && !nearby.some((b) => collision(b, t.x, t.z)),
  );
  const roads = [];
  for (const [, kind, , , line] of s.roads)
    if (kind > 0)
      for (let j = 2; j < line.length; j += 2) {
        const x = line[j - 2],
          z = line[j - 1],
          dx = line[j] - x,
          dz = line[j + 1] - z;
        if (
          Math.abs(a.x - x) < 45 + Math.abs(dx) &&
          Math.abs(a.z - z) < 45 + Math.abs(dz)
        )
          roads.push({
            x,
            z,
            dx,
            dz,
            w: kind === 2 ? 6 : 2.5,
            div: 1 / (dx * dx + dz * dz || 1),
          });
      }
  const safe = (x, z) =>
    !nearby.some((b) => collision(b, x, z)) &&
    !trees.some((t) => (t.x - x) ** 2 + (t.z - z) ** 2 < 0.5) &&
    !roads.some((r) => {
      const k = Math.min(
        1,
        Math.max(0, ((x - r.x) * r.dx + (z - r.z) * r.dz) * r.div),
      );
      return (r.x + k * r.dx - x) ** 2 + (r.z + k * r.dz - z) ** 2 < r.w * r.w;
    });
  const wantsWater = pref === "water",
    bank = pref === "bank",
    shade = pref === "shade" || pref === "trunk";
  let floor,
    trunk,
    score = Infinity;
  function offer(x, z, t) {
    const d = Math.hypot(a.x - x, a.z - z);
    if (
      d > 40 ||
      !safe(x, z) ||
      nearby.some(
        (b) =>
          collision(b, x - 0.92, z) ||
          collision(b, x + 0.92, z) ||
          collision(b, x, z - 0.92) ||
          collision(b, x, z + 0.92),
      )
    )
      return;
    const w = wet(x, z);
    let value = d + (w !== wantsWater ? 55 : 0);
    if (
      bank &&
      ![
        [3, 0],
        [-3, 0],
        [0, 3],
        [0, -3],
      ].some(([u, v]) => wet(x + u, z + v))
    )
      value += 34;
    if (shade && !t) value += 32;
    if (value < score) {
      score = value;
      floor = { x, z, y: 0.026 };
      trunk = t;
    }
  }
  if (shade)
    for (const t of trunks.slice(0, 8))
      for (let j = 0; j < 5; j++)
        offer(
          t.x + 1.45 * Math.cos(j * 1.257),
          t.z + 1.45 * Math.sin(j * 1.257),
          t,
        );
  for (let j = 0; j < 110; j++) {
    const d = j * 0.35;
    if (d > score) break;
    offer(a.x + d * Math.sin(j * 2.4), a.z + d * Math.cos(j * 2.4));
  }
  const valid = !!floor;
  floor ??= { x: a.x, z: a.z, y: 0 };
  const water = wet(floor.x, floor.z),
    swim = water && wantsWater;
  const radius = swim
    ? 3.5
    : p.mode === "crawl"
      ? 0.78
      : p.mode === "slither"
        ? 1.35
        : 2.25;
  let path = null;
  for (const scale of [1, 0.65, 0.35, 0.18]) {
    const points = [];
    for (let i = 0; i < 12; i++) {
      const angle = (i * Math.PI) / 6;
      points.push(
        new T.Vector3(
          floor.x + radius * scale * Math.cos(angle),
          0.026,
          floor.z + radius * scale * 0.67 * Math.sin(angle),
        ),
      );
    }
    const curve = new T.CatmullRomCurve3(points, true);
    if (
      valid &&
      curve
        .getPoints(40)
        .every((q) => safe(q.x, q.z) && wet(q.x, q.z) === water)
    ) {
      path = curve;
      break;
    }
  }
  const perches = [];
  for (const t of trunks) {
    if (
      perches.length &&
      Math.hypot(t.x - perches[0].x, t.z - perches[0].z) < 6
    )
      continue;
    const r = t.r || 1;
    perches.push({
      x: t.x + r * 0.29,
      z: t.z,
      y: t.h * ((t.cy ?? 0.68) + (t.ry ?? 0.34) * (t.shade ?? 1) * 0.94) + 0.05,
    });
    if (perches.length === 2) break;
  }
  let from = perches[0] || floor,
    to = perches[1] || floor;
  if (p.mode === "forage" || p.id === 33) to = floor;
  if (p.mode === "soar" && !perches.length) {
    from = floor;
    to = floor;
  }
  const radiusAir = p.mode === "soar" ? 9 : p.id === 33 ? 5 : 2.4;
  let lift = p.mode === "soar" ? 13 : p.id === 33 ? 2.6 : 4;
  // Sample both travel directions, lifting the arc over intercepted roofs.
  if (aerial(p))
    for (const sign of [1, -1])
      for (let i = 1; i < 120; i++) {
        const f = i / 120,
          u = f * f * (3 - 2 * f),
          arc = Math.sin(Math.PI * f),
          start = sign > 0 ? from : to,
          end = sign > 0 ? to : from;
        const x =
            start.x +
            (end.x - start.x) * u +
            Math.sin(f * 2 * Math.PI) * radiusAir,
          z = start.z + (end.z - start.z) * u + sign * arc * radiusAir;
        for (const b of nearby)
          if (collision(b, x, z))
            lift = Math.max(
              lift,
              (b.h + 3 - start.y - (end.y - start.y) * u) / arc,
            );
      }
  const setting = swim
    ? "水面"
    : aerial(p) && perches.length
      ? "樹冠"
      : trunk
        ? "樹旁"
        : bank && score < 34
          ? "岸邊"
          : valid
            ? "地面"
            : "位置標示";
  return {
    from,
    to,
    floor,
    swim,
    path,
    trunk,
    lift,
    radiusAir,
    valid,
    setting,
  };
}
