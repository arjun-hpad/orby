// How a real figure shows: the order in which the ball becomes done, 0 first to 1 last.
export default {
  rise: { is: "from the foot up", params: {}, glsl: `float $fn(vec3 q, Stuff s) { return q.y * .5 + .5; }` },
  across: { is: "from side to side", params: {}, glsl: `float $fn(vec3 q, Stuff s) { return q.x * .5 + .5; }` },
  round: { is: "round like a clock", params: {}, glsl: `float $fn(vec3 q, Stuff s) { return fract(angle(q.x, q.y) / TAU + 1.); }` },
  out: { is: "from the middle out", params: {}, glsl: `float $fn(vec3 q, Stuff s) { return dot(q.xy, q.xy); }` },
  each: { is: "piece by piece", soft: 0.5, params: {}, glsl: `float $fn(vec3 q, Stuff s) { return fract(s.id * .618034 + .37); }` },
};
