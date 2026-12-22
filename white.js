// Taipei UDD 2025 I3S 1.7. Read public node pages and Draco geometries on demand.
importScripts("vendor/draco_wasm_wrapper.js");
const base =
  "https://www.historygis.udd.gov.taipei/arcgis/rest/services/Hosted/LOD1_2025/SceneServer/layers/0";
const pages = new Map(),
  tiles = new Map();
let generation = 0,
  decoder;
async function request(path, binary = false) {
  const controller = new AbortController(),
    timer = setTimeout(() => controller.abort(), 15000);
  try {
    const r = await fetch(base + path, {
      signal: controller.signal,
      credentials: "omit",
    });
    if (!r.ok) throw Error(String(r.status));
    return binary ? await r.arrayBuffer() : await r.json();
  } finally {
    clearTimeout(timer);
  }
}
function page(i) {
  if (!pages.has(i))
    pages.set(
      i,
      request("/nodepages/" + i)
        .then((d) => {
          if (!d.nodes) throw Error("nodepage");
          return d.nodes;
        })
        .catch((e) => {
          pages.delete(i);
          throw e;
        }),
    );
  return pages.get(i);
}
const east = (x) => (x - 121.53) * 100900,
  south = (y) => (25.03 - y) * 110800;
// Extract each feature's roof outline for the shared shadow and picking engine.
function boundary(pos, faces) {
  const edges = new Map(),
    point = new Map();
  const key = (i) =>
    Math.round(pos[i * 3] * 100) + "/" + Math.round(pos[i * 3 + 1] * 100);
  for (let j = 0; j < faces.length; j += 3) {
    let a = faces[j],
      b = faces[j + 1],
      c = faces[j + 2];
    let max = Math.max(pos[a * 3 + 2], pos[b * 3 + 2], pos[c * 3 + 2]);
    for (let [i, k, r] of [
      [a, b, c],
      [b, c, a],
      [c, a, b],
    ]) {
      if (
        max - pos[3 * r + 2] < 0.5 ||
        max - pos[3 * i + 2] > 0.1 ||
        max - pos[3 * k + 2] > 0.1
      )
        continue;
      let u = key(i),
        v = key(k);
      if (u === v) continue;
      point.set(u, i);
      point.set(v, k);
      if (!edges.has(u)) edges.set(u, new Set());
      if (!edges.has(v)) edges.set(v, new Set());
      edges.get(u).add(v);
      edges.get(v).add(u);
    }
  }
  let best = [];
  for (let start of edges.keys()) {
    let u = start,
      loop = [];
    while (edges.get(u)?.size) {
      let v = edges.get(u).values().next().value;
      loop.push(point.get(u));
      edges.get(u).delete(v);
      edges.get(v).delete(u);
      u = v;
      if (u === start) break;
    }
    if (loop.length > best.length && u === start) best = loop;
  }
  return best;
}
function unpack(d, buffer, node) {
  const objects = [],
    own = (x) => {
      objects.push(x);
      return x;
    };
  try {
    const b = own(new d.DecoderBuffer()),
      dec = own(new d.Decoder()),
      mesh = own(new d.Mesh()),
      query = own(new d.MetadataQuerier());
    b.Init(new Int8Array(buffer), buffer.byteLength);
    if (!dec.DecodeBufferToMesh(b, mesh).ok()) throw Error("Draco");
    const attr = dec.GetAttribute(mesh, dec.GetAttributeId(mesh, d.POSITION)),
      meta = dec.GetAttributeMetadata(
        mesh,
        dec.GetAttributeId(mesh, d.POSITION),
      );
    const sx = query.GetDoubleEntry(meta, "i3s-scale_x") * 100900,
      sz = -query.GetDoubleEntry(meta, "i3s-scale_y") * 110800;
    if (!sx || !sz) throw Error("scale");
    const cx = east(node.obb.center[0]),
      cz = south(node.obb.center[1]);
    function floats(a, n) {
      let ptr = d._malloc(n * 4);
      try {
        dec.GetAttributeDataArrayForAllPoints(
          mesh,
          a,
          d.DT_FLOAT32,
          n * 4,
          ptr,
        );
        return new Float32Array(d.HEAPF32.buffer, ptr, n).slice();
      } finally {
        d._free(ptr);
      }
    }
    const pos = floats(attr, mesh.num_points() * 3),
      fidx = dec.GetAttributeId(mesh, d.GENERIC);
    if (fidx < 0) throw Error("feature-index");
    const ids = floats(dec.GetAttribute(mesh, fidx), mesh.num_points()),
      face = own(new d.DracoInt32Array()),
      groups = new Map();
    for (let j = 0; j < mesh.num_faces(); j++) {
      dec.GetFaceFromMesh(mesh, j, face);
      let a = face.GetValue(0),
        b = face.GetValue(1),
        c = face.GetValue(2),
        id = ids[a];
      if (!groups.has(id)) groups.set(id, []);
      groups.get(id).push(a, b, c);
    }
    let out = [];
    for (let [id, f] of groups) {
      let min = Infinity,
        max = -Infinity;
      for (let i of f) {
        min = Math.min(min, pos[i * 3 + 2]);
        max = Math.max(max, pos[i * 3 + 2]);
      }
      let h = max - min;
      if (h < 0.5 || h > 600) continue;
      let loop = boundary(pos, f);
      if (loop.length < 3) continue;
      let x = (i) => cx + pos[3 * i] * sx,
        z = (i) => cz + pos[3 * i + 1] * sz;
      let p = [];
      for (let i of loop) p.push(x(i), z(i));
      p.push(p[0], p[1]);
      let coordinates = new Float32Array(f.length * 3);
      for (let j = 0; j < f.length; j++) {
        let i = f[j];
        coordinates[j * 3] = x(i);
        coordinates[j * 3 + 1] = pos[3 * i + 2] - min;
        coordinates[j * 3 + 2] = z(i);
      }
      out.push([
        node.index + "-" + id,
        Math.round(h * 10) / 10,
        3,
        p,
        coordinates,
      ]);
    }
    return out;
  } finally {
    for (let o of objects.reverse()) d.destroy(o);
  }
}
async function collect({ x, z, id, mobile }) {
  generation = id;
  decoder ??= DracoDecoderModule({ locateFile: (f) => "vendor/" + f });
  const d = await decoder;
  // Traverse conservative bounding spheres, nearest geometry first.
  let q = [0],
    leaves = [];
  while (q.length) {
    if (generation !== id) return;
    const ns = await Promise.all(
      q.map(async (i) => (await page(Math.floor(i / 64)))[i % 64]),
    );
    q = [];
    for (let t of ns) {
      let { center, halfSize } = t.obb,
        dx = east(center[0]) - x,
        dz = south(center[1]) - z;
      let gap = Math.hypot(
        Math.max(0, Math.abs(dx) - 525),
        Math.max(0, Math.abs(dz) - 525),
      );
      if (gap > Math.hypot(...halfSize)) continue;
      if (t.children?.length) q.push(...t.children);
      else if (t.mesh) leaves.push([Math.hypot(dx, dz), t]);
    }
  }
  leaves.sort((a, b) => a[0] - b[0]);
  let result = [],
    failed = 0,
    done = 0,
    total = leaves.length;
  function send(final) {
    if (id !== generation) return;
    let data = result.splice(0);
    // copy only the visible cells, retaining the decoded LRU for adjacent views
    const transfer = data.map((r) => {
      r[4] = r[4].slice();
      return r[4].buffer;
    });
    postMessage({ id, final, data, done, total, failed }, transfer);
  }
  async function run() {
    while (leaves.length && generation === id) {
      let [, t] = leaves.shift(),
        r = t.mesh.geometry.resource;
      try {
        if (!tiles.has(r)) {
          let bytes = await request("/nodes/" + r + "/geometries/1", true);
          if (id !== generation) return;
          let items = unpack(d, bytes, t);
          tiles.set(r, items);
          if (tiles.size > (mobile ? 46 : 64))
            tiles.delete(tiles.keys().next().value);
        }
        for (let item of tiles.get(r)) {
          let p = item[3];
          for (let j = 0; j < p.length; j += 2)
            if (Math.abs(p[j] - x) < 525 && Math.abs(p[j + 1] - z) < 525) {
              result.push(item.slice());
              break;
            }
        }
      } catch (e) {
        failed++;
        if (failed === 1) console.warn("I3S geometry", e.message);
      }
      done++;
      if (done % 8 === 0 && result.length) send(false);
    }
  }
  await Promise.all(Array.from({ length: 4 }, run));
  send(true);
}
onmessage = (e) =>
  collect(e.data).catch((err) =>
    postMessage({ id: e.data.id, error: err.message }),
  );
