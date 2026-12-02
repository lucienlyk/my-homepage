const drawer = document.querySelector(".case-drawer");

if (drawer) {
  const content = drawer.querySelector("[data-drawer-content]");
  const title = drawer.querySelector("#drawer-title");
  let lastTrigger;
  let request;

  document.addEventListener("click", async (event) => {
    const link = event.target.closest("a[data-case]");
    if (!link || event.defaultPrevented || event.button !== 0 ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ||
        typeof drawer.showModal !== "function" || location.protocol === "file:") return;
    event.preventDefault();
    lastTrigger = link;
    request?.abort();
    const controller = new AbortController();
    request = controller;
    title.textContent = link.querySelector(".work-name").textContent;
    content.textContent = "正在打开案例…";
    content.scrollTop = 0;
    link.focus({ preventScroll: true });
    drawer.showModal();

    const timeout = setTimeout(() => controller.abort("timeout"), 7000);
    try {
      const response = await fetch(link.href, { signal: controller.signal });
      if (!response.ok) throw new Error("案例暂时无法读取");
      const html = new DOMParser().parseFromString(await response.text(), "text/html");
      const article = html.querySelector("[data-case-article]");
      if (!article) throw new Error("找不到案例");
      if (request !== controller || !drawer.open) return;
      article.querySelector("[data-case-back]").remove();
      for (const node of article.querySelectorAll("[href], [src], [poster]")) {
        for (const attr of ["href", "src", "poster"]) {
          if (node.hasAttribute(attr)) node.setAttribute(attr, new URL(node.getAttribute(attr), link.href).href);
        }
      }
      content.replaceChildren(article);
      content.scrollTop = 0;
      if (!reducedMotion.matches) article.querySelector("[data-case-clip]")?.play().catch(() => {});
    } catch {
      if (request === controller && drawer.open) {
        const message = document.createElement("p");
        message.textContent = "暂时无法在这里显示案例。";
        const openPage = document.createElement("a");
        openPage.className = "back-link";
        openPage.href = link.href;
        openPage.textContent = "直接打开案例页";
        content.replaceChildren(message, openPage);
      }
    } finally {
      clearTimeout(timeout);
    }
  });

  drawer.querySelector("[data-close]").addEventListener("click", () => drawer.close());
  drawer.addEventListener("click", (event) => {
    const rect = drawer.getBoundingClientRect();
    if (event.target === drawer && event.clientX < rect.left) drawer.close();
  });
  drawer.addEventListener("close", () => {
    request?.abort();
    content.replaceChildren();
    lastTrigger?.focus({ preventScroll: true });
  });
}

const contact = document.querySelector("[data-contact]");
if (contact) {
  for (const button of document.querySelectorAll("[data-open-contact]")) {
    button.addEventListener("click", () => {
      if (!contact.open) contact.showModal();
    });
  }
  contact.addEventListener("click", (event) => {
    if (event.target !== contact) return;
    const bounds = contact.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) contact.close();
  });
}

const portraitDialog = document.getElementById("portrait-dialog");
if (portraitDialog) {
  document.querySelector("[data-open-portrait]").addEventListener("click", () => portraitDialog.showModal());
  portraitDialog.addEventListener("click", event => {
    if (event.target !== portraitDialog) return;
    const rect = portraitDialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) portraitDialog.close();
  });
}

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

