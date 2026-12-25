#!/usr/bin/env node
// orby: a requirement in, a loading orb out.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { compose, read } from "./engine/compose.js";

const HERE = dirname(fileURLToPath(import.meta.url));
const text = (f) => readFileSync(join(HERE, f), "utf8").replace(/\r\n/g, "\n");

export const SLOTS = ["body", "matter", "motion", "pass", "measure"];
/** The parts that come with the engine, and any of your own: a file that exports { slot, name, part }. */
export async function loadParts(extra = []) {
  const parts = {};
  for (const slot of SLOTS) parts[slot] = { ...(await import(pathToFileURL(join(HERE, "parts", `${slot}.js`)).href)).default };
  for (const file of extra) {
    const { slot, name, part } = (await import(pathToFileURL(resolve(file)).href)).default;
    if (!SLOTS.includes(slot)) throw new Error(`${file}: slot is one of ${SLOTS.join(", ")}`);
    if (!/^[a-z][a-z0-9]*$/.test(name)) throw new Error(`${file}: a name is lower case letters and digits`);
    if (Object.hasOwn(parts[slot], name)) throw new Error(`${file}: there is already a ${slot} called ${name}`);
    parts[slot][name] = part;
  }
  return parts;
}

const bare = (parts) => Object.fromEntries(Object.entries(parts).map(([slot, kinds]) => [slot, Object.fromEntries(Object.entries(kinds).map(([k, p]) => [k, { ...p, glsl: p.glsl.replace(/^\s*\/\/.*$/gm, "").replace(/\n\s*/g, "\n").trim() }]))]));
/** The engine with these parts inside it, as one module. */
export const engine = (parts) => text("engine/orb-engine.js")
  .replace('"@@COMMON@@"', () => JSON.stringify(text("engine/common.glsl")))
  .replace('"@@GLUE@@"', () => JSON.stringify(text("engine/glue.glsl")))
  .replace('"@@MAIN@@"', () => JSON.stringify(text("engine/main.glsl")))
  .replace("{/*@@PARTS@@*/}", () => JSON.stringify(bare(parts), null, 1));

const six = (h) => typeof h === "string" && /^#[0-9a-f]{6}$/i.test(h);
export function checkRecipe(r, parts) {
  const bad = [];
  const part = (slot, made, where) => {
    const p = typeof made?.kind === "string" && Object.hasOwn(parts[slot], made.kind) && parts[slot][made.kind];
    if (!p) { bad.push(`${where} "${made?.kind}" does not exist; there are ${Object.keys(parts[slot]).join(", ")}`); return; }
    for (const [k, x] of Object.entries(made)) {
      if (k === "kind") continue;
      if (!Object.hasOwn(p.params, k)) bad.push(`${where} ${made.kind} has no "${k}"; it has ${Object.keys(p.params).join(", ") || "no numbers"}`);
      else if (!(x >= p.params[k][1] && x <= p.params[k][2])) bad.push(`${where} ${made.kind} ${k} ${x} is outside ${p.params[k][1]} to ${p.params[k][2]}`);
    }
  };
  part("body", r.body, "body");
  if (!Array.isArray(r.matter) || r.matter.length < 1 || r.matter.length > 2) bad.push("matter is a list of one or two"); else r.matter.forEach((m) => part("matter", m, "matter"));
  if (r.motion !== undefined && (!Array.isArray(r.motion) || r.motion.length > 3)) bad.push("motion is a list of up to three"); else (r.motion ?? []).forEach((m) => part("motion", m, "motion"));
  if (r.pass) part("pass", r.pass, "pass");
  if (r.measure) part("measure", r.measure, "measure");
  for (const [k, x] of Object.entries(r.light ?? {})) if (!["day", "lamp", "glow", "glass"].includes(k)) bad.push(`light has no "${k}"; it has day, lamp, glow, glass`); else if (!(x >= 0 && x <= 1.5)) bad.push(`light ${k} ${x} is outside 0 to 1.5`);
  for (const k of ["deep", "body", "light", "spark"]) if (!six(r.colours?.[k])) bad.push(`colours.${k} is not a colour in six digits: ${r.colours?.[k]}`);
  if (!six(r.ground)) bad.push(`ground is not a colour in six digits: ${r.ground}`);
  if (!(r.size >= 12 && r.size <= 640)) bad.push(`size ${r.size} is outside 12 to 640`);
  if (r.tempo !== undefined && !(r.tempo > 0 && r.tempo <= 3)) bad.push(`tempo ${r.tempo} is outside 0 to 3`);
  if (r.seed !== undefined && !(Number.isInteger(r.seed) && r.seed >= 0 && r.seed < 64)) bad.push(`seed ${r.seed} is not a whole number from 0 to 63`);
  if (r.after !== undefined && !(typeof r.after === "number" && r.after >= 0 && r.after <= 60000)) bad.push(`after ${r.after} is not milliseconds, 0 to 60000`);
  if (!r.says) bad.push("says is empty: a screen reader needs the job in words");
  return bad;
}

