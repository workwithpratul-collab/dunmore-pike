// The five questions, what to keep safe for each answer, and how soon somebody should call.

export const WHAT = /** @type {const} */ ([
  ["car", "Car crash", "Another driver, a rideshare, a hit and run"],
  ["truck", "Truck crash", "Semi, delivery van, work truck"],
  ["bike", "Motorcycle or bicycle", "On the road or a trail crossing"],
  ["walk", "Hit while walking", "Crosswalk, parking lot, sidewalk"],
  ["fall", "A bad fall", "Wet floor, broken step, poor light"],
  ["other", "Something else", "Tell us in your own words"],
]);
export const WHEN = /** @type {const} */ ([
  ["week", "This week"],
  ["month", "This month"],
  ["year", "Within a year"],
  ["two", "One to two years ago"],
  ["older", "Longer ago"],
  ["unsure", "Not sure"],
]);
export const CARE = /** @type {const} */ ([
  ["er", "Hospital or ambulance"],
  ["doctor", "A doctor or clinic since"],
  ["pain", "Not yet, and something hurts"],
  ["fine", "Not yet, I feel fine"],
]);
export const INSURER = /** @type {const} */ ([
  ["none", "Nothing yet"],
  ["calls", "They keep calling"],
  ["letter", "They sent an offer or a form"],
  ["signed", "I signed something"],
]);
/** @typedef {{what:string, when:string, care:string, insurer:string, name:string, phone:string, best:string, lang:string, words:string}} Answers */
/** @typedef {"new"|"called"|"meeting"|"signed"|"closed"} Stage */
/** @typedef {Answers & {id:string, at:number, stage:Stage, clear:boolean, notes:{text:string, at:number}[], sample?:boolean}} Lead */
export const STAGES = /** @type {[Stage, string][]} */ ([
  ["new", "New"],
  ["called", "Called"],
  ["meeting", "Meeting set"],
  ["signed", "Signed"],
  ["closed", "Not for us"],
]);

/** @param {readonly (readonly string[])[]} list @param {string} id */
export const label = (list, id) => list.find((q) => q[0] === id)?.[1] ?? "";

/** What this person should keep safe before the first call. @param {Pick<Answers,"what"|"when"|"care"|"insurer">} a */
export function keepSafe(a) {
  const list = [];
  if (["car", "truck", "bike", "walk"].includes(a.what))
    list.push("The crash report, or only its case number");
  if (a.what === "truck") list.push("Any photo that shows the truck, its door or its number");
  if (a.what === "bike") list.push("The helmet and gear, unwashed and unrepaired");
  if (a.what === "fall") list.push("The shoes you wore, and the name of whoever you told that day");
  list.push("Every photo and video, still on the phone that took it");
  if (a.care === "er" || a.care === "doctor")
    list.push("All medical bills and visit papers, also from the pharmacy");
  if (a.insurer === "letter" || a.insurer === "signed")
    list.push("The insurance papers, and the envelope they came in");
  if (a.insurer === "calls") list.push("The adjuster's name, number and the dates they called");
  list.push("Pay slips from before and after");
  return list;
}

/** What to do today, if anything. @param {Pick<Answers,"when"|"care"|"insurer">} a */
export function today(a) {
  if (a.care === "pain")
    return "See a doctor today, even if it seems small. Your health comes before the paperwork.";
  if (a.insurer === "letter")
    return "Please do not sign or cash anything until you have had advice.";
  if (a.insurer === "signed")
    return "Find a copy of what you signed. An attorney will want to read it first.";
  if (a.insurer === "calls") return "If they call again, you can say you would like advice first.";
  if (a.when === "two" || a.when === "older")
    return "Time limits may be close. An attorney looks at your dates before anything else.";
  return "Rest. Put your papers in one bag. That is enough for today.";
}

