const $ = (id) => document.getElementById(id);
const labels = {
  en: {
    kicker: "OUR LOVE STORY", title: ["Eight years.", "A lifetime to go."],
    intro: "The years before our wedding, the day we got married, and the life we’re building together. This is our story.",
    open: "Open the book", resume: "Continue reading", edition: "Read in English or हिन्दी", back: "← Back to cover",
    chapters: "Chapters", beginning: "Beginning", chapter: (n) => "Chapter " + n,
    wedding: "Our wedding", theme: "Theme", themes: "Reader theme", options: ["Rose", "Moonlight", "Marigold"], close: "Close",
    cornerPrev: "Turn back at the corner", cornerNext: "Turn forward at the corner",
    spreadHint: "Turn a corner or use the left and right arrow keys.", phoneHint: "Swipe up for the next page, down for the previous page, or pinch with two fingers to zoom.",
    motion: "Page turns, falling leaves and cartoon characters",
    spread: (first, last, total) => "Pages " + first + "–" + last + " of " + total,
    language: "Story language", photo: "Udeshay and Shalu together", hands: "Udeshay and Shalu holding hands",
    coverAlt: "Udeshay and Shalu in their wedding clothes",
    position: (p, n) => "Page " + p + " of " + n, loading: "Opening page…", error: "This page couldn’t load.", retry: "Try again",
  },
  hi: {
    kicker: "हमारी प्रेम कहानी", title: ["आठ साल का सफर।", "अब उम्र भर का साथ।"],
    intro: "शादी से पहले के साल, हमारी शादी का दिन, और ज़िंदगी जो अब हम साथ जी रहे हैं। यह हमारी कहानी है।",
    open: "किताब खोलें", resume: "आगे पढ़ें", edition: "हिन्दी और English में पढ़ें", back: "← कवर पर लौटें",
    chapters: "अध्याय", beginning: "शुरुआत", chapter: (n) => "अध्याय " + n,
    wedding: "हमारी शादी", theme: "रंग", themes: "किताब का रंग", options: ["गुलाब", "चाँदनी", "गेंदा"], close: "बंद करें",
    cornerPrev: "कोने से पिछला पन्ना पलटें", cornerNext: "कोने से अगला पन्ना पलटें",
    spreadHint: "पन्ना पलटने के लिए कोने पर टैप करें या बायाँ या दायाँ तीर दबाएँ।", phoneHint: "अगले पन्ने के लिए ऊपर, पिछले पन्ने के लिए नीचे स्वाइप करें। बड़ा करने के लिए दो उँगलियों का इस्तेमाल करें।",
    motion: "पन्नों, पत्तियों और किरदारों की ऐनिमेशन",
    spread: (first, last, total) => "पन्ने " + first + "–" + last + " / " + total,
    language: "कहानी की भाषा", photo: "उदेशय और शालू साथ में", hands: "उदेशय और शालू के हाथ",
    coverAlt: "शादी के जोड़े में उदेशय और शालू",
    position: (p, n) => "पन्ना " + p + " / " + n, loading: "पन्ना खुल रहा है…", error: "यह पन्ना खुल नहीं पाया।", retry: "फिर से कोशिश करें",
  },
};

const store = {
  get(key) { try { return localStorage.getItem(key); } catch { return null; } },
  set(key, value) { try { localStorage.setItem(key, value); } catch { /* Reading still works. */ } },
};
const languageButtons = [...document.querySelectorAll("[data-lang]")];
const themeButtons = [...document.querySelectorAll("[data-theme-option]")];
const binding = $("book");
const spread = $("spread");
const turnLayer = $("turn-layer");
const wide = matchMedia("(min-width: 850px)");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const bookShell = $("book-shell");

let language = store.get("lang") === "hi" ? "hi" : "en";
let book = BOOKS[language];
let ui = labels[language];
let page = savedPage();
let visibleLeaves = [];
let turnTimer;
let view = { scale: 1, x: 0, y: 0 };
let gesture;
let hindiPages;
let hindiRequest;
let castImage;
let castRun = 0;

function savedPage() {
  const value = Number(store.get("story-page-" + language));
  return Number.isInteger(value) && value >= 1 && value <= book.pages + 2 ? value : 1;
}

function pageSource(number) {
  if (number === book.pages + 1) return "/pre.webp";
  if (number === book.pages + 2) return "/hands.webp";
  return "/pages/" + language + "/" + number + ".webp";
}

