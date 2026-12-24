import * as T from "./vendor/three.module.min.js";
import { clamp } from "./util.js";

// Build sparse sole probes once. Use actual deformed vertices, including root motion.
export function footing(pivot, model, skin, deer, ground) {
  if (!skin) return () => {};
  const P = skin.geometry.attributes.position,
    v = new T.Vector3();
  const groups = Array.from({ length: deer ? 4 : 2 }, () => new Map());
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i);
    if (v.y > 0.105) continue;
    const group = groups[(v.x < 0 ? 1 : 0) + (deer && v.z < 0.2 ? 2 : 0)];
    const cell = Math.floor(v.z / 0.012) + 100 * Math.floor(v.x / 0.018);
    for (let j = 0; j < 16; j++) {
      const a = (j * Math.PI) / 4;
      const score = (k) =>
        Math.sin(a) * P.getX(k) +
        Math.cos(a) * P.getZ(k) -
        P.getY(k) * (j < 8 ? 0.32 : 0);
      const key = "edge" + j;
      if (!group.has(key) || score(i) > score(group.get(key)))
        group.set(key, i);
    }
    if (!group.has(cell) || P.getY(group.get(cell)) > v.y) group.set(cell, i);
  }
  const feet = groups.map((group) => [...new Set(group.values())]);
  const sparse = feet.map((points) => {
    const cells = new Map();
    for (const i of points) {
      const key =
        100 * Math.floor(P.getX(i) / 0.08) + Math.floor(P.getZ(i) / 0.065);
      if (!cells.has(key) || P.getY(cells.get(key)) > P.getY(i))
        cells.set(key, i);
    }
    return [...cells.values()];
  });
  function clearance(points) {
    let delta = -Infinity;
    for (const i of points) {
      skin.getVertexPosition(i, v);
      v.applyMatrix4(skin.matrixWorld);
      delta = Math.max(delta, ground.floor(v.x, v.z) - v.y);
    }
    return Number.isFinite(delta) ? delta : 0;
  }
  // Move the limb vertically in world space so the hoof stays over the same tread.
  const rotation = new T.Quaternion(),
    delta = new T.Vector3();
  function lift(bone, amount) {
    bone.parent.getWorldQuaternion(rotation);
    delta.set(0, amount, 0).applyQuaternion(rotation.invert());
    bone.position.add(delta);
  }
  if (!deer) {
    const legs = ["Left", "Right"].map((side) =>
      skin.skeleton.bones.find((b) => b.name.endsWith(side + "UpLeg")),
    );
    const rest = legs.map((b) => b.position.clone());
    return () => {
      model.position.y = 0;
      legs.forEach((b, i) => b.position.copy(rest[i]));
      pivot.updateMatrixWorld(true);
      const offsets = (ground.detailed === false ? sparse : feet).map(
        clearance,
      );
      const center = ground.floor(pivot.position.x, pivot.position.z);
      const toe = feet.map((indices) => {
        skin.getVertexPosition(indices[0], v);
        v.applyMatrix4(skin.matrixWorld);
        return clamp(ground.floor(v.x, v.z) - center, -0.14, 0.14);
      });
      model.position.y = clamp(
        Math.max(offsets[0] - toe[0], offsets[1] - toe[1]) + 0.005,
        -0.22,
        0.4,
      );
      legs.forEach((b, i) =>
        lift(
          b,
          Math.max(
            toe[i],
            clamp(offsets[i] - model.position.y + 0.006, -0.15, 0.21),
          ),
        ),
      );
    };
  }
  // This GLB faces -Z. Its 'Front' chain is anatomically posterior.
  const bone = (n) => model.getObjectByName(n);
  const legs = ["FrontL", "FrontR", "BackL", "BackR"].map((name, i) => {
    const joint = (n) => bone(name.slice(0, -1) + n + name.slice(-1));
    const leg = joint("Leg");
    return {
      leg,
      shin: joint("Shin"),
      paw: joint("Paw"),
      bind: leg.position.clone(),
      i,
    };
  });
  let cycle = 0,
    clock = 0;
  return (dt, speed, travel) => {
    clock += dt;
    const run = clamp((speed - 2) / 4, 0, 1),
      weight = clamp(speed / 1.05, 0, 1);
    const stride = 1.34 + 2.47 * run,
      stance = 0.64 - 0.32 * run;
    cycle = (cycle + travel / stride) % 1;
    const angle = cycle * Math.PI * 2;
    bone("Tail0").rotation.x =
      0.022 * Math.sin(clock * 2) + weight * 0.047 * Math.sin(angle * 2);
    bone("Tail1").rotation.y = 0.042 * Math.sin(clock * 1.24);
    bone("Neck").rotation.y = 0.12 * Math.sin(clock * 4.5);
    const slope =
      (ground.floor(
        pivot.position.x + 0.55 * Math.sin(pivot.rotation.y),
        pivot.position.z + 0.55 * Math.cos(pivot.rotation.y),
      ) -
        ground.floor(
          pivot.position.x - 0.55 * Math.sin(pivot.rotation.y),
          pivot.position.z - 0.55 * Math.cos(pivot.rotation.y),
        )) /
      1.1;
    model.rotation.x = clamp(-Math.atan(slope), -0.45, 0.45);
    model.position.y =
      0.004 * Math.sin(clock * 3) +
      weight * (0.022 + 0.038 * run) * Math.sin(angle * 2);
    for (const l of legs) {
      const i = l.i,
        offset =
          [0, 0.5, 0.25, 0.75][i] * (1 - run) + [0, 0.14, 0.48, 0.62][i] * run;
      const phase = (cycle + 1 - offset) % 1,
        t = clamp((phase - stance) / (1 - stance), 0, 1);
      const lift = Math.sin(Math.PI * t) * weight;
      const z =
        (phase < stance ? phase / stance - 0.5 : 0.5 - t * t * (3 - 2 * t)) *
        stance *
        stride *
        weight;
      const bend = (i < 2 ? -0.57 : 0.61) * lift;
      l.leg.position.copy(l.bind);
      l.leg.rotation.x = -Math.asin(clamp(z / 0.86, -0.81, 0.81)) - bend * 0.48;
      l.shin.rotation.x = bend;
      l.paw.rotation.x = -l.leg.rotation.x - bend + 0.23 * lift;
      l.lift = lift * (0.115 + 0.12 * run);
    }
    pivot.updateMatrixWorld(true);
    const probes = ground.detailed === false ? sparse : feet;
    const corrections = legs.map(
      (l) => clearance(probes[l.i]) + l.lift + 0.008,
    );
    const pelvis =
      clamp(Math.max(...corrections) - 0.145, 0, 0.22) +
      clamp(Math.min(...corrections) + 0.19, -0.1, 0);
    model.position.y += pelvis;
    for (const l of legs)
      lift(l.leg, clamp(corrections[l.i] - pelvis, -0.37, 0.32));
  };
}
