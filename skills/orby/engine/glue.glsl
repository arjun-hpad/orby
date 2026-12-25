struct Stuff { float on; float tone; float edge; float spark; float id; };
float skin = 0.;
uniform float u_seed, u_day, u_lamp, u_glow, u_glass;

vec3 warm() { return mix(c_spark, c_light, .4); }
// one screen pixel on the turned surface at n, in ball units
float pixel(vec3 n) { return px() / R / max(n.z, .2) * 1.1; }
//@@PARTS@@
// 0 not reached, 1 reached. With no figure everything counts as reached.
float reach(vec3 q, Stuff s) { return (u_prog * (1. + 2. * SOFT) - SOFT - order(q, s)) / SOFT; }
float done(vec3 q, Stuff s) { float x = sat(reach(q, s) * .5 + .5); return mix(1., x * x * (3. - 2. * x), u_known); }

vec3 paint(Stuff s, vec3 N, vec3 q) {
  float day = sat(dot(N, normalize(L)));
  vec3 col = tone(mix(.05, .08 + .86 * s.tone, s.on)) * (.3 + .92 * day * u_day);
  col = mix(col, c_spark * (.45 + .75 * day), s.spark * .85);
  col = mix(col, tone(.02) * .55, s.edge * .75);
  col += warm() * u_glow * s.on * s.tone * .6;
  col += warm() * attend(q) * (.16 + .74 * s.on * (.4 + s.tone));
  float got = done(q, s);
  col = mix(c_deep * (.22 + .3 * day) + col * .1, col, got);
  col += warm() * exp(-abs(reach(q, s)) * 1.3) * u_known * .55 * LEAD * (1. - ease(.95, 1., u_prog));
  return col;
}
