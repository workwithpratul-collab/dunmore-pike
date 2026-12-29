// The table: it is dark, the phone lights up and morning comes. Then one tap puts everything in order.
import { ROOT, shape, still } from "../config.js";
import { STEPS } from "../data/words.js";
import { el, need } from "./dom.js";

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
  sort(root, s);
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

/** One button, one film. It plays by itself and says what goes where. @param {HTMLElement} root @param {string} s */
function sort(root, s) {
  const video = /** @type {HTMLVideoElement} */ (need(".table-sort", root));
  const go = need(".table-go", root);
  const line = need(".table-line", root);
  const title = need(".table-title", root);
  let said = "";
  const say = (/** @type {string} */ t) => {
    if (t === said) return;
    said = t;
    line.replaceChildren(t ? el("span", "come", t) : "");
  };
  const end = () => {
    root.classList.remove("sorting");
    root.classList.add("sorted");
    say(STEPS[STEPS.length - 1].line);
    go.textContent = "Start again";
  };
  const back = () => {
    root.classList.remove("sorting", "sorted");
    title.inert = false;
    say("");
    go.textContent = "Put it in order";
  };
  const follow = () => {
    if (!root.classList.contains("sorting")) return;
    const k = stepAt(video.currentTime / (video.duration || Infinity));
    say(k < 0 ? "First, a clean file." : STEPS[k].line);
    requestAnimationFrame(follow);
  };
  video.addEventListener("ended", end);
  const load = () => {
    if (!video.src) video.src = `${ROOT}film/sort-${s}.mp4`;
  };
  // It is fetched once the opening is over, so the tap is answered at once.
  const early = () => {
    video.preload = "auto";
    load();
  };
  if (page.classList.contains("shown")) setTimeout(early, 600);
  else addEventListener("shown", early, { once: true });
  go.addEventListener("click", async () => {
    if (root.classList.contains("sorting")) return;
    if (root.classList.contains("sorted")) return back();
    load();
    title.inert = true;
    video.playbackRate = s === "d" ? 0.72 : 0.85;
    if (still) {
      if (video.readyState < 1)
        await new Promise((ok) => video.addEventListener("loadedmetadata", ok, { once: true }));
      video.currentTime = video.duration - 0.05;
      return end();
    }
    video.currentTime = 0;
    root.classList.add("sorting");
    try {
      await video.play();
      follow();
    } catch {
      end();
    }
  });
}
