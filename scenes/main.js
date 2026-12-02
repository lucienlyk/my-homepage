const $ = (s) => document.querySelector(s);
const room = $("[data-world=room]"),
  street = $("[data-world=street]");
const panels = [...document.querySelectorAll("[data-room-panel]")];
const keys = panels.map((p) => p.dataset.roomPanel);
const stops = [...document.querySelectorAll("[data-stop]")];
let roomWorld,
  streetWorld,
  roomKey = "home",
  arrived = "",
  destination = "";
const section = $(".street-section"),
  enter = $("#enter-building"),
  status = $("#drive-status");
const cityNames = new Map(
  stops.map((x) => [x.dataset.stop, x.querySelector("summary").textContent])
);
room.classList.add("world-fallback");
street.classList.add("world-fallback");
function setRoom(key, reset = false) {
  if (!keys.includes(key)) key = "home";
  roomKey = key;
  room.dataset.view = key;
  panels.forEach((p) => (p.hidden = p.dataset.roomPanel !== key));
  $(".room-back").hidden = key === "home";
  roomWorld?.roomView(key, reset);
}
function goRoom(key, trigger) {
  if (!keys.includes(key)) return;
  const was = roomKey;
  if (was !== key) {
    history.pushState({ studio: key }, "", "#room/" + key);
  }
  setRoom(key, trigger?.hasAttribute("data-reset-room"));
  if (was !== key) {
    const panel = panels.find((p) => p.dataset.roomPanel === key);
    if (trigger && !panel.contains(trigger)) {
      const heading = panel.querySelector("h2");
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }
  }
}
document.addEventListener("click", (e) => {
  const go = e.target.closest("[data-room-go]");
  if (go && !e.metaKey && !e.ctrlKey) {
    e.preventDefault();
    goRoom(go.dataset.roomGo, go);
  }
  const action = e.target.closest("[data-event-action]");
  if (action) showEvent(action.dataset.eventAction, action);
});
let frame,
  ready,
  loading = false;
const dialog = $("#event-dialog");
function bindRound(doc) {
  const update = () => {
    const name = doc.querySelector(".bubble-final-people strong")?.textContent;
    const drawing = doc.querySelector(".bubble-stage")?.dataset.phase !== "idle";
    const text = name ? "本轮抽中「" + name + "」。" : drawing ? "抽奖进行中…" : "";
    const line = $(".game-state");
    if (line.textContent !== text) {
      line.textContent = text;
      roomWorld?.screen(name || (drawing ? "抽奖中" : "现场抽奖"));
    }
  };
  const obs = new MutationObserver(update);
  obs.observe(doc.querySelector("#app"), {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ["data-phase"],
  });
  doc.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !doc.querySelector("dialog[open]") && dialog.open) {
      e.preventDefault();
      dialog.close();
    }
  });
  doc.addEventListener(
    "click",
    (e) => {
      if (
        e.target.closest(".bubble-draw")?.textContent.trim() === "准备下一轮" &&
        !doc.querySelector("#reset").disabled
      ) {
        e.preventDefault();
        e.stopImmediatePropagation();
        doc.querySelector("#reset").click();
      }
    },
    true
  );
}
function loadGame() {
  if (ready) return ready;
  frame = document.createElement("iframe");
  frame.title = "模力工场现场抽奖，使用模拟参与者";
  ready = new Promise((resolve, reject) => {
    frame.addEventListener(
      "load",
      () => {
        try {
          const doc = frame.contentDocument;
          if (!doc.querySelector(".bubble-stage")) throw Error();
          bindRound(doc);
          resolve(doc);
        } catch {
          ready = null;
          reject(Error("load"));
        }
      },
      { once: true }
    );
  });
  frame.src = "demos/04-meet-live-lottery/index.html";
  $(".event-frame").replaceChildren(frame);
  return ready;
}
let eventTrigger,
  eventRequest = 0;
