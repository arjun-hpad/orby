// The loading orb engine: one WebGL2 context for every orb on the page, one clock, no dependency.
// Drive ideas (values that glide on springs, a clock that is integrated rather than multiplied, drawing
// small when a machine struggles) follow react-native-shader-orbs, MIT (c) 2026 msobkyy; no code or
// shader of that package is used here.

const COMMON = "@@COMMON@@";
const GLUE = "@@GLUE@@";
const MAIN = "@@MAIN@@";
const PARTS = {/*@@PARTS@@*/};

const VERT = `#version 300 es
out vec2 v; void main(){ v = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.); gl_Position = vec4(v, 0, 1); }`;

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const linear = (hex) => {
  const h = hex.slice(1);
  return [0, 2, 4].map((i) => {
    const c = parseInt(h.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
};
const luminance = (hex) => { const [r, g, b] = linear(hex); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };

// ── making: a recipe names its parts, and the shader is written from them ──────────────────
const LIGHT = { day: 0.9, lamp: 0.3, glow: 0, glass: 0.7 };

/** Every part a recipe uses, each with the prefix its own numbers carry in the shader. */
export function partsOf(r) {
  const find = (slot, made, prefix) => {
    const part = typeof made.kind === "string" && Object.hasOwn(PARTS[slot], made.kind) && PARTS[slot][made.kind];
    if (!part) throw new Error(`orb: no ${slot} called "${made.kind}"`);
    return { slot, made, prefix, part };
  };
  return [
    find("body", r.body, "b_"), ...r.matter.map((m, i) => find("matter", m, `m${i}_`)), ...(r.motion ?? []).map((m, i) => find("motion", m, `v${i}_`)),
    find("pass", r.pass ?? { kind: "none" }, "a_"), find("measure", r.measure ?? { kind: "rise" }, "g_"),
  ];
}

/** A part's numbers at this size: small orbs get fewer, heavier pieces. */
export function numbersOf({ part, made }, size) {
  const small = clamp((96 - size) / 76);
  return Object.fromEntries(Object.entries(part.params).map(([k, [def, min, max, , at20 = 1]]) => [k, clamp(made[k] ?? def, min, max) * (1 + (at20 - 1) * small)]));
}

export function source(r) {
  const all = partsOf(r), at = (slot) => all.filter((p) => p.slot === slot);
  const write = ({ part, prefix }) => part.glsl.replace(/\$fn\b/g, `${prefix}fn`).replace(/\$(\w+)/g, `${prefix}$1`);
  const own = all.flatMap(({ part, prefix }) => [...Object.keys(part.params), ...(part.clock ? ["clock"] : [])].map((k) => `uniform float ${prefix}${k};`));
  const run = at("motion").filter((m) => m.part.run).map((m) => `${m.prefix}clock`).join(" + ") || "0.";
  const body = at("body")[0], [first, second] = at("matter");
  const parts = [
    own.join("\n"),
    `const bool RADIAL = ${!!first.part.radial};\nconst float SOFT = ${Math.max(0.02, at("measure")[0].part.soft ?? 0.06).toFixed(3)}, LEAD = ${at("measure")[0].part.soft ? "0.15" : "1.0"};`,
    ...[...at("matter"), ...at("motion"), ...at("pass"), ...at("measure")].map(write),
    `Stuff matter(vec3 q, float w) {\n  vec3 p = q; float run = ${run};`,
    ...at("motion").map((m) => `  p = ${m.prefix}fn(p, u_t);`),
    `  Stuff a = ${first.prefix}fn(p, run, w);`,
    // a second matter lies in the gaps of the first
    second ? `  Stuff b = ${second.prefix}fn(p, run, w); float k = a.on;\n  a = Stuff(max(k, b.on * .8), mix(b.tone, a.tone, k), mix(b.edge * .6, a.edge, max(k, step(.2, a.edge))), max(a.spark, b.spark * (1. - k)), k > .5 ? a.id : b.id + 31.);` : "",
    "  return a;\n}",
    `float attend(vec3 q) { return min(1.6, a_fn(q, u_t) * (1. + u_level) * (1. - u_known * .75)); }`,
    `float order(vec3 q, Stuff s) { return ${body.part.measures ? "-1." : "clamp(g_fn(q, s), 0., 1.)"}; }`,
  ].join("\n");
  return `#version 300 es\n${COMMON}\n${GLUE.replace("//@@PARTS@@", () => parts)}\n${write(body)}\n${MAIN}`;
}

// ── the shared context ──────────────────────────────────────────────────────────────────────
let gl = null, board = null, lost = false, parallel = null;
const programs = new Map();

function context() {
  if (gl || board === false) return gl;
  board = document.createElement("canvas");
  gl = board.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false });
  if (!gl) { board = false; return null; }
  parallel = gl.getExtension("KHR_parallel_shader_compile");
  gl.bindVertexArray(gl.createVertexArray());
  board.addEventListener("webglcontextlost", (e) => { e.preventDefault(); lost = true; programs.clear(); wakeAll(); });
  board.addEventListener("webglcontextrestored", () => { lost = false; parallel = gl.getExtension("KHR_parallel_shader_compile"); gl.bindVertexArray(gl.createVertexArray()); wakeAll(); });
  return gl;
}

function program(text) {
  let p = programs.get(text);
  if (p) {
    if (p.state !== "building") return p;
    if (parallel && !gl.getProgramParameter(p.id, parallel.COMPLETION_STATUS_KHR)) return p;
    if (!gl.getProgramParameter(p.id, gl.LINK_STATUS)) {
      p.state = "broken";
      if (!gl.isContextLost()) {
        p.error = gl.getShaderInfoLog(p.frag) || gl.getProgramInfoLog(p.id);
        console.error(`orb: a shader did not compile\n${p.error}`);
      }
      return p;
    }
    p.at = new Map();
    for (let i = 0; i < gl.getProgramParameter(p.id, gl.ACTIVE_UNIFORMS); i++) {
      const { name } = gl.getActiveUniform(p.id, i);
      p.at.set(name, gl.getUniformLocation(p.id, name));
    }
    p.state = "ready";
    return p;
  }
  const id = gl.createProgram();
  const add = (type, text) => { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(id, s); return s; };
  add(gl.VERTEX_SHADER, VERT);
  const frag = add(gl.FRAGMENT_SHADER, text);
  gl.linkProgram(id);
  p = { id, frag, state: "building" };
  programs.set(text, p);
  // shaders nothing on the page uses any more go, oldest first, once there are many
  if (programs.size > 40) for (const [old, q] of programs) {
    if (programs.size <= 40) break;
    if (old !== text && ![...orbs].some((o) => o.uses(old))) { gl.deleteProgram(q.id); programs.delete(old); }
  }
  return p;
}

// ── one clock for every orb ─────────────────────────────────────────────────────────────────
const orbs = new Set();
let raf = 0, last = 0, slow = 0, quality = 1;
const wake = () => { if (!raf && !document.hidden) { last = 0; raf = requestAnimationFrame(tick); } };
const wakeAll = () => { for (const o of orbs) o.dirty = true; wake(); };

function tick(now) {
  raf = 0;
  const gap = last ? (now - last) / 1000 : 0;
  last = now;
  // ponytail: one quality for the whole page, and it only goes down; per-orb timing needs GPU queries
  slow = gap > 0.024 && gap < 0.2 ? slow + 1 : Math.max(0, slow - 2);
  if (slow > 45 && quality > 0.6) { quality -= 0.2; slow = 0; }
  let more = false;
  for (const o of [...orbs]) if (o.step(Math.min(gap, 0.05))) more = true;
  if (more && !document.hidden) raf = requestAnimationFrame(tick);
}

let watching = false;
function watch() {
  if (watching) return;
  watching = true;
  document.addEventListener("visibilitychange", wakeAll);
  matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", wakeAll);
}

const glide = (x, to, rate, dt) => to + (x - to) * Math.exp(-rate * dt);

/**
 * Draw a recipe on a canvas.
 *   set({ progress })          0..1 when the amount done is known, null while it is not
 *   set({ state })             "waiting" | "done" | "failed"
 *   set({ level })             0..1, a live level such as a voice
 *   set({ recipe })            another recipe on the same canvas
 * options.state is the state it is placed in: an orb placed as "done" shows, a job done before `after` never does.
 */
export function createOrb(canvas, recipe, options = {}) {
  watch();
  const pen = canvas.getContext("2d");
  if (!pen) throw new Error("orb: this canvas is already drawn on by something else");
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const want = { state: options.state ?? "waiting", progress: null, level: 0 };
  const is = { prog: 0, known: 0, level: 0, fail: 0, glint: 0, tempo: 1, t: 2, clocks: {} };
  let seen = true, dead = false, held = false, age = 0, show = 0, veil = "timed", parts, shader, params, colours, paper, size, delay;

  function take(r) {
    size = options.size ?? r.size ?? 64;
    const next = partsOf(r), moving = next.filter((p) => p.part.clock), before = [...(parts ?? [])], was = is.clocks;
    // a part that stays carries on where it was, whatever its place in the list; a new one starts as if it had always been moving
    const carry = (p, same) => { const i = before.findIndex((o) => o.part === p.part && same(o)); if (i >= 0) p.clock = was[before.splice(i, 1)[0].prefix]; };
    for (const p of moving) { p.key = JSON.stringify(p.made); p.speed = numbersOf(p, size)[p.part.clock]; carry(p, (o) => o.key === p.key); }
    for (const p of moving) if (p.clock === undefined) carry(p, () => true);
    is.clocks = Object.fromEntries(moving.map((p) => [p.prefix, p.clock ?? is.t * p.speed]));
    parts = next;
    shader = source(r);
    recipe = r;
    delay = Math.max(0, Number(options.after ?? r.after) || 0);
    params = { ...Object.fromEntries(Object.entries({ ...LIGHT, ...r.light }).map(([k, x]) => [`u_${k}`, x])) };
    params.u_seed = Math.floor(r.seed ?? 0) % 64;
    for (const p of parts) for (const [k, x] of Object.entries(numbersOf(p, size))) params[p.prefix + k] = x;
    colours = Object.fromEntries(["deep", "body", "light", "spark"].map((k) => [k, linear(r.colours[k])]));
    paper = luminance(r.ground ?? "#ffffff") > 0.35 ? 1 : 0;
    canvas.style.width = canvas.style.height = `${size}px`;
    orb.dirty = true;
  }

  // what a screen reader hears: the job, and the figure only when it is real
  function say() {
    canvas.setAttribute("role", "progressbar");
    canvas.setAttribute("aria-label", options.label ?? recipe.says ?? "Loading");
    const p = want.state === "done" ? 1 : want.progress;
    if (p == null || want.state === "failed") canvas.removeAttribute("aria-valuenow");
    else canvas.setAttribute("aria-valuenow", String(Math.floor(p * 100)));
    if (want.state === "waiting") canvas.removeAttribute("aria-valuetext");
    else canvas.setAttribute("aria-valuetext", want.state);
  }

  function advance(dt) {
    const done = want.state === "done", failed = want.state === "failed";
    const known = done || want.progress != null ? 1 : failed ? is.known : 0;
    const prog = done ? 1 : (want.progress ?? is.prog);
    const still = calm.matches;
    const go = (x, to, rate) => { const y = still ? to : glide(x, to, rate, dt); return Math.abs(y - to) < 0.0008 ? to : y; };
    is.known = go(is.known, known, 7);
    // it glides up to the figure and drops to it at once, so it never shows more than it was given
    is.prog = prog < is.prog ? prog : go(is.prog, prog, done ? 7 : 4);
    is.level = go(is.level, clamp(want.level), 12);
    is.fail = go(is.fail, failed ? 1 : 0, 9);
    is.tempo = go(is.tempo, done || failed ? 0 : 1, done ? 2.6 : 6);
    if (!done) is.glint = 0;
    else if (still) is.glint = 1;
    else if (is.prog > 0.985) is.glint = Math.min(1, is.glint + dt / 0.9);
    if (!still) {
      const step = dt * is.tempo * (recipe.tempo ?? 1) * (1 + is.level * 0.8);
      is.t += step;
      for (const p of parts) if (p.part.clock) is.clocks[p.prefix] += step * p.speed;
    }
    // judged by what is wanted, not by the clock: the first frame after a rest has no time in it yet
    return !still && (want.state === "waiting" || is.tempo > 0 || (done && is.glint < 1) || is.fail !== (failed ? 1 : 0) || is.prog !== prog);
  }

  function paint() {
    const dpr = Math.min(globalThis.devicePixelRatio || 1, 3);
    const W = Math.round(size * dpr);
    const g = context();
    const p = g && !lost ? program(shader) : null;
    if (p?.state === "building") return false; // what was there stays until there is something to put in its place
    if (canvas.width !== W || canvas.height !== W) canvas.width = canvas.height = W;
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.clearRect(0, 0, W, W);
    pen.globalAlpha = show;
    if (p?.state !== "ready") { flat(pen, W, is, recipe.colours); return true; }
    // small orbs are drawn larger and brought down, so their detail stays clean
    const w = Math.round(W * (W <= 160 ? 2 : W <= 360 ? 1.5 : 1) * quality);
    if (board.height < w || board.width < w) board.width = board.height = Math.max(w, board.width);
    g.viewport(0, board.height - w, w, w);
    g.useProgram(p.id);
    const f = (k, x) => { const at = p.at.get(k); if (at) g.uniform1f(at, x); };
    f("u_px", size); f("u_res", w); f("u_t", is.t); f("u_prog", is.prog); f("u_known", is.known);
    f("u_level", is.level); f("u_fail", is.fail); f("u_glint", is.glint); f("u_paper", paper);
    for (const k in params) f(k, params[k]);
    for (const k in is.clocks) f(`${k}clock`, is.clocks[k]);
    for (const k in colours) { const at = p.at.get(`c_${k}`); if (at) g.uniform3fv(at, colours[k]); }
    g.drawArrays(g.TRIANGLES, 0, 3);
    pen.imageSmoothingQuality = "high";
    pen.drawImage(board, 0, 0, w, w, 0, 0, W, W);
    return true;
  }

  const orb = {
    dirty: true,
    uses: (text) => text === shader,
    step(dt) {
      if (dead || !seen || held) return false;
      age += dt;
      if (veil === "timed" && age * 1000 >= delay) veil = "open";
      if (veil === "open") show = calm.matches ? 1 : Math.min(1, show + dt / 0.22);
      const moving = advance(dt);
      if (!moving && !orb.dirty) return false;
      const drawn = paint();
      orb.dirty = !drawn || (veil !== "shut" && show < 1);
      return moving || orb.dirty;
    },
    set(next) {
      if (dead) return;
      held = false;
      if (next.recipe) take(next.recipe);
      if ("size" in next && next.size !== size) { options = { ...options, size: next.size }; take(recipe); }
      if ("label" in next) options = { ...options, label: next.label };
      if ("progress" in next) {
        const p = next.progress;
        want.progress = p == null || !Number.isFinite(p) ? null : clamp(p);
        if (want.progress != null && is.known === 0) is.prog = 0;
      }
      if (next.state && next.state !== want.state) {
        // over before it was ever seen: a quick job shows nothing, but a failure always does
        if (next.state === "failed") veil = "open";
        else if (next.state === "done") { if (veil === "timed") veil = delay > 0 ? "shut" : "open"; }
        else if (veil !== "open") { veil = "timed"; age = show = 0; }
        want.state = next.state;
      }
      if ("level" in next) want.level = Number.isFinite(next.level) ? next.level : 0;
      say();
      orb.dirty = true;
      wake();
    },
    /** One exact frame, for a still or a film; it holds until the next set(). */
    at(t, values = {}) { if (dead) return false; held = true; Object.assign(is, { tempo: 1 }, values, { t });
      for (const p of parts) if (p.part.clock) is.clocks[p.prefix] = t * p.speed;
      show = 1; veil = "open"; return paint(); },
    destroy() { dead = true; orbs.delete(entry); eye?.disconnect(); },
  };
  const entry = orb;
  take(recipe);
  if (want.state !== "waiting") veil = "open";
  say();
  const eye = typeof IntersectionObserver === "function"
    ? new IntersectionObserver((seenAt) => { seen = seenAt.at(-1).isIntersecting; if (seen) { orb.dirty = true; wake(); } }) : null;
  eye?.observe(canvas);
  orbs.add(entry);
  wake();
  return { set: orb.set, at: orb.at, destroy: orb.destroy };
}

// No WebGL2: a plain lit ball that breathes, fills to the real figure and splits on failure.
function flat(pen, W, is, c) {
  const r = W * 0.44 * (1 - 0.03 * (1 + Math.sin(is.t * 2.4)) * (1 - is.known)), m = W / 2;
  const show = pen.globalAlpha;
  pen.globalAlpha = 1;
  const half = (dx, top) => {
    pen.save();
    pen.beginPath();
    pen.rect(0, top == null ? 0 : top ? 0 : m + W * 0.015, W, top == null ? W : m - W * 0.015);
    pen.clip();
    pen.translate(dx, 0);
    const g = pen.createRadialGradient(m - r * 0.4, m - r * 0.5, 0, m, m, r * 1.2);
    g.addColorStop(0, c.light); g.addColorStop(0.45, c.body); g.addColorStop(1, c.deep);
    pen.beginPath(); pen.arc(m, m, r, 0, 7); pen.fillStyle = c.deep; pen.fill(); pen.clip();
    // lit up to the figure; the rest is lit too while nothing is known, and fades as a figure arrives
    const lit = Math.round(2 * r * is.prog);
    pen.fillStyle = g;
    pen.fillRect(0, Math.round(m + r) - lit, W, lit);
    pen.globalAlpha = 1 - is.known;
    pen.fillRect(0, 0, W, Math.round(m + r) - lit);
    pen.restore();
  };
  if (is.fail > 0.01) { half(-W * 0.04 * is.fail, true); half(W * 0.04 * is.fail, false); } else half(0, null);
  // the fade in is put on the finished picture, so its layers never show through each other
  pen.globalCompositeOperation = "destination-in";
  pen.fillStyle = "#000";
  pen.globalAlpha = show;
  pen.fillRect(0, 0, W, W);
  pen.globalCompositeOperation = "source-over";
}

export const parts = PARTS;
/** For the checks: "ready", or what the compiler said. */
export const verdict = (r) => { const p = programs.get(source(r)); return p?.state === "broken" ? p.error : p?.state; };
