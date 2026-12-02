import * as T from "three";
import {
  group,
  box,
  tube,
  ball,
  panel,
  plaque,
  rod,
  surface,
  label,
  plant,
  random,
  mergeStatic,
  lightMat,
} from "./model.js";
const oak = "#a8754a",
  trim = "#d7a96d",
  brass = "#ba9152",
  steel = "#292f31",
  paper = "#ddd2ae",
  wall = "#34494a",
  ink = "#233c3c";
const prints = ["service", "record", "community"];
export const roomViews = {
  home: { at: [0, 1.96, -0.1], angle: 0.32, pitch: 0.43, span: 14.1 },
  service: { at: [-3.22, 1.98, -2.4], angle: 0.12, pitch: 0.27, span: 5.5 },
  record: { at: [-3.45, 1.53, -0.06], angle: 0.52, pitch: 0.27, span: 4.55 },
  community: { at: [2.25, 2.0, -2.28], angle: -0.29, pitch: 0.27, span: 5.1 },
  desk: { at: [-0.93, 1.15, 1.1], angle: 0.29, pitch: 0.44, span: 7.1 },
  event: { at: [-0.92, 1.26, 1.15], angle: 0.1, pitch: 0.29, span: 4.45 },
  door: { at: [4.16, 1.75, -1.25], angle: -0.37, pitch: 0.25, span: 5.2 },
};
export function makeRoom(scene, redraw) {
  const base = group(scene),
    dyn = group(scene);
  const rnd = random(83);
  const warm = lightMat("#ffca78"),
    cool = lightMat("#99d3c1");
  box(base, 0, -0.28, 0, 10.9, 0.46, 6.9, "#293333");
  box(base, 0, -0.09, 0, 10.74, 0.13, 6.75, brass);
  for (let row = 0; row < 17; row++) {
    for (let col = 0; col < 4; col++) {
      const z = -3.12 + row * 0.39,
        x = -4.0 + col * 2.66;
      box(
        base,
        x,
        -0.012,
        z,
        2.64,
        0.1,
        0.38,
        ["#896245", "#926b4d", "#966e50", "#886548", "#896548"][(row * 7 + col * 9) % 5]
      );
    }
  }
  box(base, 0, 2.18, -3.31, 10.82, 4.45, 0.22, wall);
  box(base, 0, 4.46, -3.28, 10.92, 0.14, 0.38, trim);
  box(base, 0, 0.29, -3.13, 10.54, 0.45, 0.08, "#253637");
  box(base, 0, 0.56, -3.08, 10.56, 0.08, 0.1, brass);
  for (let x = -5.1; x <= 5.2; x += 0.37) box(base, x, 0.29, -3.07, 0.045, 0.45, 0.05, "#435654");
  // A cutaway side wall leaves the room readable when viewed from the front.
  box(base, -5.3, 1.55, -1.22, 0.2, 3.12, 4.18, "#45504b");
  box(base, -5.3, 3.14, -1.22, 0.3, 0.14, 4.19, trim);
  for (let i = 0; i < 7; i++)
    box(base, -5.17, 1.48, -3.05 + i * 0.57, 0.035, 2.75, 0.035, "#697168");
  // Three framed pieces are attached to the same rear wall as their click targets.
  const anchors = {};
  prints.forEach((key, i) => {
    const x = (i - 1) * 2.54 - 0.3,
      y = 2.66,
      z = -3.08;
    box(base, x, y, z, 2.18, 2.35, 0.13, "#b68c5d");
    box(base, x, y, z + 0.082, 2.08, 2.25, 0.05, "#f4e3bf");
    const canvas = label("", paper, ["#e3a14d", "#b85841", "#678871"][i], 400, 400);
    const artwork = surface(canvas);
    panel(base, x, y + 0.12, z + 0.119, 1.88, 1.81, artwork);
    const img = new Image();
    img.onload = () => {
      canvas.getContext("2d").drawImage(img, 0, 0, 400, 400);
      artwork.map.needsUpdate = true;
      redraw();
    };
    img.src = "studio/" + key + ".webp";
    plaque(
      base,
      x,
      y - 0.945,
      z + 0.13,
      1.9,
      0.26,
      ["社区服务业务", "数字人录课", "社区探索"][i],
      "#eadcc2",
      "#352e28"
    );
    rod(base, [x, 4.2, -3.13], [x, 4.14, -2.62], 0.023, brass);
    box(base, x, 4.1, -2.58, 1.22, 0.085, 0.14, steel);
    box(base, x, 4.044, -2.57, 1.11, 0.025, 0.115, warm);
    anchors[key] = [x, y, -2.91];
  });
  // Night window, with individual illuminated panes in the buildings beyond the glass.
  const window = group(base, -5.145, 1.99, -0.63);
  window.rotation.y = Math.PI / 2;
  box(window, 0, 0, 0, 2.35, 1.64, 0.09, oak);
  box(window, 0, 0, 0.055, 2.19, 1.51, 0.04, "#152f41");
  for (let i = 0; i < 9; i++) {
    const x = -0.98 + i * 0.235,
      h = 0.24 + rnd() * 0.73;
    box(window, x, -0.72 + h / 2, 0.08, 0.2, h, 0.014, i % 2 ? "#3c5863" : "#264554");
    for (let q = 0; q < Math.floor(h / 0.17); q++)
      if (rnd() > 0.34) box(window, x, -0.66 + 0.16 * q, 0.1, 0.065, 0.056, 0.015, warm);
  }
  box(window, 0, 0, 0.13, 0.055, 1.55, 0.065, oak);
  box(window, 0, 0.08, 0.13, 2.2, 0.045, 0.065, oak);
  box(window, 0, -0.82, 0.16, 2.56, 0.1, 0.28, trim);
  // Open studio door with a street-blue transom and brass push plate.
  const entry = group(base, 4.26, 0, -2.97);
  box(entry, 0, 1.59, 0, 1.58, 3.22, 0.19, oak);
  box(entry, 0, 1.53, 0.12, 1.37, 2.99, 0.1, "#233b3e");
  box(entry, 0, 2.14, 0.19, 1.07, 1.43, 0.05, "#66898a");
  for (let j = 0; j < 3; j++) box(entry, -0.34 + j * 0.33, 2.14, 0.23, 0.037, 1.42, 0.04, brass);
  box(entry, 0, 2.15, 0.23, 1.08, 0.043, 0.05, brass);
  box(entry, 0, 0.86, 0.2, 1.03, 0.68, 0.06, "#3e5b58");
  box(entry, 0.5, 1.2, 0.28, 0.08, 0.28, 0.06, brass);
  plaque(entry, 0, 3.38, 0.14, 1.24, 0.31, "作品街区", "#42605a", "#fff1cd");
  box(entry, 0, 3.65, 0.15, 0.7, 0.085, 0.21, warm);
  box(entry, 0, 0.065, 0.62, 1.6, 0.05, 0.73, "#605e48");
  // Built-in bench, books, an audio rack and a pinboard.
  box(base, -0.72, 0.54, -2.68, 6.92, 1.04, 0.63, "#77573e");
  box(base, -0.72, 1.1, -2.63, 7.05, 0.12, 0.84, trim);
  for (let i = 0; i < 9; i++) {
    const x = -3.58 + i * 0.71;
    box(base, x, 0.55, -2.325, 0.64, 0.81, 0.055, i % 3 ? "#805f43" : "#454d43");
    box(base, x, 0.8, -2.28, 0.18, 0.031, 0.035, brass);
  }
  for (let j = 0; j < 12; j++) {
    const x = -3.85 + j * 0.105;
    const h = 0.24 + rnd() * 0.37;
    box(
      base,
      x,
      1.17 + h / 2,
      -2.53,
      0.083,
      h,
      0.29,
      ["#57716a", "#c8a563", "#9d5944", "#c8baa2"][j % 4]
    );
  }
  plant(base, 2.54, 1.16, -2.56, 0.62);
  const rug = box(base, -0.3, 0.054, 0.55, 5.7, 0.028, 3.32, "#735444");
  for (let i = 0; i < 8; i++)
    box(base, -0.3, 0.071, -0.94 + i * 0.43, 5.34, 0.012, 0.017, "#c0996e");
  // Physical workbench with live return monitor, red switch and notebook.
  const desk = group(base, -0.92, 0, 0.79);
  for (const x of [-1.6, 1.6])
    for (const z of [-0.62, 0.62]) {
      box(desk, x, 0.52, z, 0.12, 1.02, 0.12, steel);
      box(desk, x, 0.11, z, 0.16, 0.14, 0.16, brass);
    }
  box(desk, 0, 1.07, 0, 3.68, 0.17, 1.57, oak);
  box(desk, 0, 1.15, 0, 3.64, 0.035, 1.55, trim);
  box(desk, -0.63, 1.7, -0.22, 1.4, 0.94, 0.4, "#74887d");
  box(desk, -0.63, 1.75, 0.004, 1.2, 0.7, 0.06, steel);
  const screenCanvas = label("现场抽奖", "#cce9bb", "#203f37", 512, 276),
    screenMat = surface(screenCanvas);
  panel(desk, -0.63, 1.75, 0.042, 1.11, 0.61, screenMat);
  for (let i = 0; i < 3; i++) ball(desk, -1.03 + i * 0.18, 1.29, 0.015, 0.033, 0.033, 0.024, brass);
  box(desk, 0.38, 1.23, 0.37, 0.43, 0.145, 0.41, "#a89470");
  tube(desk, 0.38, 1.34, 0.37, 0.145, 0.17, 0.11, "#e34632");
  tube(desk, 0.38, 1.404, 0.37, 0.128, 0.131, 0.033, "#ff6850");
  const book = group(desk, 1.02, 1.22, 0.12);
  book.rotation.y = -0.14;
  box(book, 0, 0, 0, 0.66, 0.106, 0.82, "#b78036");
  box(book, 0, 0.004, 0, 0.63, 0.068, 0.8, paper);
  box(book, 0, 0.061, 0, 0.67, 0.026, 0.83, "#cb9c47");
  box(book, 0.2, 0.078, 0, 0.035, 0.012, 0.82, "#4a4d42");
  const bookLabel = plaque(book, -0.02, 0.084, 0.015, 0.38, 0.12, "场记本", "#c89b52", "#523a21");
  bookLabel.rotation.x = -Math.PI / 2;
  // A compact mixing console: faders, transport keys and VU strips.
  const mixer = group(desk, -1.33, 1.212, 0.34);
  box(mixer, 0, 0.012, 0, 0.59, 0.06, 0.48, steel);
  for (let j = 0; j < 5; j++) {
    const x = -0.213 + j * 0.104;
    box(mixer, x, 0.05, -0.05, 0.018, 0.011, 0.21, "#b4a58a");
    box(mixer, x, 0.067, -0.11 + 0.032 * (j % 4), 0.059, 0.034, 0.044, paper);
    box(mixer, x, 0.055, 0.145, 0.053, 0.019, 0.046, j % 2 ? "#a88155" : "#c76b49");
  }
  // Desk task lamp, padded stool, floor plant, recording gear.
  tube(desk, 1.3, 1.215, -0.57, 0.18, 0.22, 0.1, steel);
  rod(desk, [1.3, 1.24, -0.57], [1.3, 1.91, -0.57], 0.032, brass);
  rod(desk, [1.3, 1.91, -0.57], [0.98, 2.11, -0.54], 0.03, brass);
  tube(desk, 0.98, 2.03, -0.54, 0.09, 0.24, 0.17, "#37534f");
  tube(desk, 0.98, 1.94, -0.54, 0.2, 0.21, 0.018, warm);
  tube(base, -0.46, 0.78, 2.05, 0.44, 0.43, 0.16, "#557263");
  tube(base, -0.46, 0.4, 2.05, 0.065, 0.08, 0.7, steel);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    rod(
      base,
      [-0.46, 0.2, 2.05],
      [-0.46 + Math.sin(a) * 0.47, 0.08, 2.05 + Math.cos(a) * 0.47],
      0.033,
      steel
    );
  }
  plant(base, 3.26, 0.06, 1.61, 1.34, 87);
  const camera = group(base, -3.96, 0, 0.68);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.094;
    rod(camera, [0, 1.49, 0], [0.44 * Math.sin(a), 0.08, 0.44 * Math.cos(a)], 0.043, brass);
  }
  box(camera, 0, 1.66, 0, 0.52, 0.36, 0.49, steel);
  const lens = tube(camera, 0, 1.68, 0.32, 0.14, 0.16, 0.26, steel);
  lens.rotation.x = Math.PI / 2;
  ball(camera, 0, 1.68, 0.46, 0.103, 0.1, 0.02, "#648a8b");
  box(camera, -0.14, 1.91, 0, 0.15, 0.18, 0.21, steel);
  for (let i = 0; i < 2; i++)
    box(base, 3.08 + i * 0.48, 0.23, 2.72, 0.39, 0.39, 0.43, i ? "#8e6341" : "#c09664");
  // Recording corner: confidence monitor, microphone, headphones and a practical red tally lamp.
  const rec = group(base, -3.84, 0, -0.62);
  box(rec, 0, 1.0, 0, 1.25, 0.095, 0.57, oak);
  for (const x of [-0.5, 0.5]) box(rec, x, 0.48, 0, 0.07, 0.93, 0.31, steel);
  box(rec, 0, 1.51, -0.06, 0.85, 0.61, 0.11, steel);
  plaque(rec, 0, 1.56, 0.004, 0.72, 0.34, "录课中", "#20383d", "#9bc3ad");
  box(rec, 0, 1.17, -0.02, 0.1, 0.25, 0.1, steel);
  box(rec, -0.2, 1.85, -0.04, 0.24, 0.07, 0.1, lightMat("#f26949"));
  tube(rec, 0.43, 1.07, 0.13, 0.12, 0.14, 0.045, steel);
  rod(rec, [0.43, 1.09, 0.13], [0.43, 1.45, 0.13], 0.019, brass);
  ball(rec, 0.43, 1.51, 0.13, 0.075, 0.13, 0.075, steel);
  plaque(rec, 0, 0.89, 0.3, 0.7, 0.17, "数字人录课", "#314542", "#e9d5ad");
  // Service ledger, dispatch crates, and the pinned working notes at the community end.
  for (let i = 0; i < 2; i++) {
    const x = -3.91 + i * 0.67;
    box(base, x, 1.32, -2.45, 0.57, 0.28, 0.42, "#ac845a");
    for (let j = 0; j < 3; j++)
      box(base, x, 1.23 + j * 0.087, -2.22, 0.54, 0.056, 0.025, "#c8a06a");
  }
  const ledger = box(base, -2.51, 1.19, -2.49, 0.52, 0.055, 0.42, paper);
  ledger.rotation.y = 0.1;
  for (let j = 0; j < 3; j++) {
    const slip = box(
      base,
      1.39 + j * 0.25,
      1.22 + j * 0.017,
      -2.54,
      0.35,
      0.025,
      0.27,
      ["#e6c773", "#a9c0a1", "#dab197"][j]
    );
    slip.rotation.y = 0.17 * (j - 1);
  }
  const peg = group(base, 3.4, 2.1, -3.1);
  box(peg, 0, 0, 0, 0.36, 1.15, 0.09, "#8c775b");
  for (let i = 0; i < 3; i++) {
    box(peg, 0, 0.36 - i * 0.31, 0.06, 0.23, 0.19, 0.018, i % 2 ? paper : "#b0c4a8");
  }
  // The back of the model is the street-facing wall of the studio.
  const facade = group(base, 0, 0, -3.44);
  facade.rotation.y = Math.PI;
  for (const x of [-3.65, -0.4, 2.65]) {
    box(facade, x, 2.2, 0.04, 1.86, 1.73, 0.13, oak);
    box(facade, x, 2.2, 0.13, 1.65, 1.52, 0.07, "#bb966a");
    for (const offset of [-0.42, 0.42])
      box(facade, x + offset, 2.2, 0.16, 0.72, 1.35, 0.04, "#677972");
    box(facade, x, 2.2, 0.2, 1.68, 0.07, 0.07, brass);
    box(facade, x, 1.34, 0.14, 2.04, 0.12, 0.4, trim);
  }
  plaque(facade, -0.4, 3.62, 0.1, 2.6, 0.36, "LUKE  ·  夜间工作室", "#29413e", "#f5dfac");
  for (const x of [-4.89, 4.89]) {
    tube(facade, x, 2.05, 0.08, 0.054, 0.054, 4.13, brass);
    for (const y of [0.65, 2.1, 3.55]) box(facade, x, y, 0.08, 0.17, 0.052, 0.15, steel);
  }
  mergeStatic(base);
  Object.assign(anchors, {
    desk: [-0.88, 2.2, 0.8],
    event: [-0.5, 1.52, 1.16],
    screen: [-1.54, 1.85, 0.84],
    notes: [0.14, 1.45, 0.99],
    door: [4.26, 2.08, -2.68],
    recordLight: [-4.04, 1.85, -0.57],
  });
  return {
    anchors,
    screen(text) {
      const ctx = screenCanvas.getContext("2d");
      ctx.drawImage(label(text, "#d9f2c2", "#203f37", 512, 276), 0, 0);
      screenMat.map.needsUpdate = true;
      redraw();
    },
  };
}
