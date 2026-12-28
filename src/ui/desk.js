// The office side: who to call first and why, with one file open at a time.
import {
  callOrder,
  CARE,
  INSURER,
  keepSafe,
  label,
  STAGES,
  urgency,
  waited,
  WHAT,
  WHEN,
} from "../domain/cases.js";
import { clearLeads, readLeads, saveLeads } from "../data/store.js";
import { el, need } from "./dom.js";
import { roll, tick } from "./feel.js";

export function startDesk() {
  const root = need("#desk");
  let leads = readLeads();
  let open = location.hash.slice(1);
  if (!leads.some((l) => l.id === open)) open = callOrder(leads)[0]?.id ?? leads[0]?.id ?? "";
  const narrow = () => matchMedia("(max-width: 61rem)").matches;
  /** On a phone the address says which file is open, so going back shows the list again. */
  const turn = () => {
    const id = location.hash.slice(1);
    const known = leads.some((l) => l.id === id);
    root.classList.toggle("reading", known);
    if (known) open = id;
  };
  /** @param {string} id @param {Partial<import("../domain/cases.js").Lead>} change */
  const edit = (id, change) => {
    leads = leads.map((l) => (l.id === id ? { ...l, ...change } : l));
    saveLeads(leads);
    draw();
  };
  /** @param {import("../domain/cases.js").Lead} l */
  const card = (l) => {
    const li = el("li", "", "");
    const u = urgency(l);
    const b = el("button", `lead-card u${l.stage === "new" ? u.level : 0}`);
    b.type = "button";
    b.dataset.id = l.id;
    b.setAttribute("aria-current", String(l.id === open));
    const top = el("span", "lead-name", l.name);
    const time = el(
      "span",
      "lead-time",
      l.stage === "new"
        ? waited(l.at, Date.now())
        : (STAGES.find((s) => s[0] === l.stage)?.[1] ?? ""),
    );
    if (l.stage === "new") time.dataset.at = String(l.at);
    b.append(
      top,
      time,
      el("span", "lead-what", label(WHAT, l.what)),
      el("span", "lead-why", l.stage === "new" ? u.why[0] : (l.notes.at(-1)?.text ?? "")),
    );
    b.addEventListener("click", () => {
      if (narrow()) return void (location.hash = l.id);
      open = l.id;
      draw();
      need(".desk-file", root).focus({ preventScroll: true });
    });
    li.append(b);
    return li;
  };
  function draw() {
    const calls = callOrder(leads);
    need('[data-list="call"]', root).replaceChildren(
      ...(calls.length
        ? calls.map(card)
        : [el("li", "empty", "Nobody is waiting. New enquiries land here.")]),
    );
    need('[data-list="rest"]', root).replaceChildren(
      ...leads
        .filter((l) => l.stage !== "new")
        .sort(
          (a, b) =>
            STAGES.findIndex((s) => s[0] === a.stage) - STAGES.findIndex((s) => s[0] === b.stage),
        )
        .map(card),
    );
    const box = need(".desk-count", root);
    const rows = /** @type {[string,string][]} */ ([
      ["Waiting for a call", String(calls.length)],
      [
        "Longest wait",
        calls.length ? waited(Math.min(...calls.map((l) => l.at)), Date.now()) : "0 min",
      ],
      ["Signed", String(leads.filter((l) => l.stage === "signed").length)],
    ]);
    if (!box.childElementCount)
      rows.forEach(([k]) => {
        const d = el("div");
        d.append(el("dt", "", k), el("dd"));
        box.append(d);
      });
    [...box.querySelectorAll("dd")].forEach((d, i) => roll(d, rows[i][1]));
    file();
  }
  function file() {
    const f = need(".desk-file", root);
    const l = leads.find((q) => q.id === open);
    if (!l) return f.replaceChildren(el("p", "empty", "Pick an enquiry to open it."));
    const u = urgency(l);
    const head = el("header");
    const h = el("h2", "", l.name);
    const call = el("a", "button", `Call ${l.phone}`);
    call.href = `tel:+1${l.phone.replace(/\D/g, "")}`;
    head.append(h, call);
    const why = el("ul", "whys");
    u.why.forEach((w) => why.append(el("li", u.level === 2 ? "hot" : "", w)));
    const dl = el("dl", "facts");
    for (const [k, v] of [
      ["What", label(WHAT, l.what)],
      ["When", label(WHEN, l.when)],
      ["Doctor", label(CARE, l.care)],
      ["Insurance", label(INSURER, l.insurer)],
      ["Call", l.best],
      ["Language", l.lang],
    ]) {
      const d = el("div");
      d.append(el("dt", "", k), el("dd", "", v));
      dl.append(d);
    }
    const back = el("button", "link desk-back", "All enquiries");
    back.type = "button";
    back.addEventListener("click", () => (location.hash = ""));
    f.replaceChildren(back, head, why, dl);
    if (l.words) f.append(el("blockquote", "", `“${l.words}”`));
    const ck = el("label", "conflict");
    const box = el("input");
    box.type = "checkbox";
    box.checked = l.clear;
    box.addEventListener("change", () => edit(l.id, { clear: box.checked }));
    ck.append(
      box,
      el("span", "", "Conflict check done. We do not act for anyone on the other side."),
    );
    const stages = el("div", "stages");
    stages.setAttribute("role", "group");
    stages.setAttribute("aria-label", "Where this enquiry stands");
    STAGES.forEach(([id, text]) => {
      const b = el("button", "", text);
      b.type = "button";
      b.setAttribute("aria-pressed", String(l.stage === id));
      if (id === "signed" && !l.clear) {
        b.disabled = true;
        b.title = "Do the conflict check first";
      }
      b.addEventListener("click", () => {
        tick();
        edit(l.id, { stage: id });
      });
      stages.append(b);
    });
    f.append(ck, stages);
    if (!l.clear) f.append(el("p", "small-print", "Signing opens after the conflict check."));
    const ask = el("details", "ask-one");
    const s = el("summary", "", "Ask them to bring");
    const ul = el("ul", "ticks");
    keepSafe(l).forEach((t) => ul.append(el("li", "", t)));
    ask.append(s, ul);
    f.append(ask);
    const form = el("form", "note");
    const lab = el("label", "", "Add a note");
    lab.htmlFor = "note";
    const i = el("input");
    i.id = "note";
    i.autocomplete = "off";
    const add = el("button", "button line small", "Save note");
    form.append(lab, i, add);
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!i.value.trim()) return i.focus();
      edit(l.id, { notes: [...l.notes, { text: i.value.trim(), at: Date.now() }] });
      need("#note", root).focus();
    });
    f.append(form);
    if (l.notes.length) {
      const n = el("ol", "notes");
      [...l.notes].reverse().forEach((q) => {
        const li = el("li", "", q.text);
        li.append(
          el(
            "small",
            "",
            ` ${waited(q.at, Date.now())}${waited(q.at, Date.now()) === "just now" ? "" : " ago"}`,
          ),
        );
        n.append(li);
      });
      f.append(n);
    }
  }
  need(".desk-reset", root).addEventListener("click", () => {
    clearLeads();
    leads = readLeads();
    open = callOrder(leads)[0]?.id ?? "";
    draw();
  });
  turn();
  draw();
  addEventListener("hashchange", () => {
    const was = open;
    turn();
    draw();
    if (!narrow()) return;
    scrollTo({ top: 0, behavior: "instant" });
    if (root.classList.contains("reading")) need(".desk-file", root).focus({ preventScroll: true });
    else root.querySelector(`[data-id="${was}"]`)?.scrollIntoView({ block: "center" });
  });
  setInterval(() => {
    root
      .querySelectorAll("[data-at]")
      .forEach(
        (n) =>
          (n.textContent = waited(Number(/** @type {HTMLElement} */ (n).dataset.at), Date.now())),
      );
  }, 20000);
}
