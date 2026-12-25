// What it is made of. Each kind is a field in the whole ball, so it can be a skin, a cut face, a filling or a cloud.
// `radial` stuff is the same at every depth, so a cloud of it is drawn as cages one inside another.
// p: a point in the unit ball, already moved. skin: 1 on the surface of the ball.
// u_seed: a whole number of the recipe's own, so two orbs of the same stuff are not the same piece of it. run: how far the stuff has travelled. w: one pixel, in ball units.
// Returns Stuff(on, tone, edge, spark, id): solid or gap, light or dark, a drawn line, an accent, which piece.
// A parameter is [default, min, max, label, what it is multiplied by at 20 px].
export default {
  plain: { is: "one smooth stuff", params: { tone: [0.5, 0, 1, "tone"] }, glsl: `
Stuff $fn(vec3 p, float run, float w) { return Stuff(1., $tone, 0., 0., -1. - patch3(p)); }` },

  layers: { is: "courses laid one on another", params: { count: [13, 3, 40, "courses", 0.4], wave: [0.3, 0, 1, "unevenness"], gap: [0.14, 0.02, 0.5, "joint", 1.4] }, glsl: `
Stuff $fn(vec3 p, float run, float w) {
  float y = p.y + run * .4 + ((noise(p * 2.3 + u_seed) - .5) * .3 + (noise(p * 8.) - .5) * .05) * $wave;
  float k = y * $count * .5 + 60. + u_seed, i = floor(k), f = k - i, a = min(w * $count * .5, .3);
  float on = ease(0., min($gap + a, .5), f) * ease(1., max(1. - $gap * .5 - a, .5), f);
  float h = hash(i + 3.);
  return Stuff(on, .16 + .52 * h * h + .1 * f + .06 * (noise(p * 30.) - .5) * fine(), (1. - on) * .8, step(.84, hash(i + 40.)), i);
}` },

  contours: { is: "bodies inside bodies, drawn by their outlines", params: { count: [7, 2, 18, "lines", 0.45], knot: [0.9, 0.1, 1.8, "how knotted"], fill: [0.5, 0, 1, "filled bodies"] }, glsl: `
Stuff $fn(vec3 p, float run, float w) {
  vec3 q = p * 1.55 + vec3(3.1 + u_seed * 1.7, run * .5, 1.7 - u_seed);
  float g = length(p * vec3(1., 1.12, .95)) + $knot * ((noise(q) - .5) * .9 + (noise(q * 2.3) - .5) * .24);
  float k = g * $count + 20., a = w * $count * (1.2 + $knot * 1.6), i = floor(k), f = k - i;
  float ln = (1. - ease(0., .05 + min(a, .4) * 1.3, min(f, 1. - f))) * (1. - ease(.6, 1.6, a));
  float solid = step(.5, fract(i * .5 + .1)) * step(hash(i + 8.), $fill * 1.6);
  return Stuff(mix(.35, 1., solid), mix(.86, .3 + .2 * hash(i + 5.), solid), ln, step(.86, hash(i + 21.)), i);
}` },

  lattice: { is: "a pierced screen, after Hankin's star patterns", radial: true, params: { star: [0.95, 0.3, 1.3, "angle of the star"], bar: [0.055, 0.02, 0.13, "thickness", 1.8] }, glsl: `
Stuff $fn(vec3 p, float run, float w) {
  float r = max(length(p), .08);
  vec3 q = p / r; q.xz = rot(run * .5) * q.xz;
  const vec3 nc = vec3(-.5, -.809017, .309017);
  for (int i = 0; i < 5; i++) { q = abs(q); q -= 2. * min(0., dot(q, nc)) * nc; }
  float d = abs(dot(q, vec3(cos($star), -sin($star), 0.))), a = w / r;
  float on = 1. - ease($bar - a, $bar + a, d);
  float knot = ease(.12, .02, length(q.xy));
  return Stuff(on, .5 + .3 * ease($bar, 0., d), ease($bar * .55, $bar, d) * on * .5, knot * on * .9, patch3(p));
}` },

  strands: { is: "many small runners in lanes", radial: true, params: { count: [15, 4, 30, "lanes", 0.42], tail: [0.62, 0.15, 0.95, "length of the tails", 1.25], lean: [0.32, -1.2, 1.2, "lean"] }, glsl: `
Stuff $fn(vec3 p, float run, float w) {
  float r = max(length(p), .06);
  vec3 q = p / r; q.xy = rot(-$lean) * q.xy; q.yz = rot(.38) * q.yz;
  float lat = asin(clamp(q.y, -1., 1.)), lon = angle(q.x, q.z);
  lat += .16 * sin(lon * 2. + run * .3) + .08 * sin(lon * 3. - run * .4 + 1.);
  float k = lat / PI * $count + 40. + u_seed, i = floor(k), f = k - i - .5, h = hash(i);
  float u = fract(lon / TAU * (2. + floor(h * 2.99)) - run * (.25 + .28 * hash(i + 9.)) - h * 7.);
  float body = ease(1. - $tail, 1., u); body *= body;
  float a = $count / PI * w / r, th = mix(.05, .37, body) * sqrt(sat((1. - u) * 9.));
  float on = (1. - ease(th - a * .5, th + a, abs(f))) * ease(1.52, 1.25, abs(lat));
  return Stuff(on * mix(.25, 1., body), .3 + .62 * body, 0., step(.74, h) * on * body, i);
}` },

  grains: { is: "separate points, evenly spaced", radial: true, params: { count: [16, 5, 30, "rows", 0.42], grain: [0.3, 0.1, 0.48, "size of a point", 1.25], uneven: [0.5, 0, 1, "difference in size"] }, glsl: `
Stuff $fn(vec3 p, float run, float w) {
  float r = max(length(p), .06);
  vec3 q = p / r; float n = floor($count + .5);
  float k = (asin(clamp(q.y, -1., 1.)) / PI + .5) * n, i = clamp(floor(k), 0., n - 1.);
  float c = cos(((i + .5) / n - .5) * PI), m = max(1., floor(c * n * 2. + .5));
  float g = (angle(q.x, q.z) / TAU + .5 + run * .1 * (mod(i, 2.) * 2. - 1.)) * m + .5 * mod(i, 2.), j = mod(floor(g), m);
  float id = i * 71. + j, h = hash(id + u_seed);
  float s = $grain * mix(1., .35 + .9 * h, $uneven), d = length(vec2((fract(g) - .5) * c * n * 2. / m, k - i - .5));
  // inside the ball the rows are shells too, so a cut or a cloud shows points and not needles
  float l = r * n * .32, e = (fract(l) - .5) * 1.4 * (1. - skin);
  d = length(vec2(d, e));
  float a = n / PI * w / r, on = 1. - ease(s - a * .6, s + a * .8, d);
  return Stuff(on, .42 + .55 * h, 0., step(.86, hash(id + 5.)) * on, id);
}` },

  cells: { is: "packed pieces, each its own", params: { count: [3.4, 1.4, 8, "how many", 0.6], gap: [0.09, 0.01, 0.3, "gap between", 1.5], stir: [0.6, 0, 1, "how much they jostle"] }, glsl: `
Stuff $fn(vec3 p, float run, float w) {
  vec3 q = p * $count + 7. + u_seed, b = floor(q - .5);
  float d1 = 9., d2 = 9., id = 0.;
  for (int k = 0; k < 8; k++) {
    vec3 c = b + vec3(k & 1, (k >> 1) & 1, k >> 2);
    vec3 o = vec3(hash(c), hash(c + 17.), hash(c + 31.));
    vec3 s = c + .5 + .34 * sin(TAU * o + run * 2.4 * $stir * (o + .4)) - q;
    float d = dot(s, s);
    if (d < d1) { d2 = d1; d1 = d; id = hash(c + 3.) * 97.; } else if (d < d2) d2 = d;
  }
  float e = sqrt(d2) - sqrt(d1), a = min(w * $count, .25);
  float on = ease($gap - a * .3, $gap + a + .05, e), h = hash(id);
  return Stuff(on, .2 + .66 * h + .12 * sat(e), (1. - on) * .55, step(.84, hash(id + 2.)) * on, id);
}` },

  folds: { is: "cloth falling over itself", params: { count: [3.4, 1.5, 8, "folds", 0.65], swing: [0.8, 0.1, 1.6, "how far they swing"], soft: [0.55, 0.1, 1, "softness"] }, glsl: `
Stuff $fn(vec3 p, float run, float w) {
  vec3 q = p; float s = $swing;
  q.xz = rot(u_seed) * q.xz; q.xy = rot(.5 + .4 * sin(u_seed * 2.3) + .35 * s * sin(q.z * 1.6 + run * .5)) * q.xy;
  float y = q.y + s * (.3 * sin(q.x * 1.9 + run * 1.1 + u_seed) + .15 * sin(q.x * 4.1 - run * .8 + q.z * 2.) + .12 * sin(q.z * 3.3 + run * .6));
  float k = y * $count * .8 + 30. + u_seed, i = floor(k), f = k - i, a = w * $count;
  float lit = exp(-f * mix(5., 1.3, $soft)), h = hash(i);
  float edge = ease(0., a + .01, f) * exp(-f * 26.);
  return Stuff(mix(.4, 1., lit), .1 + (.5 + .4 * h) * lit + .35 * edge, ease(.86, 1., f) * .5, step(.7, h) * lit, i);
}` },

  blocks: { is: "squared pieces, some standing out", params: { count: [6, 2, 14, "how many", 0.5], gap: [0.07, 0, 0.3, "joint", 1.4], rise: [0.6, 0, 1, "how much they differ"] }, glsl: `
Stuff $fn(vec3 p, float run, float w) {
  // set askew, so no joint lies along the line of sight
  p.yz = rot(.55) * p.yz; p.xz = rot(.62) * p.xz;
  vec3 q = p * $count * .5 + 20. + u_seed; vec3 i = floor(q), f = q - i;
  float a = min(w * $count * .5, .25), id = dot(i, vec3(1., 13., 57.));
  vec3 e = min(f, 1. - f), n = abs(normalize(p + 1e-4));
  // the joint that lies flat against the eye is left out, or the whole face would be joint
  e += step(.8, n) * 1.;
  float m = min(e.x, min(e.y, e.z)), on = ease($gap * .5 - a * .3, $gap * .5 + a, m);
  float h = hash(i), up = .5 + .5 * sin(TAU * h + run * 2.);
  return Stuff(on, mix(.45, .12 + .8 * up, $rise), (1. - on) * .7, step(.88, hash(i + 9.)) * on, id);
}` },

  ripples: { is: "rings from where something fell", params: { count: [10, 3, 22, "rings", 0.5], drops: [3, 1, 5, "places"], sharp: [0.35, 0, 1, "sharpness"] }, glsl: `
Stuff $fn(vec3 p, float run, float w) {
  float s = 0., g = 0.;
  for (int k = 0; k < 5; k++) {
    float i = float(k); if (i >= floor($drops + .5)) break;
    vec3 c = normalize(vec3(sin(i * 2.4 + .5 + u_seed), cos(i * 1.7 + .3 + u_seed), .55 + .6 * sin(i * 3.1 + u_seed * 2.))) * .92;
    float d = length(p - c), q = exp(-d * 1.35);
    s += sin(d * $count * 2.4 - run * 7. + i * 2.) * q; g += q;
  }
  s /= max(g, .15);
  float h = .5 + .5 * s, on = mix(h, ease(.42, .58, h), $sharp);
  return Stuff(mix(.3, 1., on), .12 + .8 * on, 0., ease(.82, 1., h) * .7, -1. - patch3(p));
}` },

  orbits: { is: "rings turned round one centre, a bead on each", radial: true, params: { count: [6, 2, 12, "rings", 0.6], bar: [0.035, 0.01, 0.12, "thickness", 2], bead: [0.13, 0, 0.3, "bead", 1.4] }, glsl: `
Stuff $fn(vec3 p, float run, float w) {
  float r = max(length(p), .06), on = 0., sp = 0., id = 0., best = 9.;
  vec3 q = p / r; float a = w / r;
  for (int k = 0; k < 12; k++) {
    float i = float(k); if (i >= floor($count + .5)) break;
    float u = acos(1. - 2. * (i + .5) / floor($count + .5)), v = i * 2.39996 + u_seed;
    vec3 x = vec3(sin(u) * cos(v), cos(u), sin(u) * sin(v));
    float d = abs(dot(q, x));
    vec3 e1 = normalize(cross(x, vec3(.13, .91, .4))), e2 = cross(x, e1);
    float g = run * 2.2 * (.6 + .8 * hash(i)) * (mod(i, 2.) * 2. - 1.) + i * 2.;
    float b = length(q - (e1 * cos(g) + e2 * sin(g)));
    on = max(on, 1. - ease($bar - a, $bar + a, d));
    float bd = (1. - ease($bead - a, $bead + a, b)) * step(.001, $bead);
    sp = max(sp, bd);
    if (d < best) { best = d; id = i; }
  }
  return Stuff(max(on, sp), mix(.42 + .4 * hash(id + 2.), .95, sp), 0., sp, id);
}` },
};
