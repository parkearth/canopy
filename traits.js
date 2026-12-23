import { barkTone } from "./botany.js";
const bark = {
  grey: "灰調平滑",
  split: "縱裂溝紋",
  patch: "斑駁脫皮",
  lent: "橫向皮孔",
  paper: "紙狀剝落",
  ring: "環狀葉痕",
  fiber: "纖維葉基",
  thorn: "幹身具刺",
};
const hue = {
  r: "紅",
  p: "粉紅",
  f: "淺粉",
  y: "黃",
  c: "乳黃",
  g: "黃綠",
  w: "白",
  m: "綠",
  l: "淡紫",
  b: "褐",
  o: "橙",
  k: "紫黑",
  s: "褐",
};
function time(v) {
  if (v === "-") return "未設定";
  const [series, c] = v.split(":");
  return (
    hue[c] +
    " · " +
    Array.from(series, (x) => parseInt(x, 16)).join("、") +
    " 月"
  );
}
export function traits(p) {
  const cone =
    ["needle", "scale"].includes(p.leaf) ||
    ["竹柏", "羅漢松", "蘭嶼羅漢松", "銀杏", "蘇鐵"].includes(p.name);
  return [
    ["幹表", bark[p.bark]],
    [cone ? "授粉" : "花", time(p.flowers)],
    [cone ? "毬果／種子" : "果", time(p.fruits)],
  ];
}
export function field(p) {
  const rough = p.mark.includes("代表示意");
  return (
    '<details class="field32"><summary>樹皮與花果辨識　·　' +
    (rough ? "類型示意" : "模擬特徵") +
    '</summary><canvas id="bark32" width="512" height="110" aria-label="模型樹皮紋理示意"></canvas>' +
    traits(p)
      .map(
        ([k, v], i) =>
          "<div><b>" +
          k +
          "</b><span>" +
          (i === 0
            ? '<i style="background:' + barkTone[p.bark] + '"></i>'
            : "") +
          v +
          "</span></div>",
      )
      .join("") +
    "<small>依模型繪製，月份為情境範圍。未設定表示沒有模擬，請對照現地植株。</small></details>"
  );
}
