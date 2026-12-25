// What a requirement turns into, and that the engine refuses what it cannot draw. No browser: that is `orb check`.
import assert from "node:assert/strict";
import { compose, read } from "./engine/compose.js";
import { arrange, fromBrand, hexOf, oklch } from "./engine/colour.js";
import { build, checkRecipe, engine, lab, loadParts, matrix } from "./orby.mjs";

const parts = await loadParts();
const made = (s, take) => compose({ ...read(s), take }, parts).recipe;
const looks = (s) => { const r = made(s); return [r.body.kind, ...r.matter.map((m) => m.kind)].join(" "); };

// the job decides the body, the thing decides the matter
for (const [said, want] of [
  ["Reading a drawing, page by page", "cut contours"], ["reads the contract", "cut layers"], ["analysing the data", "cut grains"],
  ["Searching the archive", "solid grains"], ["photos are being uploaded", "solid blocks"], ["the mail is being sent", "solid strands"],
  ["Building a 3D model", "vessel lattice"], ["a brochure being made", "vessel layers"], ["rendering the picture", "shell blocks"],
  ["thinking", "cloud folds"], ["listening to a voice note", "solid ripples"], ["fetching today's prices", "solid grains"],
  ["syncing with the CRM", "shell orbits"], ["a loading orb while searching the archive", "solid grains"], ["copies the files", "solid layers"],
  ["Save the constructor", "vessel grains"], ["Readying the microphone to record", "solid ripples"],
]) assert.equal(looks(said), want, said);

// one job on different things, and one thing in different jobs, are different orbs
assert.equal(new Set(["drawing", "contract", "photo", "voice note", "list of people"].map((x) => looks(`reading the ${x}`))).size, 5);
assert.equal(new Set(["reading", "searching", "building", "rendering", "saving"].map((x) => looks(`${x} the drawing`).split(" ")[0])).size, 4);
assert.deepEqual(made("uploading photos"), made("uploading photos"), "the same words make the same orb");
assert.notDeepEqual(made("uploading photos"), made("uploading 3 pictures"));
assert.ok(new Set([0, 1, 2, 3, 4, 5].map((t) => JSON.stringify(made("reading a drawing", t)))).size === 6, "every take is another orb");
assert.ok([0, 1, 2, 3, 4, 5].every((t) => made("reading a drawing", t).matter[0].kind === "contours"), "but never of the wrong stuff");
assert.equal(made("reading 30 pages").matter[0].count, 30, "thirty pages are thirty courses");
assert.equal(made("reading 1,000 pages").matter[0].count, 40);
assert.notEqual(made("read 10 seconds per page").matter[0].count, 10);
{ const m = made("read 18 pages and 6 emails").matter; assert.deepEqual(m.map((x) => [x.kind, x.count]), [["strands", 6], ["layers", 18]]); }
{ const r = made("reading 40 pages on a dark screen"); assert.deepEqual([r.matter.length, r.matter[0].kind, r.matter[0].count, r.ground], [1, "layers", 40, "#17141a"]); }
assert.equal(read("reading a PDF, progress: unknown").measured, false);
assert.equal(read("reading 1,000 pages in 1,000ms").wait, 1);
assert.notEqual(made("review 12 pages plus emails").matter.find((x) => x.kind === "strands").count, 12);
assert.equal(looks("loading an architectural drawing"), "solid contours");
assert.equal(looks("drawing a house"), "shell lattice");
assert.equal(looks("loading photos, light background: #fff"), "solid blocks");
assert.equal(looks("an orb that uploads 60 photos"), "solid blocks");
assert.equal(looks("full screen, reading 12 pages"), "cut layers");
assert.equal(looks("on a #fff page, upload 60 photos"), "solid blocks");
{ const m = made("review 12 pages and emails").matter; assert.equal(m.find((x) => x.kind === "layers").count, 12); assert.notEqual(m.find((x) => x.kind === "strands").count, 12); }
{ const m = made("review a contract with 12 pages and 6 emails").matter; assert.deepEqual(m.map((x) => [x.kind, x.count]), [["strands", 6], ["layers", 12]]); }
assert.equal(read("uploading 1,000 photos, 1,000 ms").wait, 1);
assert.equal(looks("loading photos on a light background"), "solid blocks");
assert.equal(looks("loading a drawing"), "solid contours");
assert.equal(read("reading a PDF, unknown progress").measured, false);
assert.equal(read("uploading photos without a percentage").measured, false);
assert.equal(made("reading 4000 pages").matter[0].count, parts.matter.layers.params.count[2]);
for (const s of ["", "zxcv", "reading 0 pages", "rendering a house with 40 people, bright, bold", "saving the model of the archive, fine, matte"]) for (let t = 0; t < 12; t++) assert.deepEqual(checkRecipe({ ...made(s, t) }, parts), [], `${s} take ${t}`);