const workIndex = document.querySelector("[data-work-index]");
if (workIndex) {
  const peek = workIndex.querySelector("[data-work-peek]");
  const picture = workIndex.querySelector("[data-work-image]");
  const rows = workIndex.querySelectorAll("[data-work-preview]");
  const desktop = window.matchMedia("(width > 720px)");
  let selected;
  let lastImage;
  let x, y, toX, toY, frame;
  let shown = false;

  function movePeek() {
    const decay = reducedMotion.matches ? 1 : .22;
    x += (toX - x) * decay;
    y += (toY - y) * decay;
    peek.style.translate = `${x}px ${y}px`;
    frame = Math.hypot(toX - x, toY - y) > .35 ? requestAnimationFrame(movePeek) : undefined;
  }

  function aim(clientX, clientY) {
    toX = clamp(clientX + 25, 180, innerWidth - 185);
    toY = clamp(clientY - 6, 132, innerHeight - 130);
    if (!shown) {
      x = toX;
      y = toY;
    }
    if (frame === undefined) movePeek();
  }

  function show(row) {
    if (!desktop.matches) return;
    shown = true;
    if (selected === row) return;
    peek.classList.remove("shown");
    const previous = selected;
    selected = row;
    const image = new Image();
    image.alt = "";
    image.onload = () => {
      if (selected !== row || !shown) return;
      if (lastImage) {
        for (const earlier of picture.querySelectorAll("img")) {
          if (earlier !== lastImage) earlier.remove();
        }
      }
      const leaving = lastImage;
      picture.append(image);
      lastImage = image;
      peek.classList.add("shown");
      const direction = !previous || row.offsetTop > previous.offsetTop ? 1 : -1;
      if (leaving && !reducedMotion.matches) {
        image.animate([{ transform: `translateY(${direction * 100}%)` }, { transform: "translateY(0)" }],
          { duration: 330, easing: "cubic-bezier(.23,.9,.31,1)" }).finished.then(() => leaving.remove());
      } else leaving?.remove();
    };
    image.onerror = () => {
      if (selected === row) peek.classList.remove("shown");
    };
    image.src = row.dataset.workPreview;
  }

  function hide() {
    shown = false;
    selected = undefined;
    peek.classList.remove("shown");
  }

  for (const row of rows) {
    row.addEventListener("pointerenter", (event) => {
      if (event.pointerType !== "mouse") return;
      aim(event.clientX, event.clientY);
      show(row);
    });
    row.addEventListener("focus", () => {
      if (!row.matches(":focus-visible")) return;
      const rect = row.getBoundingClientRect();
      aim(rect.left + rect.width * .62, rect.top + rect.height / 2);
      show(row);
    });
    row.addEventListener("click", hide);
  }
  workIndex.addEventListener("pointermove", (event) => {
    if (shown && event.pointerType === "mouse") aim(event.clientX, event.clientY);
  });
  workIndex.querySelector(".work-list").addEventListener("pointerleave", hide);
  workIndex.addEventListener("focusout", (event) => {
    if (!workIndex.contains(event.relatedTarget)) hide();
  });
  window.addEventListener("scroll", () => { if (shown) hide(); }, { passive: true });
  desktop.addEventListener("change", hide);
}

