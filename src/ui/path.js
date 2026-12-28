// Six steps, one open at a time, each with its own look at the table.
import { ROOT, still } from "../config.js";
import { all, el, need } from "./dom.js";
import { tick } from "./feel.js";

/** What lies on the table at each step. */
const SHOTS = ["phone", "open", "work", "full", "letter", "shut"];

export function startPath() {
  const root = need("#path");
  const list = need(".path-list", root);
  const view = need(".path-view", root);
  const next = need(".path-next", root);
  const steps = all(".path-list > li", root);
  let now = -1;
  /** @param {number} i @param {boolean} said */
  const show = (i, said) => {
    if (i === now) return;
    now = i;
    steps.forEach((s, k) => {
      s.classList.toggle("on", k <= i);
      s.classList.toggle("open", k === i);
      need("button", s).setAttribute("aria-expanded", String(k === i));
      need(".path-more", s).inert = k !== i;
    });
    list.style.setProperty("--read", String(i / (steps.length - 1)));
    next.hidden = i === steps.length - 1;
    if (said) picture(SHOTS[i]);
  };
  /** The new picture opens out of a small box. @param {string} name */
  const picture = async (name) => {
    const img = /** @type {HTMLImageElement} */ (el("img"));
    img.alt = "";
    img.src = `${ROOT}close/${name}.webp`;
    await img.decode().catch(() => {});
    if (SHOTS[now] !== name) return;
    const old = all("img", view);
    next.before(img);
    const gone = () => old.forEach((o) => o.remove());
    if (still) return gone();
    img.animate([{ scale: 1.22 }, { scale: 1 }], {
      duration: 900,
      easing: "cubic-bezier(.22,1,.36,1)",
    });
    img.animate(
      [{ clipPath: "inset(34% 36% round .6rem)" }, { clipPath: "inset(0 0 round .2rem)" }],
      { duration: 700, easing: "cubic-bezier(.6,0,.15,1)" },
    ).onfinish = gone;
  };
  steps.forEach((s, i) => {
    const h = need("h2", s);
    const b = el("button");
    b.type = "button";
    b.append(...h.childNodes);
    h.append(b);
    const more = el("div", "path-more");
    const inner = el("div");
    inner.append(...all("p:not(.when)", s));
    more.append(inner);
    s.append(more);
    b.addEventListener("click", () => {
      tick();
      show(i, true);
    });
  });
  next.addEventListener("click", () => {
    tick();
    show(now + 1, true);
  });
  show(0, false);
  // The other pictures are fetched once the page is quiet, so a tap is answered at once.
  const rest = () => SHOTS.slice(1).forEach((n) => (new Image().src = `${ROOT}close/${n}.webp`));
  if (document.readyState === "complete") setTimeout(rest, 600);
  else addEventListener("load", () => setTimeout(rest, 600), { once: true });
}
