import { $, clamp } from "./util.js";
export function nowTaipei() {
  const d = new Date(Date.now() + 28800000);
  return {
    date: d.toISOString().slice(0, 10),
    time: d.getUTCHours() * 60 + d.getUTCMinutes(),
  };
}
function label(code) {
  if (code === 0) return "晴朗";
  if (code <= 2) return "晴時多雲";
  if (code === 3) return "陰天";
  if (code < 50) return "霧";
  if (code >= 95) return "雷雨";
  if (code >= 80) return "陣雨";
  if (code >= 70) return "降雪";
  if (code >= 60) return "雨";
  return "毛雨";
}
const url =
  "https://api.open-meteo.com/v1/forecast?latitude=25.04&longitude=121.53&current=temperature_2m,cloud_cover,weather_code,wind_speed_10m,precipitation&timezone=Asia%2FTaipei";
function valid(c) {
  return (
    c &&
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(c.time) &&
    [
      "temperature_2m",
      "cloud_cover",
      "weather_code",
      "wind_speed_10m",
      "precipitation",
    ].every((k) => Number.isFinite(c[k])) &&
    Number.isFinite(Date.parse(c.time + ":00+08:00"))
  );
}
export function weather(s, render, modal) {
  let last = 0,
    busy = false,
    saved;
  try {
    saved = JSON.parse(localStorage.canopyWeather);
  } catch {}
  function show(c, fallback) {
    let age = valid(c)
      ? Date.now() - Date.parse(c.time + ":00+08:00")
      : Infinity;
    let stale = fallback || age > 5400000 || age < -1200000;
    if (age > 21600000 || age < -1200000) c = null;
    s.weather = c;
    s.cloud = c ? clamp(c.cloud_cover / 100, 0, 1) : 0.18;
    s.wet = c
      ? clamp(c.precipitation * 1.3 + (c.weather_code >= 51 ? 0.35 : 0), 0, 1)
      : 0;
    $("wx").textContent = c
      ? (stale ? "快取 " : "臺北 ") +
        label(c.weather_code) +
        " " +
        Math.round(c.temperature_2m) +
        "° · " +
        c.time.slice(11)
      : "天氣未連線 · 預設光照";
    $("wx").onclick = () => {
      modal(
        "臺北市中心天氣",
        (c
          ? "<p>" +
            c.time.replace("T", " ") +
            "（臺北）" +
            (stale ? " · 非即時" : "") +
            "</p><h2>" +
            label(c.weather_code) +
            "　" +
            c.temperature_2m +
            " °C</h2><p>雲量 " +
            c.cloud_cover +
            "%　降水 " +
            c.precipitation +
            " mm　風速 " +
            c.wind_speed_10m +
            " km/h</p>"
          : "<p>未取得近期資料，暫用預設天空。</p>") +
          '<p>Open-Meteo 臺北市中心格點模式現況，每 15 分鐘嘗試更新。雲量調整日光與陰影對比，降水影響地面反光。手動調整時間仍採目前天氣，並非該時刻預報。</p><a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo · CC BY 4.0 ↗</a><button id="retryWX">更新天氣</button>',
      );
      $("retryWX").onclick = () => {
        document.querySelector("dialog").close();
        request();
      };
    };
    render();
  }
  async function request() {
    if (busy) return;
    if (!navigator.onLine) {
      show(saved, true);
      return;
    }
    busy = true;
    last = Date.now();
    let controller = new AbortController(),
      timer = setTimeout(() => controller.abort(), 9500);
    try {
      const res = await fetch(url, {
        signal: controller.signal,
        cache: "no-store",
      });
      if (!res.ok) throw Error("weather");
      const c = (await res.json()).current;
      if (!valid(c)) throw Error("data");
      saved = c;
      try {
        localStorage.canopyWeather = JSON.stringify(c);
      } catch {}
      show(c, false);
    } catch {
      show(saved, true);
    } finally {
      busy = false;
      clearTimeout(timer);
    }
  }
  if (valid(saved)) show(saved, true);
  request();
  setInterval(() => {
    if (!document.hidden && Date.now() - last >= 900000) request();
  }, 60000);
  addEventListener("online", request);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && Date.now() - last >= 900000) request();
  });
}
