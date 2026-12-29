// The windscreen. Real drops that gather, merge and run, a fog a finger can wipe away, and a wiper.
// The picture behind it is a film. The glass bends that film, it does not cover it.

const VERT = `#version 300 es
in vec2 p; out vec2 uv; void main(){ uv = vec2(p.x*.5+.5, .5-p.y*.5); gl_Position = vec4(p,0.,1.); }`;
const FRAG = `#version 300 es
precision highp float;
in vec2 uv; out vec4 o;
uniform sampler2D film, water, fogs;
uniform vec4 fit;      // where the film sits on the screen: offset and scale
uniform vec2 size;     // screen, in css pixels
uniform float glass, line, mist, wipe, wipeOn, dim, open;
uniform vec2 pivot;
vec3 look(vec2 q, float l){ return textureLod(film, clamp(q, .002, .998), l).rgb; }
vec3 soft(vec2 q, float r){
  vec3 c = look(q, r*2.6)*2.; float s = 2.;
  for (int i=0;i<10;i++){ float a = float(i)*2.4; float d = sqrt((float(i)+.5)/10.)*r*.030; c += look(q+vec2(cos(a), sin(a)*.5)*d, r*2.6); s += 1.; }
  return c/s;
}
void main(){
  vec2 q = fit.xy + uv*fit.zw;
  float on = glass*(1.-smoothstep(line-.012, line+.012, q.y));
  vec3 clear = look(q, 0.);
  vec3 c = clear;
  if (on > .002) {
    float f = texture(fogs, uv).a*mist;
    vec3 b = soft(q, .35+f);
    vec3 fogged = b*(1.-.30*f) + vec3(.050,.060,.074)*f*(.55+1.6*dot(b, vec3(.33)));
    c = mix(clear, fogged, smoothstep(.02,.5,f));
    vec4 w = texture(water, uv);
    float a = smoothstep(.42,.62,w.a);
    if (a > .003) {
      vec2 n = (w.rg-.5)*2.;
      float thick = w.b;
      // a drop is a small lens: it shows the whole street, upside down
      vec2 r = q + n*vec2(-.26,-.17)*(.45+.55*thick);
      vec3 d = look(r, 1.6+thick)*1.28;
      float rim = smoothstep(.55,1.,length(n));
      d *= 1.-.72*rim*smoothstep(-.5,.8,-n.y+.2);
      d += vec3(.72,.80,.92)*pow(max(0., dot(normalize(vec3(n,.75)), normalize(vec3(-.35,-.72,.5)))), 26.)*.34;
      c = mix(c, d, a*.96);
    }
    // the wiper blade, out of focus because the eye is on the road
    if (wipeOn > .01) {
      vec2 k = uv*size-pivot; vec2 dir = vec2(-cos(wipe), -sin(wipe));
      float along = dot(k, dir), off = abs(dot(k, vec2(-dir.y, dir.x)));
      float len = size.y*1.2;
      float blade = (1.-smoothstep(2.5,7.5,off))*step(0.,along)*step(along,len);
      float arm = (1.-smoothstep(1.5,5.,abs(dot(k, vec2(-dir.y,dir.x))-9.)))*step(0.,along)*step(along,len*.55);
      c *= 1.-max(blade,arm*.8)*.93*wipeOn;
    }
    c = mix(clear, c, on);
  }
  vec2 v = uv-.5; c *= 1.-dot(v,v)*.35;
  o = vec4(c*dim*open, 1.);
}`;

/** One drop, drawn once: which way each point of it leans, and how thick it is. @param {number} n */
function lens(n) {
  const c = document.createElement("canvas");
  c.width = c.height = n;
  const x = /** @type {CanvasRenderingContext2D} */ (c.getContext("2d"));
  const im = x.createImageData(n, n);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const u = ((i + 0.5) / n) * 2 - 1;
      const v = ((j + 0.5) / n) * 2 - 1;
      const r = Math.hypot(u, v);
      const k = (j * n + i) * 4;
      const lean = Math.pow(Math.min(1, r / 0.8), 1.5) / (r || 1);
      im.data[k] = 127.5 + 127.5 * Math.max(-1, Math.min(1, u * lean));
      im.data[k + 1] = 127.5 + 127.5 * Math.max(-1, Math.min(1, v * lean));
      im.data[k + 2] = 255 * Math.sqrt(Math.max(0, 1 - r * r));
      im.data[k + 3] = 255 * Math.max(0, Math.min(1, (1 - r) * 2.6));
    }
  x.putImageData(im, 0, 0);
  return c;
}
const rand = (/** @type {number} */ a, /** @type {number} */ b) => a + Math.random() * (b - a);
const ctx = (/** @type {HTMLCanvasElement} */ c) =>
  /** @type {CanvasRenderingContext2D} */ (c.getContext("2d"));

