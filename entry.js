import { zones, enter, region, json } from "./geo.js";
import { $, local } from "./util.js";
let selected,
  working = false,
  serial = 0;
function choose(d) {
  selected = d;
  document
    .querySelectorAll("[data-i]")
    .forEach((e) => e.setAttribute("aria-pressed", e.dataset.i == d.id));
  $("park").textContent = d.park;
  $("go").textContent = "進入" + d.name;
  $("note").textContent =
    (d.n + d.extra).toLocaleString() +
    " 株樹木　·　" +
    d.lamps.toLocaleString() +
    " 筆路燈\n★ 保護名冊 " +
    d.protected +
    " 筆";
}
async function start(d, p, options) {
  if (working) return;
  working = true;
  $("hits").hidden = true;
  choose(d);
  $("note").textContent = "正在準備" + d.name + "的街廓與樹籍…";
  $("go").disabled = true;
  try {
    await enter(d, p, options);
  } catch {
    reset();
    $("note").textContent = "資料未下載完成，請檢查網路後重試。";
  }
}
function reset() {
  working = false;
  $("go").disabled = false;
  choose(selected);
}
addEventListener("pageshow", reset);
for (const d of zones) {
  const btn = document.createElement("button");
  btn.dataset.i = d.id;
  btn.innerHTML = "<b>" + d.name + "</b><span>" + d.park + "</span>";
  btn.onclick = () => choose(d);
  $("list").append(btn);
  const path = "M" + d.ring.join(" ") + "Z";
  $("base").insertAdjacentHTML("beforeend", '<path d="' + path + '"/>');
  $("parts").insertAdjacentHTML(
    "beforeend",
    '<path role="button" aria-label="' +
      d.name +
      '" data-i="' +
      d.id +
      '" d="' +
      path +
      '"/>',
  );
  const [x, y] =
    {
      4: [280, -3980],
      6: [-1710, -3740],
      5: [-1100, -630],
      3: [1340, -340],
      11: [2720, -10500],
      9: [8390, -1050],
    }[d.id] || d.center;
  $("names").insertAdjacentHTML(
    "beforeend",
    '<text x="' + x + '" y="' + y + '">' + d.name.slice(0, 2) + "</text>",
  );
}
$("parts").onclick = (e) => {
  if (e.target.dataset.i) choose(zones[e.target.dataset.i - 1]);
};
choose(zones[+localStorage.getItem("last-zone") - 1] || zones[2]);
$("go").onclick = () => start(selected);
$("gps").onclick = () => {
  $("note").textContent = "正在取得目前位置…";
  if (!navigator.geolocation) {
    $("note").textContent = "此裝置無法定位";
    return;
  }
  navigator.geolocation.getCurrentPosition(
    ({ coords: c }) => {
      const p = local(c.latitude, c.longitude),
        d = region(p);
      if (d) start(d, p, { pin: 1 });
      else $("note").textContent = "目前位置在臺北市界外，請改選行政區。";
    },
    () => ($("note").textContent = "無法定位，請允許定位或改用門牌。"),
    { timeout: 12000, enableHighAccuracy: true },
  );
};
let roads, timer;
const norm = (t) =>
  t
    .normalize("NFKC")
    .replace(/\s/g, "")
    .replaceAll("台", "臺")
    .replace(/^臺北市/, "")
    .replace(
      /([一二三四五六七八九])段/g,
      (_, n) => "一二三四五六七八九".indexOf(n) + 1 + "段",
    )
    .replaceAll("-", "之");
async function find() {
  const seq = ++serial,
    h = $("hits");
  let q = norm($("addr").value);
  h.hidden = !q;
  if (!q) return;
  h.textContent = "搜尋門牌中…";
  try {
    const area = zones.find((d) => q.startsWith(d.name));
    if (area) q = q.slice(3);
    roads ??= await json("address/roads.json");
    if (seq !== serial) return;
    if (!q && area) {
      h.replaceChildren();
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = area.name + " · " + area.park + " ↗";
      b.onclick = () => start(area);
      h.append(b);
      return;
    }
    const matches = Object.keys(roads)
      .filter((r) => q.startsWith(norm(r)))
      .sort((a, b) => b.length - a.length);
    const add = (label, fn) => {
      const b = document.createElement("button");
      b.textContent = label;
      b.onclick = fn;
      b.type = "button";
      h.append(b);
    };
    h.replaceChildren();
    if (!matches.length) {
      for (const r of Object.keys(roads)
        .filter((r) => norm(r).includes(q))
        .slice(0, 10))
        add(r + "　填入路名", () => {
          $("addr").value = (area?.name || "") + r;
          $("addr").focus();
          find();
        });
    } else {
      const road = matches[0],
        num = q.slice(norm(road).length).split("號")[0],
        pack = await json("address/" + roads[road] + ".json");
      if (seq !== serial) return;
      const rows = pack[road].filter(
        ([i, n]) => (!area || area.id == i) && (!num || norm(n) == num),
      );
      for (const [i, n, x, z] of rows.slice(0, 30)) {
        const d = zones[i - 1];
        add(d.name + road + n + "號　↗", () => {
          sessionStorage.setItem("pin30:" + x + "," + z, road + n + "號");
          start(d, { x, z }, { pin: "address" });
        });
      }
      if (rows.length > 30) h.append("請再輸入巷弄及號碼縮小範圍");
    }
    if (!h.childNodes.length)
      h.textContent = "沒有符合的門牌，請確認路段、巷弄及號碼。";
  } catch {
    if (seq === serial) h.textContent = "無法讀取門牌索引，請確認網路連線。";
  }
}
$("find").onsubmit = (e) => {
  e.preventDefault();
  clearTimeout(timer);
  find();
};
$("addr").oninput = () => {
  serial++;
  clearTimeout(timer);
  timer = setTimeout(find, 240);
};
document.addEventListener("pointerdown", (e) => {
  if (!e.target.closest("#find")) {
    $("hits").hidden = true;
    clearTimeout(timer);
    serial++;
  }
});
const scaleBar = () => {
  const r = document.querySelector("#map svg").getBoundingClientRect();
  $("scale").style.width =
    5000 * Math.min(r.width / 23500, r.height / 29600) + "px";
};
scaleBar();
addEventListener("resize", scaleBar);
document.addEventListener(
  "pointermove",
  (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    const r = b.getBoundingClientRect();
    b.style.setProperty("--mx", (100 * (e.clientX - r.left)) / r.width + "%");
    b.style.setProperty("--my", (100 * (e.clientY - r.top)) / r.height + "%");
  },
  { passive: true },
);
