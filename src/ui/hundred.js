// A hundred one-dollar notes, dealt out in the order a recovery is paid.
import { still } from "../config.js";
import { el, need } from "./dom.js";

const PARTS = /** @type {const} */ ([
  ["fee", 33],
  ["costs", 7],
  ["medical", 22],
  ["you", 38],
]);
export function startHundred() {
  const box = need(".bills");
  let i = 0;
  for (const [name, n] of PARTS)
    for (let k = 0; k < n; k++) {
      const b = el("i", name);
      b.style.setProperty("--n", String(i++));
      box.append(b);
    }
  if (still) return box.classList.add("dealt");
  new IntersectionObserver(
    (es, o) => {
      if (!es[0].isIntersecting) return;
      o.disconnect();
      box.classList.add("dealt");
    },
    { threshold: 0.35 },
  ).observe(box);
}
