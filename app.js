import {label,kinds} from "./path314.js";
import { activities } from "./motion312.js";
import { inspectEquipment } from "./equipment.js";
import { goldCard } from "./protected.js";
import { indicator } from "./rhythm.js";
import { references } from "./ecology.js";
const mammals = references(region);
import { species } from "./botany.js";
import { library, card, describe } from "./folio.js";
import {
  zone,
  zones,
  path,
  params as query,
  region,
  initial,
  home,
  enter,
} from "./geo.js";
import { overview } from "./overview.js";
const startPoint = initial();
import { showcase, actions } from "./wild.js";
import { catalog } from "./catalog.js";
import { portrait } from "./atlas.js";
import { openCard, clearCard } from "./deck.js";
import { nowTaipei, weather } from "./climate.js";
import { nearby as loadLights, field } from "./lighting.js";
import { $, geo, local, solar, dist, clamp, deg, contains } from "./util.js";
import {
  surface,
  base,
  mask,
  sampler,
  coverage,
  paint,
  calculate,
} from "./terrain.js";
import { view } from "./render.js";
const text = (id, t) => {
    if ($(id)) $(id).textContent = t;
  },
  on = (id, f) => {
    if ($(id)) $(id).onclick = f;
  };
const date = new Date(Date.now() + 28800000).toISOString().slice(0, 10);
const s = {
  cx: startPoint.x,
  cz: startPoint.z,
  mode: -1,
  build: true,
  guess: true,
  holes: false,
  breeze: localStorage.getItem("canopyWind") !== "off",
  bld: [],
  land: [],
  roads: [],
  trees: [],
  pits: [],
  pipes: [],
  routes: [],
  ri: 2,
  date,
  time: nowTaipei().time,
  live: true,
  lights: true,
  lamps: [],
  cloud: 0.18,
  wet: 0,
  official: true,
  source: "OSM",
  years: 0,
};
const read = (k, f) =>
    JSON.parse(localStorage.getItem("forest2-" + k) || "null") ?? f,
  save = (k, v) => localStorage.setItem("forest2-" + k, JSON.stringify(v));
let changes = read("plan", []),
  book = new Set(read("book", [])),
  rows = [],
  D = [],
  index,
  city = new Map(),
  v,
  token = 0,
  debounce,
  action = "",
  history = [],
  play,
  notice,
  raw = [],
  ready = false;
const ground = surface(),
  bg = surface(),
  shadow = surface(),
  ref = surface();
