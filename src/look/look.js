// First look: a law office at dusk, one open case file, and the crash rebuilt.
// The film plays by itself. Scrolling only scrolls.
import "@fontsource-variable/brygada-1918";
import "@fontsource-variable/public-sans";
import "./look.css";
import { crash } from "./crash.js";

const $ = (/** @type {string} */ s) =>
  /** @type {HTMLElement} */ (document.querySelector(`[data-${s}]`));
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const tall = matchMedia("(max-aspect-ratio: 9/10)");
const root = document.documentElement;
const base = import.meta.env.BASE_URL === "./" ? "../look/" : `${import.meta.env.BASE_URL}look/`;
const film = /** @type {HTMLVideoElement} */ ($("film"));

/** Lamps on ends here, and the file opens from here. Seconds. */
const LIT = 123 / 24;
const END = 191 / 24;
/** Where the closed folder lies in the picture, and each paper once it is open. */
const SPOTS = {
  tall: {
    shape: 0.5,
    sit: 1,
    folder: [0.391, 0.57],
    p1: [0.446, 0.468],
    report: [0.705, 0.323],
    bill: [0.615, 0.558],
  },
  wide: {
    shape: 16 / 9,
    sit: 0.5,
    folder: [0.556, 0.627],
    p1: [0.718, 0.618],
    report: [0.787, 0.325],
    bill: [0.855, 0.749],
  },
};
const now = () => (tall.matches ? SPOTS.tall : SPOTS.wide);
/** A point of the film, on this screen. @param {number[]} p */
function onScreen(p) {
  const { shape, sit } = now();
  const w = film.clientWidth;
  const h = film.clientHeight;
  const W = Math.max(w, h * shape);
  const H = W / shape;
  return [(w - W) / 2 + p[0] * W, (h - H) * sit + p[1] * H];
}
function place() {
  const [x, y] = onScreen(now().folder);
  $("room").style.setProperty("--x", `${x}px`);
  $("room").style.setProperty("--y", `${y}px`);
}

// ---------- the film
let until = LIT;
/** @type {(() => void) | null} */
let after = null;
/** @param {number} from @param {number} to @param {() => void} then */
async function run(from, to, then) {
  until = to;
  after = then;
  if (calm) return rest();
  if (Math.abs(film.currentTime - from) > 0.08) film.currentTime = from;
  try {
    await film.play();
  } catch {
    // Some phones refuse to play films in low power mode. Then the last picture is shown.
    rest();
  }
}
function rest() {
  film.pause();
  if (Math.abs(film.currentTime - until) > 0.02) film.currentTime = until;
  const f = after;
  after = null;
  f?.();
}
(function watch() {
  if (after && !film.paused && film.currentTime >= until - 0.02) rest();
  requestAnimationFrame(watch);
})();
film.addEventListener("ended", () => after && rest());

const ready = () => {
  root.classList.add("is-ready");
  place();
};
function load() {
  const at = root.classList.contains("is-case")
    ? END
    : root.classList.contains("is-ready")
      ? LIT
      : 0;
  const name = tall.matches ? "office-tall" : "office-wide";
  film.poster = at ? "" : `${base}${name}.webp`;
  film.src = `${base}${name}.mp4`;
  film.load();
  if (at) film.currentTime = at;
  else void run(0, LIT, ready);
  place();
}
load();
tall.addEventListener("change", load);
new ResizeObserver(place).observe(film);
// Whatever happens to the film, the words are never kept waiting.
setTimeout(ready, 7500);

