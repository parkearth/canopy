import * as T from "./vendor/three.module.min.js";
import { barkTone } from "./botany.js";
const V = T.Vector3,
  up = new V(0, 1, 0),
  tau = Math.PI * 2,
  cache = new Map();
function rng(i) {
  return () => (i = (Math.imul(1664525, i) + 1013904223) >>> 0) / 4294967296;
}
function texture(type, bark = false) {
  const key = (bark ? "wood" : "leaf") + type;
  if (cache.has(key)) return cache.get(key);
  const c = document.createElement("canvas"),
    g = c.getContext("2d"),
    rand = rng(29);
  c.width = c.height = 512;
  if (bark) {
    g.fillStyle = "#e6e6e6";
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 2600; i++) {
      let x = rand() * 512,
        y = rand() * 512,
        long = 10 + rand() * 100;
      g.strokeStyle = rand() < 0.44 ? "#ffffff66" : "#361f1240";
      g.lineWidth = rand() * (type === "paper" ? 14 : type === "split" ? 6 : 2);
      g.beginPath();
      g.moveTo(x, y);
      if (type === "patch" || type === "paper") {
        g.ellipse(x, y, 2 + rand() * 17, 3 + rand() * 33, rand() * 0.9, 0, tau);
        g.fillStyle = rand() < 0.55 ? "#a5764b28" : "#ffffff55";
        g.fill();
      } else if (type === "lent" || type === "ring")
        g.lineTo(x + long * 0.21, y + rand() * 2);
      else
        g.bezierCurveTo(
          x + rand() * 7,
          y + long * 0.33,
          x - rand() * 6,
          y + long * 0.6,
          x + 3,
          y + long,
        );
      g.globalAlpha = ["grey", "ring", "thorn"].includes(type) ? 0.32 : 0.9;
      g.stroke();
    }
    if (type === "ring")
      for (let y = 8; y < 512; y += 64) {
        g.globalAlpha = 0.9;
        g.fillStyle = "#4c423986";
        g.fillRect(0, y, 512, 4);
        g.fillStyle = "white";
        g.fillRect(0, y + 4, 512, 3);
      }
  } else {
    const shape = (x, y, angle, len, w, kind = type) => {
      g.save();
      g.translate(x, y);
      g.rotate(angle);
      g.scale(w, len);
      const grad = g.createLinearGradient(-1, 0, 1, 0);
      grad.addColorStop(0, "#a8a994");
      grad.addColorStop(0.46, "#f9fff3");
      grad.addColorStop(0.51, "#d2ddaf");
      grad.addColorStop(1, "#939887");
      g.fillStyle = grad;
      g.beginPath();
      g.moveTo(0, 0);
      if (kind === "lobed" || kind === "maple") {
        const n = kind === "maple" ? 5 : 3;
        for (let j = 0; j <= n * 2; j++) {
          const a = (j / n - 1) * 2.23,
            d = j % 2 === 1 ? 1 : 0.41;
          g.lineTo(d * Math.sin(a), -0.28 - 0.7 * d * Math.cos(a));
        }
      } else if (kind === "heart" || kind === "round") {
        g.bezierCurveTo(-1.2, 0.29, -1.25, -0.56, 0, -1);
        g.bezierCurveTo(1.25, -0.56, 1.2, 0.29, 0, 0);
      } else if (kind === "twin") {
        g.bezierCurveTo(-1.85, -0.35, -0.79, -1.48, 0, -0.71);
        g.bezierCurveTo(0.79, -1.48, 1.85, -0.35, 0, 0);
      } else {
        g.bezierCurveTo(-1.2, -0.18, -1.14, -0.78, 0, -1);
        g.bezierCurveTo(1.14, -0.78, 1.2, -0.18, 0, 0);
      }
      g.closePath();
      g.fill();
      g.strokeStyle = "#f5ffee99";
      g.lineWidth = 0.029;
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(0, -0.7);
      g.stroke();
      if (w > 11)
        for (let j = 1; j < 5; j++)
          for (const s of [-1, 1]) {
            g.beginPath();
            g.moveTo(0, -j * 0.13);
            g.lineTo(s * 0.63, -j * 0.13 - 0.16);
            g.lineWidth = 0.012;
            g.stroke();
          }
      g.restore();
    };
    const axis = (x, y, X, Y, w) => {
      g.lineWidth = w;
      g.strokeStyle = "#b9b395";
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(X, Y);
      g.stroke();
    };
    if (type === "fan") {
      axis(256, 510, 256, 270, 10);
      for (let j = -19; j <= 19; j++)
        shape(256, 284, j * 0.108, 233 + rand() * 35, 18);
    } else if (type === "frond") {
      axis(256, 512, 256, 12, 7);
      for (let i = 0; i < 32; i++)
        for (const s of [-1, 1])
          shape(
            256,
            487 - i * 14,
            s * (1.38 - i * 0.021),
            240 * Math.sin(0.48 + 0.078 * i),
            13,
          );
    } else {
      for (let j = -2; j <= 2; j++) {
        let a = j * 0.43,
          x = 256 + j * 24,
          y = 410 - Math.abs(j) * 24,
          L = 270 - Math.abs(j) * 54;
        axis(256, 510, x, y, 4);
        axis(x, y, x + Math.sin(a) * L, y - Math.cos(a) * L, 2.6);
        const n =
          type === "needle"
            ? 42
            : type === "fine" || type === "scale"
              ? 22
              : type === "small"
                ? 10
                : type === "big"
                  ? 4
                  : 7;
        for (let k = 0; k < n; k++) {
          const u = k / n,
            X = x + Math.sin(a) * L * u,
            Y = y - Math.cos(a) * L * u;
          const radial = ["palm", "spoke", "tri"].includes(type);
          if (radial && k % 3) continue;
          const count = type === "tri" ? 3 : radial ? 7 : 2;
          for (let s = 0; s < count; s++) {
            let b =
              a +
              (radial
                ? (s / (count - 1) - 0.5) * 3.3
                : (s ? 1 : -1) * (0.7 + rand() * 0.65));
            const l =
              ({
                big: 115,
                small: 58,
                needle: 55,
                scale: 39,
                fine: 61,
                pinnate: 86,
                slim: 91,
              }[type] || 80) *
              (0.69 + rand() * 0.54);
            let w =
              l *
              ({
                slim: 0.16,
                needle: 0.031,
                scale: 0.11,
                fine: 0.1,
                pinnate: 0.2,
                maple: 0.6,
                lobed: 0.53,
                round: 0.48,
                twin: 0.51,
                palm: 0.19,
              }[type] || 0.32);
            g.globalAlpha = 0.79 + rand() * 0.21;
            shape(X, Y, b, l, w);
          }
        }
      }
    }
  }
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 3;
  if (bark) {
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.repeat.set(2, 1);
  }
  cache.set(key, map);
  return map;
}
export function botanical(list, patch = () => {}, studio = false) {
  const root = new T.Group(),
    matrix = new T.Object3D(),
    batches = new Map();
  let baseY = 0;
  const add = (kind, style, pos, dir, w, h, d, color, spin = 0) => {
    const key = kind + style;
    if (!batches.has(key)) batches.set(key, { kind, style, items: [] });
    matrix.position.copy(pos);
    matrix.position.y += baseY;
    matrix.quaternion.setFromUnitVectors(up, dir.clone().normalize());
    matrix.rotateY(spin);
    matrix.scale.set(w, h, d);
    matrix.updateMatrix();
    batches.get(key).items.push([matrix.matrix.clone(), color]);
  };
  for (const tree of list) {
    baseY = studio ? 0 : tree.baseY || 0;
    const { p, ph, x, z, h, r } = tree,
      form = p.form,
      rand = rng(((x * 97 + z * 397) | 0) + p.index * 1109 + 23),
      light = rng(p.index + 70);
    const style = p.bark,
      tone = new T.Color(barkTone[style]),
      green = new T.Color(ph.leaf);
    const width = Math.max(0.008 * h, Math.min(tree.w, 0.082 * h)),
      W = width * (form === "giant" ? 2.8 : form === "bottle" ? 1.58 : 1);
    const pt = (u, y, v) => new V(x + u, y, z + v);
    const offset = (point, angle, len, dy) =>
      point
        .clone()
        .add(new V(Math.cos(angle) * len, dy, Math.sin(angle) * len));
    function rod(a, b, w, style2 = style, color = tone, kind = "wood") {
      const d = b.clone().sub(a);
      add(
        kind,
        style2,
        a.clone().lerp(b, 0.5),
        d,
        w,
        d.length() * 1.055,
        w,
        color,
      );
    }
    function leaf(a, b, size, length, twist, lightness) {
      const d = b.clone().sub(a).normalize();
      add(
        "leaf",
        p.leaf,
        a.clone().addScaledVector(d, length * 0.48),
        d,
        size,
        length,
        1,
        green.clone().multiplyScalar(lightness),
        twist,
      );
    }
    function cluster(at, scale = 1) {
      const hanging = ["阿勃勒", "穗花棋盤腳"].includes(p.name);
      const flower = ph.flower,
        fruit = ph.fruit;
      if (flower && light() < ("cg".includes(flower) ? 0.26 : 0.85)) {
        const radius =
          h *
          (flower === "g"
            ? 0.0025
            : flower === "c"
              ? 0.0045
              : hanging
                ? 0.0095
                : 0.013) *
          scale;
        const n = hanging ? 14 : studio ? 7 : 3;
        for (let i = 0; i < n; i++) {
          const a = i * 2.4,
            center = offset(
              at,
              a,
              radius * (hanging ? 1.4 : 2.3) * light(),
              hanging ? -i * h * 0.015 : radius * (light() * 5 - 2),
            );
          const base = new T.Color(ph.bloom).multiplyScalar(
            0.84 + light() * 0.44,
          );
          if (studio && i % 3 === 0) {
            for (let j = 0; j < 5; j++) {
              const v = offset(
                center,
                (j * tau) / 5,
                radius * 0.74,
                radius * 0.4,
              );
              add(
                "petal",
                "",
                v,
                v.clone().sub(center),
                radius * 0.63,
                radius,
                radius * 0.36,
                base,
              );
            }
            add(
              "fruit",
              "",
              center,
              up,
              radius * 0.57,
              radius * 0.5,
              radius * 0.57,
              new T.Color("#ffbb30"),
            );
          } else
            add("fruit", "", center, up, radius, radius * 0.94, radius, base);
        }
      }
      if (fruit && light() < 0.39) {
        const pod = fruit === "s",
          s = h * (pod ? 0.0036 : fruit === "m" ? 0.014 : 0.008) * scale;
        for (let i = 0; i < (pod ? 2 : 4); i++) {
          let a = offset(at, i * 2.4, s * 1.3, -s * (1 + light() * 2));
          add(
            "fruit",
            "",
            a,
            new V(0.18, 1, 0.1),
            s,
            pod ? s * 9 : s * 1.21,
            s,
            new T.Color(ph.crop).multiplyScalar(0.78 + light() * 0.44),
          );
        }
      }
    }
    const palm = p.palm,
      axial =
        p.conifer || form === "tier" || form === "spire" || form === "pine";
    const stems = form === "clump" ? 5 : form === "multi" ? 3 : 1;
    for (let j = 0; j < stems; j++) {
      const trunk = [],
        base = pt(0, 0, 0),
        yaw = rand() * tau;
      const trunkH =
        h *
        (palm ? p.stem : axial ? 0.94 : form === "giant" ? 0.55 : 0.66) *
        (j ? 0.7 + rand() * 0.27 : 1);
      let prev = base;
      trunk.push(prev);
      for (let i = 1; i <= 12; i++) {
        const f = i / 12;
        const q = offset(
          base,
          stems > 1 ? j * 2.4 : yaw,
          r * (stems > 1 ? 0.49 : form === "twist" ? 0.34 : 0.09) * f,
          trunkH * f,
        );
        q.x += Math.sin(f * 6 + yaw) * W * f * 0.48;
        let w =
          W * (1.02 - (palm ? 0.2 : 0.62) * f) * (j || stems > 1 ? 0.57 : 1);
        if (p.name === "酒瓶椰子")
          w *= 1 + 2.6 * Math.sin(Math.PI * Math.pow(f, 0.6));
        if (form === "bottle" || form === "giant")
          w *= 1 + 0.43 * Math.sin(Math.PI * f);
        if (i < 3 && !palm) w *= 1.28;
        rod(prev, q, w, style, palm && i >= 11 ? new T.Color("#829849") : tone);
        if (style === "thorn" && i < 8)
          for (let k = 0; k < 6; k++) {
            const dir = new V(Math.sin(k + i * 6), 0.2, Math.cos(k + i * 6));
            add(
              "spike",
              "",
              q
                .clone()
                .lerp(prev, rand())
                .addScaledVector(dir, w * 0.86),
              dir,
              w * 0.1,
              w * 0.32,
              w * 0.1,
              new T.Color("#63523e"),
            );
          }
        if (i === 1 && !palm)
          for (let k = 0; k < 8; k++) {
            const foot = offset(base, k * 2.4, W * (1.6 + rand() * 1.6), 0);
            rod(q, foot, W * 0.36);
            rod(foot, offset(foot, k * 2.4, W * 1.2, 0), W * 0.14);
          }
        prev = q;
        trunk.push(q);
      }
      if (palm) {
        const traveller = p.name === "旅人蕉";
        const n = traveller
          ? 13
          : stems > 1
            ? 10
            : p.name === "酒瓶椰子"
              ? 8
              : 19;
        for (let i = 0; i < n; i++) {
          const a = traveller ? yaw + (i < 6 ? Math.PI : 0) : i * 2.4,
            f = i / n,
            b = offset(prev, a, r * 0.46, h * (0.13 - 0.12 * f)),
            end = offset(prev, a, r * (0.52 + 0.5 * f), h * (0.25 - 0.39 * f));
          if (traveller) {
            const angle = (i - 6) * 0.235,
              dist = Math.abs(Math.sin(angle));
            b.copy(
              offset(prev, a, r * dist * 0.58, h * 0.31 * Math.cos(angle)),
            );
            end.copy(
              offset(prev, a, r * dist * 1.15, h * 0.6 * Math.cos(angle)),
            );
            rod(prev, b, W * 0.24, "grey", green);
            leaf(b, end, r * 0.6, end.distanceTo(b) * 1.5, yaw, 1.2);
            continue;
          }
          rod(prev, b, W * 0.105, "grey", green);
          const len = end.distanceTo(b);
          leaf(
            b,
            end,
            r * (form === "fan" ? 1.09 : 0.7),
            len * 1.7,
            a + 0.6,
            1.13 + rand() * 0.6,
          );
          leaf(
            b,
            end,
            r * (form === "fan" ? 0.99 : 0.62),
            len * 1.6,
            a + 2.17,
            1.23,
          );
          if (i < 6) cluster(offset(prev, a, W * 1.8, -0.02 * h), 1.3);
        }
        continue;
      }
      const limbs = stems > 1 ? 10 : axial ? 34 : 24;
      for (let i = 0; i < limbs; i++) {
        const k = i / limbs,
          theta = yaw + i * 2.39996 + rand() * 0.21;
        const u = form === "tier" ? Math.floor(k * 5) / 5 : k;
        const narrow = form === "cone" || form === "spire";
        const reach =
          (narrow
            ? 1 - 0.88 * u
            : form === "twist"
              ? 0.62
              : form === "column"
                ? 0.77
                : form === "flat"
                  ? 1 - 0.61 * u
                  : Math.sqrt(1 - 0.94 * u * u)) *
          (0.84 + rand() * 0.22);
        const radius = r * reach * (stems > 1 ? 0.67 : 1);
        const start =
          trunk[
            Math.min(
              12,
              Math.round(
                12 *
                  ((p.stem * h) / trunkH + u * (0.94 - (p.stem * h) / trunkH)),
              ),
            )
          ];
        const height = axial
          ? Math.min(0.947 * h, start.y + h * (form === "tier" ? 0.05 : 0.033))
          : h *
            (form === "flat"
              ? 0.73 + 0.17 * k
              : form === "fall"
                ? 0.52 + 0.33 * k
                : form === "vase"
                  ? 0.68 + 0.22 * k
                  : 0.54 + 0.35 * k);
        const mid = offset(
          start,
          theta + (rand() - 0.5) * 0.8,
          radius * (0.31 + 0.15 * rand()),
          (height - start.y) * (form === "fall" ? 0.97 : 0.33 + 0.39 * rand()),
        );
        const end = offset(mid, theta, radius * 0.43, height - mid.y);
        const bend = offset(
          start.clone().lerp(mid, 0.52),
          theta + 1.57,
          radius * (rand() - 0.5) * 0.21,
          h * (rand() - 0.48) * 0.05,
        );
        rod(start, bend, W * (0.51 - 0.21 * k));
        rod(bend, mid, W * (0.4 - 0.19 * k));
        rod(mid, end, W * (0.31 - 0.12 * k));
        if (form === "banyan" && i % 3 === 0) {
          for (let j = 0; j < 4; j++) {
            const v = mid.clone().lerp(end, j * 0.123),
              base = offset(
                v,
                theta + rand(),
                W * (rand() - 0.46),
                -v.y * (j === 3 ? 0.58 : 0.999),
              );
            const center = offset(
                v.clone().lerp(base, 0.5),
                theta + 1.57,
                W * (rand() - 0.5),
                0,
              ),
              w = W * (j === 0 ? 0.39 : 0.055 + 0.09 * rand());
            rod(v, center, w);
            rod(center, base, w * 0.92);
          }
        }
        for (let l = 0; l < (studio ? 9 : 6); l++) {
          const at = mid.clone().lerp(end, l / (studio ? 8 : 5)),
            a = theta + (l % 2 ? 1 : -1) * (0.6 + rand() * 0.99);
          const scale = form === "column" ? 0.24 : 0.31;
          const tip = offset(
            at,
            a,
            r * scale * (0.46 + rand() * 0.54),
            h *
              (form === "fall"
                ? -0.13 * rand()
                : form === "tier"
                  ? 0.02
                  : 0.075 * rand()),
          );
          rod(at, tip, Math.min(W * 0.12, h * 0.005));
          const sprout = offset(
            tip,
            a + 0.43,
            r * 0.12,
            h * (form === "fall" ? -0.07 : 0.036),
          );
          if (studio || l % 2 === 0)
            rod(tip, sprout, Math.min(W * 0.056, h * 0.002));
          if (l % 2 === 0) {
            const hanging = ["阿勃勒", "穗花棋盤腳"].includes(p.name);
            const axis = offset(
              tip,
              theta,
              r * 0.15,
              h * (hanging ? -0.055 : ph.flower ? 0.077 : 0.008),
            );
            if (ph.flower || ph.fruit) rod(tip, axis, 0.003 * h);
            cluster(axis, 1.18);
          }
          for (let j = 0; j < (studio ? 7 : 4); j++) {
            const ang = a + j * 2.4,
              spin = rand() * tau;
            const d = offset(
              tip,
              ang,
              r * 0.21,
              h * (form === "fall" ? -0.082 : rand() * 0.074),
            );
            const len =
              Math.min(
                h * (form === "tier" ? 0.12 : 0.17),
                r * (studio ? 0.54 : 0.62),
              ) *
              (0.72 + rand() * 0.53);
            const lum = 0.99 + rand() * 0.64 + 0.31 * k;
            if (light() < ph.density) leaf(tip, d, len * 1.16, len, spin, lum);
          }
        }
      }
    }
  }
  for (const { kind, style, items } of batches.values()) {
    const wood = kind === "wood",
      leaf = kind === "leaf";
    const geo = wood
      ? new T.CylinderGeometry(0.8, 1, 1, studio ? 12 : 7)
      : leaf
        ? new T.PlaneGeometry()
        : kind === "spike"
          ? new T.ConeGeometry(1, 1, 6)
          : new T.IcosahedronGeometry(1, studio ? 1 : 0);
    const material = leaf
      ? new T.MeshLambertMaterial({
          map: texture(style),
          alphaTest: 0.36,
          side: T.DoubleSide,
          alphaToCoverage: true,
        })
      : new T.MeshStandardMaterial({
          map: wood ? texture(style, true) : null,
          roughness: wood ? 0.9 : 0.66,
        });
    if (wood) {
      material.bumpMap = material.map;
      material.bumpScale = 0.055;
    }
    patch(material, wood ? "trunk" : "spray");
    const m = new T.InstancedMesh(geo, material, items.length);
    items.forEach(([matrix, tint], i) => {
      m.setMatrixAt(i, matrix);
      m.setColorAt(i, tint);
    });
    m.receiveShadow = true;
    m.castShadow = leaf || wood;
    m.name = kind + "-" + style;
    root.add(m);
  }
  return root;
}
export function barkSample(p, canvas) {
  const ctx = canvas.getContext("2d");
  ctx.drawImage(texture(p.bark, true).image, 0, 0, 512, 110, 0, 0, 512, 110);
  ctx.globalCompositeOperation = "multiply";
  ctx.fillStyle = barkTone[p.bark];
  ctx.fillRect(0, 0, 512, 110);
  ctx.globalCompositeOperation = "source-over";
  if (p.bark === "thorn")
    for (let i = 0; i < 20; i++) {
      const x = (i * 181) % 495,
        y = ((i * 53) % 90) + 12;
      const grad = ctx.createLinearGradient(x - 10, y, x + 14, y);
      grad.addColorStop(0, "#3e301a");
      grad.addColorStop(1, "#bbad92");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(x - 9, y + 7);
      ctx.lineTo(x + 4, y - 11);
      ctx.lineTo(x + 8, y + 6);
      ctx.fill();
    }
}
