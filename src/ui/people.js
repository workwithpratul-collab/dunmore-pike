// A worry goes in, and the person who deals with it answers.
import { still } from "../config.js";
import { all, el, need } from "./dom.js";
import { tick } from "./feel.js";

const ASKS = /** @type {const} */ ([
  [
    "The adjuster keeps calling",
    "first",
    "Give them our number. Once you have signed with us, they call us and not you.",
    "The same day",
  ],
  [
    "A bill says second notice",
    "manager",
    "Send me a photo of it. I call the clinic and tell them a claim is open. You keep going to your visits.",
    "Within two days",
  ],
  [
    "I got a letter with an offer",
    "attorney",
    "Please do not sign it or cash anything. I read it first, then I tell you in plain words what it takes from you.",
    "Within a day",
  ],
  [
    "Can I post about it?",
    "manager",
    "Better not, and please ask your family too. A smiling photo can be shown to a jury without the story behind it.",
    "On the phone",
  ],
  [
    "It is 2 am and I have a question",
    "first",
    "Call. A person picks up, and your question is on the right desk by morning.",
    "Right now",
  ],
  [
    "How long will this take?",
    "attorney",
    "I will say what we know and what we do not. Once your doctors know more, so do we.",
    "At our first meeting",
  ],
]);
const NAME = { first: "Your first call", manager: "Your case manager", attorney: "Your attorney" };

export function startPeople() {
  const root = need("#crew");
  const asks = need(".crew-asks", root);
  const says = need(".crew-says", root);
  const cards = all("[data-who]", root);
  /** @param {number} i @param {boolean} said */
  const show = (i, said) => {
    const [, who, text, when] = ASKS[i];
    all("button", asks).forEach((b, k) => b.setAttribute("aria-pressed", String(k === i)));
    cards.forEach((c) => c.classList.toggle("on", c.dataset.who === who));
    root.dataset.who = who;
    const note = el("div", "crew-note");
    note.append(el("p", "serif", `“${text}”`), el("p", "quiet", `${NAME[who]}. ${when}.`));
    says.replaceChildren(note);
    if (said && !still)
      note.animate(
        [
          { transform: "translateY(-2.4rem) rotate(-1.4deg)", opacity: 0 },
          { transform: "none", opacity: 1 },
        ],
        { duration: 480, easing: "cubic-bezier(.22,1,.36,1)" },
      );
  };
  ASKS.forEach(([q], i) => {
    const b = el("button", "", q);
    b.type = "button";
    b.addEventListener("click", () => {
      tick();
      show(i, true);
    });
    asks.append(b);
  });
  show(0, false);
}
