import * as T from "./vendor/three.module.min.js";
import { geometry } from "./habitat.js";
import { $, contains, clamp } from "./util.js";
import { zone, inside } from "./geo.js";
const names = {
  herbalist: "神農氏",
  male: "男探險家",
  female: "女探險家",
  deer: "白鹿",
};
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export function roaming(s, actors, cam, target, start, restore) {
  const trigger = $("ground36");
  if (!actors) {
    trigger.disabled = true;
    trigger.title = "需 WebGL 2";
    return;
  }
  const hud = document.createElement("section");
  hud.id = "roam";
  hud.hidden = true;
  hud.innerHTML = `<div id="look36"></div><div class="rbar"><button id="who36"><img alt=""><b></b><span>⌄</span></button><button id="quit36">↗　回地圖</button></div>
 <button id="trail36" hidden title="朝向最近的動物調查點"><i>↑</i><span></span></button><div id="tip36" role="status"></div>
 <div id="pad36" aria-label="移動搖桿"><i></i><b></b></div>
 <button id="dash36" aria-pressed="false"><svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"><circle cx="22" cy="5" r="2.5"/><path d="m6 13 6-5 7 3 4 5 6-2 M18 11l-5 8 8 4-1 6 M13 19l-5 6H2"/></svg><span>快跑</span></button>
 <button id="center36" aria-label="鏡頭回正">◎</button><output id="vel36"></output>`;
  document.body.append(hud);
  const picker = document.createElement("dialog");
  picker.id = "choose36";
  document.body.append(picker);
  picker.innerHTML = `<div class="line"><div><small>TAIPEI CANOPY　 /　 03</small><h2>選擇同行角色</h2></div><button id="cancel36" aria-label="關閉">×</button></div><div class="roles">${Object.entries(
    names,
  )
    .map(
      ([k, n]) =>
        '<button data-role="' +
        k +
        '"><img src="players/' +
        k +
        '.webp" alt=""><b>' +
        n +
        "</b></button>",
    )
    .join("")}</div><p id="msg36"></p>`;
  const keys = new Set(),
    knob = $("pad36").querySelector("b"),
    pad = $("pad36"),
    look = $("look36");
  let token = 0,
    obj,
    mix,
    acts = {},
    state = "",
    hero = "",
    yaw = 0,
    pitch = 0.23,
    heading = 0,
    last = 0,
    vx = 0,
    vz = 0,
    sprint = false,
    stick,
    drag,
    ax = 0,
    ay = 0,
    timer,
    near = [],
    treeList,
    anchor,
    prevSpeed = -1;
  let dest,
    checkAt = 0;
  const trail = $("trail36");
  trail.onclick = () => {
    if (dest && s.player) {
      yaw = Math.atan2(s.player.x - dest.x, s.player.z - dest.z);
      pitch = 0.16;
      s.player.changed = true;
      tip("已朝向調查點，動物為模擬活動");
    }
  };
  const pivot = new T.Group(),
    shade = new T.Mesh(
      new T.CircleGeometry(0.5, 36),
      new T.MeshBasicMaterial({
        color: 0x081213,
        transparent: true,
        opacity: 0.29,
        depthWrite: false,
      }),
    );
  shade.rotation.x = -Math.PI / 2;
  shade.position.y = 0.045;
  pivot.add(shade);
  const fill = new T.HemisphereLight(0xfff6e4, 0xd3eaff, 0.8);
  function tip(text) {
    $("tip36").textContent = text;
    clearTimeout(timer);
    timer = setTimeout(() => ($("tip36").textContent = ""), 4200);
  }
  function reset() {
    keys.clear();
    stick = drag = null;
    vx = vz = ax = ay = 0;
    knob.style.transform = "";
  }
  function choose() {
    reset();
    $("camera").hidden = true;
    document
      .querySelector('[data-deck="camera"]')
      .setAttribute("aria-expanded", "false");
    $("msg36").textContent = "左手移動，右手滑動轉向。點快跑可切換速度。";
    for (const b of picker.querySelectorAll("[data-role]"))
      b.setAttribute("aria-pressed", b.dataset.role === hero);
    picker.showModal();
  }
  trigger.onclick = $("who36").onclick = choose;
  $("cancel36").onclick = () => picker.close();
  picker.onclose = () => {
    token++;
  };
  function dispose(root) {
    if (!root) return;
    root.removeFromParent();
    root.traverse((m) => {
      if (m.isMesh) {
        m.geometry.dispose();
        m.skeleton?.dispose();
        for (const x of Object.values(m.material))
          if (x?.isTexture) {
            x.dispose();
            x.image?.close?.();
          }
        m.material.dispose();
      }
    });
  }
  function animate(next) {
    if (state === next) return;
    if (state) acts[state].fadeOut(0.17);
    acts[next].reset().fadeIn(0.17).play();
    state = next;
  }
  function blocked(x, z, water = true) {
    const { boxes, waters } = geometry(s);
    return (
      boxes.some(
        (b) =>
          x >= b.x1 &&
          x <= b.x2 &&
          z >= b.z1 &&
          z <= b.z2 &&
          contains(b.path, x, z),
      ) ||
      (water && waters.some((p) => contains(p, x, z))) ||
      near.some((t) => (x - t.x) ** 2 + (z - t.z) ** 2 < (0.32 + t.w) ** 2)
    );
  }
  function refresh(x, z) {
    if (
      treeList === s.trees &&
      anchor &&
      Math.hypot(x - anchor.x, z - anchor.z) < 10
    )
      return;
    treeList = s.trees;
    anchor = { x, z };
    near = treeList.filter(
      (t) => Math.abs(x - t.x) < 23 && Math.abs(z - t.z) < 23,
    );
  }
  function spawn() {
    for (let r = 0; r <= 100; r += 1.5)
      for (let a = 0; a < 6.28; a += 0.35) {
        const x = target.x + r * Math.sin(a),
          z = target.z + r * Math.cos(a);
        refresh(x, z);
        if (inside(zone, { x, z }) && !blocked(x, z)) return { x, z };
      }
  }
  async function select(k) {
    const seq = ++token;
    $("msg36").textContent = "正在載入" + names[k] + "…";
    try {
      const { GLTFLoader } = await import("./vendor/GLTFLoader.js");
      const gltf = await new GLTFLoader().loadAsync("players/" + k + ".glb");
      if (seq !== token || !picker.open) {
        dispose(gltf.scene);
        return;
      }
      if (!s.player) {
        const p = spawn();
        if (!p) {
          dispose(gltf.scene);
          $("msg36").textContent = "附近沒有可落腳的地面，請先移至公園。";
          return;
        }
        yaw = start();
        heading = yaw + Math.PI;
        pitch = 0.23;
        checkAt = 0;
        s.player = {
          ...p,
          alert: (name) => tip(name + " 受驚閃避"),
          speed: 0,
          blocked,
          inWater: (x, z) => geometry(s).waters.some((p) => contains(p, x, z)),
        };
        actors.add(pivot, fill);
        hud.hidden = false;
        document.body.classList.add("onFoot");
        last = 0;
      }
      mix?.stopAllAction();
      dispose(obj);
      hero = k;
      obj = gltf.scene;
      obj.rotation.y = k === "deer" ? Math.PI : 0;
      obj.traverse((o) => {
        if (o.isMesh) {
          o.frustumCulled = false;
          o.material.side = T.FrontSide;
        }
      });
      shade.scale.set(1, k === "deer" ? 2 : 0.8, 1);
      pivot.add(obj);
      mix = new T.AnimationMixer(obj);
      acts = {};
      state = "";
      for (const clip of gltf.animations)
        if (["Idle", "Walk", "Run"].includes(clip.name))
          acts[clip.name] = mix.clipAction(clip);
      animate("Idle");
      mix.update(0.18);
      s.player.changed = true;
      $("who36").querySelector("img").src = "players/" + k + ".webp";
      $("who36").querySelector("b").textContent = names[k];
      picker.close();
      tip("左側搖桿移動　·　滑動畫面轉向");
    } catch (e) {
      console.error(e);
      if (seq === token)
        $("msg36").textContent = "角色載入失敗，請檢查網路後再點一次。";
    }
  }
  for (const b of picker.querySelectorAll("[data-role]"))
    b.onclick = () => select(b.dataset.role);
  function leave() {
    if (!s.player) return;
    reset();
    pivot.removeFromParent();
    fill.removeFromParent();
    mix.stopAllAction();
    dispose(obj);
    obj = mix = null;
    acts = {};
    hero = state = "";
    hud.hidden = true;
    document.body.classList.remove("onFoot");
    s.player = null;
    restore(yaw);
  }
  $("quit36").onclick = leave;
  function toggle() {
    sprint = !sprint;
    $("dash36").setAttribute("aria-pressed", sprint);
    $("dash36").querySelector("span").textContent = sprint ? "慢行" : "快跑";
  }
  $("dash36").onclick = toggle;
  $("center36").onclick = () => {
    yaw = heading - Math.PI;
    pitch = 0.23;
    s.player.changed = true;
  };
  function steer(e) {
    const r = pad.getBoundingClientRect(),
      x = e.clientX - r.left - r.width / 2,
      y = e.clientY - r.top - r.height / 2,
      d = Math.max(1, Math.hypot(x, y)),
      v = clamp((d - 5) / 39, 0, 1);
    ax = (x * v) / d;
    ay = (-y * v) / d;
    knob.style.transform = "translate(" + ax * 40 + "px," + -ay * 40 + "px)";
  }
  pad.onpointerdown = (e) => {
    if (stick != null) return;
    stick = e.pointerId;
    pad.setPointerCapture(stick);
    steer(e);
  };
  pad.onpointermove = (e) => {
    if (e.pointerId === stick) steer(e);
  };
  pad.onlostpointercapture = (e) => {
    if (stick === e.pointerId) {
      stick = null;
      ax = ay = 0;
      knob.style.transform = "";
    }
  };
  look.onpointerdown = (e) => {
    if (drag) return;
    drag = { i: e.pointerId, x: e.clientX, y: e.clientY };
    look.setPointerCapture(e.pointerId);
  };
  look.onpointermove = (e) => {
    if (drag?.i !== e.pointerId || !s.player) return;
    yaw -= (e.clientX - drag.x) * 0.006;
    pitch = clamp(pitch + (e.clientY - drag.y) * 0.004, -0.08, 0.83);
    drag.x = e.clientX;
    drag.y = e.clientY;
    s.player.changed = true;
  };
  look.onlostpointercapture = () => (drag = null);
  addEventListener("keydown", (e) => {
    if (!s.player || picker.open) return;
    if (e.code === "Escape") return leave();
    if (/^(Key[WASD]|Arrow.+|ShiftLeft|ShiftRight)$/.test(e.code)) {
      e.preventDefault();
      keys.add(e.code);
    }
  });
  addEventListener("keyup", (e) => keys.delete(e.code));
  addEventListener("blur", reset);
  document.addEventListener("visibilitychange", reset);
  function key(a, b) {
    return +(keys.has(a) || keys.has(b));
  }
  return (time) => {
    const p = s.player,
      dt = clamp((time - last) * 0.001, 0, 0.09);
    last = time;
    if (picker.open || document.hidden) return false;
    const turn = key("ArrowLeft") - key("ArrowRight");
    yaw += turn * dt * 2;
    const f = ay + key("KeyW", "ArrowUp") - key("KeyS", "ArrowDown"),
      r = ax + key("KeyD") - key("KeyA");
    const run = sprint || key("ShiftLeft", "ShiftRight"),
      speed =
        (run ? (hero === "deer" ? 8 : 5.6) : 1.65) /
        Math.max(1, Math.hypot(f, r));
    const sin = Math.sin(yaw),
      cos = Math.cos(yaw),
      alpha = 1 - Math.exp(-dt * (r || f ? 13 : 34));
    vx += ((r * cos - f * sin) * speed - vx) * alpha;
    vz += ((-r * sin - f * cos) * speed - vz) * alpha;
    if (Math.hypot(vx, vz) < 0.07) vx = vz = 0;
    const prevX = p.x,
      prevZ = p.z;
    refresh(p.x, p.z);
    const steps = Math.ceil((Math.hypot(vx, vz) * dt) / 0.22);
    for (let i = 0; i < steps; i++) {
      const x = p.x + (vx * dt) / steps,
        z = p.z + (vz * dt) / steps;
      if (
        !inside(zone, { x, z }) ||
        Math.max(Math.abs(x - s.cx), Math.abs(z - s.cz)) > 440
      ) {
        if (!p.boundary) tip("已到邊界，請回地圖切換街區");
        p.boundary = true;
        break;
      }
      p.boundary = false;
      if (!blocked(x, p.z)) p.x = x;
      if (!blocked(p.x, z)) p.z = z;
    }
    p.speed = Math.hypot(p.x - prevX, p.z - prevZ) / Math.max(dt, 0.001);
    if (p.speed > 0.12)
      heading +=
        wrap(Math.atan2(p.x - prevX, p.z - prevZ) - heading) *
        (1 - Math.exp(-16 * dt));
    animate(p.speed < 0.12 ? "Idle" : p.speed > 2.5 ? "Run" : "Walk");
    acts[state].timeScale =
      state === "Idle"
        ? 1
        : clamp(
            p.speed / (state === "Run" ? (hero === "deer" ? 6.2 : 4.3) : 1.5),
            0.5,
            1.5,
          );
    mix.update(dt);
    pivot.position.set(p.x, 0.025, p.z);
    pivot.rotation.y = heading;
    const sp = Math.round(p.speed * 36);
    if (sp !== prevSpeed) {
      $("vel36").textContent = (sp / 10).toFixed(1) + " km/h";
      prevSpeed = sp;
    }
    if (time >= checkAt) {
      checkAt = time + 300;
      const dist = (a) => Math.hypot(a.x - p.x, a.z - p.z);
      dest =
        s.wild &&
        s.sites?.reduce(
          (best, a) => (!best || dist(a) < dist(best) ? a : best),
          null,
        );
      trail.hidden = !dest;
      if (dest) {
        trail.querySelector("span").textContent =
          "動物調查點　" + Math.round(dist(dest)) + " m";
        trail.querySelector("i").style.transform =
          "rotate(" + (yaw - Math.atan2(p.x - dest.x, p.z - dest.z)) + "rad)";
      }
    }
    const changed = p.changed || turn || p.speed > 0;
    p.changed = false;
    if (changed) {
      const reach = hero === "deer" ? 5.8 : 4.9;
      let d = reach;
      for (let k = 0.5; k < reach; k += 0.25)
        if (blocked(p.x + k * sin, p.z + k * cos, false)) {
          d = Math.max(0.7, k - 0.3);
          break;
        }
      const eye = hero === "deer" ? 1.42 : 1.25;
      cam.position.set(
        p.x + d * sin,
        eye + d * Math.tan(pitch) + (reach - d) * 0.37,
        p.z + d * cos,
      );
      target.set(p.x, eye, p.z);
      cam.lookAt(target);
    }
    return { changed, yaw, moving: p.speed > 0.05 };
  };
}
