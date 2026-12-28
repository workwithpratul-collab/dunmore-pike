// What every page shares: header, menu and the phone bar.
import "@fontsource-variable/public-sans";
import "@fontsource-variable/brygada-1918";
import "../styles/base.css";
import { all, need } from "./dom.js";
import { hold, startMotion } from "./motion.js";

export function startPage() {
  startMotion();
  const top = need("[data-top]");
  const reach = need("[data-reach]");
  const menu = need("#menu");
  const button = need(".menu-button");
  const hero = document.body.dataset.hero !== undefined;
  let last = scrollY;
  const onScroll = () => {
    const y = scrollY;
    const open = menu.classList.contains("open");
    if (Math.abs(y - last) > 6) {
      top.classList.toggle("away", y > last && y > 240 && !open);
      last = y;
    }
    const table = document.querySelector("#table");
    const past = table ? table.getBoundingClientRect().bottom < 60 : y > 20;
    top.classList.toggle("solid", !hero || past);
    const shown = hero
      ? document.documentElement.classList.contains("shown")
      : y > innerHeight * 0.5;
    reach.classList.toggle("on", shown && y < document.body.scrollHeight - innerHeight * 1.5);
  };
  const set = (/** @type {boolean} */ open) => {
    menu.classList.toggle("open", open);
    menu.inert = !open;
    button.setAttribute("aria-expanded", String(open));
    button.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    need("#main").inert = open;
    hold(open);
    if (open) menu.querySelector("a")?.focus({ preventScroll: true });
    else button.focus({ preventScroll: true });
  };
  button.addEventListener("click", () => set(!menu.classList.contains("open")));
  addEventListener("keydown", (e) => {
    if (!menu.classList.contains("open")) return;
    if (e.key === "Escape") set(false);
    // The button and the links are one loop while the menu is open.
    if (e.key === "Tab") {
      const stops = [button, ...all("a", menu)];
      const i = stops.indexOf(/** @type {HTMLElement} */ (document.activeElement));
      const next = i + (e.shiftKey ? -1 : 1);
      e.preventDefault();
      stops[(next + stops.length) % stops.length].focus();
    }
  });
  all("a", menu).forEach((a) => a.addEventListener("click", () => set(false)));
  matchMedia("(min-width: 71.01rem)").addEventListener(
    "change",
    (e) => e.matches && menu.classList.contains("open") && set(false),
  );
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("shown", onScroll);
  onScroll();
}