async function showEvent(action, trigger) {
  const request = ++eventRequest;
  eventTrigger = trigger || document.activeElement;
  const notes = action === "notes";
  $(".event-frame").hidden = notes;
  $(".scene-notes").hidden = !notes;
  $("[data-dialog-title]").textContent = notes ? "场记本" : "现场返看屏";
  if (!dialog.open) dialog.showModal();
  if (notes) return;
  try {
    const doc = await loadGame();
    if (request !== eventRequest || action !== "draw" || loading || !dialog.open) return;
    loading = true;
    const reset = doc.querySelector("#reset");
    if (!reset.disabled) {
      reset.click();
      await new Promise(requestAnimationFrame);
    }
    const draw = doc.querySelector(".bubble-draw");
    if (draw?.textContent.trim() === "开始抽奖") draw.click();
  } catch {
    const link = document.createElement("a");
    link.href = "demos/04-meet-live-lottery/index.html";
    link.textContent = "打开原版抽奖演示 ↗";
    $(".event-frame").replaceChildren(link);
  } finally {
    loading = false;
  }
}
$("[data-close-event]").onclick = () => dialog.close();
dialog.addEventListener("close", () => {
  eventRequest++;
  eventTrigger?.focus?.({ preventScroll: true });
});
dialog.addEventListener("click", (e) => {
  if (e.target !== dialog) return;
  const r = dialog.getBoundingClientRect();
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
    dialog.close();
});
function showStop(id) {
  stops.forEach((d) => (d.open = d.dataset.stop === id));
}
function arrive(id) {
  destination = "";
  arrived = id;
  street.dataset.parked = id || "road";
  enter.hidden = !id;
  status.textContent = id ? "已停靠 · " + cityNames.get(id) : "小车已到达，可以继续点路面。";
  if (id) {
    enter.textContent = "进入" + cityNames.get(id) + " ↗";
    enter.href = "#tour-" + id;
  }
  document
    .querySelectorAll("[data-drive],.street-art [data-pin]")
    .forEach((b) =>
      b.setAttribute("aria-current", String((b.dataset.drive || b.dataset.pin) === id))
    );
}
function travel(id) {
  if (!cityNames.has(id)) return;
  const bounds = street.getBoundingClientRect();
  if (bounds.bottom < 90 || bounds.top > innerHeight - 75)
    street.scrollIntoView({ block: "center" });
  destination = id;
  arrived = "";
  showStop("");
  enter.hidden = true;
  street.dataset.parked = "";
  status.textContent = "正在开往" + cityNames.get(id) + "…";
  if (streetWorld) streetWorld.driveTo(id);
  else if (street.dataset.unavailable === "true") {
    arrive(id);
  } else loadStreet();
}
let loadingStreet;
async function loadStreet() {
  if (loadingStreet) return loadingStreet;
  loadingStreet = (async () => {
    try {
      const { mountWorld } = await import("./worlds.js");
      streetWorld = mountWorld(street, {
        drive: travel,
        arrive,
        point: () => {
          destination = "";
          arrived = "";
          showStop("");
          street.dataset.parked = "";
          enter.hidden = true;
          status.textContent = "小车正在行驶。";
        },
      });
    } catch {
      streetWorld = null;
    }
    if (streetWorld) {
      section.classList.add("enhanced");
      if (destination) streetWorld.driveTo(destination);
      else if (arrived) streetWorld.parkAt(arrived);
    } else {
      street.dataset.unavailable = "true";
      if (destination) arrive(destination);
    }
  })();
  return loadingStreet;
}
document.addEventListener("click", (e) => {
  const drive = e.target.closest("[data-drive]");
  if (drive && !e.ctrlKey && !e.metaKey) {
    e.preventDefault();
    travel(drive.dataset.drive);
  }
});
$("#street-overview").onclick = () => {
  streetWorld?.overview();
  if (arrived) status.textContent = "街区全景 · 小车停在" + cityNames.get(arrived);
};
function sync() {
  const hash = location.hash.slice(1);
  if (hash.startsWith("room/")) {
    setRoom(hash.slice(5));
    if (room.getBoundingClientRect().bottom < 0) $("#workspace").scrollIntoView();
  } else if (!hash || hash === "top") setRoom("home");
  let stop = hash.startsWith("tour-") ? cityNames.has(hash.slice(5)) && hash.slice(5) : null;
  const link = document.getElementById(hash.replace(/^demo-/, "canvas-"));
  if (!stop && link?.closest("[data-stop]")) stop = link.closest("[data-stop]").dataset.stop;
  if (stop) {
    arrive(stop);
    showStop(stop);
    streetWorld?.parkAt(stop);
    requestAnimationFrame(() => {
      const dest = link || document.getElementById("tour-" + stop);
      dest?.scrollIntoView({ block: "nearest" });
      if (dest?.matches("a")) dest.focus({ preventScroll: true });
    });
  }
}
enter.addEventListener("click", () => {
  if (arrived) {
    showStop(arrived);
    if (location.hash === "#tour-" + arrived)
      document.querySelector("#tour-" + arrived).scrollIntoView({ block: "nearest" });
  }
});
window.addEventListener("hashchange", sync);
sync();
const getter = new IntersectionObserver(
  (entries) => {
    for (const e of entries)
      if (e.isIntersecting) {
        getter.unobserve(e.target);
        if (e.target === street) loadStreet();
        else
          import("./tide.js")
            .then((m) => m.mountTide(e.target))
            .catch(() => {});
      }
  },
  { rootMargin: "320px" }
);
getter.observe(street);
getter.observe($(".idea-tide"));
import("./worlds.js")
  .then(({ mountWorld }) => {
    roomWorld = mountWorld(room, {
      room: (key) => {
        if (["event", "screen", "notes"].includes(key) && ["event", "desk"].includes(roomKey)) {
          if (roomKey === "desk") goRoom("event");
          if (key === "event") showEvent("draw", room.querySelector("[data-pin=event]"));
          else showEvent(key, room.querySelector("[data-pin=" + key + "]"));
        } else if (key === "door" && roomKey === "door") {
          location.hash = "interactions";
        } else goRoom(key, room.querySelector("[data-pin=" + key + "]"));
      },
    });
    if (roomWorld) setRoom(roomKey);
  })
  .catch(() => room.classList.add("world-fallback"));