const rail = document.querySelector("[data-rail]");
if (rail) {
  const sticky = rail.querySelector("[data-rail-sticky]");
  const track = rail.querySelector("[data-rail-track]");
  const viewport = rail.querySelector("[data-rail-viewport]");
  const cards = [...track.querySelectorAll(".rail-card")];
  const wide = matchMedia("(width > 800px) and (pointer: fine)");
  let pinned;
  let step;
  let distance;
  let active = -1;
  let endSelection;
  let pending;

  function update(instant = false) {
    pending = undefined;
    const inset = parseFloat(getComputedStyle(sticky).top) || 0;
    const offset = pinned ? inset - rail.getBoundingClientRect().top : viewport.scrollLeft;
    let nearest = clamp(Math.round(offset / step), 0, cards.length - 1);
    if (!pinned && offset >= distance - .5) nearest = endSelection ?? cards.length - 1;
    if (pinned) {
      const left = Math.min(nearest * step, distance);
      track.style.transition = instant ? "none" : "";
      track.style.translate = `${-left}px 0`;
    } else {
      track.style.removeProperty("transition");
      track.style.removeProperty("translate");
    }
    active = nearest;
  }

  function schedule() {
    if (pending === undefined) pending = requestAnimationFrame(() => update());
  }

  function measure() {
    const inset = parseFloat(getComputedStyle(sticky).top) || 0;
    const trackBottom = track.getBoundingClientRect().bottom - sticky.getBoundingClientRect().top;
    pinned = wide.matches && !reducedMotion.matches && inset + trackBottom <= document.documentElement.clientHeight;
    rail.classList.toggle("pinned", pinned);
    if (pinned) viewport.scrollLeft = 0;
    step = cards[1].getBoundingClientRect().left - cards[0].getBoundingClientRect().left;
    distance = Math.max(0, track.scrollWidth - viewport.clientWidth);
    rail.style.setProperty("--rail-height", `${sticky.offsetHeight + step * (cards.length - 1)}px`);
    update(true);
  }

  function go(index) {
    index = clamp(index, 0, cards.length - 1);
    const left = step * index;
    if (pinned) {
      const inset = parseFloat(getComputedStyle(sticky).top) || 0;
      window.scrollTo({ top: scrollY + rail.getBoundingClientRect().top - inset + left, behavior: "instant" });
    } else {
      endSelection = left >= distance - .5 ? index : undefined;
      viewport.scrollTo({ left: Math.min(left, distance), behavior: "instant" });
    }
    update(true);
  }

  function restoreProduct(id) {
    const index = cards.findIndex((card) => card.id === id);
    if (index < 0) return;
    if (!pinned) rail.scrollIntoView({ block: "start", behavior: "instant" });
    go(index);
    cards[index].focus({ preventScroll: true });
  }

  window.addEventListener("scroll", schedule, { passive: true });
  viewport.addEventListener("scroll", schedule, { passive: true });
  viewport.addEventListener("pointerdown", () => { endSelection = undefined; });
  viewport.addEventListener("wheel", (event) => {
    if (event.deltaX || event.shiftKey) endSelection = undefined;
  }, { passive: true });
  window.addEventListener("resize", measure);
  wide.addEventListener("change", measure);
  reducedMotion.addEventListener("change", measure);
  cards.forEach((card, index) => card.addEventListener("focus", () => {
    const bounds = viewport.getBoundingClientRect();
    const rect = card.getBoundingClientRect();
    if (card.matches(":focus-visible") && (rect.left < bounds.left || rect.right > bounds.right)) go(index);
  }));
  viewport.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && event.target === viewport) cards[active]?.click();
    if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    const index = clamp(active + (event.key === "ArrowLeft" ? -1 : 1), 0, cards.length - 1);
    go(index);
    if (event.target !== viewport) cards[index].focus({ preventScroll: true });
  });
  measure();
  const product = new URLSearchParams(location.search).get("product");
  if (product && !location.hash) restoreProduct(`card-${product}`);
  const restoreHash = () => requestAnimationFrame(() => {
    requestAnimationFrame(() => restoreProduct(location.hash.slice(1)));
  });
  window.addEventListener("pageshow", restoreHash);
  window.addEventListener("hashchange", restoreHash);
}

for (const preview of document.querySelectorAll("[data-case-clip]")) {
  if (!reducedMotion.matches) {
    const enter = new IntersectionObserver((entries) => {
      if (entries.some(({ isIntersecting }) => isIntersecting)) {
        preview.play().catch(() => {});
        enter.disconnect();
      }
    });
    enter.observe(preview);
  }
}

const demoBack = document.querySelector("[data-demo-back]");
if (demoBack) {
  const from = new URLSearchParams(location.search).get("case");
  if (demoBack.dataset.case === from) {
    demoBack.href = "../cases/" + from + ".html";
    demoBack.textContent = "返回案例";
  }
}