const labels = [
  "追逐樹蔭",
  "森林透視",
  "四季時光",
  "植樹模擬",
  "森林脈動",
  "樹木獵人",
];
const paths = [
  "M4 19C-1 7 22 17 17 6M4 16a2 2 0 1 0 .01 4 2 2 0 1 0 0-4M17 2a2 2 0 1 0 .01 4 2 2 0 1 0 0-4",
  "M3 8V3h5m8 0h5v5m0 8v5h-5m-8 0H3v-5M12 7a5 5 0 1 0 .01 10 5 5 0 1 0 0-10",
  "M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2M12 7a5 5 0 1 0 .01 10 5 5 0 1 0 0-10",
  "M12 22V10M12 16Q2 17 2 7Q12 7 12 16M12 12Q12 2 22 2Q22 12 12 12",
  "M2 13h5l3-9 4 16 3-7h5",
  "M4 4q5-2 8 1 3-3 8-1v16q-4-2-8 0-4-2-8 0zM12 5v15",
];
const esc = (v) =>
  String(v ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
function tell(t) {
  text("guide", t);
  clearTimeout(notice);
  notice = setTimeout(() => text("guide", ""), 3500);
}
function modal(title, h) {
  $("content").scrollTop = 0;
  text("title", title);
  $("content").innerHTML = h;
  if (!$("content").parentElement.open) $("content").parentElement.showModal();
}
const close = () => $("content").parentElement.close();
on("close", close);
async function get(u) {
  let r = await fetch(u);
  if (!r.ok) throw Error(u);
  return r.json();
}
// The first view has a small, self-contained extract. Build the city index only on demand.
let complete, clusters;
async function ensureCity() {
  if (!complete)
    complete = Promise.resolve([D, rows])
      .then(([, a]) => {
        const grid = new Map();
        for (let r of a) {
          let k = Math.floor(r[0] / 500) * 1000 + Math.floor(-r[1] / 500);
          if (!grid.has(k)) grid.set(k, []);
          grid.get(k).push(r);
        }
        rows = a;
        clusters = grid;
        return true;
      })
      .catch(() => {
        complete = null;
        tell("全市樹籍暫無法載入，僅顯示開場區域");
        return false;
      });
  return complete;
}
function cells(x, z) {
  if (!clusters) return rows;
  let nearby = [];
  for (
    let i = Math.floor((x - 525) / 500);
    i <= Math.floor((x + 525) / 500);
    i++
  )
    for (
      let j = Math.floor((z - 525) / 500);
      j <= Math.floor((z + 525) / 500);
      j++
    ) {
      let a = clusters.get(i * 1000 + j);
      if (a) nearby.push(...a);
    }
  return nearby;
}
let protectedRows = [],
  byTree = new Map();
function registerGold() {
  const cache = new Map(D.map((v, i) => [v, i]));
  const key = (v) => {
    if (!cache.has(v)) cache.set(v, D.push(v) - 1);
    return cache.get(v);
  };
  for (const p of protectedRows) {
    if (p.status === "new") {
      const a = p.a;
      rows.push([
        p.x,
        -p.z,
        1,
        p.id,
        key(zone.name),
        key(a[5]),
        key(p.name),
        0,
        Math.round(+a[3] * 10000) / 100,
        key(""),
        key(""),
        key(""),
      ]);
    }
    if (p.id) byTree.set(p.id, p);
  }
  s.gold = protectedRows;
  s.goldOpen = (group) =>
    group.length === 1 ? openGold(group[0]) : goldList(group, true);
}
async function openGold(p, fly = false) {
  if (s.player) fly = false;
  mode(-1, true);
  if (p.id) {
    const r = rows.find((r) => r[3] === p.id);
    if (r) return select(info(r), fly);
  }
  if (fly) {
    v.fly(p, 170, -0.42, 0.83, true);
    await load(p.x, p.z);
  }
  panel(p.a[1], goldCard(p, esc) + external(p), "★ 受保護樹木　" + p.a[0]);
  sun();
}
let goldIndex;
function goldList(group = protectedRows, cluster = false) {
  modal(
    cluster ? "附近受保護樹木" : "★ 受保護樹木 · " + zone.name,
    '<input id="query" placeholder="全市保護編號，或本區樹種、地址"><p id="goldTotal"></p><div id="goldResults"></div>',
  );
  const input = $("query"),
    box = $("goldResults");
  const sorted = group
    .slice()
    .sort((a, b) => dist(a, v.target) - dist(b, v.target));
  const simple = (v) => v.toLowerCase().replaceAll("台", "臺");
  function list() {
    const q = simple(input.value.trim()).split(/\s+/);
    const results = sorted.filter((p) =>
      q.every((k) => simple([p.id, p.name, ...p.a].join(" ")).includes(k)),
    );
    const exact = results.findIndex((p) => p.a[0] === q[0]);
    if (exact > 0) results.unshift(results.splice(exact, 1)[0]);
    text(
      "goldTotal",
      results.length + " 筆 · 金星代表保護名冊位置，數字代表鄰近筆數。",
    );
    box.replaceChildren();
    let i = 0;
    function more() {
      for (const p of results.slice(i, i + 40)) {
        const b = document.createElement("button");
        b.innerHTML =
          "★ " +
          esc(p.a[1]) +
          "　#" +
          esc(p.a[0]) +
          "<small>" +
          esc(p.a[5]) +
          "</small>";
        b.onclick = () => {
          close();
          openGold(p, true);
        };
        box.append(b);
      }
      i += 40;
      if (i < results.length) {
        const b = document.createElement("button");
        b.textContent = "顯示更多";
        b.onclick = () => {
          b.remove();
          more();
        };
        box.append(b);
      }
    }
    more();
    if (!cluster && q.length === 1 && /^\d+$/.test(q[0]) && exact < 0) {
      const id = q[0];
      (goldIndex ??= get("zones/protected-index.json"))
        .then((idx) => {
          if (input.value.trim() !== id || !idx[id]) return;
          const [d, x, z, n] = idx[id];
          if (d === zone.id) return;
          const b = document.createElement("button");
          b.textContent =
            "★ " + n + "　#" + id + " · " + zones[d - 1].name + " ↗";
          b.onclick = () => {
            close();
            cross(zones[d - 1], { x, z }, false, { protected: id });
          };
          box.prepend(b);
          text("goldTotal", "其他行政區有相符的保護編號");
        })
        .catch(() => {
          goldIndex = null;
        });
    }
  }
  input.oninput = list;
  list();
}

function info(r) {
  return {
    x: r[0],
    z: -r[1],
    kind: r[2],
    id: r[3],
    gold: byTree.get(r[3]),
    district: D[r[4]],
    place: D[r[5]],
    name: D[r[6]] || "未分類",
    height: r[7],
    diam: r[8],
    survey: D[r[9]],
    updated: D[r[10]],
    note: D[r[11]],
  };
}
function grow(t, years = 0) {
  let valid = t.height > 0 && t.height <= 50,
    h =
      (valid
        ? t.height
        : t.gold
          ? clamp(6 + Math.sqrt(t.diam || 1) * 0.58, 6, 17)
          : 5) +
      years * 0.28,
    m = +s.date.slice(5, 7);
  let color = t.kind ? "#77ac57" : "#368c72",
    r = clamp(h * 0.31, 1, 7);
  if (/榕/.test(t.name)) {
    r *= 1.27;
    color = "#438556";
  }
  if (/椰|棕/.test(t.name)) r *= 0.66;
  if (/櫻|梅/.test(t.name) && m <= 3) color = "#ffbdd1";
  if (/黃花風鈴|阿勃勒/.test(t.name) && m >= 3 && m <= 6) color = "#ffe287";
  if (/楓|欖仁|落羽松|烏桕/.test(t.name) && (m >= 11 || m === 1)) {
    color = "#d47a40";
    r *= 0.85;
  }
  if (/楓|落羽松/.test(t.name) && m === 2) r *= 0.42;
  return species(
    {
      ...t,
      valid,
      h,
      r,
      w: clamp(t.diam > 0 && t.diam <= 300 ? t.diam / 200 : 0.1, 0.055, 1),
      color,
    },
    m,
  );
}
function refresh() {
  let map = new Map(raw.map((t) => [t.id, t]));
  for (let t of changes)
    if (t.del) map.delete(t.id);
    else if (Math.abs(t.x - s.cx) < 525 && Math.abs(t.z - s.cz) < 525)
      map.set(t.id, t);
  s.trees = Array.from(map.values(), (t) => grow(t, s.years));
  if (s.sel && s.sel.kind !== 2) s.sel = s.trees.find((t) => t.id === s.sel.id);
  s.goldLocal = s.trees
    .filter((t) => t.gold)
    .map((t) => ({
      ...t.gold,
      h: Math.max(t.h, (t.cy ?? 0.72) * t.h + t.r * 0.84),
    }));
  for (const p of protectedRows)
    if (!p.id && Math.abs(p.x - s.cx) < 525 && Math.abs(p.z - s.cz) < 525)
      s.goldLocal.push({ ...p, h: 0 });
  v.vegetation();
}
function draw() {
  paint(ground, bg, shadow, s);
  v.draw();
}
let previousMask = [];
function sun() {
  const params = [s.cx, s.cz, s.trees, s.bld, s.build, s.guess, s.date, s.time];
  if (params.some((value, i) => previousMask[i] !== value)) {
    previousMask = params;
    mask(shadow, s);
    s.sample = s.sun.y <= 0 ? () => 0 : sampler(shadow, s);
    s.shadowRevision = (s.shadowRevision || 0) + 1;
  }
  updateActivity();
  let night = s.sun.y <= 0;
  document.body.classList.toggle("night", night);
  $("dial").style.setProperty("--rotation", s.time / 4 + "deg");

  text("night", night ? "試看正午" : "試看夜景");
  text(
    "sun",
    (night ? "☾ " : "☀ ") +
      String(Math.floor(s.time / 60)).padStart(2, "0") +
      ":" +
      String(s.time % 60).padStart(2, "0"),
  );
  text(
    "elev",
    "仰角 " +
      Math.round(s.sun.alt) +
      "°" +
      (s.sun.alt < 7 && !night ? " · 截短長影" : ""),
  );
  let p = s.sel || v.target;
  text(
    "shade",
    night
      ? "日落後不計遮蔭"
      : (s.sel ? "選點" : "視心") +
          " 75m 遮蔭估 " +
          coverage(s.sample, p) +
          "%",
  );
  if (s.a && s.b) {
    calculate(s);
    routeResults();
  }
  if (s.mode === 3 && $("delta")) {
    mask(
      ref,
      s,
      raw.map((t) => grow(t)),
    );
    let before = coverage(sampler(ref, s), p);
    text(
      "delta",
      night
        ? "日落後不計差異"
        : "原況 " +
            before +
            "% → 方案 " +
            coverage(s.sample, p) +
            "%（半徑 75m）",
    );
  }
  draw();
}
function switchTime(live) {
  s.live = live;
  text("live", live ? "● 即時" : "回現在");
  $("live").classList.toggle("active", live);
}
function sync() {
  if (!s.live) return;
  const t = nowTaipei();
  if (t.date === s.date && t.time === s.time) return;
  $("date").value = t.date;
  $("time").value = t.time;
  updateTime(true);
}
on("live", () => {
  if (play) $("play").click();
  switchTime(true);
  sync();
});
on("night", () => {
  if (!ready) return;
  if (play) $("play").click();
  $("time").value = s.sun.alt > 0 ? 1200 : 720;
  updateTime();
});
setInterval(() => {
  if (ready && !document.hidden) sync();
}, 12000);
document.addEventListener("visibilitychange", () => {
  if (ready && !document.hidden) sync();
});
$("time").value = s.time;
switchTime(true);
function updateTime(live = false) {
  if (!live) switchTime(false);
  if (!ready) return;
  let d = $("date").value || s.date,
    m = s.date.slice(5, 7) !== d.slice(5, 7);
  s.date = d;
  s.time = +$("time").value;
  if (m) {
    refresh();
    describe(s.sel, +s.date.slice(5, 7));
    if (s.mode === 5) hunter();
  }
  sun();
}
$("time").oninput = () => {
  clearTimeout(debounce);
  debounce = setTimeout(updateTime, 65);
};
$("date").value = date;
$("date").onchange = () => {
  updateTime();
  if (s.mode === 2) season();
};
on("play", () => {
  if (!ready) return;
  if (play) {
    clearInterval(play);
    play = null;
    text("play", "▷");
  } else {
    text("play", "Ⅱ");
    play = setInterval(() => {
      $("time").value = (s.time + 15) % 1440;
      updateTime();
    }, 450);
  }
});
let panTimer;
function moved(p) {
  if (!ready || s.over) return;
  clearTimeout(panTimer);
  panTimer = setTimeout(() => {
    if (s.over) return;
    const d = region(p);
    if (d === zone) {
      let best = 135,
        other,
        at;
      for (const i of zone.adj) {
        const n = zones[i - 1];
        for (let j = 0; j < n.ring.length; j += 2) {
          const dx = n.ring[j] - p.x,
            dz = n.ring[j + 1] - p.z,
            dd = Math.hypot(dx, dz);
          if (dd < best) {
            best = dd;
            other = n;
            at = { x: p.x + dx * 1.35, z: p.z + dz * 1.35 };
          }
        }
      }
      if (other) {
        $("across").hidden = false;
        $("across").textContent = other.name + " ↗";
        $("across").onclick = () =>
          cross(other, region(at) === other ? at : home(other));
      } else $("across").hidden = true;
    }
    if (d && d !== zone && dist(p, startPoint) > 15) {
      $("across").hidden = false;
      $("across").textContent = d.name + " ↗";
      $("across").onclick = () => cross(d, { x: p.x, z: p.z });
      if (
        Math.max(Math.abs(p.x - s.cx), Math.abs(p.z - s.cz)) > 195 &&
        !document.querySelector("dialog").open
      )
        cross(d, { x: p.x, z: p.z }, true);
      return;
    }
    if (!d) $("across").hidden = true;
    if (
      !d &&
      dist(p, startPoint) > 120 &&
      dist(p, { x: s.cx, z: s.cz }) > 220
    ) {
      v.fly({ x: s.cx, z: s.cz }, 260, 0, 0.7, true);
      tell("已到臺北市界");
      return;
    }

    if (Math.abs(p.x - s.cx) > 180 || Math.abs(p.z - s.cz) > 180)
      load(p.x, p.z);
    else if (!s.sel) {
      if (s.mode === 3) {
        sun();
        return;
      }
      if (s.sun.y > 0)
        text("shade", "視心 75m 遮蔭估 " + coverage(s.sample, p) + "%");
      if (s.mode === 4) pulse();
    }
  }, 240);
}
async function load(x, z) {
  const stamp = ++token;
  text("status", "載入街廓…");
  let keys = [];
  for (
    let i = Math.floor((x - 560) / 1000);
    i <= Math.floor((x + 560) / 1000);
    i++
  )
    for (
      let j = Math.floor((z - 560) / 1000);
      j <= Math.floor((z + 560) / 1000);
      j++
    ) {
      let k = i + "_" + j;
      if (index.includes(k)) keys.push(k);
    }
  let missed = false;
  const localTrees = ensureCity();
  let lamps = loadLights(x, z).catch(() => null);
  let data = await Promise.all(
    keys.map(async (k) => {
      try {
        if (!city.has(k)) city.set(k, await get(path + "city/" + k + ".json"));
        return city.get(k);
      } catch {
        missed = true;
        return [[], [], []];
      }
    }),
  );
  const street = await lamps;
  await localTrees;
  if (stamp !== token) return;
  s.lamps = street || [];
  s.lampError = !street;
  if (city.size > 15)
    for (let k of city.keys()) if (!keys.includes(k)) city.delete(k);
  s.cx = x;
  s.cz = z;
  [s.bld, s.roads, s.land] = [0, 1, 2].map((i) => {
    let map = new Map();
    for (let tile of data)
      for (let r of tile[i]) {
        if (map.has(r[0])) continue;
        let p = r.at(-1),
          l = Infinity,
          u = Infinity,
          b = -Infinity,
          a = -Infinity;
        for (let j = 0; j < p.length; j += 2) {
          l = Math.min(l, p[j]);
          b = Math.max(b, p[j]);
          u = Math.min(u, p[j + 1]);
          a = Math.max(a, p[j + 1]);
        }
        if (
          l > (x + 525) * 10 ||
          b < (x - 525) * 10 ||
          u > (z + 525) * 10 ||
          a < (z - 525) * 10
        )
          continue;
        let q = r.slice();
        q[q.length - 1] = p.map((n) => n / 10);
        map.set(q[0], q);
      }
    return [...map.values()];
  });
  raw = [];
  s.pits = [];
  for (let r of cells(x, z))
    if (Math.abs(r[0] - x) < 525 && Math.abs(-r[1] - z) < 525)
      (r[2] === 2 ? s.pits : raw).push(info(r));
  if (s.sel && Math.hypot(s.sel.x - x, s.sel.z - z) > 350) s.sel = null;
  if (
    (s.a || s.b) &&
    [s.a, s.b].some(
      (p) => p && Math.max(Math.abs(p.x - x), Math.abs(p.z - z)) > 470,
    )
  ) {
    s.a = s.b = null;
    s.routes = [];
    action = "";
    tell("已離開步行分析範圍");
    if (s.mode === 0) walk();
  }
  s.ground?.rebuild();
  s.pool = field(s);
  v.lampGeometry();
  s.localBld = s.bld;
  s.source = "OSM";
  s.missed = missed;
  base(bg, s);
  v.buildings();
  refresh();
  sun();
  models(stamp);
  if (s.mode === 4) pulse();
  if (
    s.mode === -1 &&
    !s.sel &&
    (!s.observation ||
      Math.hypot(s.observation.x - x, s.observation.z - z) > 525)
  )
    clearCard();
  ready = true;
}
let worker,
  job = 0;
function status() {
  text(
    "status",
    "樹木 " +
      raw.length.toLocaleString() +
      " 株　·　路燈 " +
      (s.lampError ? "—" : s.lamps.length.toLocaleString() + " 筆"),
  );
}
function models(stamp) {
  let id = ++job;
  if (!s.official || !s.build || !navigator.onLine || !window.Worker) {
    if (worker) {
      worker.terminate();
      worker = null;
    }
    s.source = !s.build ? "隱藏建物" : s.official ? "OSM 備援" : "OSM";
    status();
    return;
  }
  let out = [];
  function fallback() {
    if (stamp !== token || job !== id) return;
    s.source = "OSM 備援";
    status();
  }
  try {
    worker ??= new Worker("./white.js");
    worker.onerror = () => {
      worker?.terminate();
      worker = null;
      fallback();
    };
    s.source = "OSM · 白模載入中";
    status();
    worker.onmessage = ({ data: d }) => {
      if (stamp !== token || job !== id || d.id !== id) return;
      if (d.error) return fallback();
      for (let part of d.data) out.push(part);
      if (!d.final) {
        s.source = "OSM · 白模 " + d.done + "/" + d.total;
        status();
        return;
      }
      if (!out.length || d.failed > Math.max(1, d.total * 0.1))
        return fallback();
      s.source =
        "都發局 2025" +
        (d.failed ? " 部分" : "") +
        " · " +
        out.length.toLocaleString() +
        " 件";
      s.bld = out;
      v.buildings();
      sun();
      status();
    };
    worker.postMessage({ id, x: s.cx, z: s.cz, mobile: innerWidth < 850 });
  } catch {
    fallback();
  }
}
addEventListener("online", () => {
  if (ready && s.source.includes("OSM")) models(token);
});
function panel(title, h, code = "CANOPY   /   02") {
  openCard();
  $("panel").innerHTML =
    '<div class="line"><div><div class="eyebrow">' +
    esc(code) +
    "</div><h2>" +
    esc(title) +
    '</h2></div><div class="fold"><button id="fold" aria-label="收合資訊">⌄</button><button id="dismiss" aria-label="關閉">✕</button></div></div>' +
    h;
  on("fold", () => $("restore").click());
  on("dismiss", () => mode(-1));
  $("panel").scrollTop = 0;
}
function stats(pairs) {
  return (
    '<div class="stats">' +
    pairs
      .map(
        ([k, v]) =>
          "<div><small>" + esc(k) + "</small><b>" + esc(v) + "</b></div>",
      )
      .join("") +
    "</div>"
  );
}
function external(t) {
  return (
    '<div class="row"><button data-visit="walk" data-x="' +
    t.x +
    '" data-z="' +
    t.z +
    '"><svg class="visitIcon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="14" cy="4" r="2"/><path d="M5 13l2-4 5-2 3 5 4 1M12 8l-2 6 4 3 1 5M9 16l-4 5"/></svg>步行</button><a class="street391" target="_blank" rel="noopener noreferrer" aria-label="在外部 Google 地圖開啟街景" href="https://www.google.com/maps/@?api=1&amp;map_action=pano&amp;viewpoint=' +
    encodeURIComponent(
      geo(t)
        .map((value) => value.toFixed(7))
        .join(","),
    ) +
    '"><svg class="visitIcon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6Q12 10 21 6V19Q12 15 3 19ZM4 16l5-5 4 4 3-2 4 3"/><circle cx="16" cy="10" r=".7"/></svg>街景 ↗</a></div>'
  );
}
import { mapsEmbedKey } from "./config.js";
function embedWalk(p) {
  const origin = $("origin32").value.trim();
  if (!origin) return $("origin32").focus();
  const params = new URLSearchParams({
    key: mapsEmbedKey,
    language: "zh-TW",
    destination: geo(p).join(","),
    origin,
    mode: "walking",
  });
  const frame = document.createElement("iframe");
  frame.title = "Google 步行路線";
  frame.referrerPolicy = "strict-origin-when-cross-origin";
  frame.src = "https://www.google.com/maps/embed/v1/directions?" + params;
  frame.allowFullscreen = true;
  $("embed32").replaceChildren(frame);
}
document.addEventListener("click", (e) => {
  const b = e.target.closest('[data-visit="walk"]');
  if (!b) return;
  const p = { x: +b.dataset.x, z: +b.dataset.z };
  modal(
    "步行",
    (s.player ? "<p>使用原圖功能會離開第三人稱視角。</p>" : "") +
      '<button id="local32">在原圖點選起點</button><button id="gps32">以我的位置為起點</button><p>已設好終點。限目前街廓，按附近路網估算，請依現場通行狀況行走。</p>' +
      (mapsEmbedKey
        ? '<hr><input id="origin32" placeholder="輸入出發地址" aria-label="出發地址"><button id="online32">Google 步行路線</button><small>點選後將查詢位置傳至 Google。若無路線，請使用上方原圖功能。</small><div id="embed32"></div>'
        : ""),
  );
  if (mapsEmbedKey) $("online32").onclick = () => embedWalk(p);
  function begin(a) {
    close();
    if (s.player) $("quit36").click();
    mode(-1);
    s.b = p;
    s.a = a;
    s.ri = 0;
    mode(0);
    action = a ? "" : "start32";
    walk();
    const c = a ? { x: (a.x + p.x) / 2, z: (a.z + p.z) / 2 } : p;
    v.fly(c, a ? clamp(dist(a, p) * 1.9, 160, 670) : 350, 0, 0.1, true);
    if (!a) tell("已鎖定終點，請在原圖點選起點");
  }
  $("local32").onclick = () => begin(null);
  $("gps32").onclick = () => {
    const el = $("gps32");
    if (!navigator.geolocation) {
      el.textContent = "定位不可用，請點選起點";
      return;
    }
    el.textContent = "定位中…";
    el.disabled = true;
    const fail = () => {
      el.textContent = "無法定位或超出街廓，請點選起點";
      el.disabled = false;
    };
    navigator.geolocation.getCurrentPosition(
      ({ coords: c }) => {
        if (!el.isConnected || !el.closest("dialog").open) return;
        const a = local(c.latitude, c.longitude);
        if (Math.max(Math.abs(a.x - s.cx), Math.abs(a.z - s.cz)) > 465)
          return fail();
        begin(a);
      },
      fail,
      { timeout: 9000, enableHighAccuracy: true },
    );
  };
});
document
  .querySelector("dialog")
  .addEventListener("close", () => $("embed32")?.replaceChildren());
async function select(t, fly = false) {
  if (s.player) fly = false;
  if (!t) return;
  if (s.mode !== 3) mode(-1, true);
  if (fly) {
    v.fly(t, 205, -0.42, 0.83, true);
    await load(t.x, t.z);
  }
  t = s.trees.find((r) => r.id === t.id) || t;
  s.sel = t;
  text("mark", t.name);
  sun();
  if (s.mode === 3) {
    action = "";
    sim();
    sun();
    return;
  }
  let pit = t.kind === 2;
  panel(
    t.name,
    goldCard(t.gold, esc) +
      "<small>" +
      esc([t.district, t.place, t.note].filter(Boolean).join(" · ")) +
      "</small>" +
      (pit ? "" : '<div id="portrait">讀取樹形圖例…</div>') +
      stats([
        [pit ? "周長 m" : "樹高 m", pit || t.valid ? t.height : "待核"],
        [
          pit ? "面積 m²" : "胸徑 cm",
          pit || (t.diam > 0 && t.diam <= 300) ? t.diam : "待核",
        ],
        [
          "50m 內",
          s.trees.filter((a) => a.id !== t.id && dist(a, t) < 50).length +
            " 株",
        ],
      ]) +
      external(t) +
      (!pit
        ? '<div class="row"><button id="treeWild">樹旁動物調查 · 250 m</button></div>'
        : "") +
      '<div class="row"><button id="detail" hidden>紀錄</button>' +
      (s.gl && !pit ? '<button id="focus">近看</button>' : "") +
      (!pit && !t.plan
        ? '<button id="collect" class="primary">' +
          (book.has(t.id) ? "★ 已收藏" : "☆ 收藏圖鑑") +
          "</button>"
        : "") +
      "</div>",
    (t.gold?.status === "new"
      ? "受保護樹木"
      : pit
        ? "樹穴"
        : t.plan
          ? "模擬"
          : t.kind
            ? "公園樹"
            : "行道樹") +
      "　" +
      t.id,
  );
  if (!pit && !card(t, +s.date.slice(5, 7), modal))
    $("portrait").textContent = "樹籍名稱待核，暫無成樹示意。";
  on("treeWild", () => wildIndex(t));
  on("focus", () => {
    v.inspect(t);
    clearCard();
  });
  on("collect", () => {
    if (book.has(t.id)) book.delete(t.id);
    else book.add(t.id);
    save("book", [...book]);
    text("collect", book.has(t.id) ? "★ 已收藏" : "☆ 收藏圖鑑");
  });
  on("detail", () =>
    modal(
      t.name,
      '<a target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=' +
        geo(t).join("%2C") +
        '">Google Maps ↗</a><p>' +
        esc(t.id) +
        "<br>原值　" +
        t.height +
        " / " +
        t.diam +
        "<br>調查　" +
        esc(t.survey || "未提供") +
        "<br>更新　" +
        esc(t.updated || "未提供") +
        "<br>WGS84　" +
        geo(t)
          .map((n) => n.toFixed(6))
          .join(", ") +
        "</p>" +
        external(t),
    ),
  );
}
function tap(p, t, lamp) {
  const other = region(p);
  if (!s.player && other && other !== zone && dist(p, startPoint) > 15)
    return cross(other, p);
  if (!ready) return;
  if (action) {
    if (Math.max(Math.abs(p.x - s.cx), Math.abs(p.z - s.cz)) > 465)
      return tell("請先將位置移至畫面中心附近");
    if (action === "plant") return plant(p);
    if (action === "start32") {
      s.a = p;
      action = "";
      walk();
      sun();
      return;
    }
    s[action] = p;
    action = action === "a" ? "b" : "";
    walk();
    sun();
    return;
  }
  if (!s.gl && s.lights) lamp = s.lamps.find((l) => dist(l, p) < 3);
  if (lamp) {
    mode(-1);
    panel(
      "路燈 " + lamp.id,
      stats([
        ["桿高 m", lamp.h + (lamp.ok ? "" : "*")],
        ["燈數", lamp.n],
        ["估計 W", Math.round(lamp.sum)],
      ]) +
        "<p>" +
        esc(lamp.dist) +
        "區 · " +
        esc(
          lamp.kinds.map((k) => k[0] + " " + k[1] + "W").join(" / ") ||
            "燈型未填",
        ) +
        "<br>使用年 " +
        esc(lamp.year || "未填") +
        " · " +
        esc(lamp.updated.slice(0, 10)) +
        "</p><p>" +
        (lamp.ok ? "" : "* 桿高依瓦數推估。") +
        (lamp.n > 30 ? "燈數異常，光效以 30 盞封頂。" : "") +
        "燈光為模擬，無即時亮滅或故障資料。</p>" +
        external(lamp),
      "TAIPEI  /  LIGHT",
    );
    return;
  }
  if (s.holes) {
    let pit = s.pits.find((a) => dist(a, p) < 3);
    if (pit) return select(pit);
  }
  if (!t)
    t = s.trees
      .filter((a) => dist(a, p) < Math.max(3, a.r))
      .sort((a, b) => dist(a, p) - dist(b, p))[0];
  if (t) return select(t);
  if (s.mode === 3) return tell("請先選擇「點地植樹」或點選樹冠");
  if (s.mode === 0) return;
  mode(-1);
}
function mode(i, skip = false) {
  if (s.mode === 1 && i !== 1) stopLens();
  if (i !== 2) {
    $("leaves").replaceChildren();
    if (breeze) wind();
  }
  s.mode = i;
  s.observation = null;
  action = "";
  s.sel = null;
  clearCard();
  if (i !== 0) {
    s.a = s.b = null;
    s.routes = [];
  }
  document
    .querySelectorAll("nav button")
    .forEach((b, j) => b.classList.toggle("active", +b.dataset.mode === i));
  if (i >= 0) [walk, lens, season, sim, pulse, hunter][i]();
  if (ready && !skip) sun();
}
document.querySelector("nav").innerHTML = labels
  .map((l, i) =>
    [3, 4].includes(i)
      ? ""
      : '<button data-mode="' +
        i +
        '"><svg viewBox="0 0 24 24"><path d="' +
        paths[i] +
        '"/></svg>' +
        l +
        "</button>",
  )
  .join("");
document
  .querySelectorAll("nav button")
  .forEach((b, i) => (b.onclick = () => ready && mode(+b.dataset.mode)));
function walk() {
  panel(
    "追逐樹蔭",
    '<div class="row"><button id="a" class="' +
      (action === "a" || action === "start32" ? "active" : "") +
      '">① 點地選起點</button><button id="b" class="' +
      (action === "b" ? "active" : "") +
      '">② 點地選終點</button></div><button id="example">試走大安森林公園 ↗</button><div id="routes"></div><p>取鄰近路網節點，限同一街區。推估樹冠與建物遮蔭，不保證人行道可通行。請依現場標誌行走。</p>',
    "01　/　SHADOW WALK",
  );
  for (let k of ["a", "b"])
    on(k, () => {
      action = k === "a" && s.b ? "start32" : k;
      walk();
      tell("請點地圖選擇" + (k === "a" ? "起點" : "終點"));
    });
  on("example", async () => {
    if (zone.id !== 3)
      return cross(zones[2], home(zones[2]), false, { example: 1 });
    if (s.sun.y <= 0) {
      $("time").value = 900;
      updateTime();
    }
    s.a = s.b = null;
    action = "";
    let p = { x: innerWidth < 700 ? 491 : 455, z: -180 };
    v.fly(
      p,
      innerWidth < 700
        ? Math.min(1280, Math.max(790, (565 * innerHeight) / innerWidth))
        : 600,
      0,
      0.035,
      true,
    );
    await load(p.x, p.z);
    s.a = { x: 310, z: -330 };
    s.b = { x: 620, z: -30 };
    sun();
  });
  routeResults();
}
function routeResults() {
  if (!$("routes")) return;
  $("routes").innerHTML =
    !s.a || !s.b
      ? "<p>" +
        (s.a
          ? "已選起點，請點選終點。"
          : !s.b
            ? "選擇起終點或試走範例。"
            : "已選終點，請點地圖選起點。") +
        "</p>"
      : !s.routes.length
        ? "<p>" + "60 m 內無可連通節點，請重選。" + "</p>"
        : s.routes
            .map(
              (r, i) =>
                '<div class="row"><button class="' +
                (s.ri === i ? "active" : "") +
                '" id="r' +
                i +
                '">' +
                ["最短", "舒適", "樹蔭"][i] +
                "　" +
                Math.round(r.length) +
                " m　" +
                Math.ceil(r.length / 75) +
                (s.sun.y > 0
                  ? " 分　遮蔭 " + Math.round(r.cover * 100) + "%"
                  : " 分　夜間") +
                "</button></div>",
            )
            .join("") +
          "<small>起終點接路距離 " +
          s.routes[0].offset.map(Math.round).join(" / ") +
          " m，未計入里程。</small>";
  s.routes.forEach((r, i) =>
    on("r" + i, () => {
      s.ri = i;
      routeResults();
      draw();
    }),
  );
}
function season() {
  panel(
    "四季時光機",
    '<div class="tags">' +
      Array.from(
        { length: 12 },
        (_, i) =>
          '<button id="m' +
          i +
          '" class="' +
          (+s.date.slice(5, 7) === i + 1 ? "active" : "") +
          '">' +
          (i + 1) +
          " 月</button>",
      ).join("") +
      '</div><p>已建檔的樹籍名稱依月模擬葉量、花果與樹影。非現地花況。</p><button id="seasons31">成樹圖鑑 · 480</button><p></p><button id="sound">' +
      (breeze ? "關閉風聲" : "開啟風聲") +
      "</button>",
    "03　/　SEASONS",
  );
  on("seasons31", () => library(modal, +s.date.slice(5, 7)));
  seasonFX();
  for (let i = 0; i < 12; i++)
    on("m" + i, () => {
      $("date").value =
        s.date.slice(0, 4) + "-" + String(i + 1).padStart(2, "0") + "-15";
      updateTime();
      season();
    });
}
let plantName = "樟樹",
  plantHeight = 6;
function sim() {
  panel(
    "植樹模擬",
    '<div class="row"><select id="species">' +
      ["樟樹", "榕樹", "楓香", "山櫻花", "阿勃勒"]
        .map((n) => "<option>" + n + "</option>")
        .join("") +
      '</select><input style="width:65px" id="height" type="number" min="1" max="35" value="' +
      plantHeight +
      '"> m<button id="plant">點地植樹</button></div><div class="row"><button id="undo">復原</button><button id="reset">重設方案</button></div>' +
      (s.sel
        ? "<small>已選 " +
          esc(s.sel.name) +
          '</small><div class="row"><button id="replace">套用樹種與高度</button><button id="cut">模擬移除</button></div>'
        : "<p>點樹冠可換樹或移除。</p>") +
      '<label>成長情境　<span id="years">' +
      s.years +
      '</span> 年後<input id="year" type="range" min="0" max="10" value="' +
      s.years +
      '"></label><b id="delta"></b><p>每年統一增高 0.28 m，僅供比較。' +
      changes.length +
      ' 項編輯保存在本機，切換模式仍套用。</p><div class="row"><button id="pipeline">管線 GeoJSON</button><button id="export">匯出方案</button></div><input hidden type="file" id="file" accept=".json,.geojson">',
    "04　/　SIMULATOR",
  );
  $("species").value = plantName;
  $("species").onchange = (e) => (plantName = e.target.value);
  $("height").onchange = (e) => (plantHeight = clamp(+e.target.value, 1, 35));
  on("plant", () => {
    action = "plant";
    tell("請在地面點選植樹位置");
  });
  on("cut", () => commit([...changes, { id: s.sel.id, del: true }]));
  on("replace", () => plant(s.sel, true));
  on("undo", () => {
    if (history.length) commit(history.pop(), false);
    else commit(changes.slice(0, -1), false);
  });
  on("reset", () => {
    s.years = 0;
    s.pipes = [];
    commit([]);
  });
  $("year").oninput = (e) => {
    s.years = +e.target.value;
    text("years", s.years);
    refresh();
    sun();
  };
  on("pipeline", () => $("file").click());
  $("file").onchange = async (e) => {
    try {
      let data = JSON.parse(await e.target.files[0].text()),
        p = [];
      for (let f of data.features) {
        let g = f.geometry;
        if (!g) continue;
        for (let line of g.type === "LineString"
          ? [g.coordinates]
          : g.type === "MultiLineString"
            ? g.coordinates
            : []) {
          if (!line.every(([a, b]) => a > 120 && a < 123 && b > 24 && b < 26))
            continue;
          p.push(
            line.flatMap(([a, b]) => {
              let v = local(b, a);
              return [v.x, v.z];
            }),
          );
        }
      }
      if (!p.length) throw Error();
      s.pipes = p;
      draw();
      tell("已載入 " + p.length + " 條線，粉紅色為平面投影");
    } catch {
      tell("請選 WGS84 GeoJSON 線圖層");
    }
  };
  on("export", () => {
    let a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify({ years: s.years, changes }, null, 2)], {
        type: "application/json",
      }),
    );
    a.download = "canopy-plan.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  });
}
function commit(list, keep = true) {
  if (keep) history.push(changes);
  changes = list;
  save("plan", changes);
  s.sel = null;
  action = "";
  refresh();
  sim();
  sun();
}
function plant(p, replace = false) {
  if (!replace && s.bld.some((b) => contains(b[3], p.x, p.z)))
    return tell("植樹點位於建物內，請重選");
  let gap = Math.min(
    ...s.trees.filter((t) => t.id !== p.id).map((t) => dist(t, p)),
  );
  commit([
    ...changes,
    {
      id: replace ? p.id : "P" + Date.now(),
      x: p.x,
      z: p.z,
      kind: 1,
      plan: true,
      name: plantName,
      height: plantHeight,
      diam: 20,
      place: "模擬植栽",
    },
  ]);
  let near = false;
  for (let line of s.pipes)
    for (let i = 2; i < line.length; i += 2) {
      let x = line[i - 2],
        z = line[i - 1],
        u = line[i] - x,
        v = line[i + 1] - z,
        k = clamp(((p.x - x) * u + (p.z - z) * v) / (u * u + v * v || 1), 0, 1);
      if (Math.hypot(p.x - x - u * k, p.z - z - v * k) < 2) near = true;
    }
  tell(
    (near ? "管線平距小於 2m，請查核。" : "") +
      (isFinite(gap) ? "最近鄰樹 " + gap.toFixed(1) + "m" : "已加入"),
  );
}
function pulse() {
  let a = s.trees.filter((t) => dist(t, v.target) < 200),
    freq = {},
    old = 0,
    carbon = 0,
    n = 0;
  for (let t of a) {
    freq[t.name] = (freq[t.name] || 0) + 1;
    if (
      !t.plan &&
      t.survey &&
      Date.parse(t.survey) < Date.now() - 5 * 365.25 * 86400000
    )
      old++;
    if (t.valid && t.diam > 0 && t.diam <= 300) {
      carbon += Math.PI * (t.diam / 200) ** 2 * t.h * 0.45 * 0.55 * 0.47;
      n++;
    }
  }
  let list = Object.entries(freq).sort((a, b) => b[1] - a[1]);
  panel(
    "城市森林脈動",
    stats([
      ["200m 內", a.length + " 株"],
      ["名稱", list.length],
      ["調查逾 5 年", old],
    ]) +
      list
        .slice(0, 5)
        .map(
          ([n, k]) =>
            '<div class="stat"><div class="line">' +
            esc(n) +
            "<small>" +
            k +
            " 株 · " +
            ((k * 100) / a.length).toFixed(1) +
            '%</small></div><div class="bar"><div style="width:' +
            (k * 100) / a.length +
            '%"></div></div></div>',
        )
        .join("") +
      "<p>40m 網格由黃至綠表示株數由少至多。拖曳地圖更新中心統計。</p><b>樹幹碳量粗估 " +
      carbon.toFixed(1) +
      " t C</b><p>有效 " +
      n +
      " 株，幹材積 × 假設密度及碳比例，非碳權或年吸碳量。</p>",
    "05　/　FOREST PULSE",
  );
}
function seasonTarget() {
  return ["櫻", "阿勃勒", "榕", "楓香"][
    Math.floor((+s.date.slice(5, 7) - 1) / 3)
  ];
}
async function hunter() {
  if (!clusters) {
    panel("樹木獵人", "載入圖鑑…");
    await ensureCity();
    if (s.mode !== 5) return;
  }
  const collected = await lookup([...book]);
  if (s.mode !== 5) return;
  let a = collected.map(([id, x, z, name]) => ({
      name,
      district: zones[id - 1].name,
    })),
    types = new Set(a.map((t) => t.name)),
    ds = new Set(a.map((t) => t.district));
  panel(
    "樹木獵人",
    stats([
      ["收藏", a.length],
      ["樹種名稱", types.size],
      ["行政區", ds.size + "/12"],
    ]) +
      [
        ["初見森林", a.length >= 1],
        ["五木成林", types.size >= 5],
        ["臺北走透透", ds.size >= 12],
        ["親子任務 · 找榕樹和樟樹", types.has("榕樹") && types.has("樟樹")],
        [
          "本季尋樹 · " + seasonTarget(),
          a.some((t) => t.name.includes(seasonTarget())),
        ],
      ]
        .map(
          ([n, b]) =>
            '<div class="stat">' + (b ? "🏅" : "○") + "　" + n + "</div>",
        )
        .join("") +
      '<p>點選真實樹木，收藏後解鎖。可遠端探索，不代表實地打卡。</p><button id="list">開啟我的圖鑑</button>',
    "06　/　TREE HUNTER",
  );
  on("list", () => search(true));
  let task = document.createElement("button");
  task.textContent = "找本季樹種";
  $("panel").append(task);
  task.onclick = () => {
    search();
    $("query").value = seasonTarget();
    $("query").oninput();
  };
}
function updateActivity() {
  const el = $("activity34");
  if (el)
    el.textContent =
      "模擬 " +
      String(Math.floor(s.time / 60)).padStart(2, "0") +
      ":" +
      String(s.time % 60).padStart(2, "0") +
      "　" +
      indicator(el.dataset.name, s.sun?.y ?? 1);
}
function surveyNote(r) {
  if (r.length < 10) return "";
  return '<p class="surveyNote">' + (r[10] ? '<strong>此座標對應多個樣區，位置僅供參考。</strong><br>' : "") + esc(r[7]) +
    '<br>來源檔名年度標記「' + (r[9] === 0 ? '2024－下' : '2025－上') +
    '」，依實際調查日歸年。' + (r[8] > 1 ? '相同原始列共 ' + r[8] + ' 筆，合併顯示，數量未加總。' : '') + '</p>';
}
function animalCard(a) {
  mode(-1);
  s.observation = a;
  a.picked = true;
  const [n, k, date, count, method, uncert, time] = a.rows[a.index],
    family = ["snake", "turtle"].includes(k) ? "爬蟲綱" : "鳥綱";
  if (a.area)
    panel(
      n,
      `<div class="obs">哺乳類　·　${a.district}　·　${a.area}</div>
 <div id="portrait"></div><button class="primary" id="watchAnimal">3D 觀察　·　四足行走與嗅探</button>
 <div class="row"><button id="prevAnimal">‹ 上一種</button><button id="allAnimal">全市圖鑑</button><button id="nextAnimal">下一種 ›</button></div>
 <p>自動相機監測報導 · ${a.publication} 發布。僅示意區域，模型位置與動作為模擬，本圖不標示相機位置、觀測日期或數量。</p>
 <div class="row"><a target="_blank" rel="noopener" href="${a.url}">查閱市府原文 ↗</a></div>`,
      "MAMMALIA　/　區域示意",
    );
  else
    panel(
      n,
      '<div class="obs">' +
        family +
        "　·　" +
        esc(method) +
        "　·　不準度 " +
        esc(uncert || "未載") +
        "</div>" +
        stats([
          ["調查日期", date.slice(4, 6) + "/" + date.slice(6)],
          ["原列數量", count],
          ["同點紀錄", a.rows.length],
        ]) +
        '<button class="primary" id="watchAnimal">◉　3D 觀察　·　' +
        actions[catalog[n].mode] +
        '</button><div class="row"><button id="prevAnimal">‹ 上一筆</button><button id="allAnimal">全市圖鑑</button><button id="nextAnimal">下一筆 ›</button></div>' +
        surveyNote(a.rows[a.index]) + "<p>" + date.slice(0,4) + " 年調查紀錄 " +
        (a.index + 1) +
        " / " +
        a.rows.length +
        " · 動態路徑為模擬，非即時位置。</p>" +
        '<div id="portrait"></div>' +
        external(a) +
        '<div class="row"><a href="https://commons.wikimedia.org/wiki/Special:MediaSearch?type=image&search=' +
        encodeURIComponent(n) +
        '" target="_blank" rel="noopener">物種影像 ↗</a><a target="_blank" rel="noopener" href="https://data.taipei/dataset/detail?id=084c5d95-7e9f-49ad-8ab9-d741a9564189">臺北市動保處 ↗</a></div>',
      "WILDLIFE  /  " + date.slice(0,4),
    );
  for (const [id, d] of [
    ["prevAnimal", -1],
    ["nextAnimal", 1],
  ]) {
    $(id).disabled = a.rows.length === 1;
    on(id, () => {
      a.index = (a.index + d + a.rows.length) % a.rows.length;
      animalCard(a);
    });
  }
  const strip = document.createElement("div");
  strip.className = "activity34";
  strip.id = "activity34";
  strip.dataset.name = n;
  $("watchAnimal").before(strip);
  updateActivity();
  on("watchAnimal", () => showcase(n, modal, s.sun?.y ?? 1));
  portrait(n, modal, true);
  if (!a.area) {
    const nearby = s.trees
      .filter((t) => t.kind !== 2 && dist(t, a) <= 250)
      .sort((x, y) => dist(x, a) - dist(y, a));
    if (nearby.length) {
      const b = document.createElement("button");
      b.textContent =
        "調查點旁的樹 · " +
        nearby[0].name +
        "　" +
        Math.round(dist(a, nearby[0])) +
        " m";
      b.onclick = () => select(nearby[0], true);
      $("panel").append(b);
    }
  }
  on("allAnimal", wildIndex);
  v.draw();
}
async function wildIndex(anchor = null) {
  if (!ready) return tell("正在載入行政區");
  await s.faunaReady;
  const near = Number.isFinite(anchor?.x) && !anchor?.target;
  let localOnly = false,
    sites;
  try {
    const global = await get("zones/animals.json");
    sites = [
      ...s.sites,
      ...[...global, ...mammals].filter((a) => a.zone !== zone.id),
    ];
  } catch {
    localOnly = true;
    sites = [...s.sites, ...mammals.filter((a) => a.zone !== zone.id)];
  }
  let supplemental = true;
  try {
    sites.push(...(await get("zones/survey.json")).filter(a => !localOnly || a.zone === zone.id));
  } catch { supplemental = false; }
  const items = sites
    .flatMap((a) =>
      a.rows.map((r, i) => ({
        a,
        r,
        i,
        d: dist(a, near ? anchor : v.target),
        district: a.district || zones[a.zone - 1].name,
      })),
    )
    .filter((o) => !near || (!o.a.area && o.d <= 250))
    .sort((a, b) => a.d - b.d);
  modal(
    near ? "樹旁 250 m · 動物調查" : "動物圖鑑",
    '<input id="query" aria-label="搜尋圖鑑" placeholder="搜尋行政區、物種或樣區"><div class="surveyYear"><label for="year392">調查年度</label><select id="year392"><option value="">全部年度及監測區域</option><option>2025</option><option>2024</option></select></div><p>' +
      (supplemental ? "" : "補充鳥類索引未載入。") + (localOnly ? "全市索引未載入，僅顯示本區調查與補充資料。" : "") +
      (near
        ? '僅計入 2024、2025 年調查點，無法證明棲息於這株樹。<button id="entire">全市圖鑑</button>'
        : "行政區依原始座標判定，可能與樣區文字不同。2025 年相同列合併顯示，筆數不代表個體數。哺乳類僅示意監測區域。") +
      '</p><div id="results"></div>',
  );
  on("entire", () => wildIndex());
  const norm = (t) => t.replaceAll("台", "臺"),
    kinds = { mammal: "哺乳類", turtle: "爬蟲類", snake: "爬蟲類" };
  const category = (o) => kinds[o.r[1]] || "鳥類";
  function list() {
    const q = norm($("query").value.trim()),
      rows = items.filter((o) =>
        (!$("year392").value || (!o.a.area && o.r[2].startsWith($("year392").value))) &&
        q
          .split(/\s+/)
          .every((w) =>
            norm(
              [category(o), o.district, o.r[0], o.a.area || "", o.r[2], o.r[7] || ""].join(" "),
            ).includes(w),
          ),
      ),
      box = $("results");
    box.textContent = rows.length
      ? new Set(rows.map((o) => o.r[0])).size + " 種 · " + rows.length + " 筆"
      : "查無符合的紀錄";
    function group(parent, subset, level) {
      const groups = new Map();
      for (const o of subset) {
        const key = [category(o), o.district, o.r[0]][level];
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(o);
      }
      for (const [key, part] of groups) {
        const branch = document.createElement("details"),
          label = document.createElement("summary");
        branch.className = "group32 level" + level;
        label.textContent =
          key +
          "　" +
          (level === 2
            ? part.length + " 筆" + (part[0].a.survey ? " · 僅調查" : "")
            : new Set(part.map((o) => o.r[0])).size + " 種");
        branch.append(label);
        parent.append(branch);
        function fill() {
          if (branch.children.length > 1) return;
          if (level < 2) return group(branch, part, level + 1);
          for (const { a, r, i, d } of part) {
            const b = document.createElement("button"),
              small = document.createElement("small");
            const [lat, lon] = geo(a);
            b.textContent = a.area
              ? a.area + " · 區域示意"
              : lat.toFixed(4) + "° N　" + lon.toFixed(4) + "° E";
            small.textContent = a.area
              ? "市府發布 " + a.publication
              : r[2] +
                " · " +
                r[3] +
                "（原列） · 距" +
                (near ? "樹木" : "視心") +
                " " +
                Math.round(d) +
                " m";
            b.append(small);
            branch.append(b);
            b.onclick = async () => {
              if (a.survey) {
                const prev = $("query").value, year = $("year392").value;
                modal(r[0], '<p>鳥綱 · 調查紀錄，無 3D 模型</p><p>' + esc(zones[a.zone-1].name) +
                  ' · ' + lat.toFixed(5) + '° N · ' + lon.toFixed(5) + '° E</p><p>' +
                  r[2].slice(0,4) + '/' + r[2].slice(4,6) + '/' + r[2].slice(6) +
                  ' · 原列數量 ' + r[3] + ' · ' + esc(r[4]) + ' · 不準度 ' + esc(r[5]) +
                  '</p>' + surveyNote(r) + '<div class="row"><button id="back392">返回圖鑑</button><button id="loc392">前往調查點</button></div><p><a href="https://data.taipei/dataset/detail?id=084c5d95-7e9f-49ad-8ab9-d741a9564189" target="_blank" rel="noopener">臺北市動保處 ↗</a></p>');
                on("back392",async () => {
                  await wildIndex(near ? anchor : null);
                  $("query").value=prev; $("year392").value=year; $("query").oninput();
                });
                on("loc392",async () => {
                  close();
                  if (a.zone !== zone.id) return cross(zones[a.zone-1],a);
                  mode(-1); v.fly(a,130,-0.35,0.78,true); await load(a.x,a.z);
                  tell(r[0] + " · 調查點，非即時位置");
                });
                return;
              }
              close();
              if (a.zone !== zone.id)
                return cross(zones[a.zone - 1], a, false, {
                  animal: a.num,
                  row: i,
                });
              mode(-1);
              s.wild = true;
              a.picked = true;
              a.index = i;
              s.sites = [a, ...s.sites.filter((t) => t !== a)];
              v.fly(a, 130, -0.35, 0.78, true);
              await load(a.x, a.z);
              animalCard(a);
            };
          }
        }
        branch.ontoggle = () => {
          if (branch.open) fill();
        };
        if (
          q &&
          (level < 2 ||
            rows.length < 100 ||
            part.some((o) => norm(o.r[0]) === q))
        ) {
          branch.open = true;
          fill();
        }
      }
    }
    group(box, rows, 0);
  }
  $("query").oninput = list;
  $("year392").onchange = list;
  list();
}
on("fauna", wildIndex);
function search(saved = false) {
  modal(
    saved ? "收藏圖鑑" : "探索臺北",
    '<input id="query" placeholder="路名、公園、樹種或編號"><div class="tags"><button id="parkGuide">公園指南 · 設施與入口</button><button id="gold35">★ 受保護樹木</button><button id="guide31">成樹圖鑑 · 480</button>' +
      [zone.park, "仁愛路四段", "臺北101", "青年公園", "山櫻花"]
        .map((k, i) => '<button id="poi' + i + '">' + k + "</button>")
        .join("") +
      '</div><div id="results"></div>',
  );
  on("parkGuide", () => location.assign("parks.html?d=" + zone.id));
  on("gold35", () => goldList());
  on("guide31", () => library(modal, +s.date.slice(5, 7)));
  let wait;
  const box = $("results");
  async function list() {
    if (!clusters) {
      box.textContent = "讀取本區樹籍…";
      await ensureCity();
    }
    if ($("results") !== box || !box.closest("dialog").open) return;
    let q = $("query").value.trim().toUpperCase().split(/\s+/);
    let a = rows.filter(
      (r) =>
        (!saved || book.has(r[3])) &&
        q.every((k) => (r[3] + D[r[4]] + D[r[5]] + D[r[6]]).includes(k)),
    );
    let dist2 = (r) => (r[0] - v.target.x) ** 2 + (-r[1] - v.target.z) ** 2;
    a.sort((u, v) => dist2(u) - dist2(v));
    text("results", zone.name + " " + a.length + " 筆 · 鄰近前 60 筆");
    if (q[0] || saved) otherMatches(q, saved, box);

    for (let r of a.slice(0, 60)) {
      let t = info(r),
        b = document.createElement("button");
      b.innerHTML =
        esc(t.name + " · " + t.place) + "<small>" + esc(t.id) + "</small>";
      b.onclick = () => {
        close();
        if (t.kind === 2) s.holes = true;
        mode(-1);
        select(t, true);
      };
      $("results").append(b);
    }
  }
  $("query").oninput = () => {
    clearTimeout(wait);
    wait = setTimeout(list, 200);
  };
  for (let i = 0; i < 5; i++)
    on("poi" + i, () => {
      if (i === 2) {
        close();
        mode(-1);
        let p = local(25.03397, 121.56447);
        if (zone.id !== 2) return cross(zones[1], p);
        v.fly(p, 330, 0.6, 0.85, true);
        load(p.x, p.z);
        return;
      }
      $("query").value = $("poi" + i).textContent;
      list();
    });
  if (saved) list();
  $("query").focus();
}
on("search", () => ready && search());
on("home", () => {
  if (!ready) return;
  jump(home(zone));
});
function locate(cb) {
  if (!navigator.geolocation) return tell("此裝置無法定位");
  navigator.geolocation.getCurrentPosition(
    ({ coords: c }) => cb(local(c.latitude, c.longitude), c.accuracy),
    () => tell("無法取得位置，請確認定位權限"),
    { enableHighAccuracy: true, timeout: 10000 },
  );
}
on("where", () =>
  locate(async (p, e) => {
    const d = region(p);
    if (!d) return tell("目前位置在臺北市界外");
    if (d !== zone) return cross(d, p, false, { pin: 1 });
    s.pin = p;
    $("pin30").textContent = "目前位置";
    await ensureCity();
    let best = 400,
      r;
    for (let a of cells(p.x, p.z)) {
      if (a[2] === 2) continue;
      let d = Math.hypot(a[0] - p.x, -a[1] - p.z);
      if (d < best) {
        best = d;
        r = a;
      }
    }
    if (!r) return tell("400m 內沒有樹籍紀錄");
    mode(-1);
    select(info(r), true);
    tell(
      "最近樹籍約 " +
        Math.round(best) +
        " m · 定位誤差約 " +
        Math.round(e) +
        " m",
    );
  }),
);
let heading = 0,
  watch,
  stream,
  nearby = [],
  anchor,
  orientation = false,
  session = 0;
