// The last three seconds before the crash, under a finger. Drawn from the pictures of our own rebuild.
import tallCams from "./cams.json";
import wideCams from "./cams-wide.json";

const clamp = (/** @type {number} */ x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const $ = (/** @type {string} */ s) =>
  /** @type {HTMLElement} */ (document.querySelector(`[data-${s}]`));
const root = document.documentElement;
const N = 76;

/** A film held as pictures. Loads widely spaced ones first. */
class Reel {
  /** @param {string} dir @param {number} n */
  constructor(dir, n) {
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
        if (this.pics[i]) continue;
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
/** What each moment shows, and the record that proves it. @type {[number, string, string][]} */
const FACTS = [
  [-3, "Your light is green.", "Proof: the signal’s own timing log"],
  [-2.35, "You are doing 38 in a 40.", "Proof: your car’s crash recorder"],
  [-1.65, "The truck starts to turn across you.", "Proof: its GPS, twice a second"],
  [-1.0, "You brake. The road is wet.", "Proof: skid marks, measured the next morning"],
  [-0.45, "He never does.", "Proof: the truck’s black box"],
  [-0.04, "He will say you ran the light.", "We will have all five records before he does."],
];

/** @param {string} base @param {MediaQueryList} tall */
export function crash(base, tall) {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const box = $("crash");
  const street = /** @type {HTMLCanvasElement} */ ($("street"));
  const ink = /** @type {CanvasRenderingContext2D} */ (street.getContext("2d", { alpha: false }));
  const lines = /** @type {HTMLCanvasElement} */ ($("lines"));
  const pen = /** @type {CanvasRenderingContext2D} */ (lines.getContext("2d"));
  const state = { T: 0, want: 0, touch: false, seen: false, wait: 0 };
  const glass = { film: [0, 0, 1, 1], w: 0, h: 0 };
  let turn = new Reel("", N);
  let cams = tallCams;
  let shape = 0.5;
  const pick = () => {
    turn = new Reel(`${base}crash/${tall.matches ? "tall" : "wide"}/`, N);
    cams = tall.matches ? tallCams : wideCams;
    shape = tall.matches ? 0.5 : 16 / 9;
    if (state.seen) void turn.load([12, 6, 3, 1]);
  };
  pick();
  tall.addEventListener("change", pick);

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
      // a lens is measured along the longer side of the picture
      const u = 0.5 + (d[0] * x[0] + d[1] * x[1]) * k * (shape < 1 ? 1 / shape : 1);
      const v = 0.5 - (d[0] * y[0] + d[1] * y[1] + d[2] * y[2]) * k * (shape < 1 ? 1 : shape);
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

  /** @type {ImageBitmap|HTMLImageElement|undefined} */
  let last;
  let lastKey = "";
  function show() {
    const w = box.clientWidth;
    const h = box.clientHeight;
    const d = Math.min(devicePixelRatio || 1, 2);
    glass.w = w;
    glass.h = h;
    const W = Math.max(w, h * shape);
    const H = W / shape;
    glass.film = [(W - w) / 2 / W, ((H - h) * 0.5) / H, w / W, h / H];
    if (street.width !== Math.round(w * d) || street.height !== Math.round(h * d)) {
      street.width = Math.round(w * d);
      street.height = Math.round(h * d);
      last = undefined;
    }
    const pic = turn.at(state.T);
    const key = `${w}x${h}`;
    if (!pic || (pic === last && key === lastKey)) return;
    last = pic;
    lastKey = key;
    ink.imageSmoothingQuality = "high";
    ink.drawImage(pic, ((w - W) / 2) * d, ((h - H) / 2) * d, W * d, H * d);
  }

  /** @type {{id:number,x:number,from:number}|null} */
  let hand = null;
  box.addEventListener("pointerdown", (e) => {
    if (/** @type {HTMLElement} */ (e.target).closest("a,button")) return;
    hand = { id: e.pointerId, x: e.clientX, from: state.want };
    if (e.pointerType === "mouse") box.setPointerCapture(e.pointerId);
  });
  box.addEventListener("pointermove", (e) => {
    if (!hand || hand.id !== e.pointerId || Math.abs(e.clientX - hand.x) < 6) return;
    const go = (e.clientX - hand.x) / (Math.min(glass.w, 760) * 0.86);
    state.want = clamp(hand.from + go);
    state.touch = true;
    if (Math.abs(go) > 0.06) root.classList.add("is-dragged");
  });
  for (const n of ["pointerup", "pointercancel"]) box.addEventListener(n, () => (hand = null));
  range.addEventListener("input", () => {
    state.want = Number(range.value) / 300;
    state.touch = true;
    root.classList.add("is-dragged");
  });

  let then = 0;
  let going = false;
  function loop(/** @type {number} */ t) {
    if (!going) return;
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, (t - then) / 1000 || 0.016);
    then = t;
    if (turn.pics[0]) state.wait += dt;
    // until a finger arrives, time breathes a little, so it is plain that it can move
    const breathe =
      state.touch || calm
        ? 0
        : Math.max(0, Math.sin((state.wait - 1) * 1.5)) * 0.13 * clamp(state.wait - 1);
    const goal = state.want + breathe;
    state.T += (goal - state.T) * (1 - Math.exp(-dt * 12));
    if (Math.abs(goal - state.T) < 0.0005) state.T = goal;
    range.value = String(Math.round(state.T * 300));
    root.classList.toggle("is-crashed", state.T > 0.985);
    clock();
    show();
    paint(clamp(state.wait * 1.4));
  }
  // The pictures are fetched when the street comes near, and drawn only while it is on the screen.
  new IntersectionObserver(
    ([e]) => {
      if (e.isIntersecting && !state.seen) {
        state.seen = true;
        void turn.load([12, 6, 3, 1]);
      }
    },
    { rootMargin: "120% 0px" },
  ).observe(box);
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting === going) return;
    going = e.isIntersecting;
    if (going) requestAnimationFrame(loop);
  }).observe(box);
  clock();
}
