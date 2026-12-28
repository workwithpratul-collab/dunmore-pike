// The case check: four taps, then a name and a number. Answers gather in a file as you go.
import { CARE, INSURER, keepSafe, label, phoneOk, today, WHAT, WHEN } from "../domain/cases.js";
import { readLeads, saveLeads } from "../data/store.js";
import { ROOT, still } from "../config.js";
import { el, need } from "./dom.js";
import { tick } from "./feel.js";

/** @typedef {"what"|"when"|"care"|"insurer"} Key */
const ASK =
  /** @type {{key:Key, title:string, note:string, list:readonly (readonly string[])[]}[]} */ ([
    { key: "what", title: "What happened?", note: "Pick the closest one.", list: WHAT },
    { key: "when", title: "When was it?", note: "A rough idea is fine.", list: WHEN },
    {
      key: "care",
      title: "Has a doctor seen you?",
      note: "It is fine if not. It only tells us what to ask.",
      list: CARE,
    },
    {
      key: "insurer",
      title: "Has an insurance company been in touch?",
      note: "Theirs or yours.",
      list: INSURER,
    },
  ]);
const TOTAL = ASK.length + 1;

export function startCheck() {
  const root = need("#check");
  const form = /** @type {HTMLFormElement} */ (need("form", root));
  const file = need(".check-file ul", root);
  const bar = need(".check-bar i", root);
  /** @type {any} */
  const a = {
    what: "",
    when: "",
    care: "",
    insurer: "",
    name: "",
    phone: "",
    best: "Any time",
    lang: "English",
    words: "",
  };
  let at = 0;
  const hash = location.hash.slice(1);
  if (WHAT.some((w) => w[0] === hash)) {
    a.what = hash;
    at = 1;
  }
  if (hash === "letter") a.insurer = "letter";
  if (hash === "es") a.lang = "Español";

  const seen = new Set();
  const gather = () => {
    file.replaceChildren(
      ...ASK.filter((q) => a[q.key]).map((q) => {
        const li = el("li", seen.has(q.key) ? "" : "new");
        seen.add(q.key);
        const b = el("button", "", label(q.list, a[q.key]));
        b.type = "button";
        b.setAttribute("aria-label", `Change: ${q.title} ${label(q.list, a[q.key])}`);
        b.addEventListener("click", () => step(ASK.indexOf(q), -1));
        li.append(b);
        return li;
      }),
    );
  };
  /** @param {number} n @param {1|-1} way */
  function step(n, way) {
    at = n;
    const q = ASK[n];
    form.replaceChildren(q ? choices(q) : person());
    bar.style.transform = `scaleX(${(n + 0.4) / TOTAL})`;
    gather();
    const h = need("h2", form);
    h.focus({ preventScroll: true });
    scrollTo({ top: 0, behavior: "instant" });
    if (!still)
      form.firstElementChild?.animate(
        [
          { transform: `translateX(${way * 3.5}rem)`, opacity: 0 },
          { transform: "none", opacity: 1 },
        ],
        { duration: 420, easing: "cubic-bezier(.22,1,.36,1)" },
      );
  }
  /** @param {string} title @param {string} note */
  const head = (title, note) => {
    const box = el("div", "check-step");
    const h = el("h2", "", title);
    h.tabIndex = -1;
    h.id = "check-q";
    box.append(el("p", "quiet", `Question ${at + 1} of ${TOTAL}`), h, el("p", "lead quiet", note));
    return box;
  };
  const back = () => {
    const b = el("button", "link", "Back");
    b.type = "button";
    b.addEventListener("click", () => step(at - 1, -1));
    return b;
  };
  /** @param {typeof ASK[number]} q */
  function choices(q) {
    const box = head(q.title, q.note);
    const set = el("div", `picks n${q.list.length}`);
    set.setAttribute("role", "radiogroup");
    set.setAttribute("aria-labelledby", "check-q");
    const go = el("button", "button line", "Carry on");
    go.type = "button";
    go.hidden = !a[q.key];
    go.addEventListener("click", () => step(at + 1, 1));
    q.list.forEach(([id, name, more]) => {
      const l = el("label", "pick");
      const i = el("input");
      i.type = "radio";
      i.name = q.key;
      i.value = id;
      i.checked = a[q.key] === id;
      const t = el("span");
      t.append(el("b", "", name));
      if (more) t.append(el("small", "", more));
      l.append(i, t);
      // A tap or Enter moves on. Arrow keys and screen readers only choose, and then a button appears.
      l.addEventListener("pointerup", (e) => e.button === 0 && setTimeout(() => choose(id), 0));
      i.addEventListener("change", () => {
        a[q.key] = id;
        go.hidden = false;
        gather();
      });
      i.addEventListener("keydown", (e) => {
        if (e.key !== "Enter" && e.key !== " ") return;
        e.preventDefault();
        choose(id);
      });
      set.append(l);
    });
    let done = false;
    /** @param {string} id */
    function choose(id) {
      if (done) return;
      done = true;
      a[q.key] = id;
      tick();
      for (const i of /** @type {NodeListOf<HTMLInputElement>} */ (set.querySelectorAll("input")))
        i.checked = i.value === id;
      setTimeout(() => step(at + 1, 1), still ? 0 : 260);
    }
    const row = el("div", "check-row");
    if (at > 0) row.append(back());
    row.append(go);
    box.append(set, row);
    return box;
  }
  /** @param {string} id @param {string} text @param {HTMLElement} input @param {string} [hint] */
  const field = (id, text, input, hint = "") => {
    const d = el("div", "field");
    const l = el("label", "", text);
    l.htmlFor = id;
    input.id = id;
    d.append(l, input);
    const e = el("p", "wrong", hint);
    e.id = `${id}-e`;
    e.hidden = true;
    d.append(e);
    return d;
  };
  function person() {
    const box = head(
      "Who should we call?",
      "They will have your answers, so you will not repeat them.",
    );
    const name = el("input");
    name.autocomplete = "name";
    name.value = a.name;
    const tel = el("input");
    tel.type = "tel";
    tel.inputMode = "tel";
    tel.autocomplete = "tel-national";
    tel.value = a.phone;
    const best = el("select");
    for (const o of ["Any time", "Mornings", "Afternoons", "Evenings"])
      best.append(new Option(o, o, false, o === a.best));
    const lang = el("select");
    for (const o of ["English", "Español"]) lang.append(new Option(o, o, false, o === a.lang));
    const words = el("textarea");
    words.rows = 2;
    words.value = a.words;
    const two = el("div", "fields");
    two.append(
      field("c-name", "Your name", name, "Please tell us what to call you."),
      field("c-tel", "Phone number", tel, "Please check the number. It needs ten digits."),
      field("c-best", "Best time", best),
      field("c-lang", "Language", lang),
    );
    const go = el("button", "button", "Ask them to call me");
    go.type = "submit";
    const row = el("div", "check-row");
    row.append(back(), go);
    box.append(two, field("c-words", "Anything else? You can leave this empty", words), row);
    const keep = () =>
      Object.assign(a, {
        name: name.value.trim(),
        phone: tel.value.trim(),
        best: best.value,
        lang: lang.value,
        words: words.value.trim(),
      });
    box.addEventListener("input", keep);
    form.onsubmit = (e) => {
      e.preventDefault();
      if (at !== ASK.length) return;
      keep();
      const phone = phoneOk(a.phone);
      const bad = /** @type {[HTMLInputElement, boolean][]} */ ([
        [name, !a.name],
        [tel, !phone],
      ]);
      bad.forEach(([i, w]) => {
        need(`#${i.id}-e`).hidden = !w;
        i.setAttribute("aria-invalid", String(w));
        if (w) i.setAttribute("aria-describedby", `${i.id}-e`);
        else i.removeAttribute("aria-describedby");
      });
      const first = bad.find(([, w]) => w);
      if (first) return first[0].focus();
      a.phone = phone;
      const id = `w${Date.now().toString(36)}`;
      saveLeads([
        { ...a, id, at: Date.now(), stage: "new", clear: false, notes: [] },
        ...readLeads(),
      ]);
      done(id);
    };
    return box;
  }
  /** @param {string} id */
  function done(id) {
    bar.style.transform = "scaleX(1)";
    const box = el("div", "check-step done");
    const h = el("h2", "", `Thank you, ${a.name.split(" ")[0]}. We have it.`);
    h.tabIndex = -1;
    const p = el(
      "p",
      "lead",
      `Someone will call ${a.phone}${a.best === "Any time" ? "" : `, ${a.best.toLowerCase()} if we can`}, in ${a.lang === "Español" ? "Spanish" : "English"}.`,
    );
    const now = el("p", "today", today(a));
    const list = el("ul", "ticks");
    keepSafe(a).forEach((t) => list.append(el("li", "", t)));
    const row = el("div", "check-row");
    const see = el("a", "button", "See it arrive at the office");
    see.href = `${ROOT}desk/#${id}`;
    const print = el("button", "link", "Print this list");
    print.type = "button";
    print.addEventListener("click", () => window.print());
    row.append(see, print);
    box.append(
      h,
      p,
      now,
      el("h3", "", "Put these in one bag"),
      list,
      row,
      el("p", "small-print", "This is a concept site. Nothing was sent, and nobody will call."),
    );
    form.replaceChildren(box);
    root.classList.add("filed");
    h.focus({ preventScroll: true });
    scrollTo({ top: 0, behavior: "instant" });
  }
  step(at, 1);
}