assert.equal(compose("zxcv", parts).guessed, true, "an unknown job is a guess and says so");
assert.equal(compose("ready soon, already bright", parts).guessed, true, "'ready' is not reading");

const a = read("Reading 40 pages one by one, 20 px beside the text on #1D2430, about 2 minutes, brand #d9643a");
assert.deepEqual([a.size, a.ground, a.colours, a.wait, a.measured], [20, "#1d2430", ["#d9643a"], 120, true]);
assert.equal(read("64 px").wait, null, "a size is not a wait");
assert.equal(read("unknown how much").measured, false);
{ const n = read("Upload is 40% complete. I don't know how long it will take."); assert.deepEqual([n.measured, n.wait], [true, null]); }
assert.equal(read("build in a minute").wait, 60);
assert.equal(read("half an hour").wait, 1800);
assert.equal(read("wait 2 minutes 30 seconds").wait, 150);
assert.deepEqual(["200 ms", "3 mins", "2 milliseconds", "1 min"].map((s) => +read(s).wait.toFixed(3)), [0.2, 180, 0.002, 60]);
assert.equal(read("one hour").wait, 3600);
{ const n = read("Background: dark #112233, orb #abcdef"); assert.deepEqual([n.ground, n.colours], ["#112233", ["#abcdef"]]); }
assert.equal(read("a dark orb on a light background").ground, "#ffffff");
assert.equal(read("a light orb, dark panel").ground, "#17141a");
assert.equal(read("progress is unknown").measured, false);
assert.equal(read("We don't know how much time remains. Progress is 30%.").measured, true);
assert.deepEqual(read("use #112233 and #ffffff on #ffffff").colours, ["#112233", "#ffffff"]);
assert.deepEqual([read("searching, #17141a, #d9643a").ground, read("searching, #17141a, #d9643a").colours], ["#17141a", ["#d9643a"]]);
assert.equal(read("dark").ground, "#17141a");
assert.equal(read("scan without progress").measured, false);
assert.equal(read("record in .5s").wait, 0.5);
assert.equal(read("checking at 32.5px").size, 32.5);
assert.deepEqual([read("save on white using #123456").ground, read("save on white using #123456").colours], ["#ffffff", ["#123456"]]);
assert.equal(read("ground: #ffffff").ground, "#ffffff");
assert.equal(read("hourglass while scanning").wait, null);
assert.equal(read("a wall 40 m long").wait, 180, "metres are not minutes; 'long' is a long wait");

const quick = compose("fetching, 1 s", parts).recipe, long = compose("building, 20 minutes", parts).recipe;
assert.ok(quick.tempo > long.tempo, "a long wait moves slower");

for (const b of ["#d9643a", "#0a5c4a", "#f2c14e", "#111111", "#ffffff"]) assert.ok(Object.values(fromBrand(b)).includes(b), `${b} stays itself`);
const four = ["#0a5c4a", "#f2c14e", "#f6efe0", "#14231f"];
assert.deepEqual(Object.values(arrange(four)).sort(), [...four].sort(), "given colours are used, none added");
assert.deepEqual(arrange(four), { deep: "#14231f", light: "#f6efe0", spark: "#f2c14e", body: "#0a5c4a" });
for (const h of four) { const back = hexOf(...oklch(h)); for (const i of [1, 3, 5]) assert.ok(Math.abs(parseInt(back.slice(i, i + 2), 16) - parseInt(h.slice(i, i + 2), 16)) <= 2, `${h} ${back}`); }