function pageLabel(number) {
  if (number === book.pages + 1) return ui.photo;
  if (number === book.pages + 2) return ui.hands;
  return ui.position(number, book.pages);
}

function localize() {
  document.documentElement.lang = language;
  document.title = language === "hi" ? "उदेशय और शालू · हमारी प्रेम कहानी" : "Udeshay & Shalu · Our Love Story";
  $("title").replaceChildren(ui.title[0], document.createElement("br"), ui.title[1]);
  for (const [id, value] of Object.entries({
    kicker: ui.kicker, "intro-copy": ui.intro, "edition-note": ui.edition, "back-cover": ui.back,
    "cover-title": book.title, "reader-title": book.title, "chapter-label": ui.chapters,
    "theme-open": ui.theme, "themes-title": ui.themes, "motion-label": ui.motion,
  })) $(id).textContent = value;
  for (const [id, value] of Object.entries({
    languages: ui.language, "corner-prev": ui.cornerPrev, "corner-next": ui.cornerNext, "themes-close": ui.close,
  })) $(id).setAttribute("aria-label", value);

  document.querySelector(".wedding").alt = ui.coverAlt;
  languageButtons.forEach((button) => button.setAttribute("aria-pressed", button.dataset.lang === language));
  themeButtons.forEach((button, i) => { button.textContent = ui.options[i]; });
  $("chapters").replaceChildren(
    new Option(ui.beginning, "1"),
    ...book.chapters.map((start, index) => new Option(ui.chapter(index + 1), start)),
    new Option(ui.wedding, book.pages + 1),
  );
}

function setTheme(theme) {
  const selected = themeButtons.some((button) => button.dataset.themeOption === theme) ? theme : "gulab";
  document.documentElement.dataset.theme = selected;
  store.set("theme", selected);
  themeButtons.forEach((button) => button.setAttribute("aria-pressed", button.dataset.themeOption === selected));
}

function setMotion() {
  const enabled = !reduced.matches && store.get("storybook-motion") !== "off";
  document.documentElement.dataset.motion = enabled ? "on" : "off";
  $("motion").checked = enabled;
  $("motion").disabled = reduced.matches;
  if (!enabled) clearCharacters();
  if (!enabled && turnLayer.firstChild) renderBook();
}

function pagesFor(number) {
  if (!wide.matches) return [number];
  const first = number - (number + 1) % 2;
  return [first, first + 1 <= book.pages + 2 ? first + 1 : null];
}

function updatePosition() {
  const numbers = pagesFor(page).filter(Boolean);
  const [first, last] = numbers;
  const chapterStarts = [1, ...book.chapters, book.pages + 1];
  $("chapters").value = String(chapterStarts.filter((start) => start <= page).pop());
  $("corner-prev").disabled = first === 1;
  $("corner-next").disabled = numbers.at(-1) === book.pages + 2;
  $("position").textContent = first > book.pages ? ui.wedding
    : last && last <= book.pages ? ui.spread(first, last, book.pages)
    : ui.position(first, book.pages) + (last ? " · " + ui.wedding : "");
  $("turn-hint").textContent = wide.matches ? ui.spreadHint : ui.phoneHint;
}

function picture(number, decorative = false) {
  const img = new Image();
  img.className = "book-image";
  img.alt = decorative ? "" : pageLabel(number);
  img.draggable = false;
  img.decoding = "async";
  return img;
}

function bookSeal(className) {
  const mark = new Image();
  mark.className = className;
  mark.alt = "";
  mark.draggable = false;
  mark.src = "/logo.png";
  return mark;
}

function hindiText(number) {
  if (language !== "hi" || !hindiPages?.[number - 1]) return null;
  const sheet = document.createElement("div");
  sheet.className = "hi-text-sheet";
  sheet.dataset.page = number;
  const content = document.createElement("div");
  content.className = "hi-text-flow";
  content.innerHTML = hindiPages[number - 1];
  sheet.append(content);
  return sheet;
}

function loadHindiPages() {
  if (language !== "hi" || hindiPages || hindiRequest) return;
  hindiRequest = fetch("/assets/hindi-pages.json")
    .then((response) => {
      if (!response.ok) throw new Error("Hindi edition is unavailable");
      return response.json();
    })
    .then((pages) => {
      if (!Array.isArray(pages) || pages.length !== BOOKS.hi.pages || !pages.every((p) => typeof p === "string" && p.length)) return;
      hindiPages = pages;
      if (language === "hi" && !$("read").hidden) {
        renderBook();
        playCharacters();
      }
    })
    .catch(() => { /* The original page images remain available as a fallback. */ })
    .finally(() => { hindiRequest = null; });
}

