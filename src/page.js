// Inner pages: start the shared parts, then only what this page needs.
import { startPage } from "./ui/chrome.js";
import { startShots } from "./ui/shot.js";
import "./styles/pages.css";

startPage();
const at = document.body.dataset.at;
/** Loads what this page needs, and gives back how to start it. @type {Record<string, () => Promise<() => void>>} */
const tools = {
  cases: () => import("./ui/drawer.js").then((m) => m.startDrawer),
  trucks: () => import("./ui/fade.js").then((m) => m.startFade),
  fees: () => import("./ui/split.js").then((m) => m.startSplit),
  next: () => import("./ui/path.js").then((m) => m.startPath),
  people: () => import("./ui/people.js").then((m) => m.startPeople),
  check: () => import("./ui/check.js").then((m) => m.startCheck),
  desk: () => import("./ui/desk.js").then((m) => m.startDesk),
};
/** Showing the page and building the tool happen in one go, before the next picture is drawn. */
const show = () => document.documentElement.classList.remove("tool");
(tools[at ?? ""]?.() ?? Promise.resolve(() => {})).then(
  (start) => (show(), start(), startShots()),
  show,
);