const gallery = document.querySelector("[data-gallery]");
if (gallery) {
  const clips = [...gallery.querySelectorAll("[data-tour-clip]")];
  const visible = new Set();

  function updateClip(clip) {
    if (reducedMotion.matches || document.hidden || !visible.has(clip) || document.querySelector("dialog[open]")) {
      clip.pause();
      if (reducedMotion.matches) clip.classList.remove("ready");
      return;
    }
    if (!clip.src) clip.src = clip.dataset.src;
    clip.play().catch(() => {});
  }

  const observe = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting, intersectionRatio } of entries) {
      if (isIntersecting && intersectionRatio >= .22) visible.add(target);
      else visible.delete(target);
      updateClip(target);
    }
  }, { threshold: [.22] });

  for (const clip of clips) {
    clip.addEventListener("playing", () => {
      if (!reducedMotion.matches) clip.classList.add("ready");
    });
    clip.addEventListener("error", () => clip.classList.remove("ready"));
    observe.observe(clip);
  }
  function refreshClips() {
    for (const clip of visible) updateClip(clip);
  }
  reducedMotion.addEventListener("change", refreshClips);
  document.addEventListener("visibilitychange", refreshClips);
  document.addEventListener("close", refreshClips, true);

  function restoreDemo() {
    const hash = location.hash.replace(/^#demo-/, "#canvas-");
    if (!hash.startsWith("#canvas-")) return;
    const item = document.getElementById(hash.slice(1));
    if (!item || !gallery.contains(item)) return;
    item.scrollIntoView({ block: "center", behavior: "instant" });
    item.focus({ preventScroll: true });
  }
  requestAnimationFrame(restoreDemo);
  window.addEventListener("hashchange", restoreDemo);
}

