export const $ = (id) => document.getElementById(id);
export const dist = (p, q) => Math.hypot(p.x - q.x, p.z - q.z),
  clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const geo = (p) => [25.03 - p.z / 110800, 121.53 + p.x / 100900],
  local = (a, b) => ({ x: (b - 121.53) * 100900, z: (25.03 - a) * 110800 });
export const deg = Math.PI / 180;
export function solar(date, time, x = 0, z = 0) {
  const day =
    (Date.parse(date + "T00:00Z") -
      Date.parse(date.slice(0, 4) + "-01-01T00:00Z")) /
      86400000 +
    1;
  const B = (2 * Math.PI * (day - 81)) / 364,
    eq = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B);
  const h = ((time + eq + 4 * (1.53 + x / 100900) - 720) * deg) / 4,
    d = 23.44 * deg * Math.sin(((day - 81) * 2 * Math.PI) / 365),
    l = (25.03 - z / 110800) * deg;
  let y = Math.sin(l) * Math.sin(d) + Math.cos(l) * Math.cos(d) * Math.cos(h);
  return {
    x: -Math.cos(d) * Math.sin(h),
    z: Math.sin(l) * Math.cos(d) * Math.cos(h) - Math.cos(l) * Math.sin(d),
    y,
    alt: Math.asin(y) / deg,
  };
}
export function contains(poly, x, z) {
  let inside = false;
  for (let i = 0, j = poly.length - 2; i < poly.length; j = i, i += 2) {
    let a = poly[i],
      b = poly[i + 1],
      c = poly[j],
      d = poly[j + 1];
    if (b > z != d > z && x < ((c - a) * (z - b)) / (d - b) + a)
      inside = !inside;
  }
  return inside;
}
export function route(roads, from, to, shade, weight) {
  let nodes = new Map();
  function node(x, z) {
    const k = x + "," + z;
    if (!nodes.has(k)) nodes.set(k, { x, z, edges: [], cost: Infinity });
    return nodes.get(k);
  }
  for (let [, kind, walk, , p] of roads) {
    if (!walk) continue;
    let a = node(p[0], p[1]);
    for (let i = 2; i < p.length; i += 2) {
      let b = node(p[i], p[i + 1]),
        len = dist(a, b);
      if (len > 0) {
        a.edges.push([b, len, kind]);
        b.edges.push([a, len, kind]);
      }
      a = b;
    }
  }
  const closest = (p) => {
    let best = 60,
      r;
    for (let n of nodes.values()) {
      let d = dist(n, p);
      if (d < best) {
        best = d;
        r = n;
      }
    }
    return r;
  };
  let start = closest(from),
    end = closest(to);
  if (!start || !end || start === end) return;
  const heap = [];
  function push(e) {
    let j = heap.length;
    while (j > 0) {
      let parent = (j - 1) >> 1;
      if (heap[parent][0] <= e[0]) break;
      heap[j] = heap[parent];
      j = parent;
    }
    heap[j] = e;
  }
  function pop() {
    let e = heap[0],
      last = heap.pop();
    if (heap.length) {
      let i = 0;
      while (i * 2 + 1 < heap.length) {
        let j = 2 * i + 1;
        if (j + 1 < heap.length && heap[j + 1][0] < heap[j][0]) j++;
        if (heap[j][0] >= last[0]) break;
        heap[i] = heap[j];
        i = j;
      }
      heap[i] = last;
    }
    return e[1];
  }
  start.cost = 0;
  start.len = start.cover = 0;
  push([0, start]);
  while (heap.length) {
    let a = pop();
    if (a.done) continue;
    a.done = true;
    if (a === end) {
      let path = [];
      for (let v = a; v; v = v.prev) path.push([v.x, v.z]);
      return {
        path: path.reverse(),
        length: a.len,
        cover: a.cover / a.len,
        offset: [dist(start, from), dist(end, to)],
      };
    }
    for (let [b, len, k] of a.edges) {
      if (b.done) continue;
      let n = Math.ceil(len / 2),
        cover = 0;
      for (let j = 0; j < n; j++) {
        let t = (j + 0.5) / n;
        cover += shade(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t);
      }
      cover /= n;
      let cost = a.cost + len * (1 + weight * (1 - cover) + k * weight * 0.045);
      if (cost < b.cost) {
        b.cost = cost;
        b.len = a.len + len;
        b.cover = a.cover + len * cover;
        b.prev = a;
        push([cost + dist(b, end), b]);
      }
    }
  }
}
