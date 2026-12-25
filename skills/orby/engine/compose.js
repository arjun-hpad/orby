// A requirement in words becomes the making of an orb: what kind of thing it is, what it is made of, how it moves,
// what light does to it, and how a real figure shows. Every decision says why, and a guess says it is one.
import { HEX, SLATE, arrange, contrast, fromBrand, hex6, luminance } from "./colour.js";

// What is being done decides the body, the movement, the passing light and the order of progress.
// The first of each list is the plain reading; the others are what "another take" may choose.
const JOBS = [
  { verbs: "read check review scan analyse analyze inspect parse extract study understand measure audit verify", why: "is opened, so you see into it",
    body: ["cut", "shell"], motion: [[["turn", 0.12]], [["turn", 0.1], ["churn", 0.25]]], pass: ["none", "down"], measure: ["rise", "round"], matter: ["contours", "layers"] },
  { verbs: "search find look browse explore match locate discover research filter compare seek", why: "is gone over from end to end",
    body: ["solid", "shell"], motion: [[["turn", 0.12]], [["turn", 0.2], ["flow", 0.3]]], pass: ["round", "wander"], measure: ["round", "across"], matter: ["grains", "contours", "cells"] },
  { verbs: "build create generate make print model construct compile assemble write draft prepare", why: "is put up, a course at a time",
    body: ["vessel", "solid"], motion: [[["flow", 0.3], ["turn", 0.14]], [["turn", 0.25]]], pass: ["none", "up"], measure: ["rise", "each"], matter: ["layers", "blocks", "lattice"] },
  { verbs: "render draw paint illustrate visualise visualize colour color enhance light", why: "is lit from inside", light: { lamp: 0.95 },
    body: ["shell", "cloud"], motion: [[["turn", 0.22]], [["turn", 0.16], ["twist", 0.4]]], pass: ["none", "wander"], measure: ["rise", "out"], matter: ["lattice", "cells", "blocks"] },
  { verbs: "fetch download load open import pull receive collect", why: "is drawn in", inward: true,
    body: ["solid", "cloud"], motion: [[["flow", -0.5], ["turn", 0.1]], [["flow", -0.6], ["twist", 0.35]]], pass: ["out"], measure: ["out", "rise"], matter: ["blocks", "ripples", "grains"] },
  { verbs: "sync connect update refresh link join reconcile", why: "is kept turning together",
    body: ["shell", "cloud"], motion: [[["turn", 0.25], ["flow", 0.5]], [["turn", 0.3], ["breathe", 0.9]]], pass: ["round", "none"], measure: ["round", "each"], matter: ["orbits", "lattice"] },
  { verbs: "send upload transfer move publish deploy share copy submit deliver pay ship export forward", why: "is carried across",
    body: ["solid", "cloud"], motion: [[["flow", 0.8]], [["flow", 0.7], ["twist", 0.4]]], pass: ["across", "none"], measure: ["across"], matter: ["strands", "ripples"] },
  { verbs: "listen hear speak talk record transcribe call translate play", why: "swells and falls",
    body: ["solid", "cloud"], motion: [[["breathe", 1.1], ["flow", 0.35]], [["churn", 0.7]]], pass: ["none", "out"], measure: ["rise", "out"], matter: ["ripples", "folds"] },
  { verbs: "sort arrange organise organize schedule solve calculate optimise optimize balance allocate assign group", why: "is moved piece by piece until it fits",
    body: ["solid", "shell"], motion: [[["shuffle", 0.7]], [["shuffle", 0.6], ["turn", 0.12]]], pass: ["none", "wander"], measure: ["each"], matter: ["cells", "blocks", "grains"] },
  { verbs: "save store backup archive fill keep pack", why: "is put away in a vessel",
    body: ["vessel"], motion: [[["turn", 0.12]], [["flow", 0.2], ["churn", 0.3]]], pass: ["none", "down"], measure: ["rise"], matter: ["grains", "cells", "layers"] },
  { verbs: "convert merge split clean change turn resize compress translate", why: "is wrung into another shape",
    body: ["solid", "cloud"], motion: [[["twist", 0.5]], [["twist", 0.45], ["churn", 0.4]]], pass: ["none", "across"], measure: ["across", "rise"], matter: ["folds", "layers"] },
  { verbs: "think decide answer plan reason compose imagine wait process work", why: "has no parts to count, so nothing in it claims to be one",
    body: ["cloud", "solid"], motion: [[["churn", 0.5], ["turn", 0.1]], [["twist", 0.4], ["breathe", 0.8]]], pass: ["none", "wander"], measure: ["rise", "out"], matter: ["folds", "ripples"] },
];
// What it is being done to decides what the orb is made of.
const STUFF = {
  contours: "drawing dwg cad map terrain site survey section elevation masterplan landscape garden contour land",
  layers: "page document contract pdf book report proposal letter invoice brochure paper wall material sheet agreement file",
  blocks: "photo photograph image picture video pixel camera tile brick thumbnail gallery",
  lattice: "structure bim facade screen building house villa model frame jaali render",
  strands: "mail email message payment order delivery post notification link",
  ripples: "voice audio music sound meeting song speech note podcast water",
  grains: "data row table spreadsheet number price archive record library catalogue catalog result database entry sand",
  cells: "people person team contact client customer lead room plot staff visitor member",
  folds: "idea text story design brief thought word fabric curtain cloth question",
  orbits: "calendar network server account system app api service agent crm",
};
// words that name a thing as often as an action, and words every loader could use: they decide only when nothing better is said
const NOUNISH = new Set(["light", "colour", "color", "model", "print", "call", "work", "store", "plan", "draft", "record", "schedule", "link", "study", "measure", "group", "play", "turn", "match", "change", "order", "design", "archive", "backup", "pack", "look"]);
const WEAK = new Set(["load", "wait", "process", "work", "open"]);
const PAST = { send: "sent", build: "built", make: "made", find: "found", draw: "drew drawn", write: "wrote written", think: "thought", speak: "spoke spoken", hear: "heard", pay: "paid", keep: "kept", seek: "sought" };

