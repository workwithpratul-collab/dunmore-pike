// Inner pages: start the shared parts, then only what this page needs.
import { startPage } from "./ui/chrome.js";
import "./styles/pages.css";

startPage();
const at = document.body.dataset.at;
if (at === "cases") import("./ui/drawer.js").then((m) => m.startDrawer());
if (at === "trucks") import("./ui/fade.js").then((m) => m.startFade());
if (at === "fees") import("./ui/split.js").then((m) => m.startSplit());
if (at === "next") import("./ui/path.js").then((m) => m.startPath());
if (at === "check") import("./ui/check.js").then((m) => m.startCheck());
if (at === "desk") import("./ui/desk.js").then((m) => m.startDesk());
