import { traits, field } from "./traits.js";
import { byName, profiles, phase, species } from "./botany.js";
import { botanical, barkSample } from "./arbor.js";
import * as T from "./vendor/three.module.min.js";
import { OrbitControls } from "./vendor/OrbitControls.js";
import { $ } from "./util.js";
let frames, active;
const pad = (i) => String(i + 1).padStart(3, "0");
async function plate(p, canvas) {
  const img = new Image();
  img.src = "plates/" + Math.floor(p.index / 20) + ".webp";
  try {
    frames ??= fetch("plates/frames.json")
      .then((r) => r.json())
      .catch((e) => {
        frames = null;
        throw e;
      });
    const [coords] = await Promise.all([frames, img.decode()]);
    if (!canvas.isConnected) return;
    const a = coords[p.index],
      X = a.filter((_, i) => !(i % 2)),
      Y = a.filter((_, i) => i % 2);
    const x = Math.min(...X),
      y = Math.min(...Y),
      w = Math.max(...X) - x,
      h = Math.max(...Y) - y;
    canvas.width = canvas.height = 340;
    const g = canvas.getContext("2d");
    g.fillStyle = "white";
    g.fillRect(0, 0, 340, 340);
    const k = 323 / Math.max(w, h);
    g.translate(170, 170);
    g.scale(k, k);
    g.translate(-x - w / 2, -y - h / 2);
    g.clip(new Path2D("M" + a.join(" ") + "Z"));
    g.drawImage(img, 0, 0);
    canvas.dataset.loaded = "yes";
  } catch {
    canvas.replaceWith(document.createTextNode("圖鑑未快取，請連線重試"));
  }
}
export function card(t, m, modal) {
  const p = byName.get(t.name),
    slot = $("portrait");
  if (!p || !slot) return false;
  slot.innerHTML =
    '<button id="plate31" class="portraitBtn"><canvas role="img" aria-label="' +
    p.name +
    ' AI 成樹示意"></canvas><div><small>AI 成樹圖鑑　/　' +
    pad(p.index) +
    "</small><strong>" +
    p.mark +
    '</strong><span id="stage31"></span><small>放大圖鑑　·　3D 四季觀察 ↗</small></div></button>';
  plate(p, slot.querySelector("canvas"));
  describe(t, m);
  $("plate31").onclick = () =>
    show(p, modal, +$("date").value.slice(5, 7) || m);
  return true;
}
export function describe(t, m) {
  if (t && $("stage31") && byName.has(t.name))
    $("stage31").textContent =
      m + " 月模擬　" + phase(byName.get(t.name), m).label;
}
export function library(modal, m) {
  modal(
    "成樹圖鑑 · " + profiles.length + "",
    '<input id="filter31" placeholder="輸入樹名或特徵，例如 氣根"><div id="tiles31"></div><small>AI 生成代表樹形，非現地照片。含別名與類型示意，未經逐種鑑定。</small>',
  );
  const tiles = $("tiles31");
  let observer = new IntersectionObserver((entries) => {
    for (const e of entries)
      if (e.isIntersecting) {
        observer.unobserve(e.target);
        plate(profiles[+e.target.dataset.n], e.target);
      }
  });
  function list() {
    const q = $("filter31").value.trim().replaceAll("台", "臺");
    observer.disconnect();
    tiles.replaceChildren();
    for (const p of profiles.filter((p) =>
      (p.name + p.mark + traits(p).flat().join(""))
        .replaceAll("台", "臺")
        .includes(q),
    )) {
      const b = document.createElement("button");
      b.innerHTML =
        '<canvas data-n="' +
        p.index +
        '"></canvas><small>' +
        pad(p.index) +
        "</small> " +
        p.name;
      b.onclick = () => {
        observer.disconnect();
        show(p, modal, m);
      };
      tiles.append(b);
      observer.observe(b.firstChild);
    }
    if (!tiles.childNodes.length) tiles.textContent = "圖鑑中查無此名稱";
  }
  $("filter31").oninput = list;
  list();
  tiles
    .closest("dialog")
    .addEventListener("close", () => observer.disconnect(), { once: true });
}
function show(p, modal, m) {
  active?.();
  modal(
    p.name + "　" + pad(p.index) + "/" + profiles.length,
    '<div class="row"><button id="pre31">‹ 上一種</button><button id="all31">全部圖鑑</button><button id="next31">下一種 ›</button></div><div id="spec31"><canvas id="full31"></canvas></div><p id="id31">' +
      p.mark +
      "</p>" +
      field(p) +
      '<div class="row"><button id="switch31">旋轉 3D 模型</button><button id="peak31">特色月份</button></div><div id="months31">' +
      Array.from(
        { length: 12 },
        (_, i) => "<button>" + (i + 1) + "月</button>",
      ).join("") +
      '</div><p id="month31"></p><small>AI 成樹示意與 3D 模擬，非現地實拍。月份為物候情境，未經逐株觀測。拖曳可旋轉，雙指可縮放。</small>',
  );
  const panel = $("spec31"),
    dialog = panel.closest("dialog");
  dialog.scrollTop = 0;
  $("content").scrollTop = 0;
  plate(p, $("full31"));
  const fieldBox = $("bark32").parentElement;
  fieldBox.ontoggle = () => {
    if (fieldBox.open) barkSample(p, fieldBox.querySelector("canvas"));
  };

  $("pre31").onclick = () =>
    show(profiles[(p.index + profiles.length - 1) % profiles.length], modal, m);
  $("next31").onclick = () =>
    show(profiles[(p.index + 1) % profiles.length], modal, m);
  $("all31").onclick = () => {
    active?.();
    library(modal, m);
  };
  let renderer, controls, cam, model, scene, resize, queued;
  function release() {
    cancelAnimationFrame(queued);
    resize?.disconnect();
    controls?.dispose();
    if (model) {
      scene.remove(model);
      model.traverse((o) => {
        o.geometry?.dispose();
        o.material?.dispose();
        if (o.isInstancedMesh) o.dispose();
      });
      model = null;
    }
  }
  function destroy() {
    release();
    renderer?.dispose();
    renderer?.forceContextLoss();
    renderer?.domElement.remove();
    renderer = null;
    controls = null;
    active = null;
    dialog.removeEventListener("close", destroy);
  }
  active = destroy;
  dialog.addEventListener("close", destroy);
  const draw = () => {
    cancelAnimationFrame(queued);
    queued = requestAnimationFrame(() => renderer?.render(scene, cam));
  };
  function render() {
    if (!renderer) {
      try {
        renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
      } catch {
        $("switch31").textContent = "裝置未支援 WebGL";
        return;
      }
      renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65));
      panel.append(renderer.domElement);
      scene = new T.Scene();
      cam = new T.PerspectiveCamera(36, 1, 0.05, 120);
      cam.position.set(11, 6, 20);
      controls = new OrbitControls(cam, renderer.domElement);
      controls.target.set(0, 5, 0);
      controls.minDistance = 4;
      controls.maxDistance = 35;
      controls.enablePan = false;
      controls.update();
      const sky = new T.HemisphereLight(0xf3fcff, 0xe2d2aa, 1.7),
        sun = new T.DirectionalLight(0xfff5de, 2.4);
      sun.position.set(-6, 9, 5);
      scene.add(sky, sun);
      function size() {
        let w = panel.clientWidth,
          h = panel.clientHeight;
        if (w * h) {
          cam.aspect = w / h;
          cam.updateProjectionMatrix();
          renderer.setSize(w, h);
          draw();
        }
      }
      resize = new ResizeObserver(size);
      resize.observe(panel);
      size();
      controls.addEventListener("change", draw);
    }
    $("full31").hidden = true;
    renderer.domElement.hidden = false;
    $("switch31").textContent = "AI 成樹圖";
    if (model) {
      scene.remove(model);
      model.traverse((o) => {
        o.geometry?.dispose();
        o.material?.dispose();
        if (o.isInstancedMesh) o.dispose();
      });
    }
    model = botanical(
      [
        species(
          { name: p.name, x: 0, z: 0, h: 10, w: p.palm ? 0.17 : 0.27 },
          m,
        ),
      ],
      () => {},
      true,
    );
    scene.add(model);
    draw();
  }
  function change(i, model = true) {
    m = i;
    const ph = phase(p, m);
    $("month31").textContent =
      i +
      " 月　" +
      ph.label +
      "　·　模擬葉量 " +
      Math.round(ph.density * 100) +
      "%";
    [...$("months31").children].forEach((e, j) =>
      e.setAttribute("aria-pressed", j === m - 1),
    );
    if (model) render();
  }
  $("switch31").onclick = () => {
    if ($("full31").hidden) {
      renderer.domElement.hidden = true;
      $("full31").hidden = false;
      $("switch31").textContent = "旋轉 3D 模型";
    } else render();
  };
  $("peak31").onclick = () =>
    change(
      p.cycle === "T" || p.name === "楓香"
        ? 12
        : p.name === "臺灣欒樹"
          ? 10
          : p.flowers === "-"
            ? p.fruits === "-"
              ? 6
              : parseInt(p.fruits[0], 16)
            : parseInt(p.flowers[Math.floor(p.flowers.indexOf(":") / 2)], 16),
    );
  [...$("months31").children].forEach(
    (b, i) => (b.onclick = () => change(i + 1)),
  );
  change(m, false);
}
