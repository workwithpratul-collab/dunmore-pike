// What is said while the table is put in order, and what each thing on it can show.
/** When each group of papers moves, as a part of the whole film. */
export const STEPS = [
  {
    tab: "What happened",
    from: 0.2,
    to: 0.43,
    line: "The report says who turned, and when. The photos show how hard.",
  },
  {
    tab: "The car",
    from: 0.36,
    to: 0.475,
    line: "The repair estimate puts a number on the force.",
  },
  {
    tab: "The bills",
    from: 0.46,
    to: 0.575,
    line: "Every bill goes in, even the ones you already paid.",
  },
  {
    tab: "The offer",
    from: 0.54,
    to: 0.655,
    line: "Their letter goes in too. Do not sign it yet.",
  },
  { tab: "Lost work", from: 0.61, to: 0.78, line: "Missed shifts count. So does the wrist brace." },
  {
    tab: "What is ahead",
    from: 0.7,
    to: 0.86,
    line: "So do the visits to come, and the questions you keep asking.",
  },
  { tab: "Your case", from: 0.8, to: 1, line: "Now it is one file, and it is our job." },
];
export const PIECES = [
  {
    id: "report",
    name: "The crash report",
    says: "Who the officer blamed, where the cars stood, and who saw it. We ask for all four pages, not only the first.",
    keep: "Your case number is enough. We request the rest.",
    alt: "A police crash report with a diagram of a truck turning across a car, beside a photo of glass on the road",
  },
  {
    id: "photos",
    name: "Your photos",
    says: "Marks on the road fade in days. Your phone may hold the only picture of them.",
    keep: "Keep the originals. The file remembers the time and place.",
    alt: "Three printed photos of a wet road at dusk with cones, skid marks and broken glass",
  },
  {
    id: "bill",
    name: "The bills",
    says: "What the crash has cost so far, line by line. The first bill is rarely the last one.",
    keep: "Send every page, also from the pharmacy.",
    alt: "A hospital statement for 12,198 dollars stamped second notice, with a pharmacy receipt and a repair estimate",
  },
  {
    id: "work",
    name: "Your pay slip",
    says: "Forty hours of unpaid leave is a loss. So are the overtime and the shifts you could not take.",
    keep: "Two pay slips from before, and every one since.",
    alt: "A pay slip showing forty hours of unpaid leave, with a physical therapy card and a pen",
  },
  {
    id: "phone",
    name: "Your phone",
    says: "Missed calls, dates and messages show what those weeks were really like.",
    keep: "Do not delete anything, and please post nothing about the crash.",
    alt: "A phone with cracked glass showing missed calls, next to a note asking if you have to talk to the adjuster",
  },
];
