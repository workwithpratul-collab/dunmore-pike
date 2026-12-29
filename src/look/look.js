// First look: two screens, one unbroken shot. Behind the wheel, then out through the glass, then time itself.
import "@fontsource-variable/brygada-1918";
import "@fontsource-variable/public-sans";
import "./look.css";
import { Glass } from "./glass.js";
import cams from "./cams.json";
import have from "./frames.json";

const $ = (/** @type {string} */ s) =>
  /** @type {HTMLElement} */ (document.querySelector(`[data-${s}]`));
const clamp = (/** @type {number} */ x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const root = document.documentElement;
const stage = $("stage");
const track = $("track");

/** A film held as pictures. Loads widely spaced ones first. */
class Reel {
  /** @param {string} dir @param {number} n @param {number[]} has */
  constructor(dir, n, has) {
    this.has = new Set(has);
    this.dir = dir;
    this.n = n;
    /** @type {(ImageBitmap|HTMLImageElement|undefined)[]} */
    this.pics = new Array(n);
  }
  /** @param {number[]} steps @param {number} lanes */
  async load(steps, lanes = 6) {
    /** @type {number[]} */
    const order = [];
    for (const s of steps)
      for (let i = 0; i < this.n; i += s) if (!order.includes(i)) order.push(i);
    if (!order.includes(this.n - 1)) order.splice(1, 0, this.n - 1);
    const lane = async () => {
      for (let i = order.shift(); i !== undefined; i = order.shift()) {
        if (this.pics[i] || !this.has.has(i)) continue;
        const im = new Image();
        im.src = `${this.dir}${String(i).padStart(3, "0")}.webp`;
        try {
          await im.decode();
          this.pics[i] = im;
        } catch {
          // A missing picture is covered by its neighbour.
        }
      }
    };
    await Promise.all(Array.from({ length: lanes }, lane));
  }
  /** @param {number} p */
  at(p) {
    const want = Math.round(clamp(p) * (this.n - 1));
    for (let d = 0; d < this.n; d++) {
      const pic = this.pics[want - d] || this.pics[want + d];
      if (pic) return pic;
    }
    return undefined;
  }
}
const base = import.meta.env.BASE_URL === "./" ? "../look/" : `${import.meta.env.BASE_URL}look/`;
const drive = new Reel(`${base}d/`, 80, have.d);
const rise = new Reel(`${base}r/`, 40, have.r);
const turn = new Reel(`${base}t/`, 76, have.t);

/** What each moment shows, and the record that proves it. @type {[number, string, string][]} */
const FACTS = [
  [-3, "Your light is green.", "Proof: the signal’s own timing log"],
  [-2.35, "You are doing 38 in a 40.", "Proof: your car’s crash recorder"],
  [-1.65, "The truck starts to turn across you.", "Proof: its GPS, twice a second"],
  [-1.0, "You brake. The road is wet.", "Proof: skid marks, measured the next morning"],
  [-0.45, "He never does.", "Proof: the truck’s black box"],
  [-0.04, "He will say you ran the light.", "We will have all five records before he does."],
];

/** Without 3D the page still shows its picture and its words. */
const plain = () => {
  root.classList.add("is-open", "is-read", "is-plain");
  stage.style.background = `url(${base}d/079.webp) 50% 78% / cover`;
};
if (!document.createElement("canvas").getContext("webgl2")) {
  plain();
  throw new Error("This browser has no WebGL 2, so the still version is shown");
}
const glass = new Glass(/** @type {HTMLCanvasElement} */ ($("glass")));
const lines = /** @type {HTMLCanvasElement} */ ($("lines"));
const pen = /** @type {CanvasRenderingContext2D} */ (lines.getContext("2d"));
glass.focus = 0.78;

const state = {
  drive: 0,
  scroll: 0,
  T: 0,
  want: 0,
  read: false,
  started: 0,
  wiper: -1,
  next: 0,
  rest: 0,
  touch: false,
};

// ---------- the wiper
/** @type {{t:number, words:boolean}|null} */
let blade = null;
let bladeAt = 0;
const swing = (words = false) => {
  if (!blade) blade = { t: 0, words };
};
const words = /** @type {HTMLElement} */ (document.querySelector(".under-blade"));
function wipers(/** @type {number} */ dt) {
  if (!blade) return;
  blade.t += dt / (calm ? 0.05 : 1.75);
  const t = clamp(blade.t);
  const half = t < 0.5 ? t * 2 : 2 - t * 2;
  const a = (0.5 - 0.5 * Math.cos(half * Math.PI)) * Math.PI;
  glass.sweep(bladeAt, a);
  bladeAt = a;
  glass.wipe = a;
  glass.wipeOn = clamp(Math.min(t, 1 - t) * 40);
  if (blade.words && !state.read) {
    if (t < 0.5) words.style.setProperty("--blade", `${(a / Math.PI) * 180}deg`);
    else {
      state.read = true;
      root.classList.add("is-read");
    }
  }
  if (t >= 1) {
    blade = null;
    bladeAt = 0;
    glass.wipeOn = 0;
  }
}

// ---------- the ruler
const STEP = 58; // px for one second
const SVG = "http://www.w3.org/2000/svg";
const tape = document.createElementNS(SVG, "svg");
tape.setAttribute("width", "1");
tape.setAttribute("height", "44");
for (let i = 0; i <= 30; i++) {
  const x = String((i / 10) * STEP);
  const line = document.createElementNS(SVG, "line");
  line.setAttribute("x1", x);
  line.setAttribute("x2", x);
  line.setAttribute("y2", String(i % 10 === 0 ? 20 : i % 5 ? 7 : 12));
  tape.append(line);
  if (i % 10) continue;
  line.setAttribute("class", "big");
  const word = document.createElementNS(SVG, "text");
  word.setAttribute("x", x);
  word.setAttribute("y", "36");
  word.textContent = i === 30 ? "crash" : `${3 - i / 10} s`;
  tape.append(word);
}
$("tape").append(tape);
const range = /** @type {HTMLInputElement} */ ($("range"));
let fact = -1;
function clock() {
  const T = state.T * 3 - 3;
  $("count").textContent = Math.max(0, -T).toFixed(1);
  tape.style.transform = `translateX(${-state.T * 3 * STEP}px)`;
  let k = 0;
  FACTS.forEach(([t], i) => {
    if (T >= t - 0.001) k = i;
  });
  if (k !== fact) {
    fact = k;
    const d = document.createElement("div");
    const s = document.createElement("strong");
    const p = document.createElement("span");
    s.textContent = FACTS[k][1];
    p.textContent = FACTS[k][2];
    d.append(s, p);
    $("fact").replaceChildren(d);
  }
}

// ---------- lines painted on the road, in the same perspective as the film
const V = 17;
const B = 7.5;
const carY = (/** @type {number} */ t) =>
  -4.9 +
  (t >= 0 ? 0 : t > -1 ? -((V - B) * -t + 0.5 * B * t * t) : -(V - B + 0.5 * B) - V * (-t - 1));
const truckAt = (/** @type {number} */ t, more = 0) => {
  const s =
    t > -1.2
      ? 8.6 + 6.4 * t
      : 8.6 - 6.4 * 1.2 + (t + 1.2) * (6.4 + Math.min(2.5, (-1.2 - t) * 0.9));
  const r = 9.6;
  if (s + more <= 0) return [-1.9, 7.8 - s - more, 0, -1];
  const a = (s + more) / r;
  return [-1.9 + r - r * Math.cos(a), 7.8 - r * Math.sin(a), Math.sin(a), -Math.cos(a)];
};
/** @param {number} p */
function eye(p) {
  const i = clamp(p) * (cams.length - 1);
  const a = cams[Math.floor(i)];
  const b = cams[Math.ceil(i)];
  const c = a.map((v, k) => v + (b[k] - v) * (i % 1));
  const f = [c[3] - c[0], c[4] - c[1], c[5] - c[2]];
  const n = Math.hypot(...f);
  const z = f.map((v) => v / n);
  const rn = Math.hypot(z[1], z[0]);
  const x = [z[1] / rn, -z[0] / rn, 0];
  const y = [x[1] * z[2], -x[0] * z[2], x[0] * z[1] - x[1] * z[0]];
  const fit = glass.film || [0, 0, 1, 1];
  const w = glass.w || 1;
  const h = glass.h || 1;
  return (/** @type {number} */ px, /** @type {number} */ py, pz = 0.03) => {
    const d = [px - c[0], py - c[1], pz - c[2]];
    const depth = d[0] * z[0] + d[1] * z[1] + d[2] * z[2];
    if (depth < 0.5) return null;
    const k = c[6] / 36 / depth;
    // the film is twice as tall as it is wide
    const u = 0.5 + (d[0] * x[0] + d[1] * x[1]) * k * 2;
    const v = 0.5 - (d[0] * y[0] + d[1] * y[1] + d[2] * y[2]) * k;
    return [((u - fit[0]) / fit[2]) * w, ((v - fit[1]) / fit[3]) * h];
  };
}
/** @param {number} show */
function paint(show) {
  const w = glass.w || 0;
  const h = glass.h || 0;
  const d = Math.min(devicePixelRatio || 1, 2);
  if (lines.width !== Math.round(w * d) || lines.height !== Math.round(h * d)) {
    lines.width = Math.round(w * d);
    lines.height = Math.round(h * d);
  }
  lines.style.opacity = String(show);
  if (show < 0.01) return;
  pen.setTransform(d, 0, 0, d, 0, 0);
  pen.clearRect(0, 0, w, h);
  const T = state.T * 3 - 3;
  const at = eye(state.T);
  /** @param {(t:number)=>number[]} f @param {number} t0 @param {number} t1 @param {number} half @param {string} fill */
  const band = (f, t0, t1, half, fill) => {
    /** @type {number[][]} */ const L = [];
    /** @type {number[][]} */ const R = [];
    for (let i = 0; i <= 40; i++) {
      const [x, y, dx, dy] = f(t0 + ((t1 - t0) * i) / 40);
      const a = at(x - dy * half, y + dx * half);
      const b = at(x + dy * half, y - dx * half);
      if (a && b) {
        L.push(a);
        R.unshift(b);
      }
    }
    if (L.length < 2) return;
    pen.beginPath();
    [...L, ...R].forEach(([x, y], i) => (i ? pen.lineTo(x, y) : pen.moveTo(x, y)));
    pen.closePath();
    pen.fillStyle = fill;
    pen.fill();
  };
  const car = (/** @type {number} */ t) => [1.8, carY(t), 0, 1];
  // what is still to come, faint, ahead of each of them
  pen.globalCompositeOperation = "screen";
  const front = (/** @type {number} */ t) => {
    const c = car(t);
    return [c[0], c[1] + 2.6, 0, 1];
  };
  const ahead = Math.min(0, T + 3);
  if (T < -0.05) band(front, T, ahead, 0.22, "rgba(150,205,255,.62)");
  const nose = (/** @type {number} */ t) => truckAt(t, 5.4);
  if (T < -0.05) band(nose, T, Math.min(0, T + 3), 0.22, "rgba(255,176,60,.78)");
  pen.globalCompositeOperation = "source-over";
}

// ---------- fingers
/** @type {{id:number,x:number,y:number,sx:number,sy:number,start:number,axis:string}|null} */
let hand = null;
const two = () => root.classList.contains("is-two");
stage.addEventListener("pointerdown", (e) => {
  if (/** @type {HTMLElement} */ (e.target).closest("a,button")) return;
  const b = stage.getBoundingClientRect();
  hand = {
    id: e.pointerId,
    x: e.clientX - b.left,
    y: e.clientY - b.top,
    sx: e.clientX,
    sy: e.clientY,
    start: state.want,
    axis: "",
  };
  if (e.pointerType === "mouse") stage.setPointerCapture(e.pointerId);
  if (!two() && state.read) glass.stroke(hand.x, hand.y, hand.x, hand.y, 19);
});
stage.addEventListener("pointermove", (e) => {
  if (!hand || e.pointerId !== hand.id) return;
  const b = stage.getBoundingClientRect();
  const x = e.clientX - b.left;
  const y = e.clientY - b.top;
  if (two()) {
    const go = (e.clientX - hand.sx) / ((glass.w || 390) * 0.86);
    if (Math.abs(e.clientX - hand.sx) > 6) {
      state.want = clamp(hand.start + go);
      state.touch = true;
      if (Math.abs(go) > 0.06) root.classList.add("is-dragged");
    }
  } else if (state.read) {
    state.rest = 0;
    glass.stroke(hand.x, hand.y, x, y, 23);
    const far = Math.hypot(x - hand.x, y - hand.y);
    if (Math.random() < far * 0.035) glass.bead(x + (Math.random() - 0.5) * 34, y + 21);
    if (Math.abs(e.clientX - hand.sx) > 60) root.classList.add("is-wiped");
  }
  hand.x = x;
  hand.y = y;
});
for (const n of ["pointerup", "pointercancel"]) stage.addEventListener(n, () => (hand = null));
range.addEventListener("input", () => {
  state.want = Number(range.value) / 300;
  state.touch = true;
  root.classList.add("is-dragged");
});
$("again").addEventListener("click", () =>
  scrollTo({ top: 0, behavior: calm ? "auto" : "smooth" }),
);

// ---------- the shot
let way = 0;
let then = 0;
let nudge = 0;
function loop(/** @type {number} */ now) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, (now - then) / 1000 || 0.016);
  then = now;
  if (document.hidden) return;
  if (!state.started) {
    if (!drive.pics[0]) return;
    state.started = now;
  }
  const t = (now - state.started) / 1000;
  const room = track.offsetHeight - stage.offsetHeight;
  const y = -track.getBoundingClientRect().top;
  if (y > room + 40) return; // the scene has left the screen
  const full = stage.offsetHeight;
  // the way out of the car follows the thumb with a little weight
  const goal = clamp(y / (full * 1.55));
  way += (goal - way) * (1 - Math.exp(-dt * 11));
  if (Math.abs(goal - way) < 0.0004) way = goal;
  const out = way;
  glass.open = clamp(t / 0.9);
  if (t > 0.5) root.classList.add("is-open");
  state.drive = calm ? 1 : clamp(t / 4.6);

  if (out <= 0.004) {
    const late = state.drive;
    if (!blade) {
      if (state.next === 0 && t > 1.15) (swing(), (state.next = 1));
      else if (state.next === 1 && t > 3.4) (swing(true), (state.next = 2), (state.rest = 0));
      // Later the wiper only comes when nobody has touched the glass for a while.
      else if (state.next === 2) {
        state.rest = hand ? 0 : state.rest + dt;
        if (state.rest > 15) (swing(), (state.rest = 0));
      }
    }
    const pic = drive.at(late);
    if (pic) glass.show(pic);
    glass.glass = 1;
  } else {
    if (!state.read) {
      state.read = true;
      state.next = 2;
      root.classList.add("is-read");
    }
    const pic = out < 1 || !turn.pics[0] ? rise.at(out) : turn.at(state.T);
    if (pic) glass.show(pic);
    glass.glass = 1 - clamp((out - 0.02) / 0.2);
  }
  wipers(dt);
  if (glass.glass > 0.01) glass.tick(dt);

  const one = $("one");
  const gone = clamp(out / 0.16);
  one.style.opacity = String(1 - gone);
  one.style.transform = `translateY(${-gone * 46}px)`;
  one.inert = gone > 0.5;

  const here = out >= 0.985;
  root.classList.toggle("is-two", here);
  $("two").inert = !here;
  if (here) {
    nudge += dt;
    // until a finger arrives, time breathes a little, so it is plain that it can move
    const breathe =
      state.touch || calm
        ? 0
        : Math.max(0, Math.sin((nudge - 1.2) * 1.5)) * 0.1 * clamp(nudge - 1.2);
    state.T += (state.want + breathe - state.T) * (1 - Math.exp(-dt * 12));
    if (Math.abs(state.want + breathe - state.T) < 0.0005) state.T = state.want + breathe;
    range.value = String(Math.round(state.T * 300));
    clock();
    root.classList.toggle("is-crashed", state.T > 0.985);
  } else if (out < 0.9) {
    nudge = 0;
    state.T = state.want = 0;
  }
  // Out in the open the film sits lower, so the truck stays below the words.
  glass.focus = 0.78 - 0.28 * clamp((out - 0.1) / 0.6);
  glass.draw();
  paint(here ? clamp(nudge * 1.6) : 0);
  const [px, py] = glass.pivot;
  one.style.setProperty("--px", `${px}px`);
  one.style.setProperty("--py", `${py}px`);
}
requestAnimationFrame(loop);

// What is seen first is fetched first.
(async () => {
  await drive.load([16, 8, 4]);
  await rise.load([8, 4]);
  await drive.load([2, 1]);
  await rise.load([2, 1]);
  await turn.load([12, 6, 3, 1]);
})();
if (import.meta.env.DEV) Object.assign(window, { look: { state, glass, swing } });
