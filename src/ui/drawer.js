// Case files standing in a drawer. Pulling one brings it to the front.
import { all, el, need } from "./dom.js";
import { tick } from "./feel.js";
import { still } from "../config.js";

const FILES = [
  {
    id: "car",
    name: "Car crashes",
    turn: "Who had the right to be there, and how fast everyone was going.",
    keep: [
      "The crash report number",
      "Photos of all cars before they are moved or repaired",
      "Your own insurance policy, it may pay too",
    ],
    watch: "A sore neck that gets worse in the second week.",
  },
  {
    id: "truck",
    name: "Truck crashes",
    turn: "What the truck's own records say about the driver, the brakes and the load.",
    keep: [
      "Anything that shows the company name or number",
      "Dash camera files",
      "Names of people who stopped",
    ],
    watch: "Records that may be thrown away within months.",
    more: ["trucks/", "See what fades, and when"],
  },
  {
    id: "bike",
    name: "Motorcycles and bicycles",
    turn: "What the driver could see. “I did not see him” is not the end of it.",
    keep: [
      "Helmet and gear, unwashed",
      "The bike, unrepaired",
      "Ride recordings from your watch or phone",
    ],
    watch: "The guess that the rider must have been speeding.",
  },
  {
    id: "walk",
    name: "Hit while walking",
    turn: "Light, signals, and the seconds before the step.",
    keep: [
      "The clothes you wore",
      "The exact corner and time",
      "Shops with cameras facing the road",
    ],
    watch: "Video that is recorded over after a few days.",
  },
  {
    id: "fall",
    name: "Bad falls",
    turn: "Whether the owner knew, or should have known, and had time to fix it.",
    keep: [
      "The shoes you wore",
      "The incident report, or who you told",
      "A photo of the floor, the step or the light",
    ],
    watch: "The spill is gone in minutes. Your photo may be the only one.",
  },
  {
    id: "loss",
    name: "When someone has died",
    turn: "What the family has lost, and who may bring the case.",
    keep: [
      "Nothing today. Be with your people",
      "Later: papers, photos, last messages",
      "A list of who depended on them",
    ],
    watch: "Anyone who hurries you. A good firm will wait.",
  },
];
export function startDrawer() {
  const box = need(".drawer-files");
  FILES.forEach((f, i) => {
    const art = el("article", "file");
    art.style.setProperty("--i", String(i));
    const b = el("button", "file-tab", f.name);
    b.type = "button";
    b.setAttribute("aria-expanded", "false");
    b.setAttribute("aria-controls", `file-${f.id}`);
    const h = el("h2");
    h.append(b);
    const body = el("div", "file-body");
    body.id = `file-${f.id}`;
    const inner = el("div", "file-in");
    const a = el("div");
    a.append(
      el("h3", "", "What it turns on"),
      el("p", "lead", f.turn),
      el("h3", "", "What to watch for"),
      el("p", "", f.watch),
    );
    if (f.more) {
      const l = el("a", "link", f.more[1]);
      l.href = `../${f.more[0]}`;
      a.append(l);
    }
    const k = el("div");
    const ul = el("ul", "ticks");
    f.keep.forEach((t) => ul.append(el("li", "", t)));
    k.append(el("h3", "", "Keep these"), ul);
    inner.append(a, k);
    body.append(inner);
    art.append(h, body);
    b.addEventListener("click", () => {
      pull(art.classList.contains("out") ? -1 : i);
      tick();
    });
    box.append(art);
  });
  const files = all(".file", box);
  /** @param {number} n */
  function pull(n) {
    files.forEach((f, i) => {
      const on = i === n;
      f.classList.toggle("out", on);
      need(".file-tab", f).setAttribute("aria-expanded", String(on));
      need(".file-body", f).inert = !on;
    });
  }
  pull(-1);
  setTimeout(
    () =>
      pull(
        Math.max(
          0,
          FILES.findIndex((f) => `#${f.id}` === location.hash),
        ),
      ),
    still ? 0 : 450,
  );
}