function orient(e) {
  let a =
    e.webkitCompassHeading ??
    (e.absolute && e.alpha != null ? 360 - e.alpha : null);
  if (a == null) return;
  heading = a;
  orientation = true;
  labelsAR();
}
function labelsAR() {
  let dir = (heading + Number($("adjust").value) + 360) % 360;
  text(
    "bearing",
    (orientation ? "羅盤" : "手動方位") + " " + Math.round(dir) + "°",
  );
  $("labels").replaceChildren();
  let count = 0;
  for (let [t, d, a] of nearby) {
    let angle = ((a - dir + 540) % 360) - 180;
    if (Math.abs(angle) > 32) continue;
    let b = document.createElement("button");
    b.textContent = t.name + " · " + Math.round(d) + "m";
    b.style.left = clamp(50 + angle * 1.28, 17, 83) + "%";
    b.style.top = 12 + count * 10 + "%";
    b.onclick = () => {
      stopLens();
      select(t, true);
    };
    $("labels").append(b);
    if (++count === 6) break;
  }
}
async function scan(p, err) {
  let id = session;
  if (err !== null) await ensureCity();
  if (id !== session) return;
  nearby = [];
  for (let a of cells(p.x, p.z)) {
    let dx = a[0] - p.x,
      dz = -a[1] - p.z;
    if (a[2] === 2 || Math.abs(dx) > 90 || Math.abs(dz) > 90) continue;
    let d = Math.hypot(dx, dz);
    if (d < 90) nearby.push([info(a), d, Math.atan2(dx, -dz) / deg]);
  }
  nearby.sort((a, b) => a[1] - b[1]);
  text(
    "accuracy",
    (err == null ? "地圖中心預覽" : "定位誤差約 " + Math.round(err) + "m") +
      " · 周圍 " +
      nearby.length +
      " 株 · 方位提示，非精準對位",
  );
  labelsAR();
}
function stopLens() {
  session++;
  stream?.getTracks().forEach((t) => t.stop());
  stream = null;
  document.querySelector("video").srcObject = null;
  if (watch !== undefined) navigator.geolocation.clearWatch(watch);
  watch = undefined;
  for (let k of ["deviceorientationabsolute", "deviceorientation"])
    removeEventListener(k, orient);
  $("lens").hidden = true;
}
on("exit", stopLens);
$("adjust").oninput = labelsAR;
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    stopLens();
    if (breeze) wind();
    if (play) $("play").click();
  }
});
function lens() {
  panel(
    "森林透視鏡",
    '<p>直立手機，開啟後鏡頭、定位和方向。顯示前方 90m 內的樹木，可手動校正方向。影像不會上傳。</p><div class="row"><button id="start" class="primary">開啟鏡頭</button><button id="preview">方位預覽</button></div>',
    "02　/　FOREST LENS",
  );
  on("preview", () => {
    $("lens").hidden = false;
    heading = 0;
    orientation = false;
    scan(v.target, null);
  });
  on("start", async () => {
    let id = ++session;
    orientation = false;
    heading = 0;
    try {
      if (window.DeviceOrientationEvent?.requestPermission)
        await DeviceOrientationEvent.requestPermission();
    } catch {}
    try {
      if (id !== session) return;
      let st = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
        audio: false,
      });
      if (id !== session) {
        st.getTracks().forEach((t) => t.stop());
        return;
      }
      stream = st;
      document.querySelector("video").srcObject = st;
      $("lens").hidden = false;
      text("accuracy", "定位中…");
      $("labels").replaceChildren();
      for (let k of ["deviceorientationabsolute", "deviceorientation"])
        addEventListener(k, orient);
      watch = navigator.geolocation.watchPosition(
        ({ coords: c }) => scan(local(c.latitude, c.longitude), c.accuracy),
        () => text("accuracy", "無法取得位置，請檢查定位權限"),
        { enableHighAccuracy: true },
      );
    } catch {
      stopLens();
      tell("無法啟用鏡頭或定位，可使用方位預覽");
    }
  });
}
on("layers", () => {
  if (!ready) return;
  modal(
    "圖層與資料品質",
    [
      ["official", "優先串流都發局 2025 白模"],
      ["lights", "路燈與夜間光照"],
      ["wild", "動物調查與監測區域"],
      ["breeze", "自然風 · 樹冠輕搖（尊重系統減少動態設定）"],
      ["build", "三維建物與建物遮蔭"],
      ["guess", "納入缺值建物（藍灰色 9m）"],
      ["holes", "樹穴位置（橘框）"],
    ]
      .map(
        ([k, l]) =>
          '<label><input id="layer-' +
          k +
          '" type="checkbox" ' +
          (s[k] ? "checked" : "") +
          "> " +
          l +
          "</label>",
      )
      .join("") +
      "<p>來源 " +
      esc(s.source) +
      "<br>本區備援 OSM 高度標記 " +
      s.localBld.filter((a) => a[2] === 2).length +
      " 棟 · 樓層推估 " +
      s.localBld.filter((a) => a[2] === 1).length +
      " 棟 · 缺值 " +
      s.localBld.filter((a) => !a[2]).length +
      ' 棟。關閉缺值圖層會同步排除其影子。</p><button id="lookWall">近看附近外牆</button><button id="back">回本區公園</button>',
  );
  for (let k of [
    "build",
    "guess",
    "holes",
    "official",
    "lights",
    "wild",
    "breeze",
  ])
    $("layer-" + k).onchange = (e) => {
      s[k] = e.target.checked;
      if (k === "breeze") {
        v.draw();
        localStorage.setItem("canopyWind", s.breeze ? "on" : "off");
        return;
      }
      if (k === "build" || k === "official") {
        s.bld = s.localBld;
        models(token);
      }
      v.buildings();
      sun();
    };
  $("lookWall").hidden = !s.gl;
  on("lookWall", () => {
    close();
    if (!s.build) return tell("請先開啟三維建物圖層");
    let b = null,
      min = Infinity;
    for (const r of s.bld) {
      if (!(r[2] || s.guess) || r[1] < 8) continue;
      const d = Math.hypot(r[3][0] - v.target.x, r[3][1] - v.target.z);
      if (d < min) {
        b = r;
        min = d;
      }
    }
    if (!b) return tell("附近沒有適合近看的建築");
    mode(-1);
    v.facade(b);
  });
  on("back", () => {
    close();
    $("home").click();
  });
});
on("help", () =>
  modal(
    "森境臺北 3.15.0",
    '<p><b>全市總覽</b>　按「全市」或從全區繼續拉遠。點區名選公園，點地圖選位置。全市地形採固定光源暈渲，回到單區可查看日照變化。</p><p><b>地形讀數</b>　第三人稱頂端顯示地面高程和面向前後各 10 公尺的平均坡度。點讀數可切換地下道透視。藍色帶為推估地下線位。在「視角 → 立體步道」選入口，或走到對應端點點選進入。沿線上推前進、下推回頭、左右靠邊，走到任一端點即可離開。</p><p>高程採用內政部國土測繪中心 <a href="https://data.gov.tw/dataset/178729" target="_blank" rel="noopener">2026 年版 20 公尺 DTM</a>（政府資料開放授權條款第 1 版），外圍備援使用 Mapzen Terrain Tiles。橋面、地下道、堤防、人行道及入口依地形與 © OpenStreetMap contributors 圖資推估，並非實測淨高、坡度或無障礙路線。</p><p>單指拖曳、雙指縮放旋轉。電腦用右鍵旋轉，滾輪縮放。按 N 朝北。點樹冠查看樹籍，點「探索」選擇四項功能，「日照」調整時間，「視角」展開鏡頭工具，再點 ☷ 切換建物與樹穴。手機可上下捲動工具卡。</p><p>臺北市工務局公園處 2026 年 12 月資料快照，政府資料開放授權條款第 1 版。行道樹 89,626 株、公園樹 85,181 株。樹穴同編號同座標取首筆。樹高及胸徑暫按 m、cm。樹高缺值或逾 50 m 以 5 m 示意，不計樹影。</p><p>© OpenStreetMap contributors，ODbL 1.0，Geofabrik 2026/12/21。預設串流臺北市都發局 2025 I3S 建物，載入中、斷線或失敗時使用 OSM。OSM 建物為輪廓拉伸，依高度、樓層 × 3.2 m 或 9 m 示意。步行在原頁操作。點「街景 ↗」會將所選位置的座標傳至 Google 地圖，在外部開啟附近街景。地面燈依桿高、地下路廊及燈距推估，缺桿高採估值，僅隱藏地下通道推估範圍內的密集燈列，可能有誤判，無即時開關、配光或照度驗證。點天氣查更新時間。3D 街廓精細範圍約 1.05 km 見方。點全區可看行政區總覽。區界由國土測繪中心提供，門牌來自臺北市民政局。</p><p>以臺北時間、DTM 地形及周圍樹木建物估算地面陰影，低角度截短。樹冠及透光率為推估。遮蔭按樹冠形狀、季節葉量估算，重疊處累積遮光，分母含建物及非步行面積。結果僅供探索，不作施工或通行依據。</p><div class="row"><button id="clear">清除本機收藏</button></div>',
  ),
);
$("content").addEventListener("click", (e) => {
  if (e.target.id === "clear" && confirm("清空本機收藏？")) {
    book.clear();
    save("book", []);
    close();
    mode(5);
  }
});
on("macro", () => {
  if (!ready) return;
  if (v.closeUp()) {
    v.back();
    return;
  }
  const t = s.sel?.h
    ? s.sel
    : s.trees.reduce(
        (a, b) => (!a || dist(b, v.target) < dist(a, v.target) ? b : a),
        null,
      );
  if (!t) return tell("此處沒有可近看的樹木");
  mode(-1);
  v.inspect(t);
});
async function boot() {
  [[D, rows], index, protectedRows, s.canopy] = await Promise.all([
    get(path + "trees.json"),
    get(path + "city/index.json"),
    get(path + "protected.json"),
    readCanopy(path).catch(() => null),
  ]);
  registerGold();
  s.wild = true;
  s.sites = mammals.filter((a) => a.zone === zone.id);
  s.allSites = [];
  if (query.has("pin")) {
    s.pin = startPoint;
    const label = sessionStorage.getItem(
      "pin30:" + startPoint.x + "," + startPoint.z,
    );
    if (label && query.get("pin") === "address") $("pin30").textContent = label;
  }
  if (query.has("time") && /^\d{4}-\d\d-\d\d$/.test(query.get("date"))) {
    s.time = clamp(+query.get("time") || 0, 0, 1439);
    s.date = query.get("date");
    $("date").value = s.date;
    $("time").value = s.time;
    switchTime(false);
  }
  await ensureCity();

  s.footCards = {
    equipment(o){
      mode(-1,true);
      const a=o.a,g=a.kind==="g",name=g?"無障礙出入口":o.name;
      const label={g:"無障礙出入口",k:"兒童遊戲場",m:"機械式體健",b:"固定式體健"}[a.kind];
      const list=a.items.map(([n,count,slope],i)=>'<div class="equipLine'+(i===o.item?' selected':'')+'"><b>'+esc(n)+'</b><span>'+(g?'淨寬 '+esc(count)+' m　坡度 '+esc(slope)+'%':'列載 '+esc(count))+'</span></div>').join("");
      s.equipFocus=o;
      if(!s.player)s.parkPoint={x:o.x,z:o.z};
      const act=activities[name], use=act&&s.player?(s.hero==='deer'?'<p>切換為探險家或神農氏即可體驗。</p>':'<button class="primary" id="play312">▶　'+act+'</button>'):'';
      panel(name,use+'<div class="obs">'+esc(a.park)+'　·　'+label+'</div><div class="equipList">'+list+'</div>'+
       '<p>'+(g?'寬度為人行道最小淨寬。標牌為地圖提示，未驗證整段動線。':name==="其他"?'原資料未列器材名稱，以資訊牌標示。':'造型、尺寸、朝向與排列為示意。')+
       (g&&a.items.length>1?'多個入口共用此座標。':'')+
       (Math.hypot(o.x-a.X,o.z-a.Z)>.05?' 模型距登載點約 '+Math.hypot(o.x-a.X,o.z-a.Z).toFixed(1)+' m。':'')+'</p>'+
       '<div class="row"><button id="inspect311">旋轉近看</button>'+(!s.player?'<button id="visit311">第三人稱</button>':'')+'</div>'+external({x:a.X,z:a.Z}),
       g?"ACCESS　/　無障礙":"PARK　/　公園設施");
      on("play312",()=>s.useEquipment(o));
      on("inspect311",()=>inspectEquipment(o.name,modal));
      on("visit311",()=>{mode(-1);v.fly(o,35,-.38,1.06,true);$("ground36").click()});
      v.draw();
    },
    woodland: (t) => {
      mode(-1, true);
      panel(
        "山林植被",
        "<p>這棵樹是依林地範圍或山坡地勢模擬的植被，沒有逐株調查資料，不計入樹籍總數。</p>",
        "山林環境　/　模擬植被",
      );
    },
    tree: (t) => select(t),
    lamp: (l) => tap(l, null, l),
    animal: animalCard,
  };
  s.visit = animalCard;
  s.prepareGround = () => {
    mode(-1, true);
    s.sel = null;
    sun();
  };
  s.loadGround = (x, z) => load(x, z);
  [s.relief,s.walkRoutes]=await Promise.all([loadRelief(path),get(path+"walk314.json")]);
  s.ensureRelief=async()=>{if(!s.woods)s.woods=await woodlandMap(path)};
  v = view(s, ground, tap, moved);
  $("macro").hidden = !s.gl;
  text("engine", s.gl ? "3D" : "2D");
  $("district").textContent = zone.name + " ⌄";
  localStorage.setItem("last-zone", zone.id);
  overview(s, v, rows, jump, cross, tell);
  $("paths314").onclick=()=>{
    const list=s.walkRoutes;
    modal(zone.name+" · 立體步道",'<p>點選路線後選擇角色。上推沿線前進，下推回頭，左右移動到步道兩側。路幅、坡度及通行狀態為模擬，不能用於導航。</p>'+
      Object.entries(kinds).map(([k,n])=>{
        const items=list.filter(r=>r.k===k).sort((a,b)=>Number(!a.name)-Number(!b.name)||b.length-a.length);
        return items.length?'<details class="trList"><summary>'+n+'　'+items.length+' 段</summary>'+items.map(r=>{
          const [x,z]=r.points[0];
          return '<a href="forest.html?d='+zone.id+'#x='+x+'&z='+z+'&len=90&walk314='+r.id+'"><span>'+esc(label(r))+'</span><b>'+Math.round(r.length)+' m　›</b></a>'
        }).join('')+'</details>':''
      }).join(''));
  };
  v.fly(
    startPoint,
    clamp(+query.get("len") || 254, 35, 540),
    query.has("angle") ? clamp(+query.get("angle") || 0, -6.29, 6.29) : -0.42,
    clamp(+query.get("tilt") || 0.79, 0.02, 1.46),
    true,
  );
  await load(s.cx, s.cz);
  if(s.installEquipment) {
    const initProps=get(path+"equipment.json").then(data=>{
      s.installEquipment(data);
      if(query.has("equip")){
        const [si,oi]=query.get("equip").split(".").map(Number);
        const o=data[si]?.objs[oi];
        if(o){
          s.equipFocus=o;s.parkPoint={x:o.x,z:o.z};
          v.fly(o,35,-.38,1.13,true);v.draw();
          tell(o.a.park+" · "+o.name+"　點選模型看詳情");
          if(query.get('play')==='1' && activities[o.name] && s.gl && !$('choose36').open){
            s.startRide=o;$('ground36').click();
          }
        }
      }
    }).catch(()=>tell("公園設施資料載入失敗"));
    if(query.has("equip"))await initProps;
  }
  if (!s.equipFocus && query.has("parkPoint")) {
    s.parkPoint = startPoint;
    v.draw();
    tell(query.get("parkPoint").slice(0,65) + "　·　位置示意");
  }
  if(query.has("walk314")&&s.gl){
    s.request314=s.walkRoutes.find(r=>r.id===query.get("walk314"));
    if(s.request314&&Math.hypot(s.request314.points[0][0]-s.cx,s.request314.points[0][1]-s.cz)<20)$("ground36").click();
    else s.request314=null;
  }
  if (query.has("example")) {
    mode(0);
    $("example").click();
  }
  if (query.has("protected")) {
    const p = protectedRows.find((p) => p.a[0] === query.get("protected"));
    if (p) await openGold(p, true);
  }
  if (query.has("tree")) {
    const r = rows.find((r) => r[3] === query.get("tree"));
    if (r) {
      if (r[2] === 2) s.holes = true;
      select(info(r), true);
    }
  }
  if (query.has("q")) {
    search();
    $("query").value = query.get("q");
    $("query").oninput();
  }

  s.faunaReady = get(path + "fauna.json")
    .then((a) => {
      s.sites = a.map(([x, z, rows], num) => ({
        x,
        z,
        rows,
        index: Math.max(0, rows.findIndex(r=>r[2].startsWith("2025"))),
        zone: zone.id,
        num,
      }));
      s.sites.push(...mammals.filter((a) => a.zone === zone.id));
      s.allSites = s.sites;
      if (query.has("animal")) {
        const site = s.sites.find((a) => a.num === +query.get("animal"));
        if (site && site.rows[+query.get("row")]) {
          site.index = +query.get("row");
          s.sites = [site, ...s.sites.filter((t) => t !== site)];
          animalCard(site);
        }
      }
      v.draw();
    })
    .catch(() => tell("動物資料未載入"));
  weather(
    s,
    () => {
      if (ready) draw();
    },
    modal,
  );

  if (changes.length) tell("已套用本機植樹方案");
  if ("serviceWorker" in navigator)
    navigator.serviceWorker
      .register("./sw.js")
      .catch(() => tell("此環境未啟用離線快取"));
}
boot().catch((e) => {
  text("status", "載入失敗，請使用 HTTPS 或 localhost 重新開啟");
  console.error(e);
});
let breeze;
function wind() {
  if (breeze) {
    breeze.close();
    breeze = null;
    text("sound", "開啟風聲");
    return;
  }
  let ac = (breeze = new AudioContext()),
    buffer = ac.createBuffer(1, ac.sampleRate * 5, ac.sampleRate),
    a = buffer.getChannelData(0);
  for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
  let source = ac.createBufferSource(),
    filter = ac.createBiquadFilter(),
    vol = ac.createGain(),
    lfo = ac.createOscillator(),
    depth = ac.createGain();
  lfo.frequency.value = 0.17;
  depth.gain.value = 160;
  filter.frequency.value = 520;
  vol.gain.value = 0.085;
  lfo.connect(depth).connect(filter.frequency);
  source.buffer = buffer;
  source.loop = true;
  source.connect(filter).connect(vol).connect(ac.destination);
  lfo.start();
  source.start();
  text("sound", "關閉風聲");
}
function seasonFX() {
  let m = +s.date.slice(5, 7),
    color =
      m < 4 ? "#ffcee0" : m < 7 ? "#ffe491" : m < 10 ? "#aad45e" : "#f49357";
  $("leaves").innerHTML = Array.from(
    { length: 38 },
    (_, i) =>
      '<i style="background:' +
      color +
      ";left:" +
      ((i * 137) % 100) +
      "%;animation-duration:" +
      (8 + (i % 9)) +
      "s;animation-delay:-" +
      (i % 13) +
      's"></i>',
  ).join("");
  on("sound", wind);
}