// ---------- the case file
/** @type {Record<string, string>} */
const SAY = {
  p1: "The light, the skid marks, the camera at the filling station. Rain washes most of it away within days, so we go the next morning.",
  report:
    "The officer’s sketch shows who turned. It also has mistakes in it, and we get those corrected.",
  bill: "This is only the start. We add the work you missed and the care you still need.",
};
const held = $("held");
const img = /** @type {HTMLImageElement} */ ($("img"));
/** @type {string} */
let page = "";
function open() {
  if (root.classList.contains("is-case") || root.classList.contains("is-opening")) return;
  root.classList.add("is-ready", "is-opening");
  for (const n of Object.keys(SAY)) new Image().src = `${base}case/${n}.webp`;
  void run(LIT, END, () => {
    root.classList.replace("is-opening", "is-case");
    $("case").inert = false;
    $("words").inert = true;
    /** @type {HTMLElement} */ ($("case").querySelector("button")).focus({ preventScroll: true });
  });
}
/** @param {boolean} [quick] */
function drop(quick) {
  if (!page) return;
  const old = page;
  page = "";
  root.classList.remove("is-held");
  for (const b of $("case").querySelectorAll("[data-paper]"))
    b.setAttribute("aria-pressed", "false");
  if (quick || calm) return void (held.hidden = true);
  fly(old, true).onfinish = () => {
    if (!page) held.hidden = true;
  };
}
/** The page lifts off the table towards you, and goes back to the very same place. @param {string} n @param {boolean} back */
function fly(n, back) {
  const [x, y] = onScreen(/** @type {any} */ (now())[n]);
  const b = img.getBoundingClientRect();
  const r = $("room").getBoundingClientRect();
  const s = (tall.matches ? 0.34 : 0.2) * (film.clientWidth / Math.max(1, b.width));
  const from = {
    transform: `translate(${x - (b.left - r.left + b.width / 2)}px, ${y - (b.top - r.top + b.height / 2)}px) scale(${s}) rotate(-7deg)`,
    opacity: 0,
  };
  const to = { transform: "none", opacity: 1 };
  return img.animate(back ? [to, from] : [from, { opacity: 1, offset: 0.3 }, to], {
    duration: back ? 320 : 620,
    easing: "cubic-bezier(.22,1,.36,1)",
  });
}
/** @param {string} n */
async function lift(n) {
  if (page === n)
    return void (drop(), ($("say").textContent = "Pick up a page to see what it proves."));
  page = n;
  for (const b of $("case").querySelectorAll("[data-paper]"))
    b.setAttribute("aria-pressed", String(b.getAttribute("data-paper") === n));
  $("say").textContent = SAY[n];
  img.src = `${base}case/${n}.webp`;
  img.alt =
    {
      p1: "A night photo of the truck turning across a wet crossing",
      report: "A sample crash report with a sketch of both paths",
      bill: "A sample hospital bill with a total of 61,114 dollars",
    }[n] || "";
  // Ready or not, the page never waits longer than half a second.
  await Promise.race([img.decode().catch(() => {}), new Promise((r) => setTimeout(r, 500))]);
  if (page !== n) return;
  held.hidden = false;
  root.classList.add("is-held");
  if (!calm) fly(n, false);
}
function shut() {
  drop(true);
  $("case").inert = true;
  $("words").inert = false;
  root.classList.remove("is-case");
  $("say").textContent = "Pick up a page to see what it proves.";
  film.currentTime = LIT;
  $("open").focus({ preventScroll: true });
}
$("open").addEventListener("click", open);
$("folder").addEventListener("click", open);
$("shut").addEventListener("click", shut);
for (const b of $("case").querySelectorAll("[data-paper]"))
  b.addEventListener("click", () => void lift(b.getAttribute("data-paper") || ""));
img.addEventListener("click", () => lift(page));
addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  if (page) drop();
  else if (root.classList.contains("is-case")) shut();
});
// A tap on the papers themselves works too.
$("room").addEventListener("click", (e) => {
  if (
    !root.classList.contains("is-case") ||
    page ||
    /** @type {HTMLElement} */ (e.target).closest("button")
  )
    return;
  const r = $("room").getBoundingClientRect();
  const near = Object.keys(SAY)
    .map((n) => {
      const [x, y] = onScreen(/** @type {any} */ (now())[n]);
      return { n, d: Math.hypot(e.clientX - r.left - x, e.clientY - r.top - y) };
    })
    .sort((a, b) => a.d - b.d)[0];
  if (near.d < film.clientWidth * (tall.matches ? 0.24 : 0.11)) void lift(near.n);
});

crash(base, tall);
$("again").addEventListener("click", () =>
  scrollTo({ top: 0, behavior: calm ? "auto" : "smooth" }),
);
