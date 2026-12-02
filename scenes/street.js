import * as T from "three";
import {
  group,
  box,
  ball,
  tube,
  rod,
  plaque,
  plant,
  random,
  mergeStatic,
  lightMat,
} from "./model.js";
export const places = [
  { id: "agicamp", name: "模力工场", x: -4.38, z: -2.2, color: "#73968b", roof: "#497165" },
  { id: "events", name: "活动舞台", x: 0, z: -2.2, color: "#c78b66", roof: "#ac6147" },
  { id: "insflow", name: "启发涌现", x: 4.37, z: -2.2, color: "#a4ae7c", roof: "#648579" },
  { id: "labs", name: "极客 Labs", x: -4.38, z: 2.53, color: "#a6a7bc", roof: "#606b88" },
  { id: "methods", name: "流程工坊", x: 4.37, z: 2.53, color: "#e4be7f", roof: "#9c7654" },
];
const dark = "#405359",
  cream = "#f2dfb7",
  walk = "#dfc6a2",
  road = "#757d77",
  lamp = lightMat("#ffdc91");
const xs = [-6.33, -2.18, 2.17, 6.39],
  zs = [-4.54, 0.12, 4.64];
const roads = [];
for (const z of zs)
  for (let i = 1; i < xs.length; i++)
    roads.push([
      [xs[i - 1], z],
      [xs[i], z],
    ]);
for (const x of xs)
  for (let i = 1; i < zs.length; i++)
    roads.push([
      [x, zs[i - 1]],
      [x, zs[i]],
    ]);
