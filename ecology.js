// Public area references for navigation only. Never camera locations.
import { local } from "./util.js";
export const areas = [
  {
    area: "南港公園",
    district: "南港區",
    ...local(25.043, 121.592),
    publication: "2026-03-12",
    url: "https://pwd.gov.taipei/News_Content.aspx?n=5C3C29C78077C93E&s=29D8F8E378AEE0E3&sms=72544237BBE4C5F6",
    species: ["白鼻心", "赤腹松鼠", "鼬獾", "食蟹獴"],
  },
  {
    area: "大崙頭山",
    district: "內湖區・士林區",
    ...local(25.108, 121.585),
    publication: "2025-01-10",
    url: "https://www.gov.taipei/News_Content.aspx?n=F0DDAF49B89E9413&s=294F84FC77E85F4E",
    species: ["穿山甲", "山羌", "臺灣野豬", "麝香貓", "白鼻心"],
  },
];
export function references(region) {
  return areas.map((a, i) => ({
    ...a,
    num: 10000 + i,
    index: 0,
    zone: region(a).id,
    rows: a.species.map((n) => [n, "mammal"]),
  }));
}
