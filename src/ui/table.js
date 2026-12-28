// The table: it is dark, the phone lights up, morning comes, and then scrolling puts everything in order.
import { ROOT, shape, still } from "../config.js";
import { STEPS } from "../data/words.js";
import { all, clamp, el, need } from "./dom.js";
import { Film, frames } from "./film.js";
import { ScrollTrigger, travel } from "./motion.js";

const FRAMES = 144;
const page = document.documentElement;
/** The step that is being talked about. @param {number} t */
export const stepAt = (t) => {
  let k = -1;
  STEPS.forEach((s, i) => t >= s.from && (k = i));
  return k;
};

export function startTable() {
  const root = need("#table");
  const s = shape();
  root.dataset.shape = s;
  dawn(root, s);
  if (s === "d" && !still) film(root);
  else root.classList.add("calm");
}

/** @param {HTMLElement} root @param {string} s */
function dawn(root, s) {
  const video = /** @type {HTMLVideoElement} */ (need(".table-dawn", root));
  let over = false;
  const finish = () => {
    if (over) return;
    over = true;
    page.classList.add("lit", "shown");
    dispatchEvent(new Event("shown"));
    setTimeout(() => video.remove(), 700);
    removeEventListener("scroll", skip);
    try {
      sessionStorage.seen = "1";
    } catch {
      // Private windows may refuse. The morning simply comes again.
    }
  };
  const skip = () => scrollY > 24 && finish();
  if (page.classList.contains("lit") || scrollY > 40) return finish();
  addEventListener("scroll", skip, { passive: true });
  video.src = `${ROOT}film/dawn-${s}.mp4`;
  video.addEventListener("timeupdate", () => {
    // The words come with the light, never before it.
    if (video.duration && video.currentTime > video.duration * 0.62) page.classList.add("lit");
  });
  video.addEventListener("ended", finish);
  video.addEventListener("error", finish);
  video.addEventListener("playing", () => page.classList.add("night"), { once: true });
  video.play().catch(finish);
  // A slow line must not leave anybody in the dark.
  setTimeout(() => video.currentTime < 0.05 && finish(), 3200);
  setTimeout(finish, 9000);
}

/** @param {HTMLElement} root */
function film(root) {
  const canvas = /** @type {HTMLCanvasElement} */ (need(".table-film", root));
  const roll = new Film(canvas, frames(`${ROOT}film/w/`, FRAMES), { x: 0.5, y: 0.88 });
  const go = () => roll.load();
  if (page.classList.contains("shown")) go();
  else addEventListener("shown", go, { once: true });
  const title = need(".table-title", root);
  const line = need(".table-line", root);
  const list = need(".table-tabs", root);
  const steps = need(".table-steps", root);
  // The film runs between these two points of the scroll. Both ways of moving it use them.
  const A = 0.055;
  const Z = 0.95;
  const place = (/** @type {number} */ t) =>
    root.offsetTop + (root.offsetHeight - innerHeight) * (A + t * (Z - A));
  STEPS.forEach((q, i) => {
    const li = el("li");
    const b = el("button", "", q.tab);
    b.type = "button";
    b.addEventListener("click", () =>
      travel(place(i === STEPS.length - 1 ? 1 : STEPS[i + 1].from - 0.012), 1.4),
    );
    li.append(b);
    list.append(li);
  });
  let now = -2;
  const show = (/** @type {number} */ p) => {
    const out = clamp(p / 0.08);
    title.style.opacity = String(1 - out * 1.15);
    title.style.transform = `translateY(${-out * 7}vh)`;
    title.inert = out > 0.6;
    const t = clamp((p - A) / (Z - A));
    canvas.style.opacity = p > 0.002 ? "1" : "0";
    roll.go(t);
    const k = stepAt(t);
    root.classList.toggle("working", p > 0.09);
    steps.inert = p < 0.09;
    if (k !== now) {
      now = k;
      line.textContent = k < 0 ? "First, a clean file." : STEPS[k].line;
      line.getAnimations().forEach((a) => a.cancel());
      line.animate(
        [
          { opacity: 0, transform: "translateY(0.5em)" },
          { opacity: 1, transform: "none" },
        ],
        { duration: 380, easing: "cubic-bezier(.22,1,.36,1)" },
      );
      all("li", list).forEach((li, i) => {
        li.classList.toggle("done", i < k);
        li.classList.toggle("on", i === k);
        const b = need("button", li);
        if (i === k) b.setAttribute("aria-current", "step");
        else b.removeAttribute("aria-current");
      });
    }
  };
  ScrollTrigger.create({
    trigger: root,
    start: "top top",
    end: "bottom bottom",
    scrub: true,
    onUpdate: (q) => show(q.progress),
  });
  show(0);
  need(".table-skip", root).addEventListener("click", (e) => {
    e.preventDefault();
    travel(need("#closer"));
  });
}

/** On a phone the same film plays by itself once, and each part can be tapped. */
export function startOrder() {
  const root = need("#order");
  if (shape() === "d" && !still) return root.remove();
  const video = /** @type {HTMLVideoElement} */ (need("video", root));
  const line = need(".order-line", root);
  const tabs = need(".order-tabs", root);
  const src = `${ROOT}film/sort-${shape()}.mp4`;
  let stop = Infinity;
  /** @param {number} k */
  const mark = (k) => {
    if (tabs.dataset.on === String(k)) return;
    tabs.dataset.on = String(k);
    line.textContent = STEPS[k]?.line ?? "First, a clean file.";
    all("button", tabs).forEach((b, i) => b.setAttribute("aria-pressed", String(i === k)));
  };
  STEPS.forEach((q, i) => {
    const b = el("button", "", q.tab);
    b.type = "button";
    b.addEventListener("click", async () => {
      // The choice holds from the tap on, even while the film is still arriving.
      mark(i);
      stop = q.to;
      if (!video.src) video.src = src;
      if (video.readyState < 1)
        await new Promise((ok) => video.addEventListener("loadedmetadata", ok, { once: true }));
      if (stop !== q.to) return;
      video.currentTime = q.from * video.duration;
      b.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
      if (still) video.currentTime = q.to * video.duration;
      else video.play().catch(() => {});
    });
    tabs.append(b);
  });
  const at = () => video.currentTime / (video.duration || Infinity);
  let watching = false;
  /** Runs while the film plays. The length may not be known yet when it starts. */
  const follow = () => {
    watching = !video.paused;
    if (!watching) return;
    if (stop === Infinity) mark(stepAt(at()));
    else if (at() >= stop && !video.seeking) video.pause();
    requestAnimationFrame(follow);
  };
  video.addEventListener("play", () => watching || follow());
  line.textContent = "First, a clean file.";
  // It waits while it is out of sight, and goes on from the same place.
  new IntersectionObserver(
    ([e]) => {
      if (!e.isIntersecting) video.pause();
      else if (!still && !video.ended && at() < stop) {
        if (!video.src) video.src = src;
        video.play().catch(() => {});
      }
    },
    { threshold: 0.55 },
  ).observe(video);
}
