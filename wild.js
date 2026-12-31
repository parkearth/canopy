import * as T from "./vendor/three.module.min.js";
import { OrbitControls } from "./vendor/OrbitControls.js";
import { specimen } from "./specimen.js";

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
import { habitat, aerial } from "./habitat.js";
import { profiles, activity } from "./rhythm.js";
export function update(m, dt) {
  const { root, p, motion } = m.model,
    home = m.home,
    { from, to, path, floor, trunk, swim } = home,
    profile = profiles[root.name],
    level = activity(profile, m.s.sun?.y ?? 1);
  m.phase ??= level < 0.2 ? 0 : p.id * 0.93;
  m.localTime ??= p.id * 0.33;
  // Finish a flight even at dusk, then settle at the destination.
  const airborne = aerial(p),
    soar = p.mode === "soar";
  const period = soar ? 8 : 7 + (p.id % 4);
  const rest = soar ? 0.09 : p.mode === "night" ? 0.56 : 0.43;
  const flying = airborne && (m.phase / period) % 1 >= rest;
  if (level > 0.2 || flying)
    m.phase += dt * profile.tempo * (flying ? 1 : 0.28 + 0.72 * level);
  m.localTime += dt * profile.tempo * (0.15 + 0.85 * level);
  let t = m.phase,
    fly = 0,
    pace = 0;
  root.rotation.z = 0;
  if (airborne) {
    const cycle = (t / period) % 2,
      start = cycle < 1 ? from : to,
      end = cycle < 1 ? to : from;
    const phase = Math.max(0, ((cycle % 1) - rest) / (1 - rest)),
      u = phase * phase * (3 - 2 * phase),
      arc = Math.sin(Math.PI * phase);
    fly = Math.min(1, arc * 4);
    const radius = home.radiusAir;
    const x = start.x + (end.x - start.x) * u + Math.sin(tau * phase) * radius,
      z = start.z + (end.z - start.z) * u + arc * radius * (cycle < 1 ? 1 : -1);
    root.position.set(x, start.y + (end.y - start.y) * u + arc * home.lift, z);
    const dx =
        (end.x - start.x) * 6 * phase * (1 - phase) +
        Math.cos(tau * phase) * radius * tau,
      dz =
        (end.z - start.z) * 6 * phase * (1 - phase) +
        Math.cos(Math.PI * phase) * Math.PI * radius * (cycle < 1 ? 1 : -1);
    root.rotation.y =
      -Math.atan2(dz, dx) + (1 - fly) * 0.19 * Math.sin(m.localTime);
    root.rotation.x = fly * 0.26 * Math.cos(phase * tau);
    root.rotation.z = fly * 0.17 * Math.cos(Math.PI * phase);
    pace = !fly && start.y < 1 ? 0.26 * level : 0;
  } else {
    const v =
        t /
        (p.mode === "crawl"
          ? 27
          : p.mode === "slither"
            ? 19
            : p.id === 74
              ? 33
              : 22),
      u = (v - 0.076 * Math.sin(v * 4 * Math.PI)) % 1;
    const dir = (m.direction ??= new T.Vector3());
    if (path) {
      path.getPoint(u, root.position);
      path.getTangent(u, dir);
      root.rotation.y = -Math.atan2(dir.z, dir.x);
      pace = (0.46 - 0.44 * Math.cos(v * 4 * Math.PI)) * level;
    } else root.position.set(floor.x, floor.y, floor.z);
    if (swim) {
      root.position.y = -0.22 + 0.026 * Math.sin(m.localTime * 2.5);
      root.rotation.x = 0.055 * Math.cos(m.localTime * 1.7);
      pace = 0;
    }
    if (p.id === 75 && trunk) {
      const f = (t % 15) / 15,
        k = 0.5 - 0.5 * Math.cos(tau * f);
      const reach = Math.min(trunk.h * 0.53, 4.8),
        base = Math.atan2(trunk.z - floor.z, trunk.x - floor.x);
      root.position.set(
        trunk.x - Math.cos(base) * (0.31 + 0.98 * (1 - k) ** 3),
        0.25 + k * reach,
        trunk.z - Math.sin(base) * (0.31 + 0.98 * (1 - k) ** 3),
      );
      root.rotation.y = -base;
      root.rotation.z = 1.33 * Math.sin(tau * f);
      pace = level * Math.abs(Math.sin(tau * f));
    }
  }

  const player = m.s.player;
  if (player && home.valid) {
    const pos = root.position;
    const dx = pos.x - player.x,
      dz = pos.z - player.z;
    const d = Math.hypot(dx, dz);
    if (!m.escape && d < (player.speed > 2.5 ? 14 : 9) && (m.cool || 0) <= 0) {
      let best = -1,
        goal;
      const bearing = Math.atan2(dz, dx);
      for (const offset of [0, 0.48, -0.48, 1, -1, 1.55, -1.55, 2.1, -2.1]) {
        const x = Math.cos(bearing + offset),
          z = Math.sin(bearing + offset);
        let reach = 0;
        for (let r = 0.4; r <= (airborne ? 18 : swim ? 4 : 11); r += 0.4) {
          const X = pos.x + r * x,
            Z = pos.z + r * z;
          if (swim ? !player.inWater(X, Z) : player.blocked(X, Z, !airborne))
            break;
          reach = r;
        }
        const score = reach * (1 - 0.31 * Math.abs(offset));
        if (score > best) {
          goal = new T.Vector3(
            pos.x + x * reach,
            airborne ? pos.y + 5 : swim ? -0.2 : 0,
            pos.z + z * reach,
          );
          best = score;
        }
      }
      m.escape = { start: pos.clone(), goal, age: 0 };
      player.alert?.(root.name);
    }
    m.cool = Math.max(0, (m.cool || 0) - dt);
    if (m.escape) {
      const e = m.escape;
      if (e.age > 3.9 && e.age < 4.3 && d < 10) e.age = 3.92;
      else e.age += dt;
      const u = Math.min(1, e.age / (airborne ? 1.4 : 1.85)),
        out = 1 - (1 - u) ** 2;
      const back = Math.max(0, Math.min(1, (e.age - 4) / 3));
      const calm = pos.clone();
      pos.lerpVectors(e.start, e.goal, out);
      if (airborne) pos.y += Math.sin(Math.PI * u) * 1.6;
      if (back > 0) pos.lerp(calm, back * back * (3 - 2 * back));
      const dir = back > 0 ? calm : e.goal;
      root.rotation.set(
        0,
        -Math.atan2(
          dir.z - (back > 0 ? e.goal : e.start).z,
          dir.x - (back > 0 ? e.goal : e.start).x,
        ),
        0,
      );
      fly = airborne ? 1 : 0;
      pace = u < 1 ? 1 : back > 0 ? 0.6 : 0;
      motion(2.3 * e.age, fly, pace, 1, swim);
      if (e.age >= 7) {
        m.escape = null;
        m.cool = 1.5;
      }
    } else motion(fly ? t : m.localTime, fly, pace, level, swim);
  } else {
    m.escape = null;
    motion(fly ? t : m.localTime, fly, pace, level, swim);
  }

  if (m.contact) {
    const pos = root.position;
    m.contact.position.set(pos.x, 0.045, pos.z);
    m.contact.visible = home.valid && pos.y < 0.42;
    const size =
      Math.min(1.6, root.scale.x) *
      (swim ? 1 + 0.1 * Math.sin(m.localTime * 2.3) : 1);
    m.contact.scale.set(
      size * (swim ? 1.35 : 1),
      size * (swim ? 0.72 : 0.52),
      1,
    );
    m.contact.rotation.order = "YXZ";
    m.contact.rotation.y = root.rotation.y;
  }
}
function contactMaterial(ripple) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 96;
  const ctx = canvas.getContext("2d"),
    grad = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
  if (ripple) {
    for (const [v, c] of [
      [0, "#10282d44"],
      [0.48, "#1742541f"],
      [0.52, "#d2ffff99"],
      [0.55, "#ffffff00"],
      [0.78, "#ffffff00"],
      [0.81, "#bbebf387"],
      [0.85, "#ffffff00"],
      [1, "#ffffff00"],
    ])
      grad.addColorStop(v, c);
  } else {
    grad.addColorStop(0, "#0c1929a3");
    grad.addColorStop(1, "#0c192900");
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 96, 96);
  return new T.MeshBasicMaterial({
    map: new T.CanvasTexture(canvas),
    transparent: true,
    depthWrite: false,
  });
}
export function wildlife(s, select, scene) {
  const layer = document.createElement("div");
  layer.id = "wild";
  document.body.append(layer);
  const current = new Map(),
    plane = new T.PlaneGeometry(2, 2),
    contact = contactMaterial(false),
    ripple = contactMaterial(true);
  const mobileGPU = matchMedia("(pointer:coarse)").matches;
  let smoothing = 16;
  let last = 0;
  // Keep a chosen record stable. Other multi-species sites favor the active period.
  function preferActive(a) {
    if (s.observation === a || a.picked || a.rows.length === 1) return;
    const y = s.sun?.y ?? 1,
      period = y > 0.17 ? 1 : y < -0.12 ? -1 : 0;
    if (period === a.lightBand) return;
    a.lightBand = period;
    const rank = (r) => activity(profiles[r[0]], y);
    let best = rank(a.rows[a.index]);
    a.rows.forEach((r, i) => {
      const score = rank(r);
      if (score > best + 0.12) {
        best = score;
        a.index = i;
      }
    });
  }

  function frame(screen, w, h, len, now, changed) {
    const mobile = w < 850 || mobileGPU,
      limit = mobile ? 4 : 8;
    if (changed) {
      const next = [];
      const distance = (a) => Math.hypot(a.x - s.player.x, a.z - s.player.z);
      const candidates = s.player
        ? (s.sites || [])
            .filter((a) => distance(a) < 100)
            .sort((a, b) => distance(a) - distance(b))
        : s.sites;
      for (const a of s.wild && s.track?.row.k!=="u" ? candidates || [] : []) {
        if (Math.abs(a.x - s.cx) > 525 || Math.abs(a.z - s.cz) > 525) continue;
        const [x, y, ok] = screen(
          s.player ? { ...a, h: 1 } : a,
        );
        if (
          !(s.player && distance(a) < 42) &&
          (!ok ||
            x < 15 ||
            x > w - 15 ||
            y < 75 ||
            y > h - 70 ||
            next.some((b) => Math.hypot(b.x - x, b.y - y) < 68))
        )
          continue;
        preferActive(a);
        next.push({ a, x, y });
        if (next.length === limit) break;
      }
      for (const [a, m] of current)
        if (
          !next.some((n) => n.a === a) ||
          m.row !== a.rows[a.index] ||
          m.near !== len < (m.near ? 39 : 32)
        ) {
          m.b.remove();
          m.contact.removeFromParent();
          m.model.dispose();
          current.delete(a);
        }
      for (const { a } of next) {
        let m = current.get(a);
        if (!m) {
          const row = a.rows[a.index],
            model = specimen(row[0], len < 32),
            b = document.createElement("button");
          b.textContent =
            (a.area ? "區域示意 · " : "") +
            row[0] +
            (a.rows.length > 1 ? " ⁺" : "");
          b.onclick = () => select(a);
          layer.append(b);
          scene?.add(model.root);
          const stamp = new T.Mesh(plane, contact);
          stamp.rotation.x = -Math.PI / 2;
          scene?.add(stamp);
          m = { row, model, b, s, near: len < 32, contact: stamp };
          current.set(a, m);
        }
        if (m.trees !== s.trees || m.bld !== s.bld || m.land !== s.land) {
          m.trees = s.trees;
          m.bld = s.bld;
          m.land = s.land;
          m.home = habitat(a, s, m.model.p);
          m.contact.material = m.home.swim ? ripple : contact;
          m.model.root.visible = m.home.valid;
          a.setting = m.home.setting;
          m.b.title = m.home.setting + " · " + profiles[m.row[0]].cue;
        }
        m.model.root.scale.setScalar(
          s.player ? 1 : Math.min(2.8, Math.max(0.52, len * 0.016)),
        );
      }
    }
    if (!current.size) s.animalHits = [];
    if (
      !current.size ||
      (!changed &&
        (reduce.matches ||
          !scene ||
          len > 460 ||
          now - last <
            (mobile ? (smoothing > 100 ? 80 : len < 120 ? 42 : 62) : 40)))
    )
      return false;
    if (last && now - last < 250)
      smoothing = 0.85 * smoothing + 0.15 * (now - last);
    last = now;
    s.animalHits = [];
    let used = [];
    for (const [a, m] of current) {
      const elapsed =
        m.last == null ? 0 : Math.min(0.12, (now - m.last) / 1000);
      m.last = now;
      update(m, reduce.matches && !s.player ? 0 : elapsed);
      const pos = m.model.root.position;
      const lift = s.ground?.base(pos.x, pos.z) || 0;
      pos.y += lift;
      if (m.contact) m.contact.position.y += lift;
      const [x, y, ok] = screen(
        scene
          ? { absolute:true,x: pos.x, h: pos.y + 0.6 * m.model.root.scale.x, z: pos.z }
          : a,
      );
      if (ok && s.player && m.model.root.visible)
        s.animalHits.push({
          a,
          x,
          y,
          distance: Math.hypot(pos.x - s.player.x, pos.z - s.player.z) + 4,
        });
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
export function showcase(name, modal, sunY = 1) {
  const obj = specimen(name, true),
    p = obj.p,
    profile = profiles[name];
  modal(
    name + " · 3D 觀察",
    '<div id="studio"></div><div class="scene34"><span>' +
      profile.period +
      '</span><button id="period34"></button></div><p>' +
      p.field +
      " · " +
      profile.cue +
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
  const mobile = matchMedia("(pointer:coarse)").matches || innerWidth < 850;
  renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.65 : 2));
  let previewNight = sunY < 0;
  const preview = document.getElementById("period34");
  function refresh() {
    const lev = activity(profile, previewNight ? -0.5 : 0.7);
    preview.textContent =
      (previewNight ? "夜間" : "白天") +
      " · " +
      (lev < 0.22 ? "休息" : "活動") +
      " ⇄";
    preview.title = "切換觀察室日夜，不變更地圖時間";
    box.classList.toggle("moon34", previewNight);
    light.color.set(previewNight ? 0xb9d8ff : 0xffefd9);
    light.intensity = previewNight ? 1.12 : 2.12;
    rim.intensity = previewNight ? 2.7 : 1.55;
    stage.children.find((o) => o.isHemisphereLight).intensity = previewNight
      ? 0.78
      : 1.43;
  }
  refresh();
  preview.onclick = () => {
    previewNight = !previewNight;
    refresh();
    redraw = true;
  };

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
      p.mode === "mammal"
        ? p.id === 78
          ? 0.58
          : p.id === 74
            ? 0.31
            : p.id === 75
              ? 0.45
              : 0.38
        : p.mode === "slither"
          ? 0.1
          : p.mode === "crawl"
            ? 0.32
            : p.form[2] + 0.43;
    controls.target.set(
      p.id === 53
        ? -0.4
        : p.mode === "mammal" && ![75, 78, 79].includes(p.id)
          ? -0.21
          : 0,
      y,
      0,
    );
    cam.position.set(
      p.mode === "mammal" ? 1.64 : p.mode === "slither" ? 0.5 : 1.17,
      y + (p.mode === "slither" ? 4.1 : p.mode === "crawl" ? 1.72 : 0.83),
      p.mode === "mammal"
        ? p.id === 78
          ? 3.03
          : 3.35
        : p.mode === "slither"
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
    btn("motion").setAttribute("aria-pressed", String(alt));
    preview.disabled = alt;
    if (alt) preview.textContent = "動作展示";
    else refresh();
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
    if (
      document.hidden ||
      now - prev < (mobile ? 33 : 24) ||
      (paused && !redraw)
    )
      return;
    if (!paused)
      t +=
        Math.min(0.08, (now - prev) * 0.001) *
        (alt ? 1.35 : 0.92) *
        profile.tempo *
        (alt ? 1 : 0.14 + 0.86 * activity(profile, previewNight ? -0.5 : 0.7));
    prev = now;
    redraw = false;
    const flight = alt && !["crawl", "slither", "mammal"].includes(p.mode);
    const strength = alt ? 1 : activity(profile, previewNight ? -0.5 : 0.7);
    obj.motion(t, +flight, flight ? 0 : 0.7 * strength, strength);
    obj.root.position.y = flight ? 0.16 : 0;
    shadow.material.opacity = flight ? 0.26 : 1;
    renderer.render(stage, cam);
  }
  requestAnimationFrame(tick);
}