async function lookup(keys) {
  const groups = new Map(),
    result = [];
  for (const id of keys) {
    if (id.startsWith("TP-P-")) {
      try {
        const idx = await (goldIndex ??= get("zones/protected-index.json"));
        const record = idx[id.slice(5)];
        if (record?.[4] === id) result.push(record);
      } catch {
        goldIndex = null;
      }
      continue;
    }
    const k = id.toUpperCase(),
      code = [...k].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 64, 0);
    if (!groups.has(code)) groups.set(code, []);
    groups.get(code).push(k);
  }
  for (const [code, keys] of groups) {
    try {
      const bin = await get("zones/id/" + code + ".json");
      for (const k of keys) if (Object.hasOwn(bin, k)) result.push(bin[k]);
    } catch {
      for (const r of rows)
        if (keys.includes(r[3].toUpperCase()))
          result.push([zone.id, r[0], -r[1], D[r[6]], r[3]]);
    }
  }
  return result;
}
async function otherMatches(q, saved, box) {
  const token = (box.dataset.search = String(performance.now()));
  const keys = saved ? [...book] : q;
  try {
    const [names, places] = await get("zones/find.json");
    const found = new Set();
    if (!saved) {
      for (const [n, v] of Object.entries(names))
        if (n.includes(q[0])) Object.keys(v).forEach((i) => found.add(+i));
      for (const [n, v] of Object.entries(places))
        if (n.includes(q[0])) v.forEach((i) => found.add(+i));
    }
    const out = [];
    for (const [i, x, z, n, id] of await lookup(
      saved ? keys : keys.filter((k) => /^[A-Z0-9-]{4,}$/i.test(k)),
    )) {
      if (i !== zone.id)
        out.push([zones[i - 1], { x, z }, { tree: id }, n + " · " + id]);
    }
    for (const i of found)
      if (i !== zone.id)
        out.push([
          zones[i - 1],
          home(zones[i - 1]),
          { q: q.join(" ") },
          q.join(" "),
        ]);
    if (box.dataset.search !== token) return;
    for (const [d, p, opts, label] of out) {
      const b = document.createElement("button");
      b.textContent = d.name + " · " + label + " ↗";
      b.onclick = () => {
        close();
        cross(d, p, false, opts);
      };
      box.append(b);
    }
  } catch {}
}
async function jump(p) {
  mode(-1);
  s.pin = null;
  v.fly(p, 245, -0.42, 0.82, true);
  await load(p.x, p.z);
}
function cross(d, p, back = false, extra = {}) {
  if ($("changeZone") && $("content").parentElement.open) return;
  modal(
    "進入" + d.name + "？",
    "<p>目前在" +
      zone.name +
      "。切換後將載入" +
      d.name +
      '的樹木、街廓和路燈。</p><div class="row"><button id="stay">留在' +
      zone.name +
      '</button><button id="changeZone">進入' +
      d.name +
      '</button></div><p id="warn"></p>',
  );
  const dialog = $("content").parentElement;
  const cancel = () => {
    if (back) {
      v.fly({ x: s.cx, z: s.cz }, 255, -0.42, 0.74, true);
      $("across").hidden = true;
    }
  };
  dialog.addEventListener("close", cancel, { once: true });
  $("stay").onclick = close;
  $("changeZone").onclick = async () => {
    $("changeZone").disabled = true;
    $("warn").textContent = "正在準備分區資料…";
    try {
      await enter(d, p, {
        ...v.pose(),
        ...(!s.live ? { date: s.date, time: s.time } : {}),
        ...extra,
      });
    } catch {
      $("changeZone").disabled = false;
      $("warn").textContent = "無法載入，已保留目前行政區。請檢查網路。";
    }
  };
}
document.addEventListener(
  "pointermove",
  (e) => {
    const b = e.target.closest("button, .row a, #districtBar>*");
    if (!b) return;
    const r = b.getBoundingClientRect();
    b.style.setProperty("--mx", ((e.clientX - r.left) / r.width) * 100 + "%");
    b.style.setProperty("--my", ((e.clientY - r.top) / r.height) * 100 + "%");
  },
  { passive: true },
);

function dial(e) {
  const rect = $("dial").getBoundingClientRect(),
    x = e.clientX - rect.x - rect.width / 2,
    y = e.clientY - rect.y - rect.height / 2;
  if (Math.hypot(x, y) < 6) return;
  $("time").value = Math.round(
    ((Math.atan2(x, -y) * 720) / Math.PI + 1440) % 1440,
  );
  $("dial").style.setProperty("--rotation", $("time").value / 4 + "deg");
  $("time").dispatchEvent(new Event("input"));
}
$("dial").onpointerdown = (e) => {
  $("dial").setPointerCapture(e.pointerId);
  dial(e);
};
$("dial").onpointermove = (e) => {
  if ($("dial").hasPointerCapture(e.pointerId)) dial(e);
};

import { loadRelief } from "./relief.js";

import { woodlandMap, readCanopy } from "./sylvan.js";
