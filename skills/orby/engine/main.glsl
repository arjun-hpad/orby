
void main() {
  vec2 uv = v;
  // a failed job reads as a drawing cut in two: the halves slip along the cut
  float side = sign(uv.y - uv.x * .28);
  float cut = abs(uv.y - uv.x * .28);
  uv -= side * u_fail * vec2(.085, .024);
  vec4 c = form(uv);
  c *= 1. - u_fail * (1. - smoothstep(.03 - px(), .03 + px(), cut + .0));
  float g = dot(c.rgb, vec3(.2126, .7152, .0722));
  c.rgb = mix(c.rgb, mix(c_deep, c_body, .5) * (c.a * .35) + vec3(g) * .55, u_fail * .85);
  // finished: light crosses once
  float d = (uv.x + uv.y) * .7 - mix(-1.5, 1.5, u_glint);
  c.rgb += c_light * c.a * exp(-d * d * 22.) * .55 * step(.001, u_glint) * step(u_glint, .999);
  c = clamp(c, 0., 1.);
  c.rgb = min(c.rgb, c.a);
  vec3 s = c.a > 0. ? c.rgb / c.a : vec3(0);
  s = mix(12.92 * s, 1.055 * pow(max(s, 1e-5), vec3(1. / 2.4)) - .055, step(.0031308, s));
  s += (hash(cell()) - .5) / 255.;
  frag = vec4(clamp(s, 0., 1.) * c.a, c.a);
}