const good = compose("reading", parts).recipe;
assert.deepEqual(checkRecipe({ ...good, tempo: undefined, pass: undefined, light: undefined, motion: undefined }, parts), []);
assert.throws(() => build(parts, [["a", good], ["a", good]], "never", ["js"]), /two recipes/);
for (const [bad, why] of [
  [{ body: { kind: "nope" } }, /does not exist/], [{ body: { kind: ["solid"] } }, /does not exist/], [{ after: "250ms" }, /milliseconds/], [{ body: { kind: "constructor" } }, /does not exist/], [{ body: undefined }, /does not exist/], [{ matter: [] }, /one or two/],
  [{ matter: [{ kind: "layers", count: 999 }] }, /outside/], [{ matter: [{ kind: "layers", nope: 1 }] }, /has no/], [{ light: { sun: 1 } }, /light has no/],
  [{ motion: [1, 2, 3, 4].map(() => ({ kind: "turn" })) }, /up to three/], [{ size: 4 }, /size/], [{ says: "" }, /screen reader/],
  [{ colours: { ...good.colours, body: "red" } }, /not a colour/], [{ ground: 123 }, /ground/], [{ ground: "#fff" }, /ground/],
]) assert.match(checkRecipe({ ...good, ...bad }, parts).join(), why);

for (const [slot, kinds] of Object.entries(parts)) for (const [name, p] of Object.entries(kinds)) {
  assert.ok(p.is && p.glsl, `${slot} ${name}`);
  for (const [k, [def, min, max, label]] of Object.entries(p.params)) assert.ok(def >= min && def <= max && label, `${slot} ${name} ${k}`);
  if (p.clock) assert.ok(p.params[p.clock], `${slot} ${name} clock`);
}
for (const [name, r] of matrix(parts)) assert.deepEqual(checkRecipe(r, parts), [], name);
assert.ok(!/["*]@@/.test(engine(parts)) && !/["*]@@/.test(lab(parts)), "every part was put in");

