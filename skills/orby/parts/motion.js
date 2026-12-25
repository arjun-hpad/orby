// How it moves. Each takes the point back to where it was, so the matter is only ever described at rest.
// `flow` moves the matter along itself: courses climb, runners run, rings spread.
export default {
  turn: { is: "it turns", params: { speed: [0.2, -1.5, 1.5, "turning"], tilt: [0.35, -1.5, 1.5, "tilt"] }, glsl: `
vec3 $fn(vec3 p, float t) { p.yz = rot($tilt) * p.yz; p.xz = rot($clock) * p.xz; return p; }`, clock: "speed" },
  flow: { is: "the stuff runs along itself", params: { speed: [0.5, -2, 2, "running"] }, run: true, glsl: `
vec3 $fn(vec3 p, float t) { return p; }`, clock: "speed" },
  churn: { is: "it is stirred", params: { speed: [0.5, 0.05, 2, "stirring"], amount: [0.4, 0.05, 1, "how much"] }, glsl: `
vec3 $fn(vec3 p, float t) {
  float s = $clock, a = $amount * .42;
  p += a * sin(p.yzx * 2.1 + vec3(s, s * .83 + 2., s * 1.21 + 4.));
  p += a * .5 * sin(p.zxy * 3.7 + vec3(s * 1.3 + 1., s * .9, s * 1.1 + 3.));
  return p;
}`, clock: "speed" },
  twist: { is: "it is wrung", params: { speed: [0.5, 0.05, 2, "wringing"], amount: [1.4, 0.2, 4, "how far"] }, glsl: `
vec3 $fn(vec3 p, float t) { p.xz = rot(p.y * $amount * sin($clock)) * p.xz; return p; }`, clock: "speed" },
  breathe: { is: "it breathes", params: { speed: [1.1, 0.1, 4, "breathing"], amount: [0.12, 0.02, 0.4, "depth"] }, glsl: `
vec3 $fn(vec3 p, float t) { return p * (1. - $amount * (.5 + .5 * u_level) * sin($clock - length(p.xy) * 2.2)); }`, clock: "speed" },
  shuffle: { is: "slices turn a quarter at a time", params: { speed: [0.7, 0.1, 2.5, "moves"], slices: [3, 2, 6, "slices"] }, glsl: `
vec3 $fn(vec3 p, float t) {
  // four moves out and the same four back, so it always comes home and nothing ever jumps
  float s = mod($clock, 9.), n = floor($slices + .5);
  for (int k = 3; k >= 0; k--) {
    float i = float(k), h = hash(i + 1.), ax = mod(i, 3.);
    float e = ease(0., .75, s - i) - ease(0., .75, s - 7. + i);
    vec3 q = ax < 1. ? p : ax < 2. ? p.yzx : p.zxy;
    if (floor((q.y * .5 + .5) * n) == floor(h * n)) q.xz = rot(PI * .5 * e * (h > .5 ? 1. : -1.)) * q.xz;
    p = ax < 1. ? q : ax < 2. ? q.zxy : q.yzx;
  }
  return p;
}`, clock: "speed" },
};
