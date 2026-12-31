import {contact,shadeTerrain} from "./sun314.js";
import { darkness } from "./lighting.js";
import { solar, route, clamp } from "./util.js";
export const size = 1050,
  N = 2100;
export function surface() {
  let b = document.createElement("canvas");
  b.width = b.height = N;
  return b.getContext("2d", { willReadFrequently: true });
}
export function coords(c, s) {
  c.setTransform(2, 0, 0, 2, N / 2 - s.cx * 2, N / 2 - s.cz * 2);
  c.clearRect(s.cx - size / 2, s.cz - size / 2, size, size);
}
function path(c, p, u = 0, v = 0) {
  c.beginPath();
  c.moveTo(p[0] + u, p[1] + v);
  for (let i = 2; i < p.length; i += 2) c.lineTo(p[i] + u, p[i + 1] + v);
}
export function base(c, s) {
  coords(c, s);
  c.fillStyle = "#536e64";
  c.fillRect(s.cx - 526, s.cz - 526, 1052, 1052);
  for (let [, water, , p] of s.land) {
    path(c, p);
    c.fillStyle = water ? "#33788c" : "#547c56";
    c.fill();
  }
  c.lineCap = "round";
  c.lineJoin = "round";
  for (let [, k, , , p] of s.roads) {
    path(c, p);
    c.strokeStyle = ["#9aab93", "#667775", "#84948e"][k];
    c.lineWidth = [2, 5, 12][k];
    c.stroke();
    if (k === 2) {
      c.setLineDash([3, 4]);
      c.lineWidth = 0.36;
      c.strokeStyle = "#dad7b9";
      c.stroke();
      c.setLineDash([]);
    }
  }
  let used = [];
  for (let [, , , name, p] of s.roads) {
    if (!name || name.length > 12) continue;
    let u = p[0],
      v = p[1],
      dx = p.at(-2) - u,
      dz = p.at(-1) - v;
    if (
      Math.hypot(dx, dz) < 55 ||
      used.some((a) => Math.hypot(a[0] - u, a[1] - v) < 90)
    )
      continue;
    used.push([u, v]);
    c.save();
    c.translate(u, v);
    c.rotate(Math.atan2(dz, dx) + (dx < 0 ? Math.PI : 0));
    c.font = "bold 6px sans-serif";
    c.fillStyle = "#fbf8e5";
    c.strokeStyle = "#405951";
    c.lineWidth = 1;
    c.strokeText(name, 0, 0);
    c.fillText(name, 0, 0);
    c.restore();
  }
}
export function mask(c, s, trees = s.trees) {
  coords(c, s);
  let sun = (s.sun = solar(s.date, s.time, s.cx, s.cz));
  if (sun.y <= 0) return;
  const dx = -sun.x / Math.max(sun.y, 0.12),
    dz = -sun.z / Math.max(sun.y, 0.12);
  shadeTerrain(c,s,sun);
  const baseY=s.ground?.base||s.relief?.height;
  c.fillStyle = "#000";
  for (let [, height, src, p] of s.bld) {
    if (!s.build || (!src && !s.guess)) continue;
    const drop=contact(baseY,p[0],p[1],height,dx,dz);
    let u = drop * dx, v=drop * dz;
    path(c, p, u, v);
    c.fill();
    for (let i = 2; i < p.length; i += 2) {
      let a = p[i - 2],
        b = p[i - 1],
        e = p[i],
        f = p[i + 1];
      c.beginPath();
      c.moveTo(a, b);
      c.lineTo(e, f);
      c.lineTo(e + u, f + v);
      c.lineTo(a + u, b + v);
      c.fill();
    }
  }
  for (let t of trees) {
    if (!t.valid) continue;
    const density = clamp(t.ph?.density ?? 0.88, 0, 1);
    const scale = t.shade ?? 1;
    c.globalAlpha = 0.32 + 0.65 * density;
    c.beginPath();
    const drop=contact(baseY,t.x,t.z,t.h*(t.cy??.68),dx,dz);
    c.ellipse(
      t.x + dx * drop, t.z + dz * drop,
      scale * Math.hypot(t.r, t.h * (t.ry ?? 0.34) * Math.hypot(dx, dz)),
      t.r * (t.shade ?? 1),
      Math.atan2(dz, dx),
      0,
      7,
    );
    c.fill();
  }
  c.globalAlpha = 1;
}
const buffers = new WeakMap();
export function sampler(c, s) {
  const pixels = buffers.get(c) || new Uint8Array(N * N);
  buffers.set(c, pixels);
  {
    const rgba = c.getImageData(0, 0, N, N).data;
    for (let i = 0; i < pixels.length; i++) pixels[i] = rgba[4 * i + 3];
  }
  let ox = s.cx,
    oz = s.cz;
  return (x, z) => {
    let a = Math.floor((x - ox) * 2 + N / 2),
      b = Math.floor((z - oz) * 2 + N / 2);
    return a < 0 || a >= N || b < 0 || b >= N ? 0 : pixels[b * N + a] / 255;
  };
}
export function coverage(sample, p, r = 75) {
  let a = 0,
    n = 0;
  for (let i = -r; i <= r; i++)
    for (let j = -r; j <= r; j++)
      if (i * i + j * j <= r * r) {
        a += sample(p.x + i, p.z + j);
        n++;
      }
  return ((100 * a) / n).toFixed(1);
}
export function paint(c, b, m, s) {
  coords(c, s);
  let x = s.cx - 525,
    z = s.cz - 525;
  c.drawImage(b.canvas, x, z, size, size);
  c.globalAlpha = 0.56 * (1 - 0.7 * s.cloud);
  c.drawImage(m.canvas, x, z, size, size);
  c.globalAlpha = 1;
  if (!s.gl && s.build)
    for (let [id, h, k, p] of s.bld) {
      if (!k && !s.guess) continue;
      path(c, p);
      c.fillStyle = k ? "#a7ada4" : "#79888b";
      c.fill();
    }
  if (s.mode === 4) {
    let bins = new Map();
    for (let t of s.trees) {
      let x = Math.floor(t.x / 40) * 40,
        z = Math.floor(t.z / 40) * 40,
        key = x + "," + z;
      let a = bins.get(key) || [x, z, 0];
      a[2]++;
      bins.set(key, a);
    }
    for (let [a, b, n] of bins.values()) {
      c.fillStyle = "hsla(" + clamp(48 + n * 3, 48, 165) + ",88%,56%,.56)";
      c.fillRect(a, b, 39, 39);
    }
  }
  if (s.holes)
    for (let t of s.pits) {
      c.strokeStyle = "#ffb35c";
      c.lineWidth = 0.6;
      c.strokeRect(t.x - 1, t.z - 1, 2, 2);
    }
  if (!s.gl)
    for (let t of s.trees) {
      c.fillStyle = t.color;
      c.beginPath();
      c.arc(t.x, t.z, t.r, 0, 7);
      c.fill();
    }
  if (!s.gl && s.sun.alt < 3) {
    const n = clamp((3 - s.sun.alt) / 9, 0, 1);
    c.fillStyle = "rgba(6,18,44," + 0.74 * n + ")";
    c.fillRect(x, z, size, size);
    if (s.lights) {
      c.globalCompositeOperation = "screen";
      c.globalAlpha = darkness(s);
      c.drawImage(s.pool, x, z, size, size);
      c.globalAlpha = 1;
      c.globalCompositeOperation = "source-over";
    }
  }
  if (s.pipes.length)
    for (let p of s.pipes) {
      path(c, p);
      c.strokeStyle = "#fc88c1";
      c.lineWidth = 1.4;
      c.stroke();
    }
  if (s.routes.length) {
    for (let i of [0, 1, 2].filter((i) => i !== s.ri).concat(s.ri)) {
      let r = s.routes[i];
      if (!r) continue;
      path(c, r.path.flat());
      c.lineWidth = i === s.ri ? 4 : 2;
      c.strokeStyle = ["#f5e4ca", "#64bfff", "#84ff99"][i];
      c.globalAlpha = i === s.ri ? 1 : 0.54;
      c.stroke();
      c.globalAlpha = 1;
    }
  }
  for (let p of [s.a, s.b, s.sel])
    if (p) {
      c.beginPath();
      c.arc(p.x, p.z, p === s.sel ? Math.max(4, p.r || 0) + 1 : 5, 0, 7);
      c.strokeStyle = p === s.a ? "#4affca" : p === s.b ? "#ff9782" : "#ffda78";
      c.lineWidth = 1.4;
      c.stroke();
    }
}
export function calculate(s) {
  if (s.sun.y <= 0) s.ri = 0;
  s.routes =
    s.a && s.b
      ? (s.sun.y > 0 ? [0, 1.4, 5] : [0])
          .map((w) => route(s.roads, s.a, s.b, s.sample, w))
          .filter(Boolean)
      : [];
}
