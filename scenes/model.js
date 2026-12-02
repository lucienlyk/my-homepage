import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const materials = new Map(),
  geometries = new Map();
export function mat(color) {
  if (typeof color !== "string") return color;
  if (!materials.has(color))
    materials.set(color, new T.MeshStandardMaterial({ color, roughness: 0.8 }));
  return materials.get(color);
}
function geo(key, make) {
  if (!geometries.has(key)) geometries.set(key, make());
  return geometries.get(key);
}
export function group(parent, x = 0, y = 0, z = 0) {
  const obj = new T.Group();
  obj.position.set(x, y, z);
  parent.add(obj);
  return obj;
}
function mesh(parent, g, m, x, y, z) {
  const obj = new T.Mesh(g, mat(m));
  obj.position.set(x, y, z);
  obj.castShadow = true;
  obj.receiveShadow = true;
  parent.add(obj);
  return obj;
}
export function box(p, x, y, z, w, h, d, c) {
  const o = mesh(
    p,
    geo("cube", () => new T.BoxGeometry()),
    c,
    x,
    y,
    z
  );
  o.scale.set(w, h, d);
  return o;
}
export function tube(p, x, y, z, rt, rb, h, c, n = 16) {
  const o = mesh(
    p,
    geo([rt, rb, h, n].join(":"), () => new T.CylinderGeometry(rt, rb, h, n)),
    c,
    x,
    y,
    z
  );
  return o;
}
export function ball(p, x, y, z, a, b, d, c) {
  const o = mesh(
    p,
    geo("ball", () => new T.SphereGeometry(1, 12, 8)),
    c,
    x,
    y,
    z
  );
  o.scale.set(a, b, d);
  return o;
}
export function rod(p, a, b, r, c) {
  const A = new T.Vector3(...a),
    B = new T.Vector3(...b);
  const o = tube(p, 0, 0, 0, r, r, A.distanceTo(B), c, 8);
  o.position.copy(A).lerp(B, 0.5);
  o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.sub(A).normalize());
  return o;
}
export function label(text, fg = "#fff0ca", bg = "#24433e", w = 512, h = 132) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = fg;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font =
    "650 " +
    Math.round(Math.min(h * 0.64, w / (Math.max(1, [...text].length) * 0.95))) +
    'px "PingFang SC","Microsoft YaHei",sans-serif';
  ctx.fillText(text, w / 2, h * 0.54, w * 0.93);
  return canvas;
}
export function surface(canvas) {
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return new T.MeshBasicMaterial({ map: tex, side: T.DoubleSide, toneMapped: false });
}
export function panel(p, x, y, z, w, h, material) {
  const o = mesh(
    p,
    geo("plane", () => new T.PlaneGeometry()),
    material,
    x,
    y,
    z
  );
  o.scale.set(w, h, 1);
  o.castShadow = false;
  return o;
}
export function plaque(p, x, y, z, w, h, text, bg, fg) {
  return panel(p, x, y, z, w, h, surface(label(text, fg, bg)));
}
export function lightMat(color) {
  return new T.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.8,
    roughness: 0.45,
  });
}
export function random(seed) {
  let s = seed >>> 0;
  return () => (s = (Math.imul(1664525, s) + 1013904223) >>> 0) / 4294967296;
}
export function mergeStatic(root) {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert(),
    sets = new Map(),
    old = [];
  root.traverse((n) => {
    if (!n.isMesh) return;
    const g = n.geometry.clone();
    g.applyMatrix4(inv.clone().multiply(n.matrixWorld));
    const k = n.material.uuid + Number(n.castShadow);
    if (!sets.has(k)) sets.set(k, { m: n.material, shadow: n.castShadow, geos: [] });
    sets.get(k).geos.push(g);
    old.push(n);
  });
  old.forEach((n) => n.removeFromParent());
  for (const item of sets.values()) {
    const geom = mergeGeometries(item.geos);
    if (geom) {
      const obj = new T.Mesh(geom, item.m);
      obj.castShadow = item.shadow;
      obj.receiveShadow = true;
      root.add(obj);
    }
    item.geos.forEach((g) => g.dispose());
  }
}
export function plant(p, x, y, z, size = 1, seed = 2) {
  const g = group(p, x, y, z);
  g.scale.setScalar(size);
  tube(g, 0, 0.22, 0, 0.27, 0.2, 0.44, "#a44f37");
  tube(g, 0, 0.43, 0, 0.285, 0.27, 0.09, "#c47c54");
  tube(g, 0, 0.47, 0, 0.235, 0.235, 0.02, "#47372c");
  const r = random(seed);
  for (let i = 0; i < 12; i++) {
    const a = i * 2.4,
      reach = 0.15 + r() * 0.21,
      h = 0.75 + r() * 0.54;
    const xx = Math.cos(a) * reach,
      zz = Math.sin(a) * reach;
    rod(g, [0, 0.46, 0], [xx, h, zz], 0.015, "#547651");
    const leaf = ball(g, xx, h, zz, 0.09, 0.24, 0.05, i % 3 ? "#487759" : "#739568");
    leaf.rotation.set(Math.sin(a) * 0.85, a, Math.cos(a) * 0.82);
  }
  return g;
}
