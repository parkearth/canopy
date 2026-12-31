// Project only visible records on camera changes. Sparkles use a separate 2D overlay.
export function starLayer(root, s, screen) {
  const el = document.createElement("canvas"),
    ctx = el.getContext("2d");
  el.id = "goldStars";
  el.style.cssText =
    "position:absolute;inset:0;width:100%;height:100%;pointer-events:none";
  root.append(el);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let points = [],
    last = 0,
    W,
    H;
  function layout(w, h) {
    W = w;
    H = h;
    const ratio = Math.min(2, devicePixelRatio);
    if (
      el.width !== Math.round(w * ratio) ||
      el.height !== Math.round(h * ratio)
    ) {
      el.width = Math.round(w * ratio);
      el.height = Math.round(h * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    }
    points = [];
    for (const r of s.goldLocal || []) {
      const elevation = s.ground?.base(r.x, r.z) || 0;
      let [x, y, ok] = screen({ ...r, absolute:true,h: r.h + elevation });
      if (
        s.player &&
        y < 65 &&
        Math.hypot(r.x - s.player.x, r.z - s.player.z) < 28
      )
        [x, y, ok] = screen({ ...r, absolute:true,h: elevation + 2.35 });
      if (!ok || x < 0 || y < 0 || x > w || y > h) continue;
      const cy = y - 21;
      let g = points.find((p) => (p.x - x) ** 2 + (p.y - cy) ** 2 < 31 ** 2);
      if (g) g.entries.push(r);
      else points.push({ x, y: cy, entries: [r] });
    }
    ctx.clearRect(0, 0, w, h);
    paint(performance.now(), true);
  }
  function paint(time, force = false) {
    if (!points.length || (!force && (reduced.matches || time - last < 40)))
      return;
    last = time;
    ctx.clearRect(0, 0, W, H);
    for (const { x, y, entries } of points) {
      const u = reduced.matches
        ? 0
        : time / 1000 + Number(entries[0].a[0]) * 0.49;
      const pulse = 0.5 + 0.5 * Math.sin(3.8 * u);
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = "#ffefaa";
      ctx.fillRect(-0.8, 10, 1.6, 9);
      const glow = ctx.createRadialGradient(0, 0, 3, 0, 0, 18 + 3 * pulse);
      glow.addColorStop(0, "#ffdc68d9");
      glow.addColorStop(1, "#ffc13e00");
      ctx.fillStyle = glow;
      ctx.fillRect(-22, -22, 44, 44);
      ctx.save();
      ctx.scale(0.66 + 0.34 * Math.cos(1.9 * u) ** 2, 1);
      ctx.rotate(0.62 * u);
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const angle = (i * Math.PI) / 5,
          r = i % 2 ? 5 : 11.8 + 1.7 * pulse;
        ctx.lineTo(r * Math.sin(angle), -r * Math.cos(angle));
      }
      ctx.closePath();
      ctx.lineJoin = "round";
      ctx.strokeStyle = "#613c0a";
      ctx.lineWidth = 3.5;
      ctx.stroke();
      const g = ctx.createLinearGradient(-4, -9, 4, 9);
      g.addColorStop(0, "#fffbe1");
      g.addColorStop(0.45, "#ffdf50");
      g.addColorStop(1, "#ff9c08");
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = "#fff7c2";
      ctx.lineWidth = 1.25;
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = "#fff";
      ctx.globalAlpha = pulse;
      ctx.fillRect(8, -10, 9, 1.6);
      ctx.fillRect(11.7, -14, 1.6, 10);
      ctx.globalAlpha = 1;
      if (entries.length > 1) {
        ctx.fillStyle = "#153d38";
        ctx.beginPath();
        ctx.arc(12, 8, 9, 0, 7);
        ctx.fill();
        ctx.fillStyle = "white";
        ctx.font = "bold 11px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(entries.length, 12, 12);
      }
      ctx.restore();
    }
  }
  function pick(x, y) {
    let best = 22,
      hit;
    for (const p of points) {
      const d = Math.hypot(x - p.x, y - p.y);
      if (d < best) {
        best = d;
        hit = p;
      }
    }
    if (!hit || s.mode === 0 || s.action) return false;
    s.goldOpen(hit.entries);
    return true;
  }
  return { layout, paint, pick };
}
const source =
  "https://data.taipei/dataset/detail?id=d9d1140b-c2c3-405f-8dd1-7b87b00f6f53";
export function goldCard(p, esc) {
  if (!p) return "";
  const a = p.a;
  const fields = [
    ["樹種名稱", a[1]],
    ["樹種學名", a[2]],
    ["英文名", a[10]],
    ["胸徑（公尺）", a[3]],
    ["胸圍（公尺）", a[4]],
    ["地址", a[5]],
    ["地理位置名稱", a[8]],
    ["管理單位", a[9]],
    ["緯度", a[6]],
    ["經度", a[7]],
  ];
  const label =
    p.status === "match"
      ? "推定對應 " + p.id + " · 座標相距 " + p.delta + " 公尺"
      : p.status === "new"
        ? "依保護名冊補建 · 樹高為示意"
        : "原始座標標示 · 樹籍待查，未另建樹模";
  return (
    '<section class="heritage"><strong>★ 受保護樹木　編號 ' +
    esc(a[0]) +
    "</strong><small>" +
    esc(label) +
    "</small><dl>" +
    fields
      .map(([k, v]) => "<dt>" + k + "</dt><dd>" + esc(v || "未提供") + "</dd>")
      .join("") +
    '</dl><a href="' +
    source +
    '" target="_blank" rel="noopener">臺北市文化局 · 原始名冊 ↗</a></section>'
  );
}