function pageFolio(number) {
  const folio = document.createElement("span");
  folio.className = "folio";
  folio.setAttribute("aria-hidden", "true");
  folio.textContent = number;
  return folio;
}

function pageSurface(number, side) {
  const leaf = document.createElement("div");
  leaf.className = "leaf-page " + side;
  if (!number) {
    leaf.classList.add("endpaper");
    leaf.setAttribute("aria-hidden", "true");
    leaf.append(bookSeal("endpaper-seal"));
    return leaf;
  }

  leaf.dataset.number = number;
  const text = hindiText(number);
  if (text) {
    leaf.dataset.state = "ready";
    leaf.append(text, bookSeal("page-seal"), pageFolio(number));
    return leaf;
  }
  const img = picture(number);
  const message = document.createElement("div");
  message.className = "page-message";
  message.textContent = ui.loading;
  const retry = document.createElement("button");
  retry.type = "button";
  retry.className = "control";
  retry.textContent = ui.retry;

  function load() {
    leaf.dataset.state = "pending";
    message.classList.remove("is-error");
    message.textContent = ui.loading;
    message.hidden = false;
    img.src = pageSource(number);
  }

  img.onload = () => {
    leaf.dataset.state = "ready";
    message.hidden = true;
  };
  img.onerror = () => {
    leaf.dataset.state = "error";
    message.classList.add("is-error");
    message.textContent = ui.error;
    message.append(retry);
  };
  retry.onclick = () => { img.removeAttribute("src"); load(); };
  leaf.append(img, bookSeal("page-seal"), message);
  if (number <= book.pages) leaf.append(pageFolio(number));
  load();
  return leaf;
}

function prefetch() {
  if (navigator.connection?.saveData || (language === "hi" && hindiPages)) return;
  const next = pagesFor(page).filter(Boolean).at(-1) + 1;
  for (let i = next; i < next + (wide.matches ? 2 : 1) && i <= book.pages + 2; i++) {
    const upcoming = new Image();
    upcoming.fetchPriority = "low";
    upcoming.src = pageSource(i);
  }
}

function clearTurn() {
  clearTimeout(turnTimer);
  turnLayer.replaceChildren();
  delete binding.dataset.turning;
}

function showLeaves(leaves) {
  visibleLeaves = leaves;
  spread.replaceChildren(...leaves);
}

function clearCharacters() {
  castRun++;
  $("story-cast").replaceChildren();
}

async function playCharacters() {
  clearCharacters();
  if (document.documentElement.dataset.motion === "off") return;
  const run = castRun;
  if (!castImage) {
    castImage = new Image();
    castImage.src = "/assets/story-couple.webp";
  }
  try {
    await castImage.decode();
  } catch {
    castImage = null;
    return;
  }
  if (run !== castRun) return;
  const track = document.createElement("div");
  track.className = "story-cast-track";
  for (const pose of ["girl", "boy", "hug"]) {
    const sprite = document.createElement("i");
    sprite.className = "story-sprite " + pose;
    track.append(sprite);
  }
  $("story-cast").append(track);
  // Leave the page clear once the moment has played.
  track.addEventListener("animationend", (event) => {
    if (event.target === track) track.remove();
  });
}

function renderBook() {
  clearTurn();
  clearCharacters();
  bookShell.dataset.wide = wide.matches;
  setView(1);
  showLeaves(pagesFor(page).map((number, i) => pageSurface(number, i === 0 ? "left" : "right")));
  updatePosition();
  prefetch();
}

function sheetSide(leaf, reverse) {
  const side = document.createElement("div");
  side.className = "sheet-side " + (leaf?.classList.contains("left") ? "left" : "right");
  if (reverse) side.classList.add("reverse");
  if (leaf?.dataset.number) {
    const text = leaf.querySelector(".hi-text-sheet");
    if (text) {
      side.append(text.cloneNode(true), bookSeal("page-seal"));
    } else {
      const img = picture(Number(leaf.dataset.number), true);
      img.src = pageSource(leaf.dataset.number);
      side.append(img, bookSeal("page-seal"));
    }
  } else {
    side.classList.add("endpaper");
    side.append(bookSeal("endpaper-seal"));
  }
  return side;
}

