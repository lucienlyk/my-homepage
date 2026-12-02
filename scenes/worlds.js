import * as T from "three";
import { makeRoom, roomViews } from "./room.js";
import { makeStreet, places } from "./street.js";

const reduce = matchMedia("(prefers-reduced-motion: reduce)");
const roomNames = {
  desk: "工作台",
  door: "街区入口",
  event: "红色抽奖键",
  screen: "返看屏",
  notes: "场记本",
};
const streetStart = { at: [0, 0.65, 0.03], angle: 0.28, pitch: 0.72, span: 19.2 };

export function mountWorld(host, actions) {
  const room = host.dataset.world === "room";
  let renderer;
  try {
    renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
  } catch {
    return null;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65));
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = room ? 1.05 : 1.17;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  host.querySelector(".world-canvas").append(renderer.domElement);
  renderer.domElement.setAttribute("aria-hidden", "true");
  const scene = new T.Scene(),
    cam = new T.OrthographicCamera(-8, 8, 4, -4, 0.1, 90),
    hemi = new T.HemisphereLight(
      room ? 0xe0e7e4 : 0xfff0d2,
      room ? 0x847159 : 0xb1ae88,
      room ? 1.36 : 2.05
    );
  scene.add(hemi);
  const sun = new T.DirectionalLight(room ? 0xffdeaf : 0xffe5b7, room ? 2.18 : 2.85);
  sun.position.set(room ? -3 : -7, 9, 6);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    left: -10,
    right: 10,
    top: 10,
    bottom: -10,
    near: 0.1,
    far: 35,
  });
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.035;
  scene.add(sun);
  const fill = new T.DirectionalLight(room ? 0x8abed0 : 0xbbd7df, room ? 1.1 : 0.8);
  fill.position.set(5, 3, -4);
  scene.add(fill);
  if (room) {
    for (const x of [-2.8, 0, 2.6]) {
      const l = new T.SpotLight(0xffdb98, 17, 7, 0.65, 0.69, 2);
      l.position.set(x, 4.23, -1.75);
      l.target.position.set(x, 1.9, -3.1);
      scene.add(l, l.target);
    }
    const lamp = new T.PointLight(0xffc175, 9, 4, 2);
    lamp.position.set(0.08, 2.57, 0.42);
    scene.add(lamp);
  }
  const floor = new T.Mesh(
    new T.PlaneGeometry(180, 180),
    new T.ShadowMaterial({ opacity: room ? 0.25 : 0.15 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = room ? -0.52 : -0.56;
  floor.receiveShadow = true;
  scene.add(floor);
  let raf = 0,
    last = 0,
    visible = true,
    width = 1,
    height = 1,
    dirty = true,
    mode = "home",
    route = [],
    arrival = "",
    carFocus = false;
  const start = room ? roomViews.home : streetStart;
  let view = { ...start, at: [...start.at] },
    target = { ...start, at: [...start.at] };
  let overviewView = start;
  function wake() {
    dirty = true;
    if (visible && !document.hidden && !raf) raf = requestAnimationFrame(frame);
  }
  const model = room ? makeRoom(scene, wake) : makeStreet(scene),
    layer = host.querySelector(".world-hit");
  const anchors = Object.fromEntries(
    Object.entries(model.anchors).map(([id, point]) => [id, new T.Vector3(...point)])
  );
  const pins = new Map();
  const pick = new T.Raycaster(),
    ground = new T.Plane(new T.Vector3(0, 1, 0), -0.1),
    v = new T.Vector3(),
    ndc = new T.Vector2();
  const colliders = [];
  function collider(id, pos, w, h, d) {
    const box = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial());
    box.position.set(...pos);
    box.updateMatrixWorld();
    colliders.push({ id, box });
  }
  if (room) {
    for (const id of ["service", "record", "community"])
      collider(id, model.anchors[id], 2.18, 2.35, 0.16);
    collider("record", [-3.83, 1.61, -0.65], 1.18, 0.79, 0.58);
    collider("desk", [-0.92, 1.12, 0.78], 3.7, 2.14, 1.56);
    collider("door", [4.26, 1.68, -2.8], 1.6, 3.3, 0.35);
    collider("screen", [-1.55, 1.75, 0.83], 1.28, 0.78, 0.2);
    collider("event", [-0.54, 1.34, 1.16], 0.52, 0.3, 0.49);
    collider("notes", [0.1, 1.3, 0.91], 0.72, 0.3, 0.85);
  } else places.forEach((p) => collider(p.id, [p.x, 1.18, p.z], 2.86, 2.3, 2.26));
  function active(id) {
    if (!room) return true;
    if (Math.cos(view.angle) < -0.3) return false;
    if (mode === "event") return ["event", "screen", "notes"].includes(id);
    if (mode === "desk") return ["event", "door", "screen", "notes"].includes(id);
    return ["desk", "door", "service", "record", "community"].includes(id);
  }
  function clickKey(key) {
    if (room) actions.room(key);
    else actions.drive(key);
  }
  for (const [id, point] of Object.entries(anchors)) {
    const title = room ? roomNames[id] : places.find((p) => p.id === id)?.name;
    if (!title) continue;
    const btn = document.createElement("button");
    btn.className = "scene-pin";
    btn.textContent = title;
    btn.dataset.pin = id;
    btn.addEventListener("click", () => clickKey(id));
    layer.append(btn);
    pins.set(id, btn);
  }
  function setCamera() {
    const a = view.angle,
      p = view.pitch,
      d = 22,
      [x, y, z] = view.at;
    cam.position.set(
      x + d * Math.sin(a) * Math.cos(p),
      y + d * Math.sin(p),
      z + d * Math.cos(a) * Math.cos(p)
    );
    cam.lookAt(x, y, z);
    const aspect = width / height;
    const span = Math.max(view.span, view.span * (room ? 0.58 : 0.56) * aspect);
    cam.left = -span / 2;
    cam.right = span / 2;
    cam.top = span / (2 * aspect);
    cam.bottom = -cam.top;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    for (const [id, btn] of pins) {
      const shown = room
        ? mode === "home"
          ? ["desk", "door"].includes(id)
          : mode === "event"
          ? ["screen", "event", "notes"].includes(id)
          : mode === "desk"
          ? id === "event"
          : false
        : true;
      v.copy(anchors[id]).project(cam);
      const px = (v.x * 0.5 + 0.5) * width,
        py = (-v.y * 0.5 + 0.5) * height;
      btn.hidden =
        (room && Math.cos(view.angle) < -0.3) ||
        !shown ||
        px < 10 ||
        px > width - 10 ||
        py < 5 ||
        py > height - 5;
      if (btn.hidden) continue;
      const x = T.MathUtils.clamp(px, btn.offsetWidth / 2 + 5, width - btn.offsetWidth / 2 - 5);
      const y = T.MathUtils.clamp(py, btn.offsetHeight * 1.1 + 5, height - 3);
      btn.style.transform =
        "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px) translate(-50%,-110%)";
    }
  }
  function resize() {
    width = Math.max(1, host.clientWidth);
    height = Math.max(1, host.clientHeight);
    renderer.setSize(width, height, false);
    wake();
  }
  new ResizeObserver(resize).observe(host);
  new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
      if (visible) wake();
      else {
        cancelAnimationFrame(raf);
        raf = 0;
        last = 0;
      }
    },
    { rootMargin: "45px" }
  ).observe(host);
  function reach() {
    route = [];
    model.marker.visible = false;
    actions.arrive(arrival);
  }
  function drive(position, key = "") {
    arrival = key;
    route = model.route([model.car.position.x, model.car.position.z], position);
    if (key) route.push(position);
    carFocus = true;
    model.marker.position.set(route.at(-1)[0], 0.105, route.at(-1)[1]);
    model.marker.visible = true;
    if (reduce.matches) {
      model.car.position.set(route.at(-1)[0], 0.115, route.at(-1)[1]);
      reach();
    }
    wake();
  }
  function frame(t) {
    raf = 0;
    if (!visible || document.hidden) return;
    const dt = Math.min(0.065, Math.max(0.001, (t - (last || t - 16)) / 1000));
    last = t;
    let moving = false;
    if (!room && route.length) {
      let budget = dt * 4.55;
      const car = model.car;
      while (route.length && budget > 0) {
        const [x, z] = route[0],
          dx = x - car.position.x,
          dz = z - car.position.z,
          dist = Math.hypot(dx, dz);
        if (dist > 0.01) {
          const heading = Math.atan2(-dx, -dz),
            diff = Math.atan2(
              Math.sin(heading - car.rotation.y),
              Math.cos(heading - car.rotation.y)
            );
          car.rotation.y += diff * (1 - Math.exp(-dt * 10));
        }
        if (dist <= budget) {
          car.position.x = x;
          car.position.z = z;
          budget -= dist;
          route.shift();
        } else {
          car.position.x += (dx * budget) / dist;
          car.position.z += (dz * budget) / dist;
          budget = 0;
        }
      }
      if (!route.length) reach();
      moving = true;
    }
    if (!room && carFocus) {
      const pos = model.car.position;
      target = { ...streetStart, at: [pos.x * 0.4, 0.32, pos.z * 0.34], span: 14.35 };
    }
    if (!room) {
      host.dataset.carX = model.car.position.x.toFixed(2);
      host.dataset.carZ = model.car.position.z.toFixed(2);
    }
    const speed = reduce.matches ? 1 : 1 - Math.exp(-dt * 5.8);
    for (const k of ["angle", "pitch", "span"]) {
      const d = target[k] - view[k];
      if (Math.abs(d) > 0.0005) {
        view[k] += d * speed;
        moving = true;
      } else view[k] = target[k];
    }
    view.at.forEach((n, i) => {
      const d = target.at[i] - n;
      if (Math.abs(d) > 0.0005) {
        view.at[i] += d * speed;
        moving = true;
      } else view.at[i] = target.at[i];
    });
    if (dirty || moving) {
      setCamera();
      renderer.render(scene, cam);
      host.dataset.angle = view.angle.toFixed(3);
      dirty = false;
    }
    if (moving) raf = requestAnimationFrame(frame);
    else last = 0;
  }
  function hit(e) {
    const r = host.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / width) * 2 - 1, (-(e.clientY - r.top) / height) * 2 + 1);
    pick.setFromCamera(ndc, cam);
    const hits = colliders
      .filter((k) => active(k.id))
      .map((k) => ({ id: k.id, hit: pick.intersectObject(k.box, false)[0]?.distance }))
      .filter((k) => k.hit !== undefined)
      .sort((a, b) => a.hit - b.hit);
    return hits[0]?.id;
  }
  let gesture;
  const canvas = renderer.domElement;
  canvas.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    gesture = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      angle: target.angle,
      pitch: target.pitch,
      drag: false,
    };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!gesture) {
      canvas.style.cursor = hit(e) ? "pointer" : room ? "grab" : "crosshair";
      return;
    }
    if (e.pointerId !== gesture.id) return;
    const dx = e.clientX - gesture.x,
      dy = e.clientY - gesture.y;
    if (Math.abs(dx) + Math.abs(dy) > 6) gesture.drag = true;
    if (gesture.drag && room) {
      target = {
        ...target,
        angle: gesture.angle - dx * 0.0065,
        pitch: T.MathUtils.clamp(gesture.pitch + dy * 0.003, 0.09, 0.91),
      };
      wake();
    }
  });
  canvas.addEventListener("pointercancel", () => (gesture = null));
  canvas.addEventListener("pointerup", (e) => {
    if (!gesture || gesture.id !== e.pointerId) return;
    const drag = gesture.drag;
    gesture = null;
    if (drag) return;
    const id = hit(e);
    if (id) {
      clickKey(id);
      return;
    }
    if (!room && pick.ray.intersectPlane(ground, v) && Math.abs(v.x) < 7.1 && Math.abs(v.z) < 5.3) {
      actions.point();
      drive([v.x, v.z]);
    }
  });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) wake();
  });
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    host.classList.add("world-fallback");
    canvas.style.visibility = "hidden";
    layer.hidden = true;
  });
  canvas.addEventListener("webglcontextrestored", () => {
    host.classList.remove("world-fallback");
    canvas.style.visibility = "";
    layer.hidden = false;
    wake();
  });
  resize();
  host.classList.add("world-ready");
  host.classList.remove("world-fallback");
  return {
    roomView(key, reset = false) {
      if (mode === "home" && key !== "home") overviewView = { ...target, at: [...target.at] };
      const next = key === "home" && mode !== "home" && !reset ? overviewView : roomViews[key];
      mode = key;
      const arc = next.angle - view.angle;
      target = {
        ...next,
        at: [...next.at],
        angle: view.angle + Math.atan2(Math.sin(arc), Math.cos(arc)),
      };
      wake();
    },
    screen: (text) => model.screen?.(text),
    driveTo(id) {
      const p = places.find((p) => p.id === id);
      if (p) drive([p.x, p.z < 0 ? -0.15 : 0.39], id);
    },
    parkAt(id) {
      const p = places.find((p) => p.id === id);
      if (p) {
        route = [];
        model.car.position.set(p.x, 0.115, p.z < 0 ? -0.15 : 0.39);
        carFocus = true;
        model.marker.visible = false;
        wake();
      }
    },
    overview() {
      carFocus = false;
      target = { ...streetStart, at: [...streetStart.at] };
      wake();
    },
    get car() {
      return model.car?.position;
    },
  };
}
