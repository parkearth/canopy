import { profiles, phase } from "../botany.js";
import fs from "node:fs";
const months = Array.from({ length: 12 }, (_, i) => i + 1);
const rows = [
  [
    "圖鑑編號",
    "樹籍名稱",
    "辨識特徵",
    "樹形",
    "樹皮",
    "葉型",
    ...months.map((i) => i + "月（模擬）"),
  ],
  ...profiles.map((p) => [
    p.index + 1,
    p.name,
    p.mark,
    p.form,
    p.bark,
    p.leaf,
    ...months.map((i) => phase(p, i).label),
  ]),
];
fs.writeFileSync(
  new URL("phenology.csv", import.meta.url),
  "\ufeff" + rows.map((row) => row.join(",")).join("\r\n"),
);
