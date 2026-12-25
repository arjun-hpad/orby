// What draws the eye while nothing is known: light passing over the matter. 1 at its front, fading behind.
export default {
  none: { is: "no light passes", params: {}, glsl: `float $fn(vec3 q, float t) { return 0.; }` },
  round: { is: "a beam goes round", params: { speed: [0.9, 0.1, 3, "speed of the light"], trail: [0.6, 0.1, 1, "trail"] }, glsl: `
float $fn(vec3 q, float t) { float d = mod($clock - angle(q.x, q.z), PI); return exp(-d * mix(6., 1., $trail)) + .8 * exp(-(PI - d) * 40.); }`, clock: "speed" },
  up: { is: "a level of light climbs", params: { speed: [0.5, 0.1, 2, "speed of the light"], trail: [0.5, 0.1, 1, "trail"] }, glsl: `
float $fn(vec3 q, float t) { float d = mod($clock - q.y, 2.6); return exp(-d * mix(9., 1.8, $trail)) + .8 * exp(-(2.6 - d) * 30.); }`, clock: "speed" },
  down: { is: "a level of light sinks", params: { speed: [0.5, 0.1, 2, "speed of the light"], trail: [0.5, 0.1, 1, "trail"] }, glsl: `
float $fn(vec3 q, float t) { float d = mod($clock + q.y, 2.6); return exp(-d * mix(9., 1.8, $trail)) + .8 * exp(-(2.6 - d) * 30.); }`, clock: "speed" },
  across: { is: "a front of light crosses", params: { speed: [0.6, 0.1, 2, "speed of the light"], trail: [0.5, 0.1, 1, "trail"] }, glsl: `
float $fn(vec3 q, float t) { float d = mod($clock - q.x, 2.6); return exp(-d * mix(9., 1.8, $trail)) + .8 * exp(-(2.6 - d) * 30.); }`, clock: "speed" },
  out: { is: "light spreads from the middle", params: { speed: [0.5, -2, 2, "speed, or inwards"], trail: [0.5, 0.1, 1, "trail"] }, glsl: `
float $fn(vec3 q, float t) { float d = mod($clock - length(q.xy) * 1.1, 1.5); return exp(-d * mix(10., 2., $trail)) + .8 * exp(-(1.5 - d) * 30.); }`, clock: "speed" },
  wander: { is: "a spot of light wanders", params: { speed: [0.7, 0.1, 3, "speed of the light"], trail: [0.5, 0.1, 1, "size"] }, glsl: `
float $fn(vec3 q, float t) { float s = $clock; vec2 c = vec2(.62 * sin(s * 1.3), .55 * sin(s * .9 + 1.2)); float d = length(q.xy - c); return exp(-d * d * mix(26., 4., $trail)); }`, clock: "speed" },
};
