import {track,label,kinds} from "./path314.js";
import {drive,advance,posture,faceForward,resumeWalking} from "./stride.js";
import { rider, machinery, activities } from "./motion312.js";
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
  hud.innerHTML = `<div id="look36"></div><button id="dtm313" aria-pressed="false" title="切換地下道透視"><b></b><small></small></button><div class="rbar"><button id="who36"><img alt=""><b></b><span>⌄</span></button><button id="quit36">↗　回地圖</button></div>
 <button id="trail36" hidden title="朝向最近的動物調查點"><i>↑</i><span></span></button><div id="tip36" role="status"></div>
 <div id="pad36" aria-label="移動搖桿"><i aria-hidden="true"></i><span class="bezel39" aria-hidden="true"></span><em aria-hidden="true"></em><b aria-hidden="true"></b></div>
 <button id="dash36" aria-pressed="false"><svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"><circle cx="22" cy="5" r="2.5"/><path d="m6 13 6-5 7 3 4 5 6-2 M18 11l-5 8 8 4-1 6 M13 19l-5 6H2"/></svg><span>快跑</span></button>
 <button id="center36" aria-label="鏡頭回正">◎</button><output id="vel36"></output>`;
  document.body.append(hud);
  const gauge=$("dtm313");
  gauge.onclick=()=>{
    if(s.track){tip("步道模型高程 · 坡度依路線前進方向估算");return}
    const active=s.ground.toggle();
    gauge.setAttribute("aria-pressed",String(active));
    s.player.changed=true;
    tip(active?"藍色為地下道推估線位 · 坡度按面向前後各 10 m 估算":"已關閉地下透視");
  };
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
    torso,
    motor = {speed:0}, probe = {x:0,z:0},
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
    motor.speed = ax = ay = 0;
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
    if(s.startRide)$("msg36").textContent="選擇神農氏或探險家體驗「"+activities[s.startRide.name]+"」。白鹿可在一旁散步。";
    picker.showModal();
  }
  trigger.onclick = $("who36").onclick = choose;
  $("cancel36").onclick = () => {s.request314=null;picker.close()};
  picker.onclose = () => {
    s.request314=null;
    s.startRide=null;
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

  // Use a separate actor mesh while the city depth buffer stays cached.
  let ride=null,nearest=null,scanTime=0;
  const play=document.createElement("button"),deck=document.createElement("div");
  play.id="use312";play.hidden=deck.hidden=true;deck.id="ride312";
  deck.innerHTML='<div><b id="title312"></b><output id="speed312"></output></div><input aria-label="動作速度" id="tempo312" type="range" min="55" max="135" step="5" value="100"><div><button id="pause312">暫停</button><button id="angle312">換視角</button><button id="end312">離開設施</button></div>';
  hud.append(play,deck);
  const gate=document.createElement("button");
  gate.id="gate314";gate.hidden=true;hud.append(gate);
  let choice=null;
  function enter314(row,rev=false){
    const tr=track(row,s.ground.base,rev),p=s.player;
    reset();s.ground.activate(tr);s.ground.update(tr.nodes[0].x,tr.nodes[0].z);
    const first=tr.get(0);p.x=first.x;p.z=first.z;
    heading=Math.atan2(first.dx,first.dz);smoothYaw=yaw=heading-Math.PI;
    eyeY=first.y;eyeVelocity=animSpeed=follow=p.speed=0;p.changed=true;
    play.hidden=true;scanTime=checkAt=0;
    tip("上推前進 · 下推回頭 · 兩端可離開");
  }
  gate.onclick=()=>{
    const tr=s.track,p=s.player;
    if(!tr){if(choice)enter314(choice.row,choice.rev);return}
    if(tr.at>1.2&&tr.at<tr.L-1.2){tip("請走到任一端離開，或點回地圖");return}
    refresh(p.x,p.z);
    const free=spawn(p);
    if(!free){tip("出口受阻，可從另一端離開或回地圖");return}
    reset();s.ground.activate(null);Object.assign(p,free);s.ground.update(p.x,p.z);
    eyeY=s.ground.floor(p.x,p.z);eyeVelocity=p.speed=0;p.changed=true;
    checkedTiles=null;gate.hidden=true;scanTime=checkAt=0;tip("已回到地面");
  };
  function scan(time){
    if(time<scanTime)return;scanTime=time+260;
    const p=s.player;
    gate.hidden=true;choice=null;
    if(s.track){
      const tr=s.track;
      play.hidden=true;gate.hidden=false;
      gate.textContent=tr.at<=1.2||tr.at>=tr.L-1.2?"離開"+kinds[tr.row.k]+"　›":kinds[tr.row.k]+"　"+Math.round(tr.at)+" / "+Math.round(tr.L)+" m";
      return
    }
    let best=8;
    for(const row of s.walkRoutes)for(const rev of [false,true]){
      const [x,z]=row.points.at(rev?-1:0),d=Math.hypot(x-p.x,z-p.z);
      if(d<best){best=d;choice={row,rev}}
    }
    if(choice){gate.hidden=false;gate.textContent="進入 "+label(choice.row)+" ›"}
    let score=Infinity;nearest=null;
    for(const o of s.props||[]){
      if(!activities[o.name])continue;
      const d=Math.hypot(p.x-o.x,p.z-o.z);
      if(d>8)continue;
      const rank=d-(o===s.equipFocus?6:0);
      if(rank<score){score=rank;nearest=o}
    }
    play.hidden=!!choice||!nearest||hero==='deer';
    if(!play.hidden)play.textContent='▶　'+activities[nearest.name]+'　·　'+nearest.name
  }
  function begin(o){
    if(s.track||!s.player||ride||!o||!activities[o.name])return;
    if(hero==='deer'){tip('請切換為人形角色');return}
    const p=s.player;
    if(Math.hypot(p.x-o.x,p.z-o.z)>9){s.prepareGround();tip('請靠近設施至 9 公尺內');return}
    reset();s.prepareGround();
    torso?.restore();
    placeFeet.restore?.();
    placeFeet.clearSupport?.();
    const m=machinery(o.name),rig=rider(pivot,obj,o.name,m);
    const origin=new T.Vector3(o.x,s.ground.floor(o.x,o.z)+.015,o.z);
    m.mesh.position.copy(origin);actors.add(m.mesh);
    gate.hidden=true;ride={o,m,rig,origin,time:0,rate:1,paused:false,view:0,changed:true,home:[p.x,p.z],ended:false};
    s.using=o;p.x=o.x;p.z=o.z;p.speed=0;
    shade.visible=cast.visible=false;
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)$('look36').animate?.([{opacity:1,background:'#103234'},{opacity:0,background:'#103234'}],320);
    level.value=origin.y;shadowBody.visible=s.sun.y>.015;
    document.body.classList.add('riding312');
    deck.hidden=false;play.hidden=true;
    $('tempo312').value=100;$('speed312').textContent='1.00 ×';
    $('title312').textContent=o.name+'　/　'+activities[o.name];
    $('pause312').textContent='暫停';$('tip36').textContent='';
  }
  addEventListener('resize',()=>{if(ride)ride.changed=true});
  function stop(){
    if(!ride)return;
    const {home,rig,m}=ride;
    rig.reset();m.dispose();s.using=null;ride=null;
    document.body.classList.remove('riding312');deck.hidden=true;
    shade.visible=cast.visible=true;
    const p=s.player;[p.x,p.z]=home;refresh(p.x,p.z);
    if(blocked(p.x,p.z,true,.43)){const alt=spawn();if(alt)Object.assign(p,alt)}
    reset();scanTime=0;p.changed=true;checkedTiles=null;
    follow=0;eyeY=s.ground.floor(p.x,p.z);arm=5;
    cam.fov=lens;cam.updateProjectionMatrix();last=0;
    animSpeed=lean=yawRate=eyeVelocity=effort=pitchSlope=stalled=p.speed=0;
    motor={speed:0};slopeSpeed=1;
    smoothYaw=yaw;
    heading=yaw+Math.PI;
    pivot.position.set(p.x,eyeY,p.z);
    resumeWalking(pivot,obj,heading,mix,acts);
    state="Idle";
    placeFeet(0,0,0);
    pivot.updateMatrixWorld(true);
    tip('已離開設施')
  }
  s.useEquipment=begin;
  play.onclick=()=>begin(nearest);
  $('tempo312').oninput=e=>{if(ride){ride.rate=+e.target.value/100;$('speed312').textContent=ride.rate.toFixed(2)+' ×'}};
  $('end312').onclick=stop;
  $('pause312').onclick=()=>{
    if(!ride)return;
    if(ride.ended){ride.time=0;ride.ended=false;ride.changed=true}
    ride.paused=!ride.paused;$('pause312').textContent=ride.paused?'繼續':'暫停';
  };
  $('angle312').onclick=()=>{if(ride){ride.view=(ride.view+1)%3;ride.changed=true}};
  function rideFrame(dt){
    const a=ride,n=a.o.name;
    if(a.paused&&!a.changed)return false;
    if(!a.paused)a.time+=dt*a.rate;
    if(a.time>=a.rig.duration){a.time=a.rig.duration;a.ended=a.paused=true;$('pause312').textContent='再滑一次'}
    a.rig.update(a.time);
    pivot.position.add(a.origin);pivot.updateMatrixWorld(true);
    const changed=a.changed;a.changed=false;
    let azimuth=0;
    if(changed){
      const slide=a.rig.duration!==Infinity,sw=n==='鞦韆',back=/扭腰|漫步|滑雪|轉輪|手部|肩關節/.test(n);
      const look=slide?[0,1.02,n==='組合遊具'?1.57:.63]:sw?[-.65,1.12,0]:[0,n==='單槓'?1.43:1.04,back?.43:0];
      azimuth=(back?Math.PI:0)+[1.04,-1.2,.29][a.view];
      const R=(slide||sw?4.35:3.12)*Math.max(1,.88/cam.aspect);
      target.copy(a.origin).add(new T.Vector3(...look));
      cam.position.set(Math.sin(azimuth)*R,R*(a.view===1?.43:.2),Math.cos(azimuth)*R).add(target);
      cam.fov=43;cam.lookAt(target);cam.updateProjectionMatrix();cam.updateMatrixWorld();
    }
    return {changed,yaw:changed?azimuth:smoothYaw,moving:false}
  }

  function spawn(origin=target) {
    const aim=s.track?null:s.equipFocus;
    if(aim && Math.hypot(aim.x-target.x,aim.z-target.z)<6)
      for(let r of [5,6.5,4,8])for(let theta of [-.4,.4,0,-1,1,2,-2,3]){
        const x=aim.x+r*Math.sin(theta),z=aim.z+r*Math.cos(theta);
        refresh(x,z);
        if(inside(zone,{x,z})&&!blocked(x,z,true,1.1))return {x,z}
      }
    for (let r = 0; r <= 100; r += 1.5)
      for (let a = 0; a < 6.28; a += 0.35) {
        const x = origin.x + r * Math.sin(a),
          z = origin.z + r * Math.cos(a);
        if(s.track&&r>9)return null;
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
        const p = s.request314?{x:s.request314.points[0][0],z:s.request314.points[0][1]}:spawn();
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
      if (!s.track&&!s.request314&&k === "deer" && blocked(s.player.x, s.player.z, true, 1.03)) {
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
      hero = k;s.hero=k;animSpeed=lean=motor.speed=0;scanTime=0;
      obj = gltf.scene;
      torso=k==="deer"?null:posture(obj);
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
      const auto=s.startRide;
      s.startRide=null;picker.close();
      if(s.request314){enter314(s.request314);s.request314=null;return}
      if(auto&&hero!=='deer'){begin(auto);return}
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
    stop();s.ground.activate(null);gate.hidden=true;s.hero=null;play.hidden=true;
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
      motor.speed = 0;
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
    if (ride || drag || !s.player) return;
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
      motor.speed = 0;
      if(s.track?.row.k!=="u")s.pickGround(e.clientX,e.clientY);
    }
  }
  for (const k of ["pointerup", "pointercancel", "lostpointercapture"])
    addEventListener(k, finish, true);
  addEventListener("pagehide", reset);
  addEventListener("orientationchange", reset);
  pad.oncontextmenu = look.oncontextmenu = (e) => e.preventDefault();
  addEventListener("keydown", (e) => {
    if (!s.player || picker.open) return;
    if(ride){if(e.code==='Escape')stop();else if(e.code==='Space'&&!e.repeat){e.preventDefault();$('pause312').click()}return}
    if(e.code==='KeyE'&&nearest&&$('panel').hidden&&!e.repeat){begin(nearest);return}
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
    if(ride)return rideFrame(dt);
    if(s.track?.row.k==="u")$("trail36").hidden=true;
    scan(time);
    s.ground.update(p.x, p.z);
    const tr=s.track,axis=tr?.get(tr.at);
    if(tr&&!drag){
      const front=Math.atan2(-axis.dx,-axis.dz);
      yaw+=wrap(front-yaw)*(1-Math.exp(-dt*9));
    }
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
    refresh(p.x, p.z);
    if (!tr && checkedTiles !== s.bld) {
      checkedTiles = s.bld;
      if (blocked(p.x, p.z, true, hero === "deer" ? 1.01 : 0.43)) {
        const free = spawn();
        if (free) {
          Object.assign(p, free);
          p.changed = true;
          motor.speed = 0;
        } else {
          leave();
          return false;
        }
      }
    }
    drive(motor,heading,tr?-axis.dx:sin,tr?-axis.dz:cos,r,f,speed,alpha);
    const {x:vx,z:vz}=motor;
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
    probe.x=p.x;probe.z=p.z;
    const x = p.x + vx * dt * pace,
      z = p.z + vz * dt * pace;
    let trial;
    if(tr){
      const forward=vx*axis.dx+vz*axis.dz,lateral=-vx*axis.dz+vz*axis.dx;
      const dt0=dt*pace*(stair?.62:1);
      trial=tr.probe(forward*dt0,lateral*dt0,hero==="deer"?.62:.36);
      if(Math.max(Math.abs(trial.x-s.cx),Math.abs(trial.z-s.cz))<420){
        probe.x=trial.x;probe.z=trial.z;
      }
    }else if (
      !inside(zone, { x, z }) ||
      Math.max(Math.abs(x - s.cx), Math.abs(z - s.cz)) > 440
    ) {
      if (!p.boundary) tip("已到邊界，請回地圖切換街區");
      p.boundary = true;
    } else {
      p.boundary = false;
      move(probe, vx * dt * pace, vz * dt * pace, hero === "deer" ? 1.01 : 0.43);
    }
    heading=advance(p,probe,heading,dt,motor,hero==="deer");
    if(tr&&p.speed>0)tr.commit(trial);
    if(motor.pivot)stalled=0;
    if (!tr&&Math.abs(f) + Math.abs(r) > 0.3 && p.speed < 0.045 && !p.boundary) {
      stalled += dt;
      if (stalled > 0.65) {
        tip("前方受阻 · 左右推搖桿繞行");
        stalled = -3;
        motor.speed = 0;
      }
    } else stalled = 0;
    const turnBy=motor.turn/Math.max(.001,dt)*.065;
    lean +=
      (clamp(turnBy, -0.65, 0.65) * Math.min(p.speed / 5, 1) * 0.13 - lean) *
      (1 - Math.exp(-9 * dt));
    const gait=motor.pivot ? .65 : p.speed;
    animSpeed += (gait - animSpeed) * (1 - Math.exp(-dt * (motor.pivot?36:19)));
    if(motor.pivot) animSpeed=Math.min(animSpeed,.85);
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
      torso?.restore();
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
    faceForward(pivot,heading);
    torso?.apply(heading);
    placeFeet(dt, animSpeed, p.speed * dt, effort, pitchSlope);
    const sp = Math.round(p.speed * 36);
    if (sp !== prevSpeed) {
      $("vel36").textContent = (sp / 10).toFixed(1) + " km/h";
      prevSpeed = sp;
    }
    if (time >= checkAt) {
      checkAt = time + 300;
      if(tr){
        const a=tr.get(tr.at-4),b=tr.get(tr.at+4);
        gauge.firstElementChild.textContent=groundY.toFixed(1)+" m";
        gauge.lastElementChild.textContent=stair?"階梯":((b.y-a.y)*100/Math.max(.1,Math.min(4,tr.L-tr.at)+Math.min(4,tr.at))).toFixed(1)+"% · 沿線";
      }else{
      const slope=(s.ground.base(p.x+fx*10,p.z+fz*10)-s.ground.base(p.x-fx*10,p.z-fz*10))*5;
      gauge.firstElementChild.textContent=(s.relief.official(p.x,p.z)?"DTM ":"備援 ")+s.ground.base(p.x,p.z).toFixed(1)+" m";
      gauge.lastElementChild.textContent=(slope>0?"+":"")+slope.toFixed(1)+"% · 透視";}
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
    const clearance = tr?3.4:boom(p.x, p.z, sin, cos, desired);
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
      p.changed || motor.turn!==0 ||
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
      if(tr){
        const behind=tr.get(tr.at-3.35),ahead=tr.get(tr.at+1.8);
        const left=Math.max(0,3.35-tr.at);
        cam.position.set(behind.x-left*behind.dx,Math.min(behind.y+2.86,Math.max(behind.y+1.7,eyeY+1.98)),behind.z-left*behind.dz);
        target.set(ahead.x,ahead.y+1.03,ahead.z);
        if(tr.row.k!=="u" && drag){
          cam.position.set(p.x+arm*sin,eyeY+1.25+arm*Math.tan(smoothPitch),p.z+arm*cos);
          target.set(p.x,eyeY+1,p.z);
        }
        if(tr.at>tr.L-1.8){target.x+=axis.dx*1.8;target.z+=axis.dz*1.8}
      }
      cam.lookAt(target);
    }
    return {
      changed,
      yaw: smoothYaw,
      moving: motor.turn!==0 || p.speed > 0.05 || Math.abs(delta) > 0.008,
    };
  };
}