export class Glass {
  /** @param {HTMLCanvasElement} canvas */
  constructor(canvas) {
    this.canvas = canvas;
    /** @type {number|undefined} */
    this.w = undefined;
    /** @type {number|undefined} */
    this.h = undefined;
    /** @type {unknown} */
    this.shown = undefined;
    const gl = canvas.getContext("webgl2", {
      alpha: false,
      antialias: false,
      powerPreference: "high-performance",
    });
    if (!gl) throw new Error("no webgl2");
    this.gl = gl;
    this.glass = 1; // 1 behind the windscreen, 0 out in the open
    this.mist = 1;
    this.line = 0.607; // where the windscreen ends, in the film
    this.wipe = 0; // 0 left, PI right
    this.wipeOn = 0;
    this.dim = 1;
    this.open = 0;
    this.focus = 0.5;
    this.ratio = 0.5;
    this.rain = 1;
    /** @type {{x:number,y:number,r:number,v:number,g:number,seed:number,last:number}[]} */
    this.run = [];
    this.sprite = lens(64);
    this.water = document.createElement("canvas");
    this.still = document.createElement("canvas");
    this.fog = document.createElement("canvas");
    this.build();
    canvas.addEventListener("webglcontextlost", (e) => e.preventDefault());
    canvas.addEventListener("webglcontextrestored", () => this.build());
    new ResizeObserver(() => this.size()).observe(canvas);
    this.size();
  }
  build() {
    const gl = this.gl;
    const make = (/** @type {number} */ t, /** @type {string} */ s) => {
      const h = /** @type {WebGLShader} */ (gl.createShader(t));
      gl.shaderSource(h, s);
      gl.compileShader(h);
      if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost())
        throw new Error(String(gl.getShaderInfoLog(h)));
      return h;
    };
    const p = gl.createProgram();
    gl.attachShader(p, make(gl.VERTEX_SHADER, VERT));
    gl.attachShader(p, make(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(p);
    gl.useProgram(p);
    /** @type {Record<string, WebGLUniformLocation|null>} */
    this.u = {};
    for (const n of "film water fogs fit size glass line mist wipe wipeOn dim open pivot".split(
      " ",
    ))
      this.u[n] = gl.getUniformLocation(p, n);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(p, "p");
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    this.tex = [0, 1, 2].map((i) => {
      const t = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(
        gl.TEXTURE_2D,
        gl.TEXTURE_MIN_FILTER,
        i ? gl.LINEAR : gl.LINEAR_MIPMAP_LINEAR,
      );
      return t;
    });
    gl.uniform1i(this.u.film, 0);
    gl.uniform1i(this.u.water, 1);
    gl.uniform1i(this.u.fogs, 2);
    this.shown = undefined;
  }
  size() {
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    if (!w || !h || (this.w === w && this.h === h)) return;
    const first = this.w !== w;
    this.w = w;
    this.h = h;
    const d = Math.min(devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(w * d);
    this.canvas.height = Math.round(h * d);
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    // An address bar sliding away must not throw the rain off the glass.
    if (!first && this.k) return;
    this.k = Math.min(1.25, 620 / w);
    for (const c of [this.water, this.still]) {
      c.width = Math.round(w * this.k);
      c.height = Math.round(h * this.k);
    }
    this.fog.width = Math.round(w / 3);
    this.fog.height = Math.round(h / 3);
    const f = ctx(this.fog);
    f.fillStyle = "#fff";
    f.fillRect(0, 0, this.fog.width, this.fog.height);
    this.run = [];
    for (let i = 0; i < 1500; i++) this.dot();
    for (let i = 0; i < 26; i++) this.drop(rand(0, h * 0.7));
  }
  /** Where the windscreen ends on this screen. */
  get edge() {
    return this.film
      ? ((this.line - this.film[1]) / this.film[3]) * /** @type {number} */ (this.h)
      : 400;
  }
  /** @param {CanvasRenderingContext2D} c @param {number} x @param {number} y @param {number} rx @param {number} ry */
  stamp(c, x, y, rx, ry) {
    const k = /** @type {number} */ (this.k);
    c.drawImage(this.sprite, (x - rx) * k, (y - ry) * k, rx * 2 * k, ry * 2 * k);
  }
  /** A speck of drizzle. It stays where it lands. */
  dot() {
    const r = 0.9 + Math.pow(Math.random(), 5) * 4.2;
    this.stamp(
      ctx(this.still),
      rand(0, this.w || 1),
      rand(0, this.h || 1),
      r,
      r * rand(0.95, 1.25),
    );
  }
  /** A drop with enough weight to run. */
  drop(y = rand(-20, (this.h || 1) * 0.5)) {
    this.run.push({
      x: rand(0, this.w || 1),
      y,
      r: rand(4.2, 8.6),
      v: 0,
      g: rand(0.1, 1.6),
      seed: rand(0, 9),
      last: y,
    });
  }
  /** A clean stroke across water and fog. @param {number} x0 @param {number} y0 @param {number} x1 @param {number} y1 @param {number} r */
  stroke(x0, y0, x1, y1, r) {
    const k = /** @type {number} */ (this.k);
    for (const [c, s, m] of /** @type {[HTMLCanvasElement, number, number][]} */ ([
      [this.still, k, 1],
      [this.fog, 1 / 3, 1.12],
    ])) {
      const g = ctx(c);
      g.save();
      g.globalCompositeOperation = "destination-out";
      g.lineCap = "round";
      for (const [grow, a] of [
        [1, 0.5],
        [0.82, 0.8],
        [0.62, 1],
      ]) {
        g.strokeStyle = `rgba(0,0,0,${a})`;
        g.lineWidth = r * 2 * s * m * grow;
        g.beginPath();
        g.moveTo(x0 * s, y0 * s);
        g.lineTo(x1 * s + 0.01, y1 * s);
        g.stroke();
      }
      g.restore();
    }
    const len = Math.hypot(x1 - x0, y1 - y0) || 1;
    this.run = this.run.filter((d) => {
      const t = Math.max(
        0,
        Math.min(1, ((d.x - x0) * (x1 - x0) + (d.y - y0) * (y1 - y0)) / len / len),
      );
      return Math.hypot(d.x - x0 - (x1 - x0) * t, d.y - y0 - (y1 - y0) * t) > r + d.r * 0.3;
    });
  }
  /** A finger pushes water to the edge of its stroke. @param {number} x @param {number} y */
  bead(x, y) {
    this.run.push({ x, y, r: rand(3, 6.5), v: 0, g: rand(0, 0.9), seed: rand(0, 9), last: y });
  }
  /** The blade takes everything between two angles. @param {number} a @param {number} b */
  sweep(a, b) {
    const [px, py] = this.pivot;
    const L = (this.h || 1) * 1.2;
    const [lo, hi] = a < b ? [a, b] : [b, a];
    for (const [c, s] of /** @type {[HTMLCanvasElement, number][]} */ ([
      [this.still, this.k],
      [this.fog, 1 / 3],
    ])) {
      const g = ctx(c);
      g.save();
      g.globalCompositeOperation = "destination-out";
      g.fillStyle = "#000";
      g.beginPath();
      g.moveTo(px * s, py * s);
      g.arc(px * s, py * s, L * s, Math.PI + lo - 0.012, Math.PI + hi + 0.012);
      g.closePath();
      g.fill();
      g.restore();
    }
    this.run = this.run.filter((d) => {
      const t = Math.atan2(d.y - py, d.x - px) + Math.PI;
      return !(t >= lo - 0.02 && t <= hi + 0.02);
    });
  }
  get pivot() {
    return /** @type {[number, number]} */ ([(this.w || 1) * 0.5, this.edge + 14]);
  }
  /** @param {number} dt seconds */
  tick(dt) {
    if (this.glass < 0.01) return;
    const h = this.h || 1;
    const s = ctx(this.still);
    const k = /** @type {number} */ (this.k);
    const falls = this.rain * dt;
    for (let i = falls * 95; i > Math.random(); i--) this.dot();
    if (Math.random() < falls * 7 && this.run.length < 70) this.drop();
    // fog creeps back
    this.back = (this.back || 0) + dt;
    if (this.back > 0.12) {
      const f = ctx(this.fog);
      f.fillStyle = `rgba(255,255,255,${this.rain ? 0.018 : 0.006})`;
      f.fillRect(0, 0, this.fog.width, this.fog.height);
      this.back = 0;
    }
    s.save();
    s.globalCompositeOperation = "destination-out";
    const f = ctx(this.fog);
    f.save();
    f.globalCompositeOperation = "destination-out";
    f.lineCap = "round";
    for (const d of this.run) {
      d.g += dt * rand(0, 0.45);
      const pull = d.g + d.r * 0.16 > 1.7 ? 1 : 0;
      d.v += (pull * (60 + d.r * 26) - d.v) * Math.min(1, dt * (pull ? 1.6 : 7));
      if (pull && Math.random() < dt * 0.9) d.g = rand(0, 0.5); // it catches, as drops do
      if (d.v > 2) {
        const y0 = d.y;
        d.y += d.v * dt;
        d.x += Math.sin(d.y * 0.045 + d.seed) * d.v * dt * 0.16;
        s.lineCap = "round";
        s.lineWidth = d.r * 1.7 * k;
        s.beginPath();
        s.moveTo(d.x * k, y0 * k);
        s.lineTo(d.x * k, d.y * k);
        s.stroke();
        f.globalAlpha = 0.6;
        f.lineWidth = (d.r * 1.8) / 3;
        f.beginPath();
        f.moveTo(d.x / 3, y0 / 3);
        f.lineTo(d.x / 3, d.y / 3);
        f.stroke();
        d.r -= d.v * dt * 0.0045;
      }
    }
    f.restore();
    s.restore();
    // beads left behind, and drops that meet become one
    for (const d of this.run) {
      if (d.v > 14 && d.y - d.last > rand(9, 34)) {
        const r = rand(0.9, 2.5);
        this.stamp(s, d.x + rand(-1, 1), d.y - d.r * 2, r, r * 1.3);
        d.last = d.y;
      }
      for (const e of this.run)
        if (
          e !== d &&
          e.r > 0 &&
          d.r >= e.r &&
          Math.hypot(d.x - e.x, d.y - e.y) < (d.r + e.r) * 0.8
        ) {
          d.r = Math.min(10.5, Math.cbrt(d.r ** 3 + e.r ** 3));
          d.g += 0.5;
          e.r = 0;
        }
    }
    const end = Math.min(h + 20, this.edge + 30);
    this.run = this.run.filter((d) => d.r > 1.6 && d.y < end);
    const w = ctx(this.water);
    w.clearRect(0, 0, this.water.width, this.water.height);
    w.drawImage(this.still, 0, 0);
    for (const d of this.run) {
      const t = Math.min(1.1, d.v / 170);
      this.stamp(w, d.x, d.y - d.r * t * 0.5, d.r * (1.06 - t * 0.12), d.r * (1.12 + t));
    }
  }
  /** @param {TexImageSource & {width:number,height:number}} pic */
  show(pic) {
    if (this.shown === pic) return;
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, pic);
    gl.generateMipmap(gl.TEXTURE_2D);
    this.shown = pic;
    this.ratio = pic.width / pic.height;
  }
  draw() {
    if (!this.shown || !this.w || !this.h || this.gl.isContextLost()) return;
    const { gl, u, w, h } = this;
    if (!u) return;
    // the film always fills the screen
    const r = w / h;
    const sx = r > this.ratio ? 1 : r / this.ratio;
    const sy = r > this.ratio ? this.ratio / r : 1;
    this.film = [(1 - sx) / 2, (1 - sy) * this.focus, sx, sy];
    if (this.glass > 0.01) {
      gl.activeTexture(gl.TEXTURE1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.water);
      gl.activeTexture(gl.TEXTURE2);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.fog);
    }
    gl.uniform4fv(u.fit, this.film);
    gl.uniform2f(u.size, w, h);
    const [px, py] = this.pivot;
    gl.uniform2f(u.pivot, px, py);
    for (const n of /** @type {const} */ ([
      "glass",
      "line",
      "mist",
      "wipe",
      "wipeOn",
      "dim",
      "open",
    ]))
      gl.uniform1f(u[n], this[n]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