// ── the engine's life, on a pretend page with no WebGL2 and a clock turned by hand ──────────
{
  let queue = null, now = 0, still = false, drawn = [];
  const on = {};
  const pen = () => new Proxy({ kept: [] }, { get: (o, k) => k in o ? o[k] : k === "createRadialGradient" ? () => ({ addColorStop() {} }) : k === "save" ? () => o.kept.push(o.globalAlpha) : k === "restore" ? () => { o.globalAlpha = o.kept.pop(); }
    : k === "fill" ? () => { o.next = true; } : k === "fillRect" ? (x, y, w, h) => { if (o.next) drawn.push(h); o.next = false; } // the first is the part lit to the figure
    : () => {}, set: (o, k, v) => { o[k] = v; return true; } });
  const canvas = () => { const p = pen(), a = {}; return { style: {}, width: 0, height: 0, a, getContext: (k) => (k === "2d" ? p : null), setAttribute: (k, v) => { a[k] = v; }, removeAttribute: (k) => { delete a[k]; }, addEventListener() {} }; };
  Object.assign(globalThis, {
    document: { hidden: false, createElement: canvas, addEventListener: (k, f) => { on[k] = f; } },
    matchMedia: () => ({ get matches() { return still; }, addEventListener: (k, f) => { on.motion = f; } }),
    requestAnimationFrame: (f) => { queue = f; return 1; },
  });
  const { writeFileSync, rmSync, mkdtempSync } = await import("node:fs"), { join } = await import("node:path"), { tmpdir } = await import("node:os"), { pathToFileURL } = await import("node:url");
  const dir = mkdtempSync(join(tmpdir(), "orb-")), file = join(dir, "e.mjs");
  writeFileSync(file, engine(parts));
  const { createOrb } = await import(pathToFileURL(file).href);
  rmSync(dir, { recursive: true, force: true });
  const run = (seconds) => { let n = 0; for (const end = now + seconds * 1000; now < end && queue; n++) { const f = queue; queue = null; now += 16; f(now); } if (!queue) now += seconds * 1000; return n; };
  const c = canvas(), orb = createOrb(c, { ...good, size: 100, after: 0 });
  const full = 88 * (globalThis.devicePixelRatio || 1), height = () => drawn.at(-1) / full;

  run(1); assert.ok(queue, "waiting keeps moving");
  assert.equal(c.a["aria-valuenow"], undefined, "no figure is claimed while there is none");
  orb.set({ progress: 0.4 });
  drawn = []; run(3);
  assert.ok(drawn.slice(60).every((h) => h / full < 0.42), "never ahead of the figure");
  assert.ok(Math.abs(height() - 0.4) < 0.02, "and it gets there");
  assert.equal(c.a["aria-valuenow"], "40");
  orb.set({ progress: 0.1 }); drawn = []; run(0.1);
  assert.ok(drawn.every((h) => h / full < 0.11), "a figure that falls is followed at once");
  orb.set({ progress: null }); drawn = []; run(1);
  assert.ok(drawn.every((h) => h / full < 0.11 || h / full > 0.89), "losing the figure is not filling up");
  orb.set({ state: "done" }); run(6);
  assert.equal(queue, null, "done comes to rest");
  assert.ok(height() > 0.99);
  orb.set({ state: "waiting", progress: null });
  assert.ok(run(1) > 50, "and it starts again when told to");
  orb.set({ state: "failed" }); run(6); assert.equal(queue, null, "failed comes to rest");
  assert.equal(c.a["aria-valuetext"], "failed");
  orb.set({ state: "waiting" }); assert.ok(run(1) > 50, "a retry moves");
  document.hidden = true; run(0.1); assert.equal(queue, null, "a hidden page costs nothing");
  document.hidden = false; on.visibilitychange(); assert.ok(run(0.5) > 20, "and comes back");
  still = true; on.motion(); run(1); assert.equal(queue, null, "reduced motion holds still");
  orb.set({ progress: 0.7 }); assert.ok(run(1) <= 2); assert.ok(Math.abs(height() - 0.7) < 0.01, "but shows the figure");
  still = false; on.motion(); assert.ok(run(0.5) > 20);
  {
    let alpha = null; const q = canvas(), p = q.getContext("2d");
    const quick = createOrb(q, { ...good, after: 400 });
    run(0.1); quick.set({ state: "done" }); run(3); alpha = p.globalAlpha;
    assert.equal(alpha, 0, "a job over before the delay never shows"); quick.destroy();
    const r = canvas(), bad = createOrb(r, { ...good, after: 400 });
    run(0.1); bad.set({ state: "failed" }); run(2); assert.equal(r.getContext("2d").globalAlpha, 1, "a failure always shows"); bad.destroy();
    const f = canvas(), again = createOrb(f, { ...good, after: 400 }), seen = () => f.getContext("2d").globalAlpha;
    run(0.1); again.set({ state: "failed" }); run(0.1); again.set({ size: 50 }); run(0.05); assert.ok(seen() > 0.3, "a visible failure survives a new size");
    run(0.3); again.set({ state: "waiting" }); run(0.05); assert.equal(seen(), 1, "a retry does not blink out"); again.destroy();
    const z = canvas(), now0 = createOrb(z, { ...good, after: 0 }); now0.set({ state: "done" }); run(3); assert.equal(z.getContext("2d").globalAlpha, 1, "with no delay a quick finish shows"); now0.destroy();
    const o = canvas(), first = createOrb(o, { ...good, after: 250 }); run(0.01); first.set({ state: "done" }); run(3); assert.equal(o.getContext("2d").globalAlpha, 0, "even when it ends on the second frame"); first.destroy();
    const l = canvas(), late = createOrb(l, { ...good, after: 250 }), at = () => l.getContext("2d").globalAlpha;
    late.set({ state: "done" }); run(0.4); assert.equal(at(), 0, "even before the first frame"); late.set({ state: "failed" }); run(0.5); assert.equal(at(), 1, "a failure after a quick finish shows");
    late.set({ recipe: { ...good, after: 9000 } }); run(0.1); assert.equal(at(), 1, "what is on screen is not hidden by a longer delay"); late.destroy();
    const s = canvas(), born = createOrb(s, { ...good, after: 400 }, { state: "done" }); born.set({ state: "done" }); run(3);
    assert.equal(s.getContext("2d").globalAlpha, 1, "an orb placed as done shows"); born.destroy();
    const w = canvas(); w.width = 300; w.height = 150; const wide = createOrb(w, { ...good, size: 300, after: 0 }); run(0.1);
    assert.deepEqual([w.width, w.height], [300, 300]); wide.destroy(); wide.set({ size: 40 }); assert.equal(w.style.width, "300px", "a destroyed orb leaves its canvas alone");
    assert.throws(() => createOrb({ ...canvas(), getContext: () => null }, good), /already drawn/);
  }
  orb.destroy(); run(0.1); assert.equal(queue, null, "a destroyed orb is gone");
  orb.set({ progress: 0.2 }); run(0.1); assert.equal(queue, null);
}
console.log("ok");