/** How soon the office should call, and why, in words. @param {Pick<Answers,"what"|"when"|"care"|"insurer">} a @returns {{level:0|1|2, why:string[]}} */
export function urgency(a) {
  const why = [];
  let level = /** @type {0|1|2} */ (0);
  const up = (/** @type {1|2} */ n, /** @type {string} */ text) => {
    why.push(text);
    if (n > level) level = n;
  };
  if (a.when === "two") up(2, "Dates may be close");
  if (a.when === "older") up(2, "May be past a deadline, check first");
  if (a.insurer === "letter") up(2, "Has an offer in hand");
  if (a.insurer === "signed") up(2, "Signed something");
  if (a.what === "truck" && (a.when === "week" || a.when === "month"))
    up(2, "Truck records can be lost");
  if (a.when === "week") up(1, "Happened this week");
  if (a.insurer === "calls") up(1, "Adjuster is calling");
  if (a.care === "pain") up(1, "Hurt, has not seen a doctor");
  if (!why.length) why.push("No rush found, call today");
  return { level, why };
}

/** Who to call first: the most urgent, then whoever has waited longest. @param {Lead[]} leads */
export const callOrder = (leads) =>
  leads
    .filter((l) => l.stage === "new")
    .sort((a, b) => urgency(b).level - urgency(a).level || a.at - b.at);

/** @param {number} at @param {number} now */
export function waited(at, now) {
  const m = Math.max(0, Math.floor((now - at) / 60000));
  if (m < 1) return "just now";
  if (m < 60) return `${m} min`;
  if (m < 1440) return `${Math.floor(m / 60)} h ${m % 60} min`;
  const d = Math.floor(m / 1440);
  return `${d} ${d === 1 ? "day" : "days"}`;
}
/** Ten digits, however they were typed. @param {string} v */
export const phoneOk = (v) => {
  const d = v.replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "");
  return d.length === 10 ? `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}` : "";
};

/** Made-up enquiries so the desk is not empty. @param {number} now @returns {Lead[]} */
export function samples(now) {
  const m = 60e3;
  const one = (
    /** @type {string} */ id,
    /** @type {number} */ ago,
    /** @type {Partial<Lead>} */ more,
  ) =>
    /** @type {Lead} */ ({
      id,
      at: now - ago * m,
      stage: "new",
      clear: false,
      notes: [],
      sample: true,
      phone: "(210) 555-0100",
      best: "Any time",
      lang: "English",
      words: "",
      when: "month",
      care: "er",
      insurer: "none",
      what: "car",
      name: "",
      ...more,
    });
  return [
    one("s1", 4, {
      name: "Sample: Dana R.",
      what: "truck",
      when: "week",
      care: "er",
      words: "A box truck turned left in front of me on a farm road. My wrist is in a splint.",
    }),
    one("s2", 47, {
      name: "Sample: Luis M.",
      what: "car",
      when: "month",
      care: "doctor",
      insurer: "letter",
      lang: "Español",
      words: "Me mandaron un cheque y un papel para firmar.",
    }),
    one("s3", 128, {
      name: "Sample: Priya K.",
      what: "bike",
      when: "year",
      care: "doctor",
      insurer: "calls",
      best: "Evenings",
    }),
    one("s4", 205, {
      name: "Sample: Tom W.",
      what: "fall",
      when: "month",
      care: "fine",
      words: "Slipped near the freezers at a grocery store.",
    }),
    one("s5", 1500, {
      name: "Sample: Grace O.",
      what: "walk",
      stage: "called",
      clear: true,
      notes: [{ text: "Left a message with a call back time.", at: now - 1440 * m }],
    }),
    one("s6", 3100, {
      name: "Sample: Andre P.",
      what: "car",
      stage: "meeting",
      clear: true,
      notes: [{ text: "Meeting Thursday 10:00, bringing bills.", at: now - 2900 * m }],
    }),
    one("s7", 8800, {
      name: "Sample: Helen T.",
      what: "truck",
      stage: "signed",
      clear: true,
      notes: [{ text: "Letter sent to the carrier to keep its records.", at: now - 8000 * m }],
    }),
  ];
}
