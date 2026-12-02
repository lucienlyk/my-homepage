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
    title.textContent = link.dataset.caseTitle || link.querySelector(".work-name").textContent;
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
