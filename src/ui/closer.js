// One thing from the table at a time, and what it can show.
import { ROOT, still } from "../config.js";
import { PIECES } from "../data/words.js";
import { all, el, need, near } from "./dom.js";
import { tick } from "./feel.js";

export function startCloser() {
  const root = need("#closer");
  const list = need(".closer-list", root);
  const pics = need(".closer-pics", root);
  let at = 0;
  PIECES.forEach((p, i) => {
    const b = el("button", "closer-tab");
    b.type = "button";
    b.id = `tab-${p.id}`;
    b.setAttribute("aria-controls", `piece-${p.id}`);
    b.append(el("span", "serif", p.name));
    const panel = el("div", "closer-text");
    panel.id = `piece-${p.id}`;
    panel.setAttribute("role", "region");
    panel.setAttribute("aria-labelledby", b.id);
    const inner = el("div");
    inner.append(el("p", "", p.says), el("p", "closer-keep", p.keep));
    panel.append(inner);
    const fig = el("figure", "closer-pic");
    const img = el("img");
    img.alt = p.alt;
    img.width = 1600;
    img.height = 1200;
    img.decoding = "async";
    img.dataset.src = `${ROOT}close/${p.id}.webp`;
    fig.append(img);
    pics.append(fig);
    b.addEventListener("click", () => show(i, true));
    list.append(b, panel);
  });
  const tabs = all(".closer-tab", list);
  const panels = all(".closer-text", list);
  const figs = all(".closer-pic", pics);
  const fetchPic = (/** @type {number} */ i) => {
    const img = /** @type {HTMLImageElement|null} */ (
      figs[(i + figs.length) % figs.length].querySelector("img")
    );
    if (img && !img.src) img.src = img.dataset.src ?? "";
  };
  /** @param {number} i @param {boolean} [said] */
  function show(i, said = false) {
    const n = (i + figs.length) % figs.length;
    const old = at;
    at = n;
    fetchPic(n);
    fetchPic(n + 1);
    if (said) {
      tick();
      root.classList.add("touched");
    }
    tabs.forEach((t, k) => {
      t.setAttribute("aria-expanded", String(k === n));
      panels[k].classList.toggle("on", k === n);
      panels[k].inert = k !== n;
    });
    figs.forEach((f, k) => {
      f.classList.toggle("on", k === n);
      f.setAttribute("aria-hidden", String(k !== n));
      f.style.zIndex = k === n ? "3" : k === old ? "2" : "1";
    });
    if (said && old !== n && !still) {
      const way = n > old || (old === figs.length - 1 && n === 0) ? 1 : -1;
      figs[n].animate(
        [
          { transform: `translate(${way * 62}%, ${way * 3}%) rotate(${way * 5}deg)`, opacity: 0.2 },
          { transform: "none", opacity: 1 },
        ],
        { duration: 620, easing: "cubic-bezier(.22,1,.36,1)" },
      );
    }
  }
  list.addEventListener("keydown", (e) => {
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (!step || !(/** @type {HTMLElement} */ (e.target).matches(".closer-tab"))) return;
    e.preventDefault();
    show(at + step, true);
    tabs[at].focus();
  });
  let x = 0;
  let y = 0;
  pics.addEventListener("pointerdown", (e) => ((x = e.clientX), (y = e.clientY)));
  pics.addEventListener("pointerup", (e) => {
    const dx = e.clientX - x;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(e.clientY - y))
      show(at + (dx < 0 ? 1 : -1), true);
  });
  pics.addEventListener("dragstart", (e) => e.preventDefault());
  near(root, () => show(0));
  // The first pull shows that the photo moves, once.
  if (!still)
    new IntersectionObserver(
      (es, o) => {
        if (!es[0].isIntersecting) return;
        o.disconnect();
        figs[0].animate(
          [
            { transform: "none" },
            { transform: "translateX(-7%) rotate(-1deg)" },
            { transform: "none" },
          ],
          { duration: 1100, delay: 500, easing: "ease-in-out" },
        );
      },
      { threshold: 0.6 },
    ).observe(pics);
}
