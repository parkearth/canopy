import * as T from "./vendor/three.module.min.js";
import { OrbitControls } from "./vendor/OrbitControls.js";
import { specimen } from "./specimen.js";
import { contains } from "./util.js";
const reduce = matchMedia("(prefers-reduced-motion: reduce)"),
  tau = 2 * Math.PI;
export const actions = {
  mammal: "四足行走與嗅探",
  wade: "涉水覓食",
  dive: "水面巡游",
  paddle: "浮游理羽",
  soar: "盤旋滑翔",
  night: "暮夜活動",
  walk: "地面漫步",
  perch: "樹梢停飛",
  forage: "落地覓食",
  crawl: "緩步探頭",
  slither: "側向蜿蜒",
};
const airborne = (p) => ["perch", "night", "soar", "forage"].includes(p.mode);
function habitat(a, s, p) {
  const perches = [],
    water = s.land.filter((o) => o[1]).map((o) => o[3]),
    buildings = s.bld.filter(
      (b) => Math.hypot(b[3][0] - a.x, b[3][1] - a.z) < 160,
    );
  function free(x, z) {
    return (
      !buildings.some((b) => contains(b[3], x, z)) &&
      !s.trees.some((t) => Math.abs(t.x - x) < 0.55 && Math.abs(t.z - z) < 0.55)
    );
  }
  const wet = (x, z) => water.some((poly) => contains(poly, x, z));
  const aqua = ["paddle", "dive"].includes(p.mode);
  let floor = null;
  for (let j = 0; j < 90; j++) {
    const d = j * 0.31,
      x = a.x + d * Math.sin(j * 2.4),
      z = a.z + d * Math.cos(j * 2.4);
    if (!free(x, z)) continue;
    const site = { x, z, y: 0.035 };
    if (!floor) floor = site;
    if (wet(x, z) === aqua) {
      floor = site;
      break;
    }
  }
  floor ??= { x: a.x, y: 0.035, z: a.z };
  if (airborne(p)) {
    const near = s.trees.filter(
      (t) => t.h > 2.5 && Math.hypot(t.x - a.x, t.z - a.z) < 38,
    );
    near.sort(
      (x, y) =>
        Math.hypot(x.x - a.x, x.z - a.z) - Math.hypot(y.x - a.x, y.z - a.z),
    );
    for (const t of near) {
      if (
        perches.length &&
        Math.hypot(t.x - perches[0].x, t.z - perches[0].z) < 7
      )
        continue;
      perches.push({ x: t.x, z: t.z, y: t.h + 0.07 });
      if (perches.length === 2) break;
    }
  }
  let from = perches[0] || floor,
    to = perches[1] || floor;
  if (p.mode === "forage") to = floor;
  if (p.mode === "soar" && !perches.length) {
    from = { ...floor, y: 14 };
    to = { ...floor, x: floor.x + 16, y: 17 };
  }
  const path = new T.CatmullRomCurve3(
    [0, 1, 2, 3, 4, 5, 6, 7].map((j) => {
      const b = (j * tau) / 8,
        r = p.mode === "slither" ? 1.4 : p.mode === "crawl" ? 0.9 : 2.6;
      let x = floor.x + Math.cos(b) * r,
        z = floor.z + Math.sin(b) * r * 0.67;
      if (!free(x, z) || wet(x, z) !== wet(floor.x, floor.z)) {
        x = floor.x;
        z = floor.z;
      }
      return new T.Vector3(x, 0.035, z);
    }),
    true,
  );
  const ceiling = buildings.reduce(
    (max, b) =>
      Math.max(
        max,
        contains(b[3], (from.x + to.x) * 0.5, (from.z + to.z) * 0.5) ? b[1] : 0,
      ),
    0,
  );
  return { from, to, path, ceiling };
}
function update(m, t) {
  const { root, p, motion } = m.model,
    { from, to, path, ceiling } = m.home;
  let fly = 0,
    pace = 0;
  if (airborne(p)) {
    const night = p.mode === "night",
      soar = p.mode === "soar",
      daytime = m.s.sun?.y > 0;
    const cycle = (t / (soar ? 8 : night && daytime ? 18 : 7 + (p.id % 4))) % 2;
    const start = cycle < 1 ? from : to,
      end = cycle < 1 ? to : from;
    const rest = soar ? 0.06 : night && daytime ? 0.89 : 0.44,
      phase = Math.max(0, ((cycle % 1) - rest) / (1 - rest));
    const u = phase * phase * (3 - 2 * phase),
      arc = Math.sin(Math.PI * phase);
    fly = Math.min(1, arc * 4);
    const radius = soar ? 9 : 3;
    const x = start.x + (end.x - start.x) * u + Math.sin(tau * phase) * radius;
    const z =
      start.z + (end.z - start.z) * u + arc * radius * (cycle < 1 ? 1 : -1);
    const y =
      start.y +
      (end.y - start.y) * u +
      arc * Math.max(ceiling - Math.min(start.y, end.y) + 3, soar ? 13 : 5);
    root.position.set(x, y, z);
    const dx =
      (end.x - start.x) * 6 * phase * (1 - phase) +
      Math.cos(tau * phase) * radius * tau;
    const dz =
      (end.z - start.z) * 6 * phase * (1 - phase) +
      Math.cos(Math.PI * phase) * Math.PI * radius * (cycle < 1 ? 1 : -1);
    root.rotation.y = -Math.atan2(dz, dx) + (1 - fly) * 0.25 * Math.sin(t);
    root.rotation.x = fly * 0.18 * Math.cos(phase * tau);
    pace = !fly && start.y < 1 ? 0.32 : 0;
  } else {
    const v =
        t /
        (p.mode === "mammal"
          ? p.id === 74
            ? 34
            : p.id === 75
              ? 14
              : 24
          : p.mode === "crawl"
            ? 28
            : p.mode === "slither"
              ? 18
              : 22),
      u = (v - 0.063 * Math.sin(v * 4 * Math.PI)) % 1;
    const loc = path.getPoint(u),
      dir = path.getTangent(u);
    root.position.copy(loc);
    root.rotation.y = -Math.atan2(dir.z, dir.x);
    pace = 0.56 - 0.42 * Math.cos(v * 4 * Math.PI);
    if (["dive", "paddle"].includes(p.mode)) {
      root.position.y = -0.055 + 0.017 * Math.sin(t * 3);
      pace = 0;
    }
  }
  motion(t, fly, pace);
}
export function wildlife(s, select, scene) {
  const layer = document.createElement("div");
  layer.id = "wild";
  document.body.append(layer);
  const current = new Map();
  let last = 0;
  function frame(screen, w, h, len, now, changed) {
    const mobile = w < 850,
      limit = mobile ? 4 : 8;
    if (changed) {
      const next = [];
      for (const a of s.wild ? s.sites || [] : []) {
        if (Math.abs(a.x - s.cx) > 525 || Math.abs(a.z - s.cz) > 525) continue;
        const [x, y, ok] = screen(a);
        if (
          !ok ||
          x < 15 ||
          x > w - 15 ||
          y < 75 ||
          y > h - 70 ||
          next.some((b) => Math.hypot(b.x - x, b.y - y) < 68)
        )
          continue;
        next.push({ a, x, y });
        if (next.length === limit) break;
      }
      for (const [a, m] of current)
        if (
          !next.some((n) => n.a === a) ||
          m.row !== a.rows[a.index] ||
          m.near !== len < 34
        ) {
          m.b.remove();
          m.model.dispose();
          current.delete(a);
        }
      for (const { a } of next) {
        let m = current.get(a);
        if (!m) {
          const row = a.rows[a.index],
            model = specimen(row[0], len < 34),
            b = document.createElement("button");
          b.textContent =
            (a.area ? "區域示意 · " : "") +
            row[0] +
            (a.rows.length > 1 ? " ⁺" : "");
          b.onclick = () => select(a);
          layer.append(b);
          scene?.add(model.root);
          m = { row, model, b, s, near: len < 34 };
          current.set(a, m);
        }
        if (m.trees !== s.trees || m.bld !== s.bld || m.land !== s.land) {
          m.trees = s.trees;
          m.bld = s.bld;
          m.land = s.land;
          m.home = habitat(a, s, m.model.p);
        }
        m.model.root.scale.setScalar(
          Math.min(2.8, Math.max(0.52, len * 0.016)),
        );
      }
    }
    if (
      !current.size ||
      (!changed &&
        (reduce.matches ||
          !scene ||
          len > 460 ||
          now - last < (mobile ? 70 : 48)))
    )
      return false;
    last = now;
    let used = [];
    for (const [a, m] of current) {
      update(m, reduce.matches ? 0 : now / 1000 + m.model.p.id * 0.93);
      const pos = m.model.root.position;
      const [x, y, ok] = screen(
        scene
          ? { x: pos.x, h: pos.y + 0.6 * m.model.root.scale.x, z: pos.z }
          : a,
      );
      m.b.hidden =
        !ok ||
        x < 24 ||
        x > w - 24 ||
        y < 92 ||
        y > h - 90 ||
        used.some((q) => Math.hypot(x - q.x, y - q.y) < 60);
      if (!m.b.hidden) {
        m.b.style.left = x + "px";
        m.b.style.top = y - 26 + "px";
        used.push({ x, y });
      }
    }
    return true;
  }
  return frame;
}
export function showcase(name, modal) {
  const obj = specimen(name, true),
    p = obj.p;
  modal(
    name + " · 3D 觀察",
    '<div id="studio"></div><p>' +
      p.field +
      " · " +
      actions[p.mode] +
      '</p><div class="row"><button id="motion">切換動作</button><button id="pause">暫停</button><button id="resetCam">回正</button></div><small>拖曳旋轉，雙指縮放。示意模型，體型未按比例。</small>',
  );
  const box = document.getElementById("studio"),
    dialog = box.closest("dialog");
  let renderer;
  try {
    renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
  } catch {
    box.textContent = "此裝置無法開啟 3D 觀察";
    obj.dispose();
    return;
  }
  const stage = new T.Scene(),
    cam = new T.PerspectiveCamera(38, 1, 0.02, 45);
  const light = new T.DirectionalLight(0xfff4d9, 2.4);
  light.position.set(3, 6, 5);
  const rim = new T.DirectionalLight(0xbce4ff, 2);
  rim.position.set(-3, 3, -4);
  stage.add(
    obj.root,
    new T.HemisphereLight(0xf8fcff, 0xdacfc4, 1.65),
    light,
    rim,
  );
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.8));
  box.append(renderer.domElement);
  const controls = new OrbitControls(cam, renderer.domElement);
  controls.enablePan = false;
  controls.minDistance = 1.1;
  controls.maxDistance = 10;
  const resize = () => {
    const w = box.clientWidth,
      h = box.clientHeight;
    if (w * h) {
      renderer.setSize(w, h);
      cam.aspect = w / h;
      cam.updateProjectionMatrix();
    }
  };
  const observer = new ResizeObserver(resize);
  observer.observe(box);
  resize();
  const carpet = document.createElement("canvas");
  carpet.width = carpet.height = 128;
  const c = carpet.getContext("2d"),
    shade = c.createRadialGradient(64, 64, 2, 64, 64, 64);
  shade.addColorStop(0, "#183b5088");
  shade.addColorStop(1, "#183b5000");
  c.fillStyle = shade;
  c.fillRect(0, 0, 128, 128);
  const tex = new T.CanvasTexture(carpet);
  const shadow = new T.Mesh(
    new T.PlaneGeometry(2.4, 1.1),
    new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -0.012;
  stage.add(shadow);
  const reset = () => {
    const y =
      p.mode === "slither" ? 0.1 : p.mode === "crawl" ? 0.32 : p.form[2] + 0.43;
    controls.target.set(p.id === 53 ? -0.4 : 0, y, 0);
    cam.position.set(
      p.mode === "slither" ? 0.5 : 1.17,
      y + (p.mode === "slither" ? 4.1 : p.mode === "crawl" ? 1.72 : 0.83),
      p.mode === "slither"
        ? 2.94
        : p.id === 53
          ? 5.05
          : p.form[4] > 1.15
            ? 4.58
            : 3.91,
    );
    controls.update();
  };
  reset();
  let paused = reduce.matches,
    alt = false,
    prev = 0,
    t = 0,
    handle,
    redraw = true;
  const btn = (id) => document.getElementById(id);
  btn("resetCam").onclick = reset;
  btn("motion").onclick = () => {
    alt = !alt;
    redraw = true;
  };
  btn("motion").textContent = !["crawl", "slither", "mammal"].includes(p.mode)
    ? "展翼 / 收翼"
    : "快慢切換";
  btn("pause").textContent = paused ? "播放" : "暫停";
  btn("pause").onclick = () => {
    paused = !paused;
    btn("pause").textContent = paused ? "播放" : "暫停";
  };
  controls.addEventListener("change", () => (redraw = true));
  function tick(now) {
    if (!dialog.open || !box.isConnected) {
      observer.disconnect();
      shadow.geometry.dispose();
      shadow.material.dispose();
      tex.dispose();
      controls.dispose();
      obj.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      return;
    }
    handle = requestAnimationFrame(tick);
    if (document.hidden || now - prev < 32 || (paused && !redraw)) return;
    if (!paused)
      t += Math.min(0.06, (now - prev) * 0.001) * (alt ? 1.35 : 0.86);
    prev = now;
    redraw = false;
    const flight = alt && !["crawl", "slither", "mammal"].includes(p.mode);
    obj.motion(t, +flight, flight ? 0 : 0.62);
    obj.root.position.y = flight ? 0.16 : 0;
    shadow.material.opacity = flight ? 0.26 : 1;
    renderer.render(stage, cam);
  }
  requestAnimationFrame(tick);
}