function animateTurn(forward) {
  const paired = wide.matches;
  const old = visibleLeaves;
  const target = pagesFor(page).map((number, i) => pageSurface(number, i === 0 ? "left" : "right"));
  const sheet = document.createElement("div");
  sheet.className = "turn-sheet" + (forward ? "" : " backward");
  const front = sheetSide(old[forward && paired ? 1 : 0], false);
  const fold = document.createElement("span");
  fold.className = "turn-fold";
  front.append(fold);
  sheet.append(front);
  if (paired) sheet.append(sheetSide(target[forward ? 0 : 1], true));

  spread.replaceChildren(...(paired ? (forward ? [old[0], target[1]] : [target[0], old[1]]) : target));
  binding.dataset.turning = "true";
  turnLayer.append(sheet);

  function finish() {
    if (turnLayer.firstChild !== sheet) return;
    clearTurn();
    showLeaves(target);
    updatePosition();
    prefetch();
    playCharacters();
  }

  sheet.addEventListener("animationend", (event) => { if (event.target === sheet) finish(); });
  turnTimer = setTimeout(finish, 800);
}

function goTo(number, animate = false) {
  if (number < 1 || number > book.pages + 2 || page === number) return;
  const forward = number > page;
  const sameSpread = pagesFor(number)[0] === pagesFor(page)[0];
  page = number;
  clearCharacters();
  setView(1);
  store.set("story-page-" + language, number);
  if (sameSpread && !turnLayer.firstChild) {
    updatePosition();
  } else if (animate && document.documentElement.dataset.motion === "on") {
    animateTurn(forward);
  } else {
    renderBook();
    playCharacters();
  }
}

function turn(forward) {
  if (turnLayer.firstChild) return;
  const [first] = pagesFor(page);
  const step = wide.matches ? 2 : 1;
  goTo(first + (forward ? step : -step), true);
}

function showView(focusHeading = false) {
  const reading = !/^\/cover\/?$/.test(location.pathname) && location.hash === "#read";
  loadHindiPages();
  $("landing").hidden = reading;
  $("read").hidden = !reading;
  const languageSlot = $(reading ? "book-language" : "cover-language");
  if ($("languages").parentElement !== languageSlot) languageSlot.append($("languages"));
  $("open-label").textContent = page > 1 ? ui.resume : ui.open;
  if (reading) {
    renderBook();
    playCharacters();
  } else {
    clearTurn();
    clearCharacters();
  }
  if (focusHeading) {
    const heading = reading ? $("reader-title") : $("title");
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
    scrollTo(0, 0);
  }
}

function returnToCover(event) {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  if (location.pathname !== "/cover" || location.hash) history.pushState(null, "", "/cover");
  showView(true);
}

function setView(scale, x = 0, y = 0) {
  const clampOffset = (offset, size) => Math.min(0, Math.max(size * (1 - scale), offset));
  view = { scale, x: clampOffset(x, binding.clientWidth), y: clampOffset(y, binding.clientHeight) };
  binding.dataset.zoomed = scale > 1;
  spread.style.setProperty("--view-scale", scale);
  spread.style.setProperty("--pan-x", view.x + "px");
  spread.style.setProperty("--pan-y", view.y + "px");
}

function pinchPoints(touches) {
  const [first, second] = touches;
  return {
    x: (first.clientX + second.clientX) / 2,
    y: (first.clientY + second.clientY) / 2,
    distance: Math.hypot(first.clientX - second.clientX, first.clientY - second.clientY),
  };
}

binding.addEventListener("touchstart", (event) => {
  if (turnLayer.firstChild) return;
  if (event.touches.length === 2) {
    gesture = { kind: "pinch", ...pinchPoints(event.touches), origin: view };
  } else if (event.touches.length === 1) {
    const [touch] = event.touches;
    gesture = { kind: view.scale > 1 ? "pan" : "swipe", x: touch.clientX, y: touch.clientY, origin: view };
  }
}, { passive: true });

