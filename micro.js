import * as T from "./vendor/three.module.min.js";
// Local road and park raster. Alpha-free RGB also encodes contact shade at tree bases.
export function micro(s, mobile, uniforms, scene) {
  const c = document.createElement("canvas");
  c.width = c.height = mobile ? 768 : 1024;
  const g = c.getContext("2d", { willReadFrequently: true }),
    tex = new T.CanvasTexture(c);
  tex.anisotropy = 4;
  uniforms.uPatch.value = tex;
  let anchor, grass, tiles;
  function path(p) {
    g.beginPath();
    g.moveTo(p[0], p[1]);
    for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
  }
  return (x, z) => {
    if (grass) grass.visible = !!s.player;
    if (!s.player) return;
    if (
      anchor &&
      Math.hypot(x - anchor.x, z - anchor.z) < 9 &&
      tiles === s.trees
    )
      return;
    tiles = s.trees;
    const a = Math.round(x) - 32,
      b = Math.round(z) - 32,
      k = c.width / 64;
    anchor = { x, z };
    uniforms.uAnchor.value.set(a, b);
    g.setTransform(k, 0, 0, k, -a * k, -b * k);
    const mountain = s.ground.base(x, z) > 54 && s.grove?.length > 8;
    g.fillStyle = mountain ? "#59603c" : "#82837c";
    g.fillRect(a, b, 64, 64);
    for (const [, water, , p] of s.land) {
      path(p);
      g.fillStyle = water ? "#477e93" : "#699055";
      g.fill();
    }
    if (s.woodAt && !mountain) {
      for (let u = a; u < a + 64; u += 2)
        for (let v = b; v < b + 64; v += 2)
          if (s.woodAt(u + 1, v + 1)) {
            g.fillStyle = "#53663c";
            g.fillRect(u - 0.45, v - 0.45, 2.9, 2.9);
          }
    }
    g.lineJoin = g.lineCap = "round";
    for (const [id, type, , , p] of s.roads) {
      if(s.relief?.net.masked.has(id))continue;
      path(p);
      if (mountain && type === 0) {
        g.strokeStyle = "#524329";
        g.lineWidth = 2.05;
        g.stroke();
        g.strokeStyle = "#987750";
        g.lineWidth = 1.72;
        g.stroke();
        continue;
      }
      g.lineWidth = [2, 5, 12][type] + 0.25;
      g.strokeStyle = "#acad9b";
      g.stroke();
      g.lineWidth -= 0.25;
      g.strokeStyle = ["#b4a790", "#727678", "#62666a"][type];
      g.stroke();
      if (type === 2) {
        g.setLineDash([3, 4]);
        g.lineWidth = 0.14;
        g.strokeStyle = "#f1eac9";
        g.stroke();
        g.setLineDash([]);
      }
    }
    for (const t of tiles.concat(s.grove || [])) {
      if (Math.abs(t.x - x) > 36 || Math.abs(t.z - z) > 36) continue;
      const r = 0.85 + t.w * 2.6,
        f = g.createRadialGradient(t.x, t.z, t.w * 0.7, t.x, t.z, r);
      f.addColorStop(0, "#21170dfb");
      f.addColorStop(0.32, "#533b239b");
      f.addColorStop(1, "#493c2400");
      g.fillStyle = f;
      g.fillRect(t.x - r, t.z - r, 2 * r, 2 * r);
    }
    if (mountain) {
      let seed = 678;
      const r = () =>
        (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
      for (let u = a; u < a + 64; u += 2)
        for (let v = b; v < b + 64; v += 2) {
          seed = (Math.imul(u, 773977) ^ Math.imul(v, 7733477)) >>> 0;
          for (let i = 0; i < 9; i++) {
            g.fillStyle = r() < 0.4 ? "#48341f3a" : "#9f9b5241";
            g.beginPath();
            g.ellipse(
              u + 2 * r(),
              v + 2 * r(),
              0.04 + 0.35 * r(),
              0.03 + 0.14 * r(),
              r() * 6.28,
              0,
              6.29,
            );
            g.fill();
          }
        }
    }
    tex.needsUpdate = true;
    const pixels = g.getImageData(0, 0, c.width, c.height).data;
    if (!grass) {
      const geo = new T.BufferGeometry();
      geo.setAttribute(
        "position",
        new T.BufferAttribute(
          new Float32Array((mobile ? 14000 : 26000) * 9),
          3,
        ),
      );
      geo.setAttribute(
        "color",
        new T.BufferAttribute(
          new Float32Array(geo.attributes.position.array.length),
          3,
        ),
      );
      const normals = new Float32Array(geo.attributes.position.array.length);
      for (let k = 1; k < normals.length; k += 3) normals[k] = 1;
      geo.setAttribute("normal", new T.BufferAttribute(normals, 3));
      grass = new T.Mesh(
        geo,
        new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
      );
      grass.frustumCulled = false;
      grass.receiveShadow = true;
      scene.add(grass);
    }
    const { position, color } = grass.geometry.attributes;
    let i = 0;
    for (let X = a + 9; X < a + 55; X++)
      for (let Z = b + 9; Z < b + 55; Z++) {
        let seed = (Math.imul(X, 13373) ^ Math.imul(Z, 7331)) >>> 0;
        const rand = () =>
          (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
        for (let t = 0; t < (mobile ? 6 : 12); t++) {
          const u = X + rand(),
            v = Z + rand(),
            j =
              4 * (Math.floor((v - b) * k) * c.width + Math.floor((u - a) * k));
          if (pixels[j + 1] - pixels[j] < 14 || pixels[j + 2] > pixels[j + 1])
            continue;
          const h = 0.025 + 0.069 * rand(),
            w = 0.005 + rand() * 0.011,
            bright = 0.4 + 0.6 * rand();
          const level = s.ground.base(u, v);
          position.setXYZ(i, u - w, level, v - w);
          position.setXYZ(i + 1, u + w, level, v + w);
          position.setXYZ(i + 2, u + 0.065 * rand(), h + level, v - 0.033);
          for (let n = 0; n < 3; n++) {
            const l = bright * (n === 2 ? 1 : 0.57);
            color.setXYZ(i++, l * 0.28, l * 0.48, l * 0.105);
          }
        }
      }
    grass.geometry.setDrawRange(0, i);
    position.needsUpdate = color.needsUpdate = true;
  };
}