// the shapes one verb takes in a sentence
const said = (job) => {
  const stem = job.slice(0, -1), past = (PAST[job] ?? "").split(" ").filter(Boolean);
  if (/e$/.test(job)) return [job, `${job}s`, `${stem}ing`, `${job}d`, ...past];
  if (/[^aeiou]y$/.test(job)) return [job, `${stem}ies`, `${job}ing`, `${stem}ied`, ...past];
  const twice = job + job.at(-1);
  return [job, `${job}s`, `${job}es`, `${job}ing`, `${job}ed`, `${twice}ing`, `${twice}ed`, ...past];
};
const VERBS = new Map();
for (const job of JOBS) for (const verb of job.verbs.split(" ")) for (const word of said(verb)) {
  const rank = WEAK.has(verb) ? 2 : NOUNISH.has(verb) && !word.endsWith("ing") ? 1 : 0;
  if (!VERBS.has(word) || VERBS.get(word).rank > rank) VERBS.set(word, { job, verb, rank });
}
const NOUNS = new Map(Object.entries(STUFF).flatMap(([matter, words]) => words.split(" ").flatMap((w) => [w, `${w}s`, w.replace(/y$/, "ies")].map((x) => [x, { matter, noun: w }]))));

const TIMES = /(\d*\.?\d+)\s*(ms|milliseconds?|s|secs?|seconds?|mins?|minutes?|hrs?|hours?)\b/g;
const SECONDS = { ms: 0.001, s: 1, m: 60, h: 3600 };
function waitIn(text) {
  const times = [...text.matchAll(TIMES)];
  if (times.length) return times.reduce((sum, [, n, unit]) => sum + n * SECONDS[/^mi?l?l?s|^milli/.test(unit) ? "ms" : unit[0]], 0);
  if (/\bhalf an hour\b/.test(text)) return 1800;
  if (/\bhalf a minute\b/.test(text)) return 30;
  if (/\b(a|one) minute\b/.test(text)) return 60;
  if (/\b(instant|quick|fast|a moment)\b/.test(text)) return 1;
  if (/\bfew seconds\b/.test(text)) return 5;
  if (/\b((an|one) hour|hours|overnight)\b/.test(text)) return 3600;
  if (/(?<!how )\blong\b|\bminutes\b/.test(text)) return 180;
  return null;
}

