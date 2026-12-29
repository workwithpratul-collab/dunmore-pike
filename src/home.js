import { startPage } from "./ui/chrome.js";
import "./styles/home.css";
import "./styles/scenes.css";
import { ROOT } from "./config.js";
import { startTable } from "./ui/table.js";
import { startStreet } from "./ui/street.js";
import { startRoom } from "./ui/office.js";
import { startLetter } from "./ui/letter.js";
import { startHundred } from "./ui/hundred.js";

startPage();
startTable();
const tall = matchMedia("(max-aspect-ratio: 9/10)");
startStreet(`${ROOT}look/`, tall);
startRoom(`${ROOT}look/`, tall);
startLetter();
startHundred();
