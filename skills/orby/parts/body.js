// What kind of thing it is: where the matter is, and what you can see of it. Each draws the whole ball.
// matter(q, w) is the matter where it has moved to; paint() lights it; done() is how far a real figure has reached.
const LAMP = `vec3 lamp = vec3(.5 * cos(u_t * .8), .3 * sin(u_t * .58 + .6), .42 * sin(u_t * .8));`;
export default {
  solid: { is: "a solid ball; the matter is its skin", params: { relief: [0.5, 0, 1, "relief"] }, glsl: `
vec4 form(vec2 uv) {
  // no early way out: the relief is read from the neighbouring pixels
  vec3 n; float a = ball(uv, n);
  skin = 1.; Stuff s = matter(n, pixel(n));
  float h = s.on * .6 + s.tone * .4;
  vec2 g = clamp(vec2(dFdx(h), dFdy(h)) / px(), -9., 9.);
  vec3 N = normalize(n - vec3(g, 0.) * $relief * .085 * fine());
  vec3 col = paint(s, N, n);
  col += warm() * (1. - s.on) * (1. - s.edge * .5) * u_lamp * .55 * done(n, s);
  return vec4(glass(col * mix(.6, 1., sat(n.z * 1.6)), n, u_glass), 1.) * a;
}` },

  shell: { is: "a hollow ball; you see through the gaps to its far side", params: { gap: [0.9, 0.3, 1, "how open the gaps are"] }, glsl: `
vec4 form(vec2 uv) {
  vec3 n; float a = ball(uv, n);
  if (a <= 0.) return vec4(0);
  ${LAMP}
  vec3 b = vec3(n.xy, -n.z);
  skin = 1.; Stuff f = matter(n, pixel(n)), k = matter(b, pixel(n));
  // the far wall, from inside
  vec3 to = lamp - b; float e = u_lamp * 1.25 * sat(dot(normalize(to), -b)) / (.22 + dot(to, to) * 1.15) * mix(.08, 1., done(b, k));
  vec3 col = mix(c_deep * .34, tone(k.tone) * (.16 + .25 * u_day + e * 1.4) + warm() * e * .7, k.on);
  col = mix(col, c_deep * .3, k.edge * .5);
  col += warm() * (k.spark * .5 + attend(b) * .3) * mix(.1, 1., done(b, k));
  vec2 g = n.xy - lamp.xy;
  float lit = mix(.12, 1., done(n, f));
  col += warm() * exp(-dot(g, g) * 7.) * u_lamp * .7 * lit + c_light * exp(-dot(g, g) * 60.) * u_lamp * .8 * lit;
  // the near wall
  vec3 near = paint(f, n, n);
  vec3 tl = lamp - n; near += warm() * f.edge * u_lamp * 1.2 / (.25 + dot(tl, tl) * 1.6) * lit;
  col = mix(col, near, mix(1., f.on, $gap));
  return vec4(glass(col * mix(.62, 1., sat(n.z * 1.8)), n, u_glass * .5), 1.) * a;
}` },

  cut: { is: "a solid cut by a plane, so the inside shows", params: { speed: [0.55, 0.1, 1.5, "speed of the plane"], face: [0.62, -1.2, 1.2, "which way it is cut"] }, clock: "speed", measures: "the solid grows back behind the plane", glsl: `
vec4 form(vec2 uv) {
  vec3 n; float a = ball(uv, n);
  if (a <= 0.) return vec4(0);
  vec3 N = normalize(vec3($face, .34, .74));
  float beat = sin($clock * 1.4);
  float c = mix(.06 + .62 * beat * (1.35 - .35 * beat * beat) + u_level * .1, mix(-1.02, 1.03, u_prog), u_known);
  float front = dot(n, N) - c, z = (c - dot(N.xy, n.xy)) / N.z;
  bool shell = front <= 0., face = !shell && z > -n.z;
  vec3 q = shell ? n : vec3(n.xy, max(z, -n.z));
  skin = shell ? 1. : 0.; Stuff s = matter(q, shell ? pixel(n) : px() / R * 1.3);
  vec3 col; float al = 1.;
  if (shell) col = glass(paint(s, n, n) * .72, n, u_glass);
  else if (face) {
    // cut stuff is shown flat and light, as a drawing shows it, with what is solid hatched
    col = mix(tone(.9), tone(s.tone * .8), s.on);
    float hatch = ease(.25, .0, abs(fract((q.x + q.y) * 13.) - .5) - .12) * s.on * fine();
    col = mix(col, tone(.12), hatch * .28);
    col = mix(col, c_spark, s.spark * .85);
    col = mix(col, tone(.04) * .7, s.edge * .85);
    col *= .82 + .3 * sat(dot(q, vec3(-.4, .7, .3)) + .5);
    col += warm() * attend(q) * .4;
  } else {
    vec3 b = tone(.4); col = glass(b, n, 1.);
    al = max(.08 + .5 * pow(1. - n.z, 2.), dot(col - b, vec3(.6)));
  }
  float e = face ? exp(-abs(length(q) - 1.) * 24.) : exp(-abs(front) * (26. + 20. * fine())) * step(-.05, front);
  e *= 1. - ease(.95, 1., u_prog * u_known);
  col += warm() * e * .75; al = max(al, e * .9);
  return vec4(col * al, al) * a;
}` },

  vessel: { is: "a glass with the matter standing in it", params: { full: [0.66, 0.2, 0.9, "how full while waiting"], round: [0.5, 0, 2, "speed of the bead on the rim"] }, clock: "round", measures: "it fills", glsl: `
vec4 form(vec2 uv) {
  vec3 n; float a = ball(uv, n);
  if (a <= 0.) return vec4(0);
  const float e = .42; float ce = cos(e), se = sin(e);
  vec3 p = vec3(n.x, n.y * ce + n.z * se, n.z * ce - n.y * se), rd = vec3(0, -se, -ce);
  float H = mix($full * 2. - 1., mix(-1.02, 1.02, u_prog), u_known), rim = sqrt(max(0., 1. - H * H));
  float bob = .05 * u_level * sin(p.x * 5. + u_t * 5.) * sat(rim * 1.5); H += bob;
  vec3 col; float al = 1., bead = 0., run = $clock * 2.6;
  if (p.y < H) {
    skin = 1.; Stuff s = matter(p, pixel(n));
    s.edge *= .8;
    col = paint(s, n, p);
    float d = angle(p.z, p.x); d = abs(angle(sin(d + run), cos(d + run)));
    bead = exp(-(H - p.y) * 14.) * (.2 + .9 * exp(-d * 1.6));
  } else {
    vec3 q = p + rd * ((H - p.y) / rd.y);
    float r = length(q.xz);
    if (r < rim) {
      Stuff s = matter(q, px() / R * 1.6);
      col = mix(tone(.3), tone(s.tone), .35 + .65 * s.on) * (.8 - .16 * q.x);
      col = mix(col, tone(.04), s.edge * .55); col = mix(col, c_spark, s.spark * .7);
      col += warm() * attend(q) * .45;
      col *= 1. - .3 * ease(rim, rim * .82, r) * ease(rim * .5, rim * .8, r);
      float qa = angle(q.z, q.x), da = angle(sin(qa + run), cos(qa + run));
      bead = exp(-abs(r - rim * .9) * 17.) * (.05 + 1.1 * exp(-mod(run + qa, TAU) * 1.1)) + 1.2 * exp(-pow(length(vec2(r - rim * .9, da * r)) * 11., 2.));
    } else { col = tone(.32 + .3 * n.y); al = .1 + .5 * pow(1. - n.z, 2.); }
  }
  col += warm() * bead * (1. - ease(.96, 1., u_prog * u_known)) * (1. + u_level);
  vec3 g = glass(col, n, al < 1. ? 1. : u_glass * .7);
  float hi = al < 1. ? max(al, dot(g - col, vec3(.6))) : 1.;
  return vec4(g * hi, hi) * a;
}` },

  cloud: { is: "no skin at all; the matter hangs in the air of the ball", params: { thick: [0.55, 0.1, 1, "how thick"], dark: [0.8, 0, 1, "how dark the air is"] }, glsl: `
vec3 air(Stuff s, vec3 q, vec3 lamp, float got) {
  vec3 tl = lamp - q; float e = u_lamp / (.25 + dot(tl, tl) * 2.4), day = sat(.5 + .6 * dot(q, normalize(L)));
  vec3 c = tone(.1 + .8 * s.tone) * (.16 + .85 * u_day * day) * mix(.55, 1.1, q.z * .5 + .5) + warm() * (e * .42 * (.3 + s.tone) + u_glow * .5 * s.tone);
  c = mix(c, tone(.04), s.edge * .5);
  c = mix(c, c_spark * (.5 + .7 * day), s.spark * .8) + warm() * attend(q) * .5;
  return mix(c_deep * .3 + c * .12, c, got);
}
vec4 form(vec2 uv) {
  vec3 n; float a = ball(uv, n);
  if (a <= 0.) return vec4(0);
  ${LAMP}
  vec3 col = vec3(0); float A = 0.;
  if (RADIAL) {
    // front to back: three cages, near sides then far sides
    for (int i = 0; i < 6; i++) {
      float R1 = i == 0 || i == 5 ? .97 : i == 1 || i == 4 ? .68 : .4, h = R1 * R1 - dot(n.xy, n.xy);
      if (h <= 0.) continue;
      vec3 q = vec3(n.xy, (i < 3 ? 1. : -1.) * sqrt(h)), m = q / R1;
      skin = 1.;
      // at its true depth, so a second stuff that is not radial is cut where the cage is
      Stuff s = matter(q, px() / R / max(abs(m.z), .2) * 1.1);
      float got = done(q, s), al = s.on * mix(.35, 1., got) * mix(.6, 1., $thick) * ease(0., .02 + px() * 3., h);
      col += (1. - A) * al * air(s, q, lamp, got); A += (1. - A) * al;
    }
  } else {
    const int S = 36; float ds = 2. * n.z / float(S), jit = hash(cell() + 3.), w = px() / R * 1.6;
    for (int i = 0; i < S; i++) {
      vec3 q = vec3(n.xy, n.z - (float(i) + jit) * ds); float r = length(q);
      Stuff s = matter(q, w);
      // about half the pieces are left out, so there is air between the rest
      float d = ease(.68, .98, s.on) * ease(1., .86, r) * (s.id < 0. ? .3 : ease(.42, .5, hash(s.id * 3.1 + 2.)));
      float got = done(q, s), al = 1. - exp(-d * ds * mix(5., 60., $thick * $thick) * mix(.3, 1., got));
      col += (1. - A) * al * air(s, q, lamp, got); A += (1. - A) * al;
      if (A > .97) break;
    }
  }
  vec2 g = n.xy - lamp.xy;
  col += (1. - A) * warm() * exp(-dot(g, g) * 9.) * u_lamp * .35;
  float dim = $dark * (.72 + .28 * pow(1. - n.z, 2.));
  // the air is done too, so a figure shows even where nothing hangs
  Stuff none = Stuff(0., 0., 0., 0., -1. - patch3(n)); vec3 mid = vec3(n.xy, 0.);
  col += (1. - A) * dim * mix(c_deep, c_body, .5 * done(mid, none) * u_known) * (.34 + .3 * sat(n.y * .5 + .5)); A += (1. - A) * dim;
  col += warm() * exp(-abs(reach(mid, none)) * 1.3) * u_known * .3 * LEAD * (1. - ease(.95, 1., u_prog)) * A;
  vec3 k = A > 0. ? col / max(A, .001) : col, o = glass(k, n, u_glass);
  A = max(A, dot(max(o - k, 0.), vec3(.6)));
  return vec4(o * A, A) * a;
}` },
};
