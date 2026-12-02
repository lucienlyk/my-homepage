import Matter from "matter-js";
const { Engine, Bodies, Body, Composite, Sleeping } = Matter;
const colors = [
  "#e3c672",
  "#d9a177",
  "#9ab8a4",
  "#b2bbce",
  "#eee3c8",
  "#839fa3",
  "#dbaf9d",
  "#b6a5b8",
];
function seedRng(seed) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
}
function rounded(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
function tile(index) {
  const c = document.createElement("canvas");
  c.width = c.height = 80;
  const g = c.getContext("2d"),
    variant = index % 12,
    phase = Math.floor(index / 12) % 3;
  const color = colors[(index * 7 + phase) % colors.length];
  rounded(g, 4, 5, 72, 72, 10);
  g.fillStyle = "#776e55";
  g.fill();
  rounded(g, 4, 2, 72, 71, 10);
  g.fillStyle = phase === 0 ? "#eee7d4" : color;
  g.fill();
  g.strokeStyle = "#695f4d";
  g.lineWidth = 1.55;
  g.stroke();
  g.translate(40, 36);
  g.lineCap = "round";
  g.lineJoin = "round";
  g.strokeStyle = "#414d44";
  g.fillStyle = phase === 2 ? "#426658" : "#ae6b49";
  g.lineWidth = phase === 0 ? 2.5 : 3.4;
  const line = (...pts) => {
    g.beginPath();
    g.moveTo(...pts[0]);
    pts.slice(1).forEach((p) => g.lineTo(...p));
    g.stroke();
  };
  const rect = (x, y, w, h) => {
    g.strokeRect(x, y, w, h);
  };
  const circle = (x, y, r) => {
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.stroke();
  };
  if (phase === 0) {
    g.strokeStyle = "#b2a98d";
    g.lineWidth = 1;
    for (let y = -20; y < 30; y += 9) line([-26, y], [24, y + 1]);
    g.strokeStyle = "#48564b";
    g.lineWidth = 2.6;
  }
  if (phase === 1) {
    g.save();
    g.setLineDash([2, 4]);
    g.strokeStyle = "#797763";
    g.lineWidth = 1.4;
    g.strokeRect(-22, -18, 44, 36);
    line([-28, 0], [28, 0]);
    line([0, -24], [0, 24]);
    g.restore();
  }
  if (phase === 2) {
    g.fillStyle = "#fbefd0";
    rounded(g, -25, -23, 50, 45, 12);
    g.fill();
    g.strokeStyle = "#324e4a";
    g.lineWidth = 4.2;
  }
  switch (variant) {
    case 0:
      rect(-20, -15, 40, 28);
      line([-17, -8], [17, -8]);
      line([-14, 6], [-7, -2], [0, 4], [10, -4]);
      break;
    case 1:
      circle(-8, -8, 8);
      circle(9, -8, 7);
      rect(-17, 1, 29, 15);
      line([13, 5], [22, 0], [22, 15], [13, 11]);
      break;
    case 2:
      line([-19, 14], [-19, -12], [-1, -12], [-1, -21], [20, -4], [-1, 13], [-1, 4], [-10, 4]);
      break;
    case 3:
      rounded(g, -22, -15, 40, 24, 6);
      g.stroke();
      line([-4, 9], [-12, 18], [-11, 9]);
      for (let x = -12; x <= 10; x += 10) circle(x, -2, 1.5);
      break;
    case 4:
      rect(-20, -14, 40, 30);
      for (let k = 0; k < 3; k++) line([-13, -7 + k * 7], [4 + k * 4, -7 + k * 7]);
      break;
    case 5:
      line([-23, 13], [-16, -4], [0, -4], [8, 3], [17, 3], [21, 12]);
      line([-23, 13], [21, 13]);
      circle(-13, 14, 4);
      circle(12, 14, 4);
      break;
    case 6:
      line([-17, 15], [0, -17], [17, 15], [-17, 15]);
      circle(0, 4, 5);
      break;
    case 7:
      for (const [x, y, r] of [
        [-14, 11, 5],
        [1, -12, 5],
        [17, 5, 5],
      ])
        circle(x, y, r);
      line([-11, 6], [-2, -7]);
      line([5, -9], [13, 1]);
      break;
    case 8:
      rect(-16, -17, 32, 34);
      line([-9, 2], [-2, 10], [12, -8]);
      break;
    case 9:
      line([-23, 10], [-7, 10], [-7, -9], [10, -9]);
      line([4, -15], [12, -9], [4, -3]);
      break;
    case 10:
      circle(0, -5, 13);
      line([-5, 9], [-5, 15], [5, 15], [5, 9]);
      line([-7, 20], [7, 20]);
      break;
    default:
      line([-20, 14], [-15, 4], [-2, -1], [4, -10], [17, -16]);
      line([7, -16], [17, -16], [16, -6]);
  }
  return c;
}
export function mountTide(canvas) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const palette = Array.from({ length: 36 }, (_, i) => tile(i)),
    logos = [];
  for (const [i, path] of [
    "studio/xiaoling.webp",
    "studio/vibeknow-mark.svg",
    "studio/moli.webp",
  ].entries()) {
    const im = new Image();
    im.onload = () => {
      logos[i] = im;
      needsDraw = true;
      schedule();
    };
    im.src = path;
  }
  let engine,
    pieces = [],
    w = 0,
    h = 0,
    dpr = 1,
    raf = 0,
    visible = true,
    needsDraw = true,
    last = 0,
    rest = 0,
    trail = [],
    lastPoint = null;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  function rebuild() {
    const nw = Math.round(canvas.clientWidth),
      nh = Math.round(canvas.clientHeight);
    if (!nw || !nh || (nw === w && nh === h)) return;
    w = nw;
    h = nh;
    dpr = Math.min(devicePixelRatio, 2);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    engine = Engine.create({ enableSleeping: true, positionIterations: 5, velocityIterations: 4 });
    engine.gravity.y = 1.12;
    const boundary = { isStatic: true, friction: 0.68 };
    Composite.add(engine.world, [
      Bodies.rectangle(w / 2, h + 11, w + 100, 24, boundary),
      Bodies.rectangle(-11, h / 2, 24, h * 3, boundary),
      Bodies.rectangle(w + 11, h / 2, 24, h * 3, boundary),
    ]);
    pieces = [];
    const rng = seedRng(1801),
      side = w < 600 ? 13 : 17,
      cols = Math.ceil(w / (side * 0.94)),
      rows = 8;
    for (let row = 0; row < rows; row++)
      for (let col = 0; col < cols; col++) {
        const x = ((col + 0.46 + (row % 2) * 0.22) * w) / cols;
        if (row > 4.0 + 2.7 * (0.5 + 0.5 * Math.cos((x / w) * Math.PI * 3.5)) + 0.8 * rng())
          continue;
        const size = side * (0.78 + 0.47 * rng());
        const b = Bodies.rectangle(x, h - (row + 0.56) * side * 0.98, size, size, {
          chamfer: { radius: size * 0.13 },
          angle: (rng() - 0.5) * 0.78,
          restitution: 0.18,
          friction: 0.53,
          frictionAir: 0.018,
          density: 0.0027,
          sleepThreshold: 22,
        });
        b.plugin.art = Math.floor(rng() * 36);
        b.plugin.size = size;
        b.plugin.badge = rng() < 0.048 ? Math.floor(rng() * 3) : -1;
        pieces.push(b);
      }
    Composite.add(engine.world, pieces);
    for (let i = 0; i < 40; i++) Engine.update(engine, 1000 / 60);
    canvas.dataset.pieces = pieces.length;
    rest = 0;
    needsDraw = true;
    schedule();
  }
  function draw() {
    ctx.clearRect(0, 0, w, h);
    for (const b of pieces) {
      const { size, art, badge } = b.plugin;
      ctx.save();
      ctx.translate(b.position.x, b.position.y);
      ctx.rotate(b.angle);
      ctx.drawImage(palette[art], -size * 0.56, -size * 0.54, size * 1.12, size * 1.12);
      const im = logos[badge];
      if (im) {
        const a = size * 0.72;
        ctx.save();
        rounded(ctx, -a / 2, -a / 2, a, a, 2);
        ctx.clip();
        const s = Math.min(im.width, im.height);
        ctx.drawImage(im, (im.width - s) / 2, (im.height - s) / 2, s, s, -a / 2, -a / 2, a, a);
        ctx.restore();
      }
      ctx.restore();
    }
  }
  function tick(t) {
    raf = 0;
    if (!visible || document.hidden) return;
    const dt = Math.min(32, t - (last || t - 16));
    last = t;
    if (!reduce.matches) {
      while (trail.length) {
        const point = trail.shift(),
          radius = Math.max(47, Math.min(100, h * 0.58));
        for (const b of pieces) {
          const dx = b.position.x - point.x,
            dy = b.position.y - point.y,
            dist = Math.hypot(dx, dy);
          if (dist > radius) continue;
          const amp = 1 - dist / radius;
          Sleeping.set(b, false);
          Body.setVelocity(b, {
            x: Math.max(
              -8,
              Math.min(8, b.velocity.x + point.dx * 0.18 * amp + (dx / (dist + 4)) * 1.5 * amp)
            ),
            y: Math.max(-8, b.velocity.y - (1.2 + point.speed * 0.14) * amp),
          });
          Body.setAngularVelocity(
            b,
            Math.max(-0.18, Math.min(0.18, b.angularVelocity + point.dx * 0.002 * amp))
          );
        }
      }
      if (rest < 135) {
        Engine.update(engine, Math.max(8, Math.min(1000 / 60, dt)));
        rest++;
        needsDraw = true;
      }
    }
    if (needsDraw) {
      draw();
      needsDraw = false;
    }
    if (!reduce.matches && rest < 135) schedule();
  }
  function schedule() {
    if (!raf && visible && !document.hidden) raf = requestAnimationFrame(tick);
  }
  const footer = canvas.closest("footer");
  function stir(e) {
    if (reduce.matches) return;
    const r = canvas.getBoundingClientRect(),
      x = e.clientX - r.left,
      y = Math.max(h * 0.56, e.clientY - r.top);
    if (x < 0 || x > w || y > h) {
      lastPoint = null;
      return;
    }
    const dx = lastPoint ? Math.max(-40, Math.min(40, x - lastPoint.x)) : 0,
      dy = lastPoint ? y - lastPoint.y : 0;
    trail.push({ x, y, dx, speed: Math.min(40, Math.hypot(dx, dy)) });
    if (trail.length > 6) trail.shift();
    lastPoint = { x, y };
    rest = 0;
    schedule();
  }
  footer.addEventListener("pointermove", stir);
  footer.addEventListener("pointerdown", stir);
  footer.addEventListener("pointerleave", () => (lastPoint = null));
  reduce.addEventListener("change", () => {
    trail = [];
    rest = 0;
    needsDraw = true;
    schedule();
  });
  document.addEventListener("visibilitychange", () => {
    last = 0;
    schedule();
  });
  new ResizeObserver(rebuild).observe(canvas);
  new IntersectionObserver(
    ([e]) => {
      visible = e.isIntersecting;
      if (visible) {
        last = 0;
        schedule();
      } else {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    },
    { rootMargin: "25px" }
  ).observe(canvas);
  rebuild();
}
