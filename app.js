const $ = (id) => document.getElementById(id);
const labels = {
  en: {
    kicker: "OUR LOVE STORY", title: ["Eight years.", "A lifetime to go."],
    intro: "The years before our wedding, the day we got married, and the life we’re building together. This is our story.",
    open: "Open the book", resume: "Continue reading", edition: "Read in English or हिन्दी", back: "← Back to cover",
    chapters: "Chapters", beginning: "Beginning", chapter: (n) => "Chapter " + n,
    wedding: "Our wedding", theme: "Theme", themes: "Reader theme", options: ["Rose", "Moonlight", "Marigold"], close: "Close",
    previous: "Previous", next: "Next", zoom: "Zoom", enlarge: "Enlarge page", enlarged: "Enlarged page",
    zoomIn: "Zoom in", zoomOut: "Zoom out", language: "Story language", controls: "Page controls",
    progress: "Reading progress", photo: "Udeshay and Shalu together", hands: "Udeshay and Shalu holding hands",
    coverAlt: "Udeshay and Shalu in their wedding clothes",
    position: (p, n) => "Page " + p + " of " + n, loading: "Opening page…", error: "This page couldn’t load.", retry: "Try again",
  },
  hi: {
    kicker: "हमारी प्रेम कहानी", title: ["आठ साल का सफर।", "अब उम्र भर का साथ।"],
    intro: "शादी से पहले के साल, हमारी शादी का दिन, और ज़िंदगी जो अब हम साथ जी रहे हैं। यह हमारी कहानी है।",
    open: "किताब खोलें", resume: "आगे पढ़ें", edition: "हिन्दी और English में पढ़ें", back: "← कवर पर लौटें",
    chapters: "अध्याय", beginning: "शुरुआत", chapter: (n) => "अध्याय " + n,
    wedding: "हमारी शादी", theme: "रंग", themes: "किताब का रंग", options: ["गुलाब", "चाँदनी", "गेंदा"], close: "बंद करें",
    previous: "पिछला", next: "अगला", zoom: "बड़ा करें", enlarge: "पन्ना बड़ा करें", enlarged: "बड़ा पन्ना",
    zoomIn: "और बड़ा करें", zoomOut: "छोटा करें", language: "कहानी की भाषा", controls: "पन्ने बदलें",
    progress: "कितना पढ़ा", photo: "उदेशय और शालू साथ में", hands: "उदेशय और शालू के हाथ",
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
const pageImage = $("page-image");
const pageButton = $("zoom-open");
const zoomDialog = $("zoom");
const zoomScroll = $("zoom-scroll");

let language = store.get("lang") === "hi" ? "hi" : "en";
let book = BOOKS[language];
let ui = labels[language];
let page = savedPage();
let loadId = 0;
let loaded = false;
let zoomLevel = 1;
let touchStart;

function savedPage() {
  const value = Number(store.get("story-page-" + language));
  return Number.isInteger(value) && value >= 1 && value <= book.pages + 2 ? value : 1;
}

function pageSource(number) {
  if (number === book.pages + 1) return "./pre.webp";
  if (number === book.pages + 2) return "./hands.webp";
  return "./pages/" + language + "/" + number + ".webp";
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
    "theme-open": ui.theme, "themes-title": ui.themes, "prev-label": ui.previous, "next-label": ui.next,
    "zoom-label": ui.zoom, "zoom-title": ui.enlarged, retry: ui.retry,
  })) $(id).textContent = value;
  for (const [id, value] of Object.entries({
    languages: ui.language, "page-controls": ui.controls, progress: ui.progress, "zoom-open": ui.enlarge,
    "themes-close": ui.close, "zoom-close": ui.close, "zoom-in": ui.zoomIn, "zoom-out": ui.zoomOut,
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

function setMessage(message, failed = false) {
  $("page-message").hidden = !message;
  $("page-message").classList.toggle("is-error", failed);
  $("message-text").textContent = message;
  $("retry").hidden = !failed;
}

function prefetchNext() {
  if (page >= book.pages + 2 || navigator.connection?.saveData) return;
  const upcoming = new Image();
  upcoming.fetchPriority = "low";
  upcoming.src = pageSource(page + 1);
}

function renderPage() {
  const id = ++loadId;
  const source = pageSource(page);
  const alt = pageLabel(page);
  const chapterStarts = [1, ...book.chapters, book.pages + 1];
  $("chapters").value = String(chapterStarts.filter((start) => start <= page).pop());
  $("prev").disabled = page <= 1;
  $("next").disabled = page >= book.pages + 2;
  $("position").textContent = page <= book.pages ? alt : ui.wedding;
  $("progress").value = Math.min(1, page / book.pages);
  loaded = false;
  $("zoom-button").disabled = true;
  pageButton.setAttribute("aria-busy", "true");
  pageButton.setAttribute("aria-disabled", "true");
  pageImage.alt = alt;
  const delay = setTimeout(() => { if (id === loadId && !loaded) setMessage(ui.loading); }, 250);
  setMessage("");
  pageImage.onload = () => {
    if (id !== loadId) return;
    clearTimeout(delay);
    loaded = true;
    $("zoom-button").disabled = false;
    pageButton.removeAttribute("aria-busy");
    pageButton.removeAttribute("aria-disabled");
    setMessage("");
    prefetchNext();
  };
  pageImage.onerror = () => {
    if (id !== loadId) return;
    clearTimeout(delay);
    pageButton.removeAttribute("aria-busy");
    setMessage(ui.error, true);
  };
  // A fresh element request also lets the retry button reload the same URL.
  pageImage.removeAttribute("src");
  pageImage.src = source;
}

function goTo(number) {
  if (!Number.isInteger(number) || number < 1 || number > book.pages + 2 || number === page) return;
  const effect = number > page ? "turn-next" : "turn-prev";
  const paper = $("page");
  paper.classList.remove("turn-next", "turn-prev");
  requestAnimationFrame(() => paper.classList.add(effect));
  page = number;
  store.set("story-page-" + language, page);
  renderPage();
  if (paper.getBoundingClientRect().bottom > innerHeight || paper.getBoundingClientRect().top < 0) {
    paper.scrollIntoView({ block: "start" });
  }
}

function showView(focusHeading = false) {
  const reading = location.hash === "#read";
  $("landing").hidden = reading;
  $("read").hidden = !reading;
  $("open-label").textContent = page > 1 ? ui.resume : ui.open;
  if (reading) renderPage();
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
  if (location.hash) history.pushState(null, "", location.pathname + location.search);
  showView(true);
}

function setZoom(level) {
  zoomLevel = Math.min(3, Math.max(1, level));
  const priorWidth = zoomScroll.scrollWidth;
  const position = (zoomScroll.scrollLeft + zoomScroll.clientWidth / 2) / Math.max(1, priorWidth);
  zoomScroll.style.setProperty("--zoom", zoomLevel * 100 + "%");
  zoomScroll.scrollLeft = position * zoomScroll.scrollWidth - zoomScroll.clientWidth / 2;
  $("zoom-in").disabled = zoomLevel >= 3;
  $("zoom-out").disabled = zoomLevel <= 1;
}

function openZoom() {
  if (!loaded || zoomDialog.open) return;
  $("zoom-image").src = pageImage.currentSrc;
  $("zoom-image").alt = pageImage.alt;
  zoomDialog.showModal();
  setZoom(1.5);
  zoomScroll.scrollTo(0, 0);
  $("zoom-close").focus();
}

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
$("prev").addEventListener("click", () => goTo(page - 1));
$("next").addEventListener("click", () => goTo(page + 1));
$("retry").addEventListener("click", renderPage);
$("home").addEventListener("click", returnToCover);
$("back-cover").addEventListener("click", returnToCover);
$("zoom-button").addEventListener("click", openZoom);
pageButton.addEventListener("click", openZoom);
$("zoom-in").addEventListener("click", () => setZoom(zoomLevel + 0.5));
$("zoom-out").addEventListener("click", () => setZoom(zoomLevel - 0.5));
zoomDialog.addEventListener("close", () => $("zoom-image").removeAttribute("src"));
window.addEventListener("hashchange", () => showView(true));
document.addEventListener("keydown", (event) => {
  if ($("read").hidden || document.querySelector("dialog[open]") || event.target.closest("select, input, textarea") || event.metaKey || event.ctrlKey || event.altKey) return;
  if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
  event.preventDefault();
  goTo(page + (event.key === "ArrowRight" ? 1 : -1));
});
$("page").addEventListener("touchstart", (event) => {
  touchStart = event.touches.length === 1 ? event.touches[0] : null;
}, { passive: true });
$("page").addEventListener("touchcancel", () => { touchStart = null; }, { passive: true });
$("page").addEventListener("touchend", (event) => {
  if (!touchStart || event.touches.length) return;
  const end = event.changedTouches[0];
  const x = end.clientX - touchStart.clientX;
  const y = end.clientY - touchStart.clientY;
  touchStart = null;
  if (Math.abs(x) < 55 || Math.abs(x) < Math.abs(y) * 1.5) return;
  event.preventDefault();
  goTo(page + (x < 0 ? 1 : -1));
}, { passive: false });

setTheme(store.get("theme"));
localize();
showView();
