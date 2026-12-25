precision highp float;
in vec2 v;
out vec4 frag;

uniform float u_px;      // drawn size in CSS px
uniform float u_res;     // drawn size in device px
uniform float u_t;       // the form's own clock, in seconds at tempo 1
uniform float u_prog;    // 0..1, the real progress, eased; never ahead of the number it was given
uniform float u_known;   // 0..1, how far the orb is in "this much is done" rather than "still going"
uniform float u_level;   // 0..1, a live level such as a voice
uniform float u_fail;    // 0..1
uniform float u_glint;   // 0..1, one pass of light when a job finishes
uniform float u_paper;   // 0 on a dark ground, 1 on a light one
uniform vec3 c_deep, c_body, c_light, c_spark; // linear light

const float PI = 3.14159265, TAU = 6.28318531;
const float R = .88;
const vec3 L = vec3(-.46, .68, .57);

float sat(float x) { return clamp(x, 0., 1.); }
// smoothstep and atan, for every input: edges may fall as well as rise, and the middle has an angle too
float ease(float a, float b, float x) { float d = b - a; x = sat((x - a) / (abs(d) < 1e-6 ? 1e-6 : d)); return x * x * (3. - 2. * x); }
float angle(float y, float x) { return atan(y, x + step(abs(x) + abs(y), 1e-7)); }
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float hash(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }

float noise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * f * (f * (f * 6. - 15.) + 10.);
  vec2 e = vec2(0, 1);
  return mix(
    mix(mix(hash(i), hash(i + e.yxx), f.x), mix(hash(i + e.xyx), hash(i + e.yyx), f.x), f.y),
    mix(mix(hash(i + e.xxy), hash(i + e.yxy), f.x), mix(hash(i + e.xyy), hash(i + e.yyy), f.x), f.y), f.z);
}
float fbm(vec3 p) {
  float s = 0., a = .5;
  for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.03 + 7.1; a *= .5; }
  return s;
}

// which patch of the ball this is, for stuff that has no pieces of its own
float patch3(vec3 p) { vec3 i = floor(p * 2.4 + 9.); return i.x + i.y * 5. + i.z * 11.; }

// how much fine drawing this size can carry: 0 at 20 px, 1 from 96 px
float fine() { return smoothstep(20., 96., u_px); }
// this pixel of the orb itself, wherever on the shared canvas it is drawn
vec2 cell() { return floor((v + 1.) * .5 * u_res); }
// one screen pixel, in uv
float px() { return 2. / u_res; }
// a line of half width w (uv) around d = 0, never thinner than the pixels can hold
float line(float d, float w) { float a = max(fwidth(d), 1e-5); float m = max(w, a * .5); return (1. - smoothstep(m - a * .5, m + a, abs(d))) * min(1., w / m * 1.6 + .25); }

// the palette as one ramp: 0 deep, .5 body, 1 light
vec3 tone(float x) { x = sat(x); return x < .5 ? mix(c_deep, c_body, smoothstep(0., 1., x * 2.)) : mix(c_body, c_light, smoothstep(0., 1., x * 2. - 1.)); }

// is this pixel on the ball? n is the surface facing the eye
float ball(vec2 uv, out vec3 n) {
  float r = length(uv) / R;
  n = vec3(uv / R, sqrt(max(0., 1. - r * r)));
  return 1. - smoothstep(R - px() * 1.2, R + px() * .3, length(uv));
}

// glass over whatever is inside: a rim, light gathered at the foot, one highlight
vec3 glass(vec3 col, vec3 n, float k) {
  float f = pow(1. - n.z, 2.6);
  vec3 rim = mix(c_light, mix(c_body, c_deep, .35), u_paper);
  col = mix(col, rim, f * .62 * k);
  col += c_light * pow(sat(dot(n, normalize(vec3(.5, -.72, .42)))), 5.) * .16 * k * (1. - .6 * u_paper);
  // one soft window, high on the left, bent by the ball
  vec3 h = normalize(vec3(-.44, .6, .67));
  vec3 a = normalize(cross(vec3(.35, 1, 0), h)), b = cross(h, a);
  float w = length(vec2(dot(n, a) * .62, dot(n, b) * 1.5));
  float pane = ease(.3, .0, w) * step(0., dot(n, h));
  return mix(col, vec3(1), pane * pane * .62 * k);
}
