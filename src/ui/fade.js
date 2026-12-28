// Records after a truck crash: move the days and see what is left.
import { still } from "../config.js";
import { all, clamp, el, need } from "./dom.js";
import { gsap } from "./motion.js";

/** days: when it may be gone. rule: set by federal law. */
const THINGS = [
  { name: "Skid marks", what: "Where the braking began", days: 7 },
  { name: "Shop and road cameras", what: "The crash itself, from outside", days: 21 },
  { name: "What people remember", what: "Still there, but softer every week", days: 60 },
  {
    name: "Daily inspection reports",
    what: "Brakes, tires and lights that day",
    days: 91,
    rule: true,
  },
  { name: "The truck, unrepaired", what: "Its damage and its onboard computer", days: 120 },
  { name: "Driver hours", what: "Who had slept, and who had not", days: 183, rule: true },
  { name: "Maintenance files", what: "Every repair, done or put off", days: 365, rule: true },
  { name: "The crash report", what: "Stays, but it rarely tells it all", days: Infinity },
];
/** The slider runs slowly at first, because the first weeks matter most. @param {number} v */
export const dayOf = (v) => Math.max(1, Math.round(400 * Math.pow(clamp(v / 100), 2.6)));
const words = (/** @type {number} */ d) =>
  d < 14 ? `Day ${d}` : d < 70 ? `Week ${Math.round(d / 7)}` : `Month ${Math.round(d / 30.4)}`;

export function startFade() {
  const root = need("#fade");
  const input = /** @type {HTMLInputElement} */ (need("#days", root));
  const list = need(".fade-list", root);
  THINGS.forEach((t) => {
    const li = el("li");
    const h = el("h2", "", t.name);
    const limit =
      t.days === Infinity
        ? "Kept for years"
        : `${t.rule ? "May be destroyed after" : "Often gone after"} ${t.days < 14 ? "a week" : t.days < 60 ? "3 weeks" : t.days === 365 ? "a year" : `${Math.round(t.days / 30.4)} months`}`;
    li.append(h, el("p", "", t.what), el("p", "limit", limit));
    li.append(el("span", "sr state"));
    list.append(li);
  });
  const items = all("li", list);
  const show = () => {
    const d = dayOf(Number(input.value));
    need(".fade-day", root).textContent = words(d);
    input.setAttribute("aria-valuetext", words(d));
    let left = 0;
    THINGS.forEach((t, i) => {
      const gone = d > t.days;
      if (!gone) left++;
      items[i].classList.toggle("gone", gone);
      items[i].style.setProperty(
        "--worn",
        String(t.days === Infinity ? 0 : clamp(d / t.days).toFixed(3)),
      );
      need(".state", items[i]).textContent = gone ? "May be gone" : "Still there";
    });
    const say =
      left === THINGS.length
        ? "Everything is still there. This is the best day to ask for it."
        : left === 1
          ? "Only the report is left."
          : `${THINGS.length - left} of ${THINGS.length} may be gone.`;
    const p = need(".fade-say", root);
    if (p.textContent !== say) p.textContent = say;
    input.style.setProperty("--at", `${input.value}%`);
  };
  input.addEventListener("input", show);
  show();
  // It moves once by itself, so nobody has to guess that it can be moved.
  if (still) return;
  const v = { x: 0 };
  const demo = gsap.to(v, {
    x: 44,
    duration: 2.1,
    delay: 0.9,
    yoyo: true,
    repeat: 1,
    repeatDelay: 0.5,
    ease: "power2.inOut",
    onUpdate: () => ((input.value = String(v.x)), show()),
  });
  for (const e of ["pointerdown", "keydown"])
    input.addEventListener(e, () => demo.kill(), { once: true });
}
