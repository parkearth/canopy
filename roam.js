import { footing } from "./footing.js";
import { contacts } from "./contact.js";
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
 <div id="pad36" aria-label="移動搖桿"><i aria-hidden="true"></i><span class="bezel39" aria-hidden="true"></span><em aria-hidden="true"></em><b aria-hidden="true"></b></div>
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
  let stalled = 0;
  let slopeSpeed = 1,
    effort = 0,
    pitchSlope = 0,
    eyeVelocity = 0,
    follow = 0,
    placeFeet,
    eyeY,
    hill = 0;
  const level = { value: 0 };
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
    pad.classList.remove("tracking");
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
    const prior = acts[state],
      phase =
        prior && state !== "Idle" ? prior.time / prior.getClip().duration : 0;
    if (prior) prior.fadeOut(0.21);
    acts[next].reset().fadeIn(0.21).play();
    if (next !== "Idle")
      acts[next].time = phase * acts[next].getClip().duration;
    state = next;
  }
  const { refresh, blocked, move, boom } = contacts(s);
  let smoothYaw = 0,
    smoothPitch = 0.23,
    arm = 5,
    yawRate = 0,
    lean = 0,
    lens = 55,
    animSpeed = 0;
  const groundShadow = document.createElement("canvas");
  groundShadow.width = groundShadow.height = 96;
  const ink = groundShadow.getContext("2d"),
    gradient = ink.createRadialGradient(48, 48, 0, 48, 48, 48);
  gradient.addColorStop(0, "#ffffff");
  gradient.addColorStop(0.42, "#ffffff96");
  gradient.addColorStop(1, "#ffffff00");
  ink.fillStyle = gradient;
  ink.fillRect(0, 0, 96, 96);
  shade.material.map = new T.CanvasTexture(groundShadow);
  shade.material.opacity = 0.65;
  const cast = shade.clone();
  cast.material = shade.material.clone();
  cast.material.opacity = 0.34;
  pivot.add(cast);
  let sunShade = 0,
    bodyMaterial,
    localLux = 0,
    goalLux = 0,
    lightAt = 0,
    checkedTiles;
  const shadowDir = { value: new T.Vector2() };
  const silhouette = new T.MeshBasicMaterial({
    color: 0x13251e,
    transparent: true,
    opacity: 0.29,
    depthWrite: true,
    side: T.DoubleSide,
    depthFunc: T.LessDepth,
  });
  silhouette.onBeforeCompile = (shader) => {
    shader.uniforms.level38 = level;
    shader.uniforms.drop = shadowDir;
    shader.vertexShader =
      "uniform float level38;uniform vec2 drop;\n" +
      shader.vertexShader.replace(
        "#include <project_vertex>",
        `
      vec4 pt=modelMatrix*vec4(transformed,1.);
      pt.xz+=drop*max(pt.y-level38,0.);
      pt.y=level38+.012;
      vec4 mvPosition=viewMatrix*pt;
      gl_Position=projectionMatrix*mvPosition;`,
      );
  };
  let shadowBody;

  function spawn() {
    const aim=s.equipFocus;
    if(aim && Math.hypot(aim.x-target.x,aim.z-target.z)<6)
      for(let r of [5,6.5,4,8])for(let theta of [-.4,.4,0,-1,1,2,-2,3]){
        const x=aim.x+r*Math.sin(theta),z=aim.z+r*Math.cos(theta);
        refresh(x,z);
        if(inside(zone,{x,z})&&!blocked(x,z,true,1.1))return {x,z}
      }
    for (let r = 0; r <= 100; r += 1.5)
      for (let a = 0; a < 6.28; a += 0.35) {
        const x = target.x + r * Math.sin(a),
          z = target.z + r * Math.cos(a);
        refresh(x, z);
        if (inside(zone, { x, z }) && !blocked(x, z, true, 1.05))
          return { x, z };
      }
  }
  async function select(k) {
    const seq = ++token;
    $("msg36").textContent = "正在載入" + names[k] + "…";
    try {
      const { GLTFLoader } = await import("./vendor/GLTFLoader.js");
      const [gltf] = await Promise.all([
        new GLTFLoader().loadAsync("players/" + k + ".glb"),
        s.ensureRelief(),
      ]);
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
        smoothYaw = yaw;
        smoothPitch = 0.23;
        arm = 5;
        lean = animSpeed = yawRate = 0;
        lens = 55;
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
        s.ground.update(p.x, p.z);
        s.switchSurface();
        eyeY = s.ground.floor(p.x, p.z);
        hud.hidden = false;
        document.body.classList.add("onFoot");
        last = 0;
        hill = 0;
        slopeSpeed = 1;
        effort = pitchSlope = eyeVelocity = follow = 0;
      }
      if (k === "deer" && blocked(s.player.x, s.player.z, true, 1.03)) {
        const free = spawn();
        if (!free) {
          dispose(gltf.scene);
          $("msg36").textContent = "白鹿需要較寬的空間，請移至空曠處";
          return;
        }
        Object.assign(s.player, free);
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
      if (shadowBody) shadowBody.removeFromParent();
      const skin = obj.getObjectByProperty("isSkinnedMesh", true);
      if (skin) {
        bodyMaterial = skin.material;
        shadowBody = new T.SkinnedMesh(skin.geometry, silhouette);
        shadowBody.bind(skin.skeleton, skin.bindMatrix);
        shadowBody.frustumCulled = false;
        shadowBody.rotation.y = obj.rotation.y;
        pivot.add(shadowBody);
      }
      mix = new T.AnimationMixer(obj);
      acts = {};
      state = "";
      for (const clip of gltf.animations)
        if (["Idle", "Walk", "Run"].includes(clip.name))
          acts[clip.name] = mix.clipAction(clip);
      checkedTiles = null;
      animate("Idle");
      if (hero !== "deer") mix.update(0.18);
      placeFeet = footing(pivot, obj, skin, k === "deer", s.ground);
      s.player.changed = true;
      $("who36").querySelector("img").src = "players/" + k + ".webp";
      $("who36").querySelector("b").textContent = names[k];
      picker.close();
      tip("滑動轉向 · 點選設施、樹木、路燈或動物");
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
    shadowBody?.removeFromParent();
    shadowBody = null;
    bodyMaterial = null;
    dispose(obj);
    obj = mix = null;
    acts = {};
    hero = state = "";
    hud.hidden = true;
    document.body.classList.remove("onFoot");
    s.prepareGround();
    s.player = null;
    placeFeet = null;
    s.switchSurface();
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
  // Each finger owns one control. A tap with the camera finger must not stop the joystick.
  let rect,
    lastStick = -Infinity;
  function releasePad(cancel = false) {
    stick = null;
    ax = ay = 0;
    pad.classList.remove("tracking");
    knob.style.transform = "";
    if (cancel) {
      vx = vz = 0;
      if (s.player) {
        s.player.speed = 0;
        s.player.changed = true;
      }
    }
  }
  function steer(e) {
    const x = e.clientX - rect.left - rect.width / 2,
      y = e.clientY - rect.top - rect.height / 2,
      d = Math.max(1, Math.hypot(x, y));
    const u = clamp((d - 5) / (rect.width * 0.265), 0, 1),
      power = u * (0.67 + 0.33 * u);
    ax = (x * power) / d;
    ay = (-y * power) / d;
    const range = rect.width * 0.252;
    knob.style.transform =
      "translate3d(" + ax * range + "px," + -ay * range + "px,0)";
    if (d > 5) pad.style.setProperty("--bearing", Math.atan2(x, -y) + "rad");
  }
  function capture(el, id) {
    try {
      el.setPointerCapture(id);
    } catch {}
  }
  pad.onpointerdown = (e) => {
    if (!s.player || e.button !== 0) return;
    if (
      stick != null &&
      stick !== e.pointerId &&
      !e.isPrimary &&
      pad.hasPointerCapture(stick)
    )
      return;
    if (drag) drag.multi = true;
    e.preventDefault();
    stick = e.pointerId;
    rect = pad.getBoundingClientRect();
    pad.classList.add("tracking");
    capture(pad, stick);
    steer(e);
  };
  look.onpointerdown = (e) => {
    if (drag || !s.player) return;
    drag = {
      i: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      sx: e.clientX,
      sy: e.clientY,
      multi: stick != null,
    };
    capture(look, e.pointerId);
  };
  addEventListener(
    "pointermove",
    (e) => {
      if (!s.player) return;
      if (e.pointerId === stick) {
        if (e.pointerType === "mouse" && !e.buttons) return releasePad(true);
        steer(e);
        return;
      }
      if (drag?.i !== e.pointerId) return;
      if (
        !drag.moved &&
        Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) <= 6
      )
        return;
      drag.moved = true;
      yaw -= (e.clientX - drag.x) * 0.006;
      pitch = clamp(pitch + (e.clientY - drag.y) * 0.004, -0.08, 0.83);
      drag.x = e.clientX;
      drag.y = e.clientY;
      s.player.changed = true;
    },
    true,
  );
  function finish(e) {
    if (stick === e.pointerId) {
      lastStick = performance.now();
      releasePad(e.type !== "pointerup");
      return;
    }
    if (drag?.i !== e.pointerId) return;
    const tap = drag;
    drag = null;
    if (
      s.player &&
      e.type === "pointerup" &&
      !tap.multi &&
      !tap.moved &&
      stick == null &&
      !keys.size &&
      performance.now() - lastStick > 140 &&
      Math.hypot(e.clientX - tap.sx, e.clientY - tap.sy) < 8
    ) {
      vx = vz = 0;
      s.pickGround(e.clientX, e.clientY);
    }
  }
  for (const k of ["pointerup", "pointercancel", "lostpointercapture"])
    addEventListener(k, finish, true);
  addEventListener("pagehide", reset);
  addEventListener("orientationchange", reset);
  pad.oncontextmenu = look.oncontextmenu = (e) => e.preventDefault();
  addEventListener("keydown", (e) => {
    if (!s.player || picker.open) return;
    if (!$("panel").hidden) {
      if (e.code === "Escape") s.prepareGround();
      return;
    }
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
    if (
      picker.open ||
      document.hidden ||
      !$("panel").hidden ||
      document.querySelector("dialog[open]")
    )
      return false;
    s.ground.update(p.x, p.z);
    const turn = key("ArrowLeft") - key("ArrowRight");
    yawRate += (turn * 2.15 - yawRate) * (1 - Math.exp(-dt * 12));
    yaw += yawRate * dt;
    const delta = wrap(yaw - smoothYaw);
    smoothYaw += delta * (1 - Math.exp(-dt * 21));
    smoothPitch += (pitch - smoothPitch) * (1 - Math.exp(-dt * 20));
    const f = ay + key("KeyW", "ArrowUp") - key("KeyS", "ArrowDown"),
      r = ax + key("KeyD") - key("KeyA");
    const run = sprint || key("ShiftLeft", "ShiftRight"),
      speed =
        (run ? (hero === "deer" ? 8 : 5.6) : 1.65) /
        Math.max(1, Math.hypot(f, r));
    const sin = Math.sin(smoothYaw),
      cos = Math.cos(smoothYaw),
      alpha = 1 - Math.exp(-dt * (r || f ? (run ? 7.6 : 11) : 17));
    vx += ((r * cos - f * sin) * speed - vx) * alpha;
    vz += ((-r * sin - f * cos) * speed - vz) * alpha;
    if (Math.hypot(vx, vz) < 0.07) vx = vz = 0;
    const prevX = p.x,
      prevZ = p.z;
    refresh(p.x, p.z);
    if (checkedTiles !== s.bld) {
      checkedTiles = s.bld;
      if (blocked(p.x, p.z, true, hero === "deer" ? 1.01 : 0.43)) {
        const free = spawn();
        if (free) {
          Object.assign(p, free);
          p.changed = true;
          vx = vz = 0;
        } else {
          leave();
          return false;
        }
      }
    }
    const dirLength = Math.max(0.01, Math.hypot(vx, vz));
    const incline =
      s.ground.floor(p.x + vx / dirLength, p.z + vz / dirLength) -
      s.ground.floor(p.x, p.z);
    const stepInfo = s.ground.nearest(p.x, p.z);
    const stair = stepInfo?.stairs === 1;
    const gradeTarget = clamp(incline, -0.7, 0.7);
    pitchSlope += (gradeTarget - pitchSlope) * (1 - Math.exp(-10 * dt));
    const demand = clamp(
      Math.abs(pitchSlope) * 1.55 + (stair ? 0.42 : 0),
      0,
      1,
    );
    effort += (demand - effort) * (1 - Math.exp(-dt * 10));
    const allowed =
      1 /
      (1 +
        Math.abs(pitchSlope) * (pitchSlope > 0 ? 1.23 : 0.82) +
        effort * (run ? 0.48 : 0.08));
    slopeSpeed += (allowed - slopeSpeed) * (1 - Math.exp(-9 * dt));
    const pace = slopeSpeed;
    const x = p.x + vx * dt * pace,
      z = p.z + vz * dt * pace;
    if (
      !inside(zone, { x, z }) ||
      Math.max(Math.abs(x - s.cx), Math.abs(z - s.cz)) > 440
    ) {
      if (!p.boundary) tip("已到邊界，請回地圖切換街區");
      p.boundary = true;
    } else {
      p.boundary = false;
      move(p, vx * dt * pace, vz * dt * pace, hero === "deer" ? 1.01 : 0.43);
    }
    p.speed = Math.hypot(p.x - prevX, p.z - prevZ) / Math.max(dt, 0.001);
    if (Math.abs(f) + Math.abs(r) > 0.3 && p.speed < 0.045 && !p.boundary) {
      stalled += dt;
      if (stalled > 0.65) {
        tip("前方受阻 · 左右推搖桿繞行");
        stalled = -3;
        vx = vz = 0;
      }
    } else stalled = 0;
    const turnBy =
      p.speed > 0.1 ? wrap(Math.atan2(p.x - prevX, p.z - prevZ) - heading) : 0;
    heading += clamp(turnBy * (1 - Math.exp(-13 * dt)), -9 * dt, 9 * dt);
    lean +=
      (clamp(turnBy, -0.65, 0.65) * Math.min(p.speed / 5, 1) * 0.13 - lean) *
      (1 - Math.exp(-9 * dt));
    animSpeed += (p.speed - animSpeed) * (1 - Math.exp(-dt * 16));
    animate(
      animSpeed < (state === "Idle" ? 0.16 : 0.08)
        ? "Idle"
        : animSpeed > (state === "Run" ? 1.98 : 2.65)
          ? "Run"
          : "Walk",
    );
    const cadence =
      state === "Idle"
        ? 1
        : clamp(
            (animSpeed * (1 + 0.28 * effort)) /
              (state === "Run" ? (hero === "deer" ? 6.65 : 4.45) : 1.52),
            0.4,
            1.42,
          );
    acts[state].timeScale +=
      (cadence - acts[state].timeScale) * (1 - Math.exp(-12 * dt));
    obj.rotation.z = hero === "deer" ? lean : -lean;
    const sun = s.sun,
      alt = Math.max(0.16, sun.y),
      reachSun = Math.min(4, (1.5 * Math.hypot(sun.x, sun.z)) / alt);
    const cover = Math.max(
      s.sample?.(p.x, p.z) || 0,
      Math.min(0.42, (s.grove?.length || 0) * 0.001),
    );
    sunShade += (cover - sunShade) * (1 - Math.exp(-dt * 6));
    if (time >= lightAt) {
      lightAt = time + 130;
      goalLux = 0;
      if (s.lights && sun.y < 0.05)
        for (const lamp of s.lamps) {
          const dx = lamp.x - p.x,
            dz = lamp.z - p.z,
            d = dx * dx + dz * dz;
          if (d < 500)
            goalLux += lamp.power / (1 + d / (lamp.h * lamp.h * 0.63));
        }
      goalLux = Math.min(1.45, goalLux);
    }
    localLux += (goalLux - localLux) * (1 - Math.exp(-dt * 7));
    fill.color.setRGB(1, 0.92 - 0.23 * localLux, 0.79 - 0.34 * localLux);
    fill.intensity =
      (sun.y > 0 ? 0.84 - 0.36 * sunShade : 0.32) + localLux * 1.45;
    if (bodyMaterial) bodyMaterial.color.setScalar(1 - sunShade * 0.38);
    if (shadowBody) {
      shadowBody.visible = sun.y > 0.015;
      shadowDir.value.set(
        -sun.x / Math.max(0.29, sun.y),
        -sun.z / Math.max(0.29, sun.y),
      );
      silhouette.opacity = 0.34 * (1 - 0.8 * s.cloud) * (1 - 0.8 * sunShade);
    }
    cast.visible = sun.y > 0;
    cast.material.opacity = 0.13 * (1 - 0.75 * s.cloud);
    cast.rotation.order = "YXZ";
    cast.rotation.y = Math.atan2(-sun.x, -sun.z) - heading;
    cast.position.set(
      0.45 * reachSun * Math.sin(cast.rotation.y),
      0.036,
      0.45 * reachSun * Math.cos(cast.rotation.y),
    );
    cast.scale.set(0.8, 1 + reachSun, 1);
    if (hero !== "deer") {
      placeFeet.restore?.();
      mix.update(dt);
      obj.rotation.x = pitchSlope * 0.25 * clamp(animSpeed, 0, 1);
    }
    const groundY = (level.value = s.ground.floor(p.x, p.z));
    // Critically damped height follows the average tread profile. Feet retain the discrete surface.
    const fx = Math.sin(heading),
      fz = Math.cos(heading),
      span = 0.27 + 0.18 * effort;
    const smoothFloor =
      0.36 * groundY +
      0.32 *
        (s.ground.floor(p.x + fx * span, p.z + fz * span) +
          s.ground.floor(p.x - fx * span, p.z - fz * span));
    const wanted = smoothFloor + pitchSlope * Math.min(0.42, p.speed * 0.14);
    const omega = 11 + Math.min(6, p.speed * 1.2),
      decay = Math.exp(-omega * dt),
      diff = eyeY - wanted,
      v0 = eyeVelocity + omega * diff;
    eyeY = wanted + (diff + v0 * dt) * decay;
    eyeVelocity = (eyeVelocity - omega * v0 * dt) * decay;
    eyeY = clamp(eyeY, groundY - 0.41, groundY + 0.41);
    pivot.position.set(p.x, groundY, p.z);
    pivot.rotation.y = heading;
    placeFeet(dt, animSpeed, p.speed * dt, effort, pitchSlope);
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
    const aim = clamp(p.speed * 0.11, 0, 0.54);
    follow += (aim - follow) * (1 - Math.exp(-dt * 6));
    const desired = (hero === "deer" ? 5.8 : 4.9) + follow * 0.48;
    const clearance = boom(p.x, p.z, sin, cos, desired);
    const prior = arm;
    arm = Math.min(
      clearance,
      arm + (clearance - arm) * (1 - Math.exp(-dt * 4.5)),
    );
    const grade = clamp(
      (s.ground.base(p.x - sin * 6, p.z - cos * 6) -
        s.ground.base(p.x + sin * 2, p.z + cos * 2)) /
        8,
      -0.4,
      0.48,
    );
    hill += (grade - hill) * (1 - Math.exp(-dt * 5));
    const fov = 55 + Math.min(1, p.speed / 5.5) * 4 + Math.max(0, 3 - arm) * 4;
    const changed =
      p.changed ||
      Math.abs(grade - hill) > 0.001 ||
      Math.abs(eyeVelocity) > 0.004 ||
      Math.abs(aim - follow) > 0.002 ||
      p.speed > 0 ||
      Math.abs(delta) > 0.0003 ||
      Math.abs(smoothPitch - pitch) > 0.0003 ||
      Math.abs(arm - prior) > 0.0004 ||
      Math.abs(lens - fov) > 0.025;
    p.changed = false;
    if (changed) {
      lens += (fov - lens) * (1 - Math.exp(-dt * 6));
      cam.fov = lens;
      cam.updateProjectionMatrix();
      const eye = eyeY + (hero === "deer" ? 1.39 : 1.19);
      const lift = Math.min(1, Math.max(0, (3.6 - arm) / 3.2));
      cam.position.set(
        p.x + arm * sin,
        eye + arm * Math.tan(smoothPitch - hill * 0.61) + lift * 3.55,
        p.z + arm * cos,
      );
      target.set(
        p.x - sin * follow,
        eye - lift * 0.4 + hill * follow,
        p.z - cos * follow,
      );
      for (let i = 1; i <= 6; i++) {
        const f = i / 6,
          limit =
            s.ground.floor(p.x + f * arm * sin, p.z + f * arm * cos) + 0.32;
        cam.position.y = Math.max(
          cam.position.y,
          target.y + (limit - target.y) / f,
        );
      }
      cam.lookAt(target);
    }
    return {
      changed,
      yaw: smoothYaw,
      moving: p.speed > 0.05 || Math.abs(delta) > 0.008,
    };
  };
}