function snap(pos) {
  let best,
    dist = Infinity;
  roads.forEach((edge, i) => {
    const [a, b] = edge,
      dx = b[0] - a[0],
      dz = b[1] - a[1],
      t = T.MathUtils.clamp(
        ((pos[0] - a[0]) * dx + (pos[1] - a[1]) * dz) / (dx * dx + dz * dz),
        0,
        1
      );
    const p = [a[0] + dx * t, a[1] + dz * t],
      d = Math.hypot(p[0] - pos[0], p[1] - pos[1]);
    if (d < dist) {
      dist = d;
      best = { p, i };
    }
  });
  return best;
}
function route(from, to) {
  const start = snap(from),
    end = snap(to);
  if (start.i === end.i) return [end.p];
  const key = (p) => p.join(","),
    adj = new Map();
  function edge(a, b) {
    for (const [u, v] of [
      [a, b],
      [b, a],
    ]) {
      const id = key(u);
      if (!adj.has(id)) adj.set(id, []);
      adj.get(id).push(v);
    }
  }
  roads.forEach(([a, b]) => edge(a, b));
  for (const item of [start, end]) for (const p of roads[item.i]) edge(item.p, p);
  const q = [[0, start.p, []]],
    seen = new Set();
  while (q.length) {
    q.sort((a, b) => a[0] - b[0]);
    const [cost, p, path] = q.shift(),
      id = key(p);
    if (seen.has(id)) continue;
    seen.add(id);
    if (id === key(end.p)) return path;
    for (const n of adj.get(id) || []) {
      if (!seen.has(key(n))) q.push([cost + Math.hypot(n[0] - p[0], n[1] - p[1]), n, [...path, n]]);
    }
  }
  return [end.p];
}
function tree(g, x, z, seed) {
  const rng = random(seed);
  tube(g, x, 0.51, z, 0.1, 0.14, 0.98, "#795d3c");
  for (let j = 0; j < 5; j++) {
    const a = rng() * 6.28;
    ball(
      g,
      x + Math.cos(a) * 0.26,
      1.07 + rng() * 0.53,
      z + Math.sin(a) * 0.23,
      0.42,
      0.46 + rng() * 0.16,
      0.4,
      ["#5d8061", "#76936c", "#94a173"][j % 3]
    );
  }
}
function building(parent, p, i) {
  const g = group(parent, p.x, 0.1, p.z);
  if (p.z > 0) g.rotation.y = Math.PI;
  const width = 2.65,
    depth = 2.0,
    h = [1.59, 2.02, 1.74, 1.48, 1.42][i];
  box(g, 0, 0.12, 0.0, 2.99, 0.22, 2.44, walk);
  box(g, 0, 0.24, 1.08, 2.22, 0.16, 0.36, cream);
  box(g, 0, h / 2 + 0.2, 0, width, h, depth, p.color);
  // Shop fronts have distinct window rhythms, doors, awnings and physical signs.
  box(g, 0, 0.85, 1.015, 0.57, 1.26, 0.07, dark);
  box(g, 0, 0.99, 1.056, 0.43, 0.7, 0.035, "#7da4a0");
  box(g, 0.18, 0.7, 1.092, 0.042, 0.13, 0.048, cream);
  for (const x of [-0.85, 0.85]) {
    box(g, x, 0.99, 1.024, 0.71, 0.88, 0.07, cream);
    box(g, x, 0.99, 1.07, 0.6, 0.75, 0.04, "#68898b");
    box(g, x, 0.98, 1.095, 0.04, 0.75, 0.035, cream);
    box(g, x, 1.0, 1.11, 0.6, 0.035, 0.03, cream);
  }
  box(g, 0, h + 0.23, 0, 2.87, 0.15, 2.14, p.roof);
  if (i === 1) {
    // Cinema marquee and stage curtains.
    box(g, 0, h + 0.04, 1.15, 2.73, 0.38, 0.49, cream);
    for (let n = 0; n < 11; n++) ball(g, -1.18 + n * 0.23, h - 0.11, 1.42, 0.04, 0.04, 0.028, lamp);
    for (const x of [-1.05, 1.07])
      for (let j = 0; j < 3; j++)
        tube(g, x + (j - 1) * 0.09, 1.02, 1.12, 0.09, 0.09, 1.22, "#a7473c");
    box(g, 0.52, h + 0.49, -0.12, 0.75, 0.43, 0.7, dark);
    tube(g, 0.56, h + 0.79, -0.1, 0.22, 0.26, 0.18, p.roof);
  } else if (i === 2) {
    const glass = "#93b9a3";
    for (const side of [-1, 1]) {
      const slab = box(g, side * 0.68, h + 0.58, 0, 1.56, 0.085, 2.19, glass);
      slab.rotation.z = side * -0.4;
      for (let j = 0; j < 6; j++)
        rod(
          g,
          [side * 1.41, h + 0.28, -0.98 + j * 0.4],
          [0, h + 0.87, -0.98 + j * 0.4],
          0.03,
          cream
        );
    }
    for (const x of [-1.3, -0.66, 0.66, 1.3]) box(g, x, 1.09, 1.17, 0.045, 1.45, 0.05, cream);
    plant(g, -1.12, 0.23, 1.26, 0.48, 6);
    plant(g, 0.98, 0.23, 1.28, 0.48, 19);
  } else if (i === 3) {
    tube(g, -0.33, h + 0.41, -0.05, 0.78, 0.83, 0.34, cream, 24);
    ball(g, -0.33, h + 0.56, -0.05, 0.79, 0.7, 0.79, p.roof);
    tube(g, -0.33, h + 1.21, -0.05, 0.045, 0.09, 0.27, cream);
  } else if (i === 4) {
    for (let j = 0; j < 3; j++) {
      const slab = box(g, -0.87 + j * 0.87, h + 0.41, 0, 0.98, 0.13, 2.18, p.roof);
      slab.rotation.z = -0.24;
    }
    tube(g, 0.87, h + 0.6, -0.6, 0.12, 0.14, 0.85, "#a1664a");
    tube(g, 0.87, h + 1.03, -0.6, 0.16, 0.17, 0.08, cream);
  } else {
    for (let j = 0; j < 11; j++) {
      const awning = box(g, -1.24 + j * 0.25, 1.61, 1.23, 0.25, 0.09, 0.52, j % 2 ? cream : p.roof);
      awning.rotation.x = 0.15;
    }
    for (let j = 0; j < 6; j++) box(g, -1.15 + j * 0.44, h + 0.48, -0.87, 0.24, 0.34, 0.18, cream);
  }
  // Windows on the outward-facing walls stay readable from every approach.
  for (const x of [-0.73, 0.73]) {
    box(g, x, 1.04, -1.025, 0.7, 0.77, 0.06, cream);
    box(g, x, 1.04, -1.068, 0.6, 0.66, 0.04, "#718e90");
    box(g, x, 1.02, -1.095, 0.04, 0.66, 0.03, cream);
    box(g, x, 0.98, -1.1, 0.62, 0.035, 0.03, cream);
  }
  for (const x of [-1.35, 1.35])
    for (const z of [-0.47, 0.46]) {
      box(g, x, 1.02, z, 0.06, 0.77, 0.62, cream);
      box(g, x * 1.022, 1.02, z, 0.035, 0.65, 0.52, "#718e90");
      box(g, x * 1.037, 0.98, z, 0.024, 0.033, 0.54, cream);
    }
  const signY = i === 1 ? h + 0.07 : 1.62;
  plaque(
    g,
    0,
    signY,
    1.44,
    i === 1 ? 2.2 : 1.73,
    0.29,
    p.name,
    i === 1 ? "#f1dcb0" : "#35594e",
    i === 1 ? "#693f30" : "#fff0ca"
  );
}
export function makeStreet(scene) {
  const town = group(scene);
  box(town, 0, -0.28, 0, 14.25, 0.52, 10.76, "#b79972");
  box(town, 0, -0.018, 0, 14.17, 0.11, 10.65, "#abb385");
  for (const [a, b] of roads) {
    const horizontal = a[1] === b[1],
      length = Math.abs(horizontal ? b[0] - a[0] : b[1] - a[1]);
    box(
      town,
      (a[0] + b[0]) / 2,
      0.063,
      (a[1] + b[1]) / 2,
      horizontal ? length + 0.96 : 0.96,
      0.045,
      horizontal ? 0.96 : length + 0.96,
      road
    );
    for (let k = 0.9; k < length - 0.48; k += 0.7) {
      const x = horizontal ? a[0] + k : a[0],
        z = horizontal ? a[1] : a[1] + k;
      box(
        town,
        x,
        0.089,
        z,
        horizontal ? 0.28 : 0.035,
        0.008,
        horizontal ? 0.035 : 0.28,
        "#e4d8aa"
      );
    }
  }
  places.forEach((p, i) => building(town, p, i));
  // Public green, plaza paving, benches, trees, kerb crossings and lamps.
  box(town, 0, 0.12, 2.53, 3.1, 0.14, 2.9, walk);
  box(town, 0, 0.21, 2.53, 2.75, 0.07, 2.53, "#a9af78");
  tube(town, 0, 0.33, 2.27, 0.57, 0.66, 0.18, cream, 24);
  tube(town, 0, 0.44, 2.27, 0.48, 0.49, 0.055, "#76b0ac", 24);
  const seed = 117;
  for (const [i, [x, z]] of [
    [-1.18, 3.48],
    [1.28, 3.46],
    [-6.84, 2.36],
    [3.23, -3.53],
    [-3.12, -3.46],
    [5.84, 2.87],
    [-5.61, 1.39],
    [1.43, -3.47],
  ].entries())
    tree(town, x, z, seed + i * 281);
  for (const [x, z] of [
    [-0.95, 2.19],
    [0.93, 2.21],
    [5.59, -0.62],
    [-5.49, -0.65],
  ]) {
    for (const zz of [-0.12, 0, 0.12]) box(town, x, 0.36, z + zz, 0.76, 0.07, 0.09, "#a37a4e");
    for (const xx of [-0.26, 0.26]) box(town, x + xx, 0.23, z, 0.055, 0.28, 0.3, dark);
  }
  for (const x of [-2.81, 2.8, -5.44, 5.54])
    for (const z of [-0.6, 0.84]) {
      tube(town, x, 0.72, z, 0.034, 0.052, 1.24, dark);
      tube(town, x, 1.34, z, 0.095, 0.12, 0.12, cream);
      ball(town, x, 1.48, z, 0.12, 0.16, 0.12, lamp);
      tube(town, x, 1.64, z, 0.02, 0.17, 0.085, dark);
    }
  for (const x of [-2.18, 2.17])
    for (let j = 0; j < 6; j++)
      box(town, x - 0.42 + j * 0.16, 0.095, -0.55, 0.085, 0.008, 0.37, "#e9e0c6");
  for (const [i, [x, z]] of [
    [-0.89, -0.53],
    [0.93, -0.54],
    [3.21, -1.0],
    [-4.89, 1.14],
    [1.04, 3.27],
    [-3.6, -0.6],
  ].entries()) {
    const walker = group(town, x, 0.11, z);
    walker.rotation.y = i * 0.86;
    for (const xx of [-0.048, 0.048]) box(walker, xx, 0.13, 0, 0.064, 0.24, 0.076, dark);
    tube(walker, 0, 0.35, 0, 0.105, 0.117, 0.22, ["#a3583f", "#477664", "#bc9249"][i % 3], 8);
    ball(walker, 0, 0.55, 0, 0.09, 0.104, 0.085, "#d0a17b");
    ball(walker, 0, 0.61, -0.012, 0.092, 0.055, 0.085, "#4b473e");
  }
  mergeStatic(town);
  const car = group(scene, -2.18, 0.115, 4.64);
  box(car, 0, 0.2, 0, 0.43, 0.19, 0.76, "#d35d39");
  box(car, 0, 0.27, -0.17, 0.45, 0.08, 0.37, "#d96c41");
  box(car, 0, 0.39, 0.035, 0.376, 0.24, 0.38, "#52787d");
  box(car, 0, 0.524, 0.036, 0.39, 0.048, 0.37, "#f4d8a2");
  box(car, 0, 0.206, -0.402, 0.44, 0.045, 0.048, cream);
  for (const x of [-0.215, 0.215])
    for (const z of [-0.235, 0.23]) {
      const wheel = tube(car, x, 0.14, z, 0.125, 0.125, 0.082, "#333938", 12);
      wheel.rotation.z = Math.PI / 2;
    }
  for (const x of [-0.15, 0.15]) box(car, x, 0.246, -0.403, 0.089, 0.057, 0.025, lamp);
  car.traverse((part) => {
    part.castShadow = false;
  });
  const contact = ball(car, 0, -0.008, 0, 0.28, 0.012, 0.43, "#57605b");
  contact.castShadow = false;
  const marker = tube(scene, 0, 0.105, 0, 0.16, 0.16, 0.014, "#f2bc63", 24);
  marker.visible = false;
  return {
    car,
    marker,
    anchors: Object.fromEntries(places.map((p) => [p.id, [p.x, 2.1, p.z]])),
    route,
    snap,
  };
}
