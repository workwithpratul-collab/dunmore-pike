// The insurance letter: a highlighter runs over the three lines that matter.
import marks from "../data/letter.json";
import { still } from "../config.js";
import { all, need } from "./dom.js";
import { tick } from "./feel.js";

export function startLetter() {
  const root = need("#letter");
  const svg = need(".letter-marks", root);
  const ns = "http://www.w3.org/2000/svg";
  /** @type {Record<string, SVGPathElement[]>} */
  const paths = {};
  for (const [name, lines] of Object.entries(marks)) {
    paths[name] = lines.map(({ d, w }) => {
      const p = document.createElementNS(ns, "path");
      p.setAttribute("d", d);
      p.setAttribute("stroke-width", String(w));
      p.setAttribute("pathLength", "1");
      p.dataset.mark = name;
      svg.append(p);
      return p;
    });
  }
  // The page leans in to the line being read, so the words are easy to see on a small screen too.
  const stage = need(".letter-stage", root);
  let now = "";
  const lean = () => {
    const list = paths[now];
    if (!list) return;
    const r = stage.getBoundingClientRect();
    const boxes = list.map((p) => p.getBBox());
    const l = Math.min(...boxes.map((b) => b.x));
    const t = Math.min(...boxes.map((b) => b.y));
    const x = (l + Math.max(...boxes.map((b) => b.x + b.width))) / 2;
    const y = (t + Math.max(...boxes.map((b) => b.y + b.height))) / 2;
    const s = Math.max(r.width / 1600, r.height / 1200);
    const z = r.width < 700 ? 2.1 : 1.45;
    const at = (/** @type {number} */ v, /** @type {number} */ full, /** @type {number} */ size) =>
      Math.min(0, Math.max(size - size * z, size / 2 - z * (v * s - (full * s - size) / 2)));
    stage.style.setProperty(
      "--lean",
      `translate(${at(x, 1600, r.width)}px, ${at(y, 1200, r.height)}px) scale(${z})`,
    );
  };
  addEventListener("resize", lean);
  const buttons = all("[data-mark]", need(".letter-notes", root));
  /** @param {string} name */
  const show = (name) => {
    now = name;
    lean();
    buttons.forEach((b) => {
      const on = b.dataset.mark === name;
      b.setAttribute("aria-expanded", String(on));
      b.closest("li")?.classList.toggle("on", on);
    });
    for (const [k, list] of Object.entries(paths))
      list.forEach((p, i) => {
        p.style.transitionDelay = k === name ? `${i * 0.32}s` : "0s";
        p.classList.toggle("on", k === name);
      });
  };
  buttons.forEach((b) =>
    b.addEventListener("click", () => {
      tick();
      show(b.dataset.mark ?? "");
    }),
  );
  if (still) return show("final");
  buttons.forEach((b) => b.setAttribute("aria-expanded", "false"));
  new IntersectionObserver(
    (es, o) => {
      if (!es[0].isIntersecting) return;
      o.disconnect();
      show("final");
    },
    { threshold: 0.5 },
  ).observe(svg);
}
