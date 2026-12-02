const pathsPage = document.querySelector("[data-business-paths]");
const pathsTrack = pathsPage.querySelector(".paths-track");
const pathCards = [...pathsTrack.querySelectorAll(".paths-card")];
const animatedPaths = matchMedia("(min-width: 920px) and (min-height: 680px) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
const cardCount = pathCards.length;
const limit = (value, min, max) => Math.min(Math.max(value, min), max);
const wrap = value => ((value % cardCount) + cardCount) % cardCount;
const distanceAround = value => wrap(value + cardCount / 2) - cardCount / 2;
let selected = 0;
let anglePosition = 0;
let destination = 0;
let frame;
let lastTime;
let settleTimer;

function selectCard(index) {
  pathCards[selected].removeAttribute("aria-current");
  pathCards[index].setAttribute("aria-current", "true");
  selected = index;
}

function paintReel() {
  const current = wrap(Math.round(anglePosition));
  const width = pathsTrack.clientWidth;
  for (const [index, card] of pathCards.entries()) {
    const distance = distanceAround(index - anglePosition);
    const angle = distance * .91;
    const x = width * .45 * Math.sin(angle) / Math.sin(.91);
    const z = -width * .28 * (1 - Math.cos(angle)) / (1 - Math.cos(.91));
    const depth = Math.abs(distance);
    card.style.transform = `translate3d(${x}px, 0, ${z}px) rotateY(${angle}rad)`;
    card.style.opacity = limit((1.3 - depth) * 4, 0, 1);
    card.style.visibility = depth < 1.3 ? "" : "hidden";
    card.style.zIndex = String(30 - Math.round(depth * 10));
    card.inert = index !== current;
  }
  if (current !== selected) selectCard(current);
}

function stepReel(now) {
  const elapsed = lastTime === undefined ? 16 : Math.min(50, now - lastTime);
  lastTime = now;
  anglePosition += (destination - anglePosition) * (1 - Math.exp(-elapsed / 105));
  if (Math.abs(destination - anglePosition) < .002) {
    destination = wrap(destination);
    anglePosition = destination;
    frame = lastTime = undefined;
  } else {
    frame = requestAnimationFrame(stepReel);
  }
  paintReel();
}

function rotateTo(position) {
  destination = position;
  if (frame === undefined) frame = requestAnimationFrame(stepReel);
}

function scrollToCard(index) {
  const offset = pathCards[index].offsetLeft - pathCards[0].offsetLeft;
  pathsTrack.scrollTo({ left: offset, behavior: "instant" });
}

function selectNative() {
  const step = pathCards[1].offsetLeft - pathCards[0].offsetLeft;
  if (step > 0) {
    const current = limit(Math.round(pathsTrack.scrollLeft / step), 0, cardCount - 1);
    if (current !== selected) selectCard(current);
  }
}

function setPathsMode() {
  clearTimeout(settleTimer);
  cancelAnimationFrame(frame);
  frame = lastTime = undefined;
  pathsPage.classList.toggle("paths-rolled", animatedPaths.matches);
  if (animatedPaths.matches) {
    anglePosition = destination = selected;
    pathsTrack.scrollLeft = 0;
    paintReel();
    return;
  }
  for (const card of pathCards) {
    card.removeAttribute("style");
    card.inert = false;
  }
  scrollToCard(selected);
}

pathsPage.addEventListener("wheel", event => {
  if (!animatedPaths.matches || event.ctrlKey || !event.cancelable) return;
  const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
  if (!delta) return;
  event.preventDefault();
  const units = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1;
  const step = limit(pathsTrack.clientWidth * .38, 320, 620);
  rotateTo(destination + limit(delta * units / step, -2, 2));
  clearTimeout(settleTimer);
  settleTimer = setTimeout(() => {
    const nearest = Math.round(destination);
    if (Math.abs(nearest - destination) < .1) rotateTo(nearest);
  }, 160);
}, { passive: false });

pathsTrack.addEventListener("keydown", event => {
  if (event.key === "Enter" && event.target === pathsTrack) {
    pathCards[selected].click();
    return;
  }
  if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
  event.preventDefault();
  const direction = event.key === "ArrowLeft" ? -1 : 1;
  if (animatedPaths.matches) {
    clearTimeout(settleTimer);
    pathsTrack.focus({ preventScroll: true });
    rotateTo(Math.round(destination) + direction);
  } else {
    scrollToCard(limit(selected + direction, 0, cardCount - 1));
    selectNative();
  }
});

pathsTrack.addEventListener("scroll", () => {
  if (!animatedPaths.matches) selectNative();
}, { passive: true });
animatedPaths.addEventListener("change", setPathsMode);
window.addEventListener("resize", () => {
  if (animatedPaths.matches) paintReel();
  else scrollToCard(selected);
});
selectCard(0);
setPathsMode();
