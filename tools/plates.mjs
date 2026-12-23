// Derive viewport boundaries in each 5x4 AI atlas without modifying the plates.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
const W = 1402,
  H = 1122,
  out = [];
for (let k = 0; k < 24; k++) {
  const pixels = execFileSync(
    "convert",
    ["plates/" + k + ".webp", "-depth", "8", "gray:-"],
    { maxBuffer: 3e6 },
  );
  const score = (x, y) => Math.max(0, 228 - pixels[y * W + x]);
  function line(ideal, start, end, vert = false) {
    let first = ideal - 105,
      n = 211,
      cost = new Float64Array(n),
      edges = [];
    for (let u = start; u < end; u++) {
      const next = new Float64Array(n),
        prev = new Int16Array(n);
      for (let i = 0; i < n; i++) {
        let best = Infinity;
        for (let j = Math.max(i - 3, 0); j <= Math.min(n - 1, i + 3); j++) {
          const v = cost[j] + Math.abs(i - j) * 2;
          if (v < best) {
            prev[i] = j;
            best = v;
          }
        }
        const x = first + i;
        const aim =
          vert && ideal === 841 && k === 1 && u > 840
            ? 760
            : vert && ideal === 841 && k === 0 && u > 560 && u < 826
              ? 793
              : ideal;
        next[i] =
          best +
          Math.abs(x - aim) * (aim === ideal ? 0.023 : 0.23) +
          (vert ? score(x, u) : score(u, x));
      }
      cost = next;
      edges.push(prev);
    }
    let i = cost.indexOf(Math.min(...cost)),
      path = [];
    for (let j = edges.length - 1; j >= 0; j--) {
      path[j] = first + i;
      i = edges[j][i];
    }
    return path;
  }
  const xs = [1, 2, 3, 4].map((x) => line(Math.round((x * W) / 5), 0, H, true)),
    ys = [1, 2, 3].map((y) => line(Math.round((y * H) / 4), 0, W));
  // Trace each cell edge at regular intervals in source coordinates.
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 5; i++) {
      const l = (y) => (i ? xs[i - 1][y] : 0),
        r = (y) => (i < 4 ? xs[i][y] : W - 1),
        t = (x) => (j ? ys[j - 1][x] : 0),
        b = (x) => (j < 3 ? ys[j][x] : H - 1);
      const a = [],
        d = [],
        e = [],
        f = [];
      for (let x = 0; x < W; x += 3) {
        if (x >= l(t(x)) && x <= r(t(x))) a.push([x, t(x)]);
        if (x >= l(b(x)) && x <= r(b(x))) d.push([x, b(x)]);
      }
      for (let y = 0; y < H; y += 3) {
        if (y >= t(l(y)) && y <= b(l(y))) e.push([l(y), y]);
        if (y >= t(r(y)) && y <= b(r(y))) f.push([r(y), y]);
      }
      let path = [a, f, d.reverse(), e.reverse()]
        .map((row) =>
          row.filter(
            ([x, y], i) =>
              !i ||
              i === row.length - 1 ||
              (x - row[i - 1][0]) * (y - row[i + 1][1]) !==
                (x - row[i + 1][0]) * (y - row[i - 1][1]),
          ),
        )
        .flat();
      out.push(path.flat());
    }
}
fs.writeFileSync("plates/frames.json", JSON.stringify(out));
