import { catalog } from "./catalog.js";
// Curated mature forms first. External images are always labelled as unverified.
let index;
const elm = (tag, txt) => {
  let e = document.createElement(tag);
  e.textContent = txt;
  return e;
};
function link(txt, url) {
  let a = elm("a", txt);
  a.href = url;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  return a;
}
const tips = {
  榕樹: "觀察低垂氣根與寬大的傘狀樹冠",
  茄苳: "觀察開展的樹冠與三出複葉",
  樟樹: "觀察渾圓樹冠與葉片三出脈",
  楓香: "觀察掌狀裂葉與季節變色",
  欖仁樹: "觀察分層橫展的枝條與枝端大葉",
  小葉欖仁: "觀察細密小葉與水平層枝",
  臺灣欒樹: "比對樹冠與秋季蒴果色澤",
  大王椰子: "觀察光滑的灰白樹幹與羽狀葉",
  白千層: "觀察淡色、層層剝落的樹皮",
  黑板樹: "觀察輪生葉與層狀側枝",
};
async function remote(n) {
  if (!navigator.onLine || /未分類|其他|不詳|未知|不明/.test(n)) return;
  const u =
    "https://zh.wikipedia.org/w/api.php?format=json&origin=*&action=query&prop=pageimages&piprop=thumbnail%7Cname&pilicense=free&pithumbsize=480&redirects=1&titles=" +
    encodeURIComponent(n);
  const data = await fetch(u, {
    referrerPolicy: "no-referrer",
    signal: AbortSignal.timeout(6500),
  }).then((r) => r.json());
  const p = Object.values(data.query.pages)[0];
  if (
    !p.thumbnail ||
    !p.pageimage ||
    !/^https:\/\/(upload|thumb)\.wikimedia\.org\//.test(p.thumbnail.source) ||
    !/\.jpe?g$/i.test(p.pageimage) ||
    /leaf|fruit|flower|bark|seed|illustration|葉片|花朵|標本/i.test(p.pageimage)
  )
    return;
  return [
    p.thumbnail.source,
    p.title,
    "作者與授權",
    "https://commons.wikimedia.org/wiki/File:" +
      encodeURIComponent(p.pageimage),
  ];
}
export async function portrait(n, modal, animal = false) {
  if (n === "欖仁") n = "欖仁樹";
  const slot = document.getElementById("portrait");
  if (!slot) return;
  const fallback = () =>
    animal
      ? slot.remove()
      : slot.replaceChildren(
          link(
            "查找「" + n + "」樹形照片 ↗",
            "https://commons.wikimedia.org/wiki/Special:MediaSearch?type=image&search=" +
              encodeURIComponent(n + " 樹"),
          ),
        );
  index ??= fetch("photos.json")
    .then((r) => r.json())
    .catch(() => ({}));
  const curated = (await index)[n],
    entry = curated || (await remote(n).catch(() => null));
  if (!slot.isConnected) return;
  if (!entry) return fallback();
  const [src, author, license, page, url] = entry;
  const pic = new Image();
  pic.alt = n + (animal ? "物種辨識實拍" : "示例");
  pic.decoding = "async";
  pic.referrerPolicy = "no-referrer";
  pic.onerror = fallback;
  pic.src = src;
  const label = animal
    ? curated
      ? "物種實拍"
      : "網路圖例 · 待核對"
    : curated
      ? entry[5] === "特徵局部"
        ? "局部特徵"
        : "成樹樹形參考"
      : "網路圖例 · 樹形未核對";
  const btn = elm("button", "");
  btn.className = "portraitBtn";
  const details = elm("div", "");
  details.append(
    elm("strong", label + "　⤢"),
    elm(
      "span",
      animal
        ? catalog[n].field
        : entry[5] === "特徵局部"
          ? "局部辨識用，點圖放大"
          : tips[n] || "點圖放大，對照樹冠與分枝",
    ),
    elm("small", author + " · " + license),
  );
  btn.append(pic, details);
  btn.onclick = () => {
    modal(n + " · " + label, "");
    const box = document.getElementById("content"),
      full = pic.cloneNode();
    full.className = "specimen";
    box.append(
      full,
      ...(animal && entry[6] ? [elm("p", entry[6] + " · " + entry[5])] : []),
      elm(
        "p",
        animal
          ? "物種辨識參考，與地圖上的調查或相機監測紀錄分開。"
          : (entry[5] === "特徵局部"
              ? "照片僅顯示局部特徵"
              : tips[n] || "可對照枝葉與樹冠輪廓") +
              "。圖片僅供辨識，並非選取植株實拍。",
      ),
      link(author + " · 原圖 ↗", page),
      link(license + " ↗", url || page),
    );
    if (curated)
      box.append(elm("p", "Wikimedia Commons · 縮圖轉為 WebP，沿用原圖授權。"));
  };
  slot.replaceChildren(btn);
}