/** Read the fields out of a sentence. */
export function read(sentence) {
  const text = ` ${sentence.toLowerCase().replace(/(\d),(?=\d{3}(?!\d))/g, "$1")} `; // "1,000" is one number
  const need = {};
  const px = /(\d*\.?\d+)\s*(?:px|pixels?)\b/.exec(text);
  if (px) need.size = +px[1];
  else if (/\b(button|inline|in a row|beside (the )?text|next to (the )?text|tiny|small)\b/.test(text)) need.size = 20;
  else if (/\b(full ?screen|whole (page|screen)|hero|splash|big|large)\b/.test(text)) need.size = 200;
  const onto = /(?:\b(?:dark|light|white|black)\s+)?\b(?:on|over|ground|background|bg)\b(?:[\s:]+(?:a|an|the|is|of|dark|light|colou?r))*[\s:]*(#(?:[0-9a-f]{6}|[0-9a-f]{3})\b)(?:\s+(?:back)?(?:ground|page|panel|card|screen)\b)?/.exec(text);
  if (onto) need.ground = onto[1];
  // "a dark orb on a light page": the word that belongs to the ground wins over a loose one
  const under = /\b(?:on|over|ground|background|bg)\b(?:[\s:]+(?:a|an|the|is|of))*[\s:]+(dark|night|black|white|light|paper)\b(?:\s+(?:back)?(?:ground|page|panel|card|screen|theme|mode)\b)?/.exec(text)
    ?? /\b(dark|night|black|white|light|paper)\s+(?:back)?(?:ground|page|panel|card|screen|theme|mode)\b/.exec(text);
  if (onto) { /* named exactly */ }
  else if (under) need.ground = /dark|night|black/.test(under[1]) ? "#17141a" : "#ffffff";
  else if (/\b(dark|night|black)\b/.test(text)) need.ground = "#17141a";
  else if (/\b(white|light|paper)\b/.test(text.replace(/\blight (the|a)\b/g, ""))) need.ground = "#ffffff";
  let rest = (onto ? text.replace(onto[0], " ") : text).match(HEX) ?? [];
  // two colours and no word on which is the ground: a near black or near white is the ground
  if (rest.length === 2 && !need.ground) {
    const g = rest.findIndex((h) => { const l = luminance(h); return l < 0.02 || l > 0.85; });
    if (g >= 0) { need.ground = rest[g]; rest = [rest[1 - g]]; }
  }
  if (rest.length) need.colours = rest;
  need.wait = waitIn(text);
  if (/\b(don'?t know how (much|many)(?! (time|longer))|(progress|percent\w*|amount)[:\s]+(is )?(unknown|not known)|unknown how (much|many)|unknown amount|unknown (progress|percent\w*|amount)|(no|without( an?| any)?) (progress|percent\w*|figure))\b/.test(text)) need.measured = false;
  else if (/%|\b(percent\w*|progress|counted|\d+ of \d+|out of \d+|bytes|page by page|one by one)\b/.test(text)) need.measured = true;
  // what is left once the size, the time and the ground are taken out is the job and what it works on
  need.job = [onto?.[0], under?.[0], px?.[0]].reduce((t, bit) => (bit ? t.replace(bit, " ") : t), text).replace(TIMES, " ").replace(HEX, " ").replace(/\b(full ?screen|whole (page|screen)|splash screen)\b/g, " ").trim();
  return need;
}

const seedOf = (text) => { let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.codePointAt(0), 16777619); return h >>> 0; };
const dice = (a) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const round = (x) => +x.toFixed(3);

// how many pieces a matter needs so that about n of them make the ball
const BEFORE_A_THING = /^(an?|the|these|those|my|our|your|his|her|their|its|of|each|every|all|some|any|\d+)$/;
const COUNT = { layers: (n) => n, contours: (n) => n, strands: (n) => n, orbits: (n) => n, ripples: (n) => n, grains: (n) => Math.sqrt(n / 1.27), cells: (n) => Math.sqrt(n / 12.6), blocks: (n) => Math.sqrt(n / Math.PI), folds: (n) => n, lattice: null };

/**
 * need: { job, size?, ground?, colours?, wait? (seconds), measured?, says?, take? }
 * take 0 is the plain reading of the requirement; 1, 2, 3 ... are other honest readings of the same words.
 * Returns { recipe, why: [{ part, text }], measured, guessed }.
 */
export function compose(need, parts) {
  if (typeof need === "string") need = read(need);
  const why = [], because = (part, text) => why.push({ part, text });
  const job0 = String(need.job ?? "").toLowerCase(), words = job0.match(/[a-z]+|\d+/g) ?? [];
  const take = Math.max(0, Math.floor(need.take ?? 0)), roll = dice(seedOf(words.join(" ")) + take * 7919);
  const seed = Math.floor(roll() * 64);
  const pick = (list) => (take === 0 ? list[0] : list[Math.floor(roll() * list.length)]);

  // the job
  const verbs = words.map((w, i) => ({ w, i, ...VERBS.get(w) })).filter((v) => v.job && !BEFORE_A_THING.test(words[v.i - 1] ?? ""))
    // "to record", or the word the sentence opens with, is the action and not the thing
    // "an architectural drawing": a word that is also a thing is the action only there
    .map((v) => (v.rank === 0 && NOUNS.has(v.w) ? { ...v, rank: 1 } : v))
    .map((v) => (v.rank === 1 && (v.i === 0 || words[v.i - 1] === "to") ? { ...v, rank: 0 } : v)).sort((a, b) => a.rank - b.rank || a.i - b.i);
  const things = words.map((w, i) => ({ w, i, ...NOUNS.get(w) })).filter((n) => n.matter);
  // "a 3D model": a word that is only a verb by accident gives way when it is the thing itself
  const verb = verbs.find((v) => v.rank !== 1 || !things.some((t) => t.i === v.i)) ?? (things.length ? undefined : verbs[0]);
  const job = verb?.job ?? JOBS.at(-1);
  const guessed = !verb && !things.length;
  const bodyKind = pick(job.body);
  const body = { kind: bodyKind };
  because("body", verb ? `${verb.w}: what you ${verb.verb} ${job.why}` : "no job named, so it claims nothing: matter hanging in the air");

  // the stuff, and a second one in the gaps of the first when two things are named
  // "40 pages": the number that belongs to a word, never one that belongs to the word before an "and"
  const many = (t) => +(new RegExp(`(\\d+)\\s+(?:(?!(?:and|or|with|of|from|plus|then|in|on|by|for|per|to)\\b)[a-z]+\\s+){0,2}?${t.w}\\b`).exec(job0)?.[1] ?? 0);
  const named = things.filter((t) => t.i !== verb?.i);
  // each stuff once, spoken for by the word that says how many there are
  const kinds = [...new Set(named.map((t) => t.matter))].map((m) => named.find((t) => t.matter === m && many(t)) ?? named.find((t) => t.matter === m)).slice(0, 2);
  const OPEN = ["lattice", "grains", "strands", "orbits"];
  if (kinds.length === 2 && !OPEN.includes(kinds[0].matter)) { if (OPEN.includes(kinds[1].matter)) kinds.reverse(); else kinds.pop(); }
  const chosen = kinds.length ? kinds.map((k) => k.matter) : [pick(job.matter)];
  const heavy = /\b(bold|heavy|strong|simple|minimal|plain)\b/, fineWord = /\b(fine|delicate|detailed|precise|intricate|dense)\b/;
  const text = words.join(" "), scale = heavy.test(text) ? 0.65 : fineWord.test(text) ? 1.4 : 1;
  const matter = chosen.map((kind, n) => {
    const made = { kind };
    for (const [k, [def, min, max]] of Object.entries(parts.matter[kind].params)) {
      const by = k === "count" ? scale * (0.85 + 0.3 * roll()) : 0.8 + 0.4 * roll();
      made[k] = round(Math.min(max, Math.max(min, def * by)));
    }
    if (n && made.count) made.count = round(Math.max(parts.matter[kind].params.count[1], made.count * 0.75));
    return made;
  });
  if (kinds.length) because("matter", kinds.map((k) => `${k.w}: ${parts.matter[k.matter].is}`).join("; between them, "));
  else because("matter", `nothing named to work on: ${parts.matter[chosen[0]].is}`);
  // "40 pages" is forty courses
  kinds.forEach((k, n) => {
    const number = many(k), of = COUNT[k.matter];
    if (!number || !of) return;
    const [, min, max] = parts.matter[k.matter].params.count, want = of(number);
    matter[n].count = round(Math.min(max, Math.max(min, want)));
    why.push({ part: "matter", counts: n, text: `${number} ${k.w}: ${want > max ? "as many as an eye can take in" : want < min ? "as few as still make a ball" : "that many in it"}` });
  });

  // the movement
  const wait = need.wait ?? null, calm = /\b(calm|quiet|gentle|slow|soft)\b/.test(text), brisk = /\b(lively|fast|urgent|energetic|quick)\b/.test(text);
  const tempo = round((wait == null ? 1 : wait < 3 ? 1.3 : wait <= 20 ? 1 : wait <= 120 ? 0.8 : 0.6) * (calm ? 0.75 : brisk ? 1.25 : 1));
  const motion = pick(job.motion).map(([kind, speed]) => ({ kind, speed: round(speed * (0.85 + 0.3 * roll())), ...(kind === "turn" ? { tilt: round(0.2 + 0.4 * roll()) } : {}) }));
  because("motion", motion.map((m) => parts.motion[m.kind].is).join(", "));
  if (wait != null) because("motion", `about ${wait < 90 ? `${wait} s` : `${Math.round(wait / 60)} min`}: ${tempo > 1 ? "brisk" : tempo === 1 ? "an even pace" : "slow, so it can be sat with"}`);

  // the light
  const passKind = pick(job.pass), pass = { kind: passKind };
  if (passKind === "out" && job.inward) pass.speed = -0.5;
  const glowing = /\b(bright|glow|glowing|warm|luminous|radiant)\b/.test(text), matte = /\b(matte|flat|dry|paper)\b/.test(text);
  const light = { day: 0.9, lamp: bodyKind === "shell" || bodyKind === "cloud" ? 0.7 : 0.05, glow: 0, glass: 0.7, ...job.light };
  if (glowing) { light.lamp = Math.min(1.2, light.lamp + 0.4); light.glow = 0.45; }
  if (matte) light.glass = 0.1;
  because("light", passKind === "none" ? (light.lamp > 0.5 ? "a lamp inside" : "daylight only") : `${parts.pass[passKind].is}${pass.speed < 0 ? ", inwards" : ""}`);

  // the figure
  const measure = { kind: pick(job.measure) }, measured = need.measured ?? null;
  because("measure", parts.body[bodyKind].measures ?? `done ${parts.measure[measure.kind].is}`);
  if (measured) because("measure", "the amount done is known: pass it as progress");
  else if (measured == null && wait > 20) because("measure", "a wait this long wants a real figure if the job has one");

  // where it lives
  const size = Math.round(Math.min(640, Math.max(12, need.size ?? 64)));
  const ground = hex6(need.ground ?? "#ffffff"), given = (need.colours ?? []).map(hex6);
  const colours = given.length > 1 ? arrange(given) : given.length ? fromBrand(given[0]) : { ...SLATE };
  because("place", given.length > 1 ? `your ${given.length} colours, nothing added` : given.length ? `built round ${given[0]}` : "slate: no colour given");
  const off = Math.max(contrast(colours.body, ground), contrast(luminance(ground) > 0.35 ? colours.deep : colours.light, ground));
  if (off < 3) because("place", `weak against ${ground}: ${off.toFixed(1)} to 1, wants 3`);
  return {
    recipe: { says: need.says ?? "Loading", size, ground, colours, tempo, after: wait != null && wait < 1 ? 400 : 250, seed, body, matter, motion, pass, measure, light },
    measured, why, guessed,
  };
}
