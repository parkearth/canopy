import * as T from "./vendor/three.module.min.js";
const sphere = new T.SphereGeometry(1, 14, 10),
  cone = new T.ConeGeometry(1, 1, 10),
  colors = new Map();
function part(parent, color, x, y, z, a, b, c, shape = sphere) {
  if (!colors.has(color))
    colors.set(color, new T.MeshStandardMaterial({ color, roughness: 0.76 }));
  let p = new T.Mesh(shape, colors.get(color));
  p.scale.set(a, b, c);
  p.position.set(x, y, z);
  parent.add(p);
  return p;
}
function model([name, kind]) {
  const g = new T.Group(),
    black = 0x162230,
    gold = 0xffb234,
    olive = 0x688557;
  const anim = [];
  if (kind === "snake") {
    const pieces = [];
    for (let i = 0; i < 24; i++) {
      const p = part(
        g,
        i === 23 ? olive : i % 4 < 2 ? 0x436c51 : 0xb4c481,
        i * 0.078 - 0.9,
        0,
        0,
        0.11,
        0.05 + 0.004 * i,
        0.05 + 0.004 * i,
      );
      if (i === 23) {
        part(p, gold, 0, 0.4, 0.83, 0.3, 0.3, 0.3);
        p.scale.set(0.2, 0.15, 0.16);
      }
      pieces.push(p);
    }
    anim.push((t) =>
      pieces.forEach((p, i) => {
        p.position.z = 0.38 * Math.sin(0.43 * i - t * 2);
        p.position.y =
          0.12 * Math.cos(i * 0.42 - t) + (i > 18 ? (i - 18) * 0.07 : 0);
      }),
    );
  } else if (kind === "turtle") {
    part(g, 0x475c3b, 0, 0, 0, 0.76, 0.42, 0.59);
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++)
        part(
          g,
          0x849451,
          i * 0.36,
          0.35 - 0.08 * (i * i + j * j),
          j * 0.27,
          0.2,
          0.085,
          0.16,
        );
    const head = part(g, olive, 0.76, 0, 0, 0.25, 0.2, 0.19);
    part(head, gold, 0.2, 0.3, 0.85, 0.2, 0.2, 0.2);
    anim.push((t) => (head.position.x = 0.76 + 0.1 * Math.sin(t * 2)));
    for (let i of [-1, 1])
      for (let j of [-1, 1]) {
        let l = part(g, olive, 0.42 * i, -0.18, 0.48 * j, 0.23, 0.1, 0.19);
        anim.push(
          (t) => (l.position.x = 0.42 * i + 0.08 * Math.sin(3 * t + i * j * 2)),
        );
      }
  } else {
    const long = kind === "egret",
      duck = kind === "duck",
      hawk = kind === "hawk";
    const plum =
      name === "五色鳥"
        ? 0x51a93f
        : name === "臺灣藍鵲"
          ? 0x2d68c8
          : long
            ? /蒼鷺|夜鷺|麻鷺/.test(name)
              ? 0x92a2b3
              : 0xf3f7ff
            : hawk
              ? 0x875738
              : /八哥|卷尾|黑鵯|喜鵲/.test(name)
                ? black
                : duck
                  ? 0xa38057
                  : 0x8998ae;
    part(g, plum, 0, 0, 0, 0.58, 0.31, 0.3);
    part(g, 0xe8dbc5, 0.08, -0.13, 0, 0.43, 0.21, 0.24);
    part(g, plum, -0.65, 0.02, 0, 0.4, 0.075, 0.22).rotation.z = -0.18;
    if (long) part(g, plum, 0.43, 0.25, 0, 0.12, 0.35, 0.12).rotation.z = -0.38;
    const head = new T.Group();
    g.add(head);
    head.position.set(long ? 0.56 : 0.4, long ? 0.56 : 0.25, 0);
    part(
      head,
      name === "五色鳥" ? 0x2390b8 : plum,
      0,
      0,
      0,
      0.24,
      0.235,
      0.232,
    );
    if (name === "五色鳥")
      part(head, 0xea4738, 0.03, 0.19, 0, 0.16, 0.06, 0.13);
    part(
      head,
      /藍鵲|黑鵯/.test(name) ? 0xff492d : gold,
      long ? 0.37 : 0.3,
      -0.04,
      0,
      0.09,
      long ? 0.5 : 0.27,
      duck ? 0.135 : 0.085,
      cone,
    ).rotation.z = -1.61;
    for (let side of [-1, 1]) {
      part(head, black, 0.105, 0.044, 0.19 * side, 0.052, 0.052, 0.052);
      part(head, 0xffffff, 0.118, 0.064, 0.231 * side, 0.014, 0.014, 0.014);
      let wing = new T.Group();
      g.add(wing);
      wing.position.set(0, 0.11, 0.18 * side);
      part(wing, plum, -0.07, 0, 0.37 * side, 0.33, 0.086, 0.47);
      for (let i = 0; i < 5; i++)
        part(
          wing,
          i < 2 ? black : plum,
          -0.41 + i * 0.125,
          0,
          (0.67 + i * 0.042) * side,
          0.087,
          0.048,
          0.34,
        ).rotation.y = -0.32 * side;
      anim.push(
        (t) =>
          (wing.rotation.x =
            side * (duck ? 0.58 : 0.84 * Math.sin(t * (hawk ? 3 : 5)))),
      );
      if (long)
        part(
          g,
          black,
          -0.48,
          -0.18,
          side * 0.09,
          0.026,
          0.49,
          0.026,
        ).rotation.z = -1.32;
    }
    anim.push((t) => {
      head.rotation.z = 0.12 * Math.sin(t * 2);
      g.rotation.y = -0.36 + 0.23 * Math.sin(t);
      g.position.y = 0.05 * Math.cos(t * 4);
    });
  }
  g.rotation.x = 0.38;
  return { g, step: (t) => anim.forEach((f) => f(t)) };
}
export function wildlife(s, select) {
  const layer = document.createElement("div");
  layer.id = "wild";
  document.body.append(layer);
  const canvas = document.createElement("canvas");
  layer.append(canvas);
  let renderer,
    cam,
    models = new Map(),
    visible = [],
    last = 0,
    failed = false;
  const scene = new T.Scene();
  const light = new T.DirectionalLight(0xffffff, 2.1);
  light.position.set(2, 5, 6);
  scene.add(new T.HemisphereLight(0xffffff, 0xaec8dd, 2), light);
  const reduced = matchMedia("(prefers-reduced-motion:reduce)").matches;
  function layout(screen, w, h) {
    const entries = s.wild ? s.sites || [] : [];
    const next = [];
    for (const a of entries) {
      if (Math.abs(a.x - s.cx) > 525 || Math.abs(a.z - s.cz) > 525) continue;
      let [x, y, ok] = screen(a);
      y -= 32;
      if (
        !ok ||
        x < 32 ||
        x > w - 32 ||
        y < 106 ||
        y > h - 114 ||
        next.some((m) => Math.hypot(x - m.x, y - m.y) < 79)
      )
        continue;
      next.push({ x, y, a });
      if (next.length >= (w < 700 ? 5 : 9)) break;
    }
    for (const [a, m] of models)
      if (!next.some((n) => n.a === a && m.row === a.rows[a.index])) {
        m.b.remove();
        scene.remove(m.root);
        models.delete(a);
      }
    if (!next.length) {
      layer.hidden = true;
      visible = [];
      return;
    }
    layer.hidden = false;
    if (!renderer && s.gl && !failed)
      try {
        renderer = new T.WebGLRenderer({
          canvas,
          alpha: true,
          antialias: true,
        });
        renderer.setPixelRatio(Math.min(1.4, devicePixelRatio));
      } catch {
        failed = true;
      }
    if (!cam || cam.right !== w || cam.top !== h) {
      cam = new T.OrthographicCamera(0, w, h, 0, 0.1, 500);
      cam.position.z = 200;
      renderer?.setSize(w, h);
    }
    visible = next.map(({ x, y, a }) => {
      let m = models.get(a);
      if (!m) {
        const row = a.rows[a.index],
          b = document.createElement("button"),
          root = new T.Group(),
          obj = model(row);
        root.add(obj.g);
        root.scale.setScalar(22);
        scene.add(root);
        b.textContent = row[0] + (a.rows.length > 1 ? " ⁺" : "");
        b.onclick = () => select(a);
        layer.append(b);
        m = { b, root, obj, row };
        models.set(a, m);
      }
      m.b.style.left = x + "px";
      m.b.style.top = y + "px";
      m.root.position.set(x, h - y + 6, 0);
      return m;
    });
    paint(performance.now());
  }
  function paint(t) {
    if (!visible.length || !renderer) return;
    visible.forEach((m, i) => m.obj.step(reduced ? 0.6 : t / 1000 + i));
    renderer.render(scene, cam);
  }
  function tick(t) {
    if (visible.length && !document.hidden && t - last > 54) {
      last = t;
      paint(t);
    }
    requestAnimationFrame(tick);
  }
  if (!reduced) requestAnimationFrame(tick);
  return layout;
}