const intro = document.querySelector("[data-intro]");
if (intro) {
  const stage = intro.querySelector("[data-intro-stage]");
  const media = intro.querySelector("[data-intro-media]");
  const copy = intro.querySelector("[data-intro-copy]");
  const lead = copy.querySelector("[data-type-lead]");
  const statement = copy.querySelector("[data-typed]");
  const shots = [...intro.querySelectorAll("[data-intro-shot]")];
  const buttons = [...intro.querySelectorAll("[data-attitude]")];
  const frames = {
    1: {
      node: media.querySelector(".intro-insflow"),
      content: ".landing-hero--community",
    },
    2: {
      node: media.querySelector(".intro-workflow"),
      content: "#ai-workflow",
    },
  };
  let current = 0;
  let letter = 0;
  let timer;
  let inView = false;

  const creator = media.querySelector(".intro-creator");
  function fitCreator() {
    const replay = creator.contentDocument;
    const room = replay?.querySelector(".activity-shell");
    if (!room) return;
    replay.body.style.padding = "0";
    replay.body.style.background = "white";
    room.style.width = "100%";
    room.style.height = "100dvh";
    room.style.borderRadius = "0";
    if (!replay.getElementById("portfolio-art-position")) {
      const style = replay.createElement("style");
      style.id = "portfolio-art-position";
      style.textContent = `
        .scene-art[data-v-replay-openingstage] .scene-environment img { object-position: center top; }
        @media (min-width: 701px) {
          .scene-art[data-v-replay-openingstage] { top: 0; }
          .scene-art[data-v-replay-openingstage] .scene-foreground img { object-position: center top; }
        }`;
      replay.head.append(style);
    }
  }
  creator.addEventListener("load", fitCreator);
  fitCreator();

  function fitFrame(frame) {
    const { node, content } = frame;
    if (!node.clientWidth) return;
    const frameDocument = node.contentDocument;
    const art = frameDocument?.querySelector(content);
    if (!art) return;
    const business = frame === frames[1];
    if (business) {
      const available = clamp(innerHeight - (media.getBoundingClientRect().top + scrollY) - 135, 550, 860);
      frameDocument.documentElement.style.setProperty("--replay-height", available + "px");
    }
    const height = Math.ceil(art.getBoundingClientRect().bottom) + 2;
    node.style.height = height + "px";
    if (business) stage.style.setProperty("--intro-canvas-height", height + "px");
  }

  for (const frame of Object.values(frames)) {
    const observer = new ResizeObserver(() => fitFrame(frame));
    function observeArt() {
      observer.disconnect();
      const art = frame.node.contentDocument?.querySelector(frame.content);
      if (!art) return;
      observer.observe(art);
      fitFrame(frame);
    }
    frame.node.addEventListener("load", observeArt);
    observeArt();
  }

  function canPlay() {
    return inView && !document.hidden && !reducedMotion.matches;
  }

  const bands = [...intro.querySelectorAll("#intro-slices feOffset")];
  let sliceFrame = 0;
  function hideLeavingShot(shot) {
    shot.classList.remove("is-leaving");
    shot.style.removeProperty("opacity");
    shot.hidden = true;
  }
  function switchArt(index) {
    cancelAnimationFrame(sliceFrame);
    const previous = shots[current];
    const animate = index !== current && canPlay() && bands.length > 0;
    for (const [position, shot] of shots.entries()) {
      shot.inert = position !== index;
      shot.classList.remove("is-leaving");
      shot.style.removeProperty("opacity");
      shot.hidden = position !== index && !(animate && shot === previous);
    }
    if (!animate) return;

    const direction = index === (current + 1) % shots.length ? 1 : -1;
    const start = performance.now();
    previous.classList.add("is-leaving");
    // Filter the live iframe so the outgoing strips retain its current scroll and hotspot state.
    function drawSlices(now) {
      const elapsed = now - start;
      for (const [i, band] of bands.entries()) {
        const progress = clamp((elapsed - (i % 5) * 52) / 710, 0, 1);
        const eased = progress * progress * (3 - 2 * progress);
        band.setAttribute("dx", String((i % 2 ? 1 : -1) * direction * .47 * eased));
      }
      previous.style.opacity = String(1 - clamp((elapsed - 120) / 798, 0, 1));
      if (elapsed < 918) sliceFrame = requestAnimationFrame(drawSlices);
      else hideLeavingShot(previous);
    }
    drawSlices(start);
  }

  function show(index, delay = 240, manual = false) {
    clearTimeout(timer);
    switchArt(index);
    current = index;
    const { dataset } = buttons[index];
    stage.dataset.scene = String(index);
    stage.dataset.typeColor = String(index);
    lead.textContent = dataset.lead;
    copy.setAttribute("href", dataset.href);
    copy.setAttribute("aria-label", dataset.lead + "在意的是" + dataset.phrase);
    buttons.forEach((button, position) => button.setAttribute("aria-pressed", String(position === index)));
    const frame = frames[index];
    if (frame) {
      const { node } = frame;
      if (!node.hasAttribute("src")) node.src = node.dataset.src;
      requestAnimationFrame(() => fitFrame(frame));
    }
    if (reducedMotion.matches || (!manual && !canPlay())) {
      statement.textContent = dataset.phrase;
      return;
    }
    letter = 0;
    statement.textContent = "";
    timer = setTimeout(typeNext, delay);
  }

  function typeNext() {
    const phrase = buttons[current].dataset.phrase;
    statement.textContent = phrase.slice(0, ++letter);
    if (letter < phrase.length) {
      timer = setTimeout(typeNext, 100);
    } else if (canPlay()) {
      timer = setTimeout(advanceIntro, 3100);
    }
  }

  function advanceIntro() {
    if (!canPlay()) return;
    if (media.contains(document.activeElement) || copy.contains(document.activeElement)) {
      timer = setTimeout(advanceIntro, 700);
      return;
    }
    const next = (current + 1) % buttons.length;
    statement.textContent = "";
    stage.dataset.typeColor = String(next);
    timer = setTimeout(() => show(next, 1490), 610);
  }

  const observer = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    show(current);
  }, { threshold: .24 });
  observer.observe(intro);
  reducedMotion.addEventListener("change", () => show(current));
  window.addEventListener("resize", () => {
    for (const frame of Object.values(frames)) fitFrame(frame);
  });
  document.addEventListener("visibilitychange", () => show(current));
  buttons.forEach((button, index) => button.addEventListener("click", () => show(index, 120, true)));
}
