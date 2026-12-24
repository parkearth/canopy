import { zones, zone, path, home, region, json } from "./geo.js";
import { $, clamp } from "./util.js";
export function overview(s, v, rows, jump, cross, tell) {
  const box = $("overview"),
    canvas = $("atlas"),
    ctx = canvas.getContext("2d"),
    touch = new Map(),
    edges = $("edges");
  let w,
    h,
    m,
    x,
    z,
    min,
    max,
    request,
    drag,
    dist,
    dirty = false,
    bitmap,
    loading = false;
  const [l, t, r, b] = zone.bounds;
  const paths = zones.map((d) => new Path2D("M" + d.ring.join(" ") + "Z"));
  const pixel = (p) => [w / 2 + (p.x - x) * m, h / 2 + (p.z - z) * m],
    world = (a, c) => ({ x: x + (a - w / 2) / m, z: z + (c - h / 2) / m });
  const buttons = zone.adj.map((i) => {
    const d = zones[i - 1],
      el = document.createElement("button");
    el.textContent = d.name + " ↗";
    el.onclick = () => cross(d, home(d));
    edges.append(el);
    let best = Infinity,
      a;
    for (let j = 0; j < d.ring.length; j += 2) {
      const u = d.ring[j],
        y = d.ring[j + 1],
        q =
          Math.hypot(u - zone.center[0], y - zone.center[1]) +
          0.38 * Math.hypot(u - d.center[0], y - d.center[1]);
      if (q < best) {
        a = { x: u, z: y };
        best = q;
      }
    }
    return [el, a, d];
  });
  function fit() {
    const ratio = Math.min(2, devicePixelRatio);
    w = innerWidth;
    h = innerHeight;
    canvas.width = w * ratio;
    canvas.height = h * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    min = Math.min((w - 96) / (r - l), Math.max(90, h - 210) / (b - t));
    max = Math.max(min * 3, h / 710);
    x = (l + r) / 2;
    z = (t + b) / 2;
    m = min;
    paint();
  }
  function paint() {
    if (!dirty) {
      dirty = true;
      requestAnimationFrame(draw);
    }
  }
  function draw() {
    dirty = false;
    if (box.hidden) return;
    ctx.fillStyle = "#f1f7fb";
    ctx.fillRect(0, 0, w, h);
    ctx.save();
    ctx.translate(w / 2 - x * m, h / 2 - z * m);
    ctx.scale(m, m);
    ctx.lineWidth = 1 / m;
    for (const p of paths) {
      ctx.fillStyle = "#e1ecf0";
      ctx.fill(p);
      ctx.strokeStyle = "#8ba9b5";
      ctx.stroke(p);
    }
    const ring = paths[zone.id - 1];
    ctx.save();
    ctx.clip(ring);
    ctx.fillStyle = "#d4e8e8";
    ctx.fill(ring);
    if (bitmap) ctx.drawImage(bitmap, l, t, r - l, b - t);
    ctx.restore();
    ctx.strokeStyle = "#244d44";
    ctx.lineWidth = 1.6 / m;
    ctx.stroke(ring);
    ctx.restore();
    const used = [];
    for (const [el, a, d] of buttons) {
      let [u, y] = pixel(a),
        dx = d.center[0] - a.x,
        dz = d.center[1] - a.z,
        length = Math.hypot(dx, dz) || 1;
      u = clamp(u + (43 * dx) / length, 39, w - 39);
      y = clamp(y + (40 * dz) / length, 104, h - 134);
      const ys = [0, -38, 38, -76, 76, -114, 114]
        .map((q) => y + q)
        .find(
          (n) =>
            n >= 97 &&
            n < h - 120 &&
            !used.some(
              ([i, j]) => Math.abs(i - u) < 80 && Math.abs(j - n) < 36,
            ),
        );
      el.hidden = ys === undefined;
      if (!el.hidden) {
        el.style.left = u + "px";
        el.style.top = ys + "px";
        used.push([u, ys]);
      }
    }
    const [u, y] = pixel(v.target);
    ctx.beginPath();
    ctx.arc(u, y, 6, 0, Math.PI * 2);
    ctx.fillStyle = "#d85c38";
    ctx.fill();
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 2;
    ctx.stroke();
    const step =
      [10, 20, 50, 100, 200, 500, 1000, 2000, 5000]
        .filter((n) => n * m <= 100)
        .pop() || 10;
    $("mapScale").style.width = step * m + "px";
    $("mapScale").textContent =
      step >= 1000 ? step / 1000 + " km" : step + " m";
  }
  async function build() {
    if (loading || bitmap) return;
    loading = true;
    try {
      const [buildings, features, areas] = await json(path + "map.json");
      const img = document.createElement("canvas"),
        k = (innerWidth < 850 ? 1600 : 2400) / Math.max(r - l, b - t);
      img.width = Math.ceil((r - l) * k);
      img.height = Math.ceil((b - t) * k);
      const g = img.getContext("2d");
      g.setTransform(k, 0, 0, k, -l * k, -t * k);
      g.fillStyle = "#edf5f5";
      g.fillRect(l, t, r - l, b - t);
      for (const [water, p] of areas) {
        g.fillStyle = water ? "#81bed9" : "#b3dcca";
        g.fill(new Path2D("M" + p.join(" ") + "Z"));
      }
      g.fillStyle = "#94aab3";
      for (let j = 0; j < buildings.length; j += 2)
        g.fillRect(buildings[j], buildings[j + 1], 7, 7);
      g.lineWidth = Math.max(5, 1 / k);
      g.strokeStyle = "#6991a06c";
      for (const [, p] of features) g.stroke(new Path2D("M" + p.join(" ")));
      g.fillStyle = "#0f766d";
      const radius = Math.max(5, 1.8 / k);
      for (const a of rows)
        if (a[2] !== 2) g.fillRect(a[0], -a[1], radius, radius);
      g.fillStyle = "#ffc531";
      g.strokeStyle = "#794300";
      g.lineWidth = 1 / k;
      for (const p of s.gold) {
        g.beginPath();
        g.arc(p.x, p.z, 2.6 / k, 0, 7);
        g.fill();
        g.stroke();
      }
      bitmap = img;
      paint();
    } catch {
      $("mapNote").textContent = "總覽底圖尚未快取，可點區內位置回到街景。";
    } finally {
      loading = false;
    }
  }
  function open(full = true) {
    if (!box.hidden) return;
    s.over = true;
    box.hidden = false;
    fit();
    if (!full) {
      x = v.target.x;
      z = v.target.z;
      m = max * 0.75;
    }
    $("near").textContent = s.gl ? "回 3D" : "回街廓";
    $("mapTitle").textContent =
      zone.name +
      "　" +
      (zone.n + zone.extra).toLocaleString() +
      " 株樹木 · " +
      zone.lamps.toLocaleString() +
      " 筆路燈";
    $("mapNote").textContent =
      "綠點為樹籍，金點為受保護樹木。點區內看街廓，點鄰區切換。";
    build();
  }
  function close() {
    s.over = false;
    box.hidden = true;
    touch.clear();
    v.draw();
  }
  function visit(p) {
    const d = region(p);
    if (!d) {
      $("mapNote").textContent = "此處超出臺北市界，請點選區內位置。";
      return;
    }
    if (d !== zone) {
      cross(d, p);
      return;
    }
    close();
    jump(p);
  }
  function zoom(f, a = w / 2, c = h / 2, allow = true) {
    const p = world(a, c);
    if (allow && m * f > max * 1.12 && region(p) === zone) {
      visit(p);
      return;
    }
    m = clamp(m * f, min, max);
    x = p.x - (a - w / 2) / m;
    z = p.z - (c - h / 2) / m;
    paint();
  }
  canvas.onwheel = (e) => {
    e.preventDefault();
    zoom(Math.exp(-clamp(e.deltaY, -160, 160) * 0.003), e.clientX, e.clientY);
  };
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    touch.set(e.pointerId, [e.clientX, e.clientY]);
    drag = touch.size > 1;
    dist = 0;
  };
  canvas.onpointermove = (e) => {
    const old = touch.get(e.pointerId);
    if (!old) return;
    const u = e.clientX,
      y = e.clientY;
    if (touch.size > 1) {
      touch.set(e.pointerId, [u, y]);
      const [a, c] = [...touch.values()],
        n = Math.hypot(a[0] - c[0], a[1] - c[1]);
      if (dist) zoom(n / dist, (a[0] + c[0]) / 2, (a[1] + c[1]) / 2);
      dist = n;
      return;
    }
    if (!drag && Math.hypot(u - old[0], y - old[1]) < 5) return;
    drag = true;
    x = clamp(x - (u - old[0]) / m, l, r);
    z = clamp(z - (y - old[1]) / m, t, b);
    touch.set(e.pointerId, [u, y]);
    paint();
  };
  canvas.onpointerup = (e) => {
    if (touch.delete(e.pointerId) && !drag) visit(world(e.clientX, e.clientY));
  };
  canvas.onpointercancel = () => touch.clear();
  $("full").onclick = () => open();
  $("fit").onclick = fit;
  $("near").onclick = close;
  $("plus").onclick = () => zoom(1.6);
  $("minus").onclick = () => zoom(1 / 1.6);
  addEventListener("resize", () => {
    if (!box.hidden) fit();
  });
  addEventListener("keydown", (e) => {
    if (
      e.key === "Escape" &&
      !document.querySelector("dialog").open &&
      !box.hidden
    )
      close();
  });
  s.overview = open;
}