binding.addEventListener("touchmove", (event) => {
  if (!gesture) return;
  if (gesture.kind === "pinch" && gesture.distance && event.touches.length === 2) {
    const pinch = pinchPoints(event.touches);
    const scale = Math.min(3, Math.max(1, gesture.origin.scale * pinch.distance / gesture.distance));
    const ratio = scale / gesture.origin.scale;
    const { left, top } = binding.getBoundingClientRect();
    setView(scale,
      pinch.x - left - (gesture.x - left - gesture.origin.x) * ratio,
      pinch.y - top - (gesture.y - top - gesture.origin.y) * ratio);
  } else if (gesture.kind === "pan" && event.touches.length === 1) {
    const [touch] = event.touches;
    setView(view.scale, gesture.origin.x + touch.clientX - gesture.x, gesture.origin.y + touch.clientY - gesture.y);
  }
}, { passive: true });

binding.addEventListener("pointermove", (event) => {
  if (event.pointerType === "touch" || !$("story-cast").firstChild) return;
  const box = binding.getBoundingClientRect();
  $("story-cast").style.setProperty("--cast-follow", ((event.clientX - box.left) / box.width - .5) * 16 + "px");
});
binding.addEventListener("pointerleave", () => $("story-cast").style.removeProperty("--cast-follow"));

binding.addEventListener("touchcancel", () => { gesture = null; }, { passive: true });
binding.addEventListener("touchend", (event) => {
  const start = gesture;
  gesture = null;
  if (start?.kind === "pinch" && event.touches.length === 1 && view.scale > 1) {
    const [remaining] = event.touches;
    gesture = { kind: "pan", x: remaining.clientX, y: remaining.clientY, origin: view };
    return;
  }
  if (!start || event.touches.length || turnLayer.firstChild) return;
  const [touch] = event.changedTouches;
  const x = touch.clientX - start.x;
  const y = touch.clientY - start.y;
  if (start.kind !== "swipe") {
    if (start.kind === "pinch" || Math.hypot(x, y) > 5) event.preventDefault();
    return;
  }
  const vertical = !wide.matches && Math.abs(y) >= Math.abs(x);
  const axis = vertical ? y : x;
  const cross = vertical ? x : y;
  if (Math.abs(axis) < 50 || Math.abs(axis) < Math.abs(cross) * 1.15) return;
  event.preventDefault();
  turn(axis < 0);
}, { passive: false });

languageButtons.forEach((button) => button.addEventListener("click", () => {
  if (button.dataset.lang === language) return;
  language = button.dataset.lang;
  book = BOOKS[language];
  ui = labels[language];
  page = savedPage();
  store.set("lang", language);
  localize();
  showView();
}));
themeButtons.forEach((button) => button.addEventListener("click", () => setTheme(button.dataset.themeOption)));
$("theme-open").addEventListener("click", () => $("themes").showModal());
$("chapters").addEventListener("change", (event) => goTo(Number(event.target.value)));
$("corner-prev").addEventListener("click", () => turn(false));
$("corner-next").addEventListener("click", () => turn(true));
$("motion").addEventListener("change", (event) => {
  store.set("storybook-motion", event.target.checked ? "on" : "off");
  setMotion();
});
reduced.addEventListener("change", setMotion);
wide.addEventListener("change", () => {
  if (!$("read").hidden) renderBook();
});
$("home").addEventListener("click", returnToCover);
$("back-cover").addEventListener("click", returnToCover);
window.addEventListener("hashchange", () => showView(true));
document.addEventListener("keydown", (event) => {
  if ($("read").hidden || document.querySelector("dialog[open]") || event.target.closest("select, input, textarea") || event.metaKey || event.ctrlKey || event.altKey) return;
  if (event.key === "Escape" && view.scale > 1) { setView(1); return; }
  const forward = event.key === "ArrowRight" || (!wide.matches && event.key === "ArrowDown");
  const backward = event.key === "ArrowLeft" || (!wide.matches && event.key === "ArrowUp");
  if (!forward && !backward) return;
  event.preventDefault();
  turn(forward);
});

for (const [left, size, duration, delay] of [
  [5, 12, 17, -7], [14, 10, 20, -15], [25, 14, 24, -18], [43, 10, 19, -14],
  [60, 13, 22, -3], [79, 15, 25, -20], [90, 11, 19, -9], [96, 13, 23, -17],
]) {
  const leaf = document.createElement("i");
  leaf.style.cssText = "--left:" + left + "%;--size:" + size + "px;--duration:" + duration + "s;--delay:" + delay + "s";
  $("leaves").append(leaf);
}

setTheme(store.get("theme"));
setMotion();
localize();
showView();
