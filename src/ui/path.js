// Six steps on one line. The line is drawn as far as you have read.
import { still } from "../config.js";
import { all, need } from "./dom.js";
import { ScrollTrigger } from "./motion.js";

export function startPath() {
  const root = need("#path");
  const steps = all(".path-list > li", root);
  if (still) return steps.forEach((s) => s.classList.add("on"));
  steps.forEach((s) =>
    ScrollTrigger.create({
      trigger: s,
      start: "top 68%",
      onEnter: () => s.classList.add("on"),
      onLeaveBack: () => s.classList.remove("on"),
    }),
  );
  const list = need(".path-list", root);
  ScrollTrigger.create({
    trigger: list,
    start: "top 68%",
    end: "bottom 68%",
    scrub: true,
    onUpdate: (t) => list.style.setProperty("--read", String(t.progress)),
  });
}