// ── a real browser, out of sight ────────────────────────────────────────────────────────────
function chrome() {
  const at = [process.env.CHROME, "C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser"].find((p) => p && existsSync(p));
  if (!at) throw new Error("no Chrome or Edge found; set CHROME to its path");
  return at;
}
// a build server has no graphics card, so Chrome draws in software there and the time a frame takes says nothing
const SOFTWARE = process.env.CI ? ["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] : [];
export function browse(html, args) {
  const dir = mkdtempSync(join(tmpdir(), "orb-"));
  try {
    writeFileSync(join(dir, "p.html"), html);
    const r = spawnSync(chrome(), ["--headless=new", ...SOFTWARE, "--no-first-run", "--hide-scrollbars", "--mute-audio", `--user-data-dir=${join(dir, "u")}`, ...args, pathToFileURL(join(dir, "p.html")).href],
      { encoding: "utf8", timeout: process.env.CI ? 400000 : 60000, maxBuffer: 1 << 28, windowsHide: true });
    if (r.error) throw r.error;
    return r.stdout;
  } finally { try { rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* Chrome may still hold its profile for a moment */ } }
}
const page = (parts, body, script, css = "") => `<!doctype html><meta charset="utf-8"><style>body{margin:0;font:12px system-ui;${css}}</style>${body}
<script type="module">${engine(parts)}\n${script}</script>`.replace(/<\/script>(?=[\s\S]*<\/script>)/g, "<\\/script>");

// a page that is only photographed waits for each shader instead of polling for it
const SYNC = "WebGL2RenderingContext.prototype.getExtension = () => null;";
const sheet = (parts, recipes, o) => page(parts, "<main></main>", `
${SYNC}
const recipes = ${JSON.stringify(recipes)}, O = ${JSON.stringify(o)}, main = document.querySelector("main");
const jobs = [];
for (const [name, r] of recipes) {
  const row = main.appendChild(document.createElement("div"));
  row.style.cssText = "display:flex;align-items:center;gap:14px;padding:8px 14px;background:" + r.ground + ";color:" + (O.ink ?? "#888");
  const cap = row.appendChild(document.createElement("span")); cap.textContent = name; cap.style.width = "70px";
  for (const s of O.shots) {
    const c = row.appendChild(document.createElement("canvas"));
    const orb = createOrb(c, r, { size: s.size ?? r.size, after: 0 });
    jobs.push(() => orb.at(s.t, { prog: 0, known: 0, fail: 0, glint: 0, level: 0, ...s.v }));
  }
}
const until = performance.now() + 20000;
(function go() { const left = jobs.filter((j) => !j()); jobs.splice(0, 1e9, ...left); if (left.length && performance.now() < until) setTimeout(go, 30); else document.title = "drawn"; })();
`, "width:fit-content;");

export function look(parts, recipes, out, o) {
  const width = o.width, height = o.height;
  browse(sheet(parts, recipes, o), [`--screenshot=${resolve(out)}`, `--window-size=${width},${height}`, `--force-device-scale-factor=${o.scale ?? 1}`, "--virtual-time-budget=25000"]);
  if (!existsSync(out)) throw new Error("Chrome drew nothing");
}

// ── what a drawing has to prove, read back from its pixels ──────────────────────────────────
function measure(parts, recipes, sizes) {
  const html = page(parts, "<pre></pre>", `
${SYNC}
const recipes = ${JSON.stringify(recipes)}, out = [];
const px = (c) => c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
const lin = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const shot = (orb, c, r, t, v) => {
  const drew = orb.at(t, { prog: 0, known: 0, fail: 0, glint: 0, level: 0, ...v });
  const d = px(c), g = lin(r.ground), o = new Float32Array(d.length / 4 * 3);
  for (let i = 0, k = 0; i < d.length; i += 4) for (let j = 0; j < 3; j++) o[k++] = d[i + j] * d[i + 3] / 255 + g[j] * (1 - d[i + 3] / 255);
  return { drew, raw: d, o };
};
const apart = (a, b, raw) => { let s = 0, n = 0; for (let i = 0; i < a.length; i++) if (raw[Math.floor(i / 3) * 4 + 3] > 8) { s += Math.abs(a[i] - b[i]); n++; } return n ? +(s / n).toFixed(1) : 0; };
for (const [name, r] of recipes) for (const size of ${JSON.stringify(sizes ?? null)} ?? [...new Set([20, r.size, 160])]) {
  const c = document.body.appendChild(document.createElement("canvas"));
  const orb = createOrb(c, r, { size, after: 0 });
  orb.at(1); orb.at(1);
  if (verdict(r) !== "ready") { out.push({ name, error: "does not compile: " + verdict(r) }); break; }
  const a = shot(orb, c, r, 2), b = shot(orb, c, r, 2.6), d = shot(orb, c, r, 3.4);
  const steps = [0, .25, .5, .75, 1].map((prog) => shot(orb, c, r, 2, { known: 1, prog }));
  const failed = shot(orb, c, r, 2, { fail: 1 });
  let ink = 0, hole = 0;
  for (const s of [a, b, d, ...steps]) for (let i = 0; i < s.raw.length; i += 4) { if (s.raw[i + 3] > 8) ink++; if (s.raw[i + 3] > 250 && s.raw[i] + s.raw[i + 1] + s.raw[i + 2] < 2) hole++; }
  const g = lin(r.ground), flatGround = a.o.map((_, i) => g[i % 3]);
  const t0 = performance.now(); let n = 0;
  while (n < ${process.env.CI ? 1 : 60}) { orb.at(2 + n * .016); n++; }
  px(c);
  const ms = +((performance.now() - t0) / n).toFixed(2);
  out.push({ name, size, blank: ink < 50, hole, spill: a.raw[3] > 0 || failed.raw[3] > 0, moves: Math.max(apart(a.o, b.o, a.raw), apart(b.o, d.o, b.raw)),
    steps: steps.slice(1).map((s, i) => apart(s.o, steps[i].o, steps[4].raw)), failed: apart(a.o, failed.o, a.raw), stands: apart(a.o, flatGround, a.raw), ms });
  orb.destroy(); c.remove();
}
document.querySelector("pre").textContent = "ORB" + btoa(JSON.stringify(out)) + "ORB";
`);
  const dom = browse(html, ["--dump-dom"]);
  const m = /<pre>ORB([\w+/=]+)ORB/.exec(dom);
  if (!m) throw new Error("the check page gave no answer");
  return JSON.parse(Buffer.from(m[1], "base64").toString("utf8"));
}

/** With no WebGL2, and with the graphics card taken away and given back, something true is still on screen. */
export function survives(parts) {
  const { recipe } = compose("reading a drawing", parts);
  const run = (before, body) => {
    const dom = browse(page(parts, "<pre></pre><canvas></canvas>", `
const R = ${JSON.stringify({ ...recipe, after: 0 })}, c = document.querySelector("canvas"); let kept;
${before}
const nap = (ms) => new Promise((r) => setTimeout(r, ms));
const print = () => { const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let ink = 0, sum = 0; for (let i = 0; i < d.length; i += 4) { if (d[i + 3] > 8) ink++; sum += d[i] * (i % 9973); } return [ink, sum]; };
const orb = createOrb(c, R); const out = [];
${body}
document.querySelector("pre").textContent = "ORB" + btoa(JSON.stringify(out)) + "ORB";
document.title = "end";`), ["--dump-dom", "--virtual-time-budget=6000"]);
    const m = /<pre>ORB([\w+/=]+)ORB/.exec(dom);
    return m ? JSON.parse(Buffer.from(m[1], "base64").toString("utf8")) : null;
  };
  const real = "const real = HTMLCanvasElement.prototype.getContext;";
  const flat = run(`${real} HTMLCanvasElement.prototype.getContext = function (k, o) { return k === "webgl2" ? null : real.call(this, k, o); };`,
    "orb.at(1); out.push(print()); orb.at(1, { known: 1, prog: .4 }); out.push(print()); orb.at(1, { fail: 1 }); out.push(print());");
  const lost = run(`${real} let lose; HTMLCanvasElement.prototype.getContext = function (k, o) { const g = real.call(this, k, o); if (k === "webgl2" && g) { lose = g.getExtension("WEBGL_lose_context"); g.getExtension = () => null; } return g; };`,
    "orb.at(1); orb.at(1); out.push(print()); lose.loseContext(); await nap(200); orb.at(1); out.push(print()); lose.restoreContext(); await nap(200); orb.at(1); orb.at(1); out.push(print());");
  const bad = [];
  if (!flat) bad.push("no WebGL2: the page threw");
  else if (flat.some(([ink]) => ink < 500) || new Set(flat.map(([, s]) => s)).size < 3) bad.push(`no WebGL2: waiting, 40% and failed must each draw, and differ (${JSON.stringify(flat)})`);
  if (!lost) bad.push("graphics card lost: the page threw");
  else if (lost.some(([ink]) => ink < 500) || Math.abs(lost[1][1] / lost[0][1] - 1) < .02 || Math.abs(lost[2][1] / lost[0][1] - 1) > .002) bad.push(`graphics card lost: the plain ball, then the same orb again (${JSON.stringify(lost)})`);
  return bad;
}

/** Every body with every matter; the movements, passing lights and measures are dealt round so each meets many. */
export function matrix(parts, o = {}) {
  const { recipe } = compose({ job: "", ground: typeof o.ground === "string" ? o.ground : undefined, colours: typeof o.colours === "string" ? o.colours.split(",") : undefined }, parts);
  const out = [], deal = (slot, i) => { const k = Object.keys(parts[slot]); return k[i % k.length]; };
  for (const body of Object.keys(parts.body)) for (const matter of Object.keys(parts.matter)) {
    const i = out.length, flow = matter === "plain" ? [] : [{ kind: "flow" }];
    // plain stuff looks the same however it is moved, so a light has to pass over it
    const pass = matter === "plain" && deal("pass", i) === "none" ? "up" : deal("pass", i);
    out.push([`${body} ${matter}`, { ...recipe, body: { kind: body }, matter: [{ kind: matter }, ...(i % 4 === 3 && matter !== "plain" ? [{ kind: deal("matter", i * 3 + 1) }] : [])],
      motion: [{ kind: deal("motion", i) }, ...flow], pass: { kind: pass }, measure: { kind: deal("measure", i) }, light: { day: 0.9, lamp: body === "shell" || body === "cloud" ? 0.7 : 0.05, glow: 0, glass: 0.7 } }]);
  }
  return out;
}

// ── files for a project ─────────────────────────────────────────────────────────────────────
export function build(parts, recipes, out, files) {
  const known = ["react", "js", "html"], odd = files.filter((f) => !known.includes(f));
  if (odd.length) throw new Error(`no file type "${odd[0]}"; there are ${known.join(", ")}`);
  for (const [name] of recipes) if (!/^[a-z][a-z0-9-]*$/.test(name)) throw new Error(`${name}: name a recipe in lower case, digits and hyphens`);
  const twice = recipes.find(([n], i) => recipes.findIndex(([m]) => m === n) !== i);
  if (twice) throw new Error(`two recipes are called ${twice[0]}`);
  // the engine file carries only the parts of its own build, so another build's page beside it would break
  for (const [type, file] of [["react", "Orb.tsx"], ["js", "orbs.js"]]) if (!files.includes(type) && (files.includes("react") || files.includes("js")) && existsSync(join(out, file)))
    throw new Error(`${join(out, file)} is from another build: build them together with --files react,js, or use another --out`);
  mkdirSync(out, { recursive: true });
  const kinds = (r) => ({ body: [r.body], matter: r.matter, motion: r.motion ?? [], pass: [r.pass ?? { kind: "none" }], measure: [r.measure ?? { kind: "rise" }] });
  const used = Object.fromEntries(SLOTS.map((slot) => [slot, Object.fromEntries(Object.entries(parts[slot]).filter(([k]) => recipes.some(([, r]) => kinds(r)[slot].some((m) => m.kind === k))))]));
  const made = [];
  const put = (f, s) => { writeFileSync(join(out, f), s); made.push(join(out, f)); };
  const list = `${JSON.stringify(Object.fromEntries(recipes), null, 2)}`;
  if (files.includes("react") || files.includes("js")) {
    put("orb-engine.js", engine(used));
    put("orb-engine.d.ts", text("engine/orb-engine.d.ts"));
  }
  if (files.includes("react")) put("Orb.tsx", text("engine/Orb.tsx").replace("{/*@@RECIPES@@*/}", () => list));
  if (files.includes("js")) put("orbs.js", `export { createOrb } from "./orb-engine.js";\nexport const ORBS = ${list};\n`);
  if (files.includes("html")) put("orbs.html", page(used, "<main></main>", `const R = ${list};
for (const k in R) { const c = document.querySelector("main").appendChild(document.createElement("canvas")); c.title = k; createOrb(c, R[k]); }`,
    `background:${recipes[0][1].ground}} main{display:flex;gap:32px;align-items:center;justify-content:center;min-height:100vh;flex-wrap:wrap`));
  return made;
}

const plain = (f) => text(f).replace(/^import .*$/gm, "").replace(/^export (?=const|function)/gm, "");
export const lab = (parts) => text("lab/lab.html").replace("/*@@CODE@@*/", () => `${plain("engine/colour.js")}\n${plain("engine/compose.js")}\n${plain_engine(parts)}`);
// the engine and the colour file both have small helpers of their own names, so the engine keeps its own scope
const plain_engine = (parts) => `const { createOrb, parts } = (() => {\n${engine(parts).replace(/^export (?=const|function)/gm, "")}\nreturn { createOrb, parts: PARTS };\n})();`.replace(/<\/script>/g, "<\\/script>");

const args = (argv) => {
  const o = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith("--")) o[argv[i].slice(2)] = argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[++i] : true;
    else o._.push(argv[i]);
  }
  return o;
};

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const [cmd, ...rest] = process.argv.slice(2);
  const o = args(rest);
  const parts = await loadParts(typeof o.part === "string" ? o.part.split(",") : []);
  const recipes = () => o._.map((f) => [basename(f, ".json"), JSON.parse(readFileSync(f, "utf8"))]);
  if (cmd === "look") {
    const all = o._.length ? recipes() : typeof o.say === "string" && o.say.includes("|") ? o.say.split("|").map((w) => [w.trim().slice(0, 40), compose(w.trim(), parts).recipe])
      : typeof o.say === "string" ? Array.from({ length: +(o.takes ?? 6) }, (_, take) => [`take ${take}`, compose({ ...read(o.say), take }, parts).recipe])
      : matrix(parts, o).slice(+(o.from ?? 0), +(o.from ?? 0) + +(o.rows ?? 11));
    const S = +(o.size ?? 160);
    const shots = o.only === "small" ? [20, 28, 40, 64].flatMap((size) => [0, 1.3].map((d) => ({ size, t: 2 + d }))).concat([20, 40, 64].map((size) => ({ size, t: 2, v: { known: 1, prog: 0.6 } })))
      : [{ t: 1 }, { t: 2.2 }, { t: 3.4 }, { t: 2, v: { known: 1, prog: 0.3 } }, { t: 2, v: { known: 1, prog: 0.7 } }, { t: 2, v: { known: 1, prog: 1, glint: 1 } }, { t: 2, v: { fail: 1 } }].map((s) => ({ size: S, ...s }));
    look(parts, all, o.out ?? "look.png", { shots, width: 130 + shots.reduce((a, s) => a + s.size + 14, 0), height: all.length * (Math.max(...shots.map((s) => s.size)) + 20), scale: +(o.scale ?? 1) });
    console.log(resolve(o.out ?? "look.png"));
  } else if (cmd === "compose") {
    const got = compose({ ...read(o._.join(" ")), take: +(o.take ?? 0), ...(typeof o.says === "string" ? { says: o.says } : {}) }, parts);
    console.error(got.why.map((w) => `  ${w.part.padEnd(8)} ${w.text}`).join("\n"));
    const json = JSON.stringify(got.recipe, null, 2);
    if (typeof o.out === "string") writeFileSync(o.out, `${json}\n`); else console.log(json);
    if (got.guessed) process.exitCode = 2;
  } else if (cmd === "parts") {
    for (const slot of SLOTS) { console.log(slot); for (const [k, p] of Object.entries(parts[slot])) console.log(`  ${k.padEnd(9)} ${p.is}${Object.entries(p.params).map(([n, [d, a, b]]) => `\n            ${n} ${d}, ${a} to ${b}`).join("")}`); }
  } else if (cmd === "check") {
    const own = o._.length > 0, all = own ? recipes() : matrix(parts, o);
    let bad = 0;
    const fail = (name, why) => { bad++; console.log(`  ${name}: ${why}`); };
    const sound = all.filter(([name, r]) => { const b = checkRecipe(r, parts); b.forEach((w) => fail(name, w)); return !b.length; });
    if (sound.length) for (const m of measure(parts, sound, own ? null : [28, 96])) {
      if (m.error) { fail(m.name, m.error); continue; }
      if (own) console.log(`  ${m.name} at ${m.size} px: moves ${m.moves}, progress ${m.steps.join(" ")}, ends ${m.failed}, stands off its ground ${m.stands}, ${m.ms} ms a frame`);
      if (m.blank) fail(m.name, "draws nothing");
      if (m.hole) fail(m.name, `${m.hole} black pixels: a value the shader cannot draw`);
      if (m.spill) fail(m.name, "paints outside the ball, into the corner of its box");
      if (m.moves < 1.2) fail(m.name, `hardly moves at ${m.size} px (${m.moves})`);
      if (Math.min(...m.steps) < 1.2) fail(m.name, `a quarter more progress hardly shows at ${m.size} px (${m.steps.join(" ")})`);
      if (m.failed < 4) fail(m.name, "failed looks like waiting");
      if (m.stands < 14) fail(m.name, `sinks into its ground at ${m.size} px (${m.stands})`);
      if (m.ms > 6 && !process.env.CI) fail(m.name, `${m.ms} ms a frame is heavy`);
    }
    if (!own) { const s = survives(parts); s.forEach((w) => fail("engine", w)); if (!s.length) console.log("  engine: draws without WebGL2, and comes back after the graphics card is lost"); }
    console.log(bad ? `${bad} to fix` : `${sound.length} sound`);
    process.exitCode = bad ? 1 : 0;
  } else if (cmd === "build") {
    const all = recipes();
    if (!all.length) throw new Error("build which recipes?");
    const bad = all.flatMap(([name, r]) => checkRecipe(r, parts).map((w) => `${name}: ${w}`));
    if (bad.length) throw new Error(bad.join("\n"));
    const out = typeof o.out === "string" ? o.out : "orbs";
    for (const f of build(parts, all, out, String(o.files ?? "react").split(","))) console.log(f);
  } else if (cmd === "lab") {
    const out = typeof o.out === "string" ? o.out : "lab.html";
    writeFileSync(out, lab(parts));
    console.log(resolve(out));
  } else {
    console.log(`orby compose "reading 40 pages of a contract, 64 px on #1d2430" [--take 1] [--says "Reading"] [--out reading.json]
orby parts                      every part an orb can be made of, with its numbers
orby look [recipe.json ...] [--say "a requirement" --takes 6] [--out look.png] [--size 160 | --only small]
orby check [recipe.json ...]    with no recipe: every body with every matter
orby build recipe.json ... [--files react,js,html] [--out orbs]
orby lab [--out lab.html]
Any of them takes --part my-part.mjs for a part of your own.`);
    process.exitCode = cmd ? 1 : 0;
  }
}
