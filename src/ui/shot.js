// A picture opens from a small box to its full size as it is scrolled into view, and closes on the way back.
import { still } from "../config.js";
import { all } from "./dom.js";
import { ScrollTrigger } from "./motion.js";

export function startShots() {
  if (still) return;
  all(".shot").forEach((s) =>
    ScrollTrigger.create({
      trigger: s,
      start: "top 96%",
      end: "top 52%",
      scrub: true,
      onUpdate: (t) => s.style.setProperty("--open", (1 - (1 - t.progress) ** 2).toFixed(3)),
      onRefresh: (t) => s.style.setProperty("--open", (1 - (1 - t.progress) ** 2).toFixed(3)),
    }),
  );
}
