# Making a new part

A part is one file. It works with every other part, so describe only its own idea.

```js
export default {
  slot: "matter",                       // body, matter, motion, pass or measure
  name: "scales",                       // lower case letters and digits
  part: {
    is: "overlapping scales, like a roof",             // read out in the lab as the reason
    params: { count: [9, 3, 20, "rows", 0.5] },        // default, min, max, label, multiplied by this at 20 px
    glsl: `Stuff $fn(vec3 p, float run, float w) { ... $count ... }`,
  },
};
```

`$fn` is the function's name and `$count` the number; the engine gives each use its own.

| slot | write | notes |
|---|---|---|
| matter | `Stuff $fn(vec3 p, float run, float w)` | a field in the whole ball, `p` at rest, `run` how far it has travelled, `w` one pixel. Returns `Stuff(on, tone, edge, spark, id)`: solid or gap, light or dark, a drawn line, an accent, which piece. Add `u_seed` to a hash or an offset. `radial: true` when it is the same at every depth |
| motion | `vec3 $fn(vec3 p, float t)` | takes a moved point back to where it was |
| pass | `float $fn(vec3 q, float t)` | light over the matter, 1 at its front, fading behind |
| measure | `float $fn(vec3 q, Stuff s)` | the order in which the ball becomes done, 0 first to 1 last |
| body | `vec4 form(vec2 uv)` | the whole ball, linear colour times alpha. Set `skin`, call `matter()`, light it with `paint()` |

- For anything that moves, name the number that is its speed, `clock: "speed"`, and use `$clock`. Never use `t` times a speed:
  the clock is added up, so a change of speed never makes a jump.
- Colours are `c_deep c_body c_light c_spark`, `tone(0..1)` through them, and `warm()` for light. Use no other.
- `px()`, `pixel(n)`, `fine()`, `noise`, `fbm`, `hash`, `rot`, `sat` are in `engine/common.glsl` and `engine/glue.glsl`.
- Use `ease(a, b, x)` and `angle(y, x)`, not `smoothstep` and `atan`: those two are undefined for falling edges and at the middle.
- Waiting must never look like filling up. A level that rises and starts again is a false promise.
- Keep `exp()` and `pow()` arguments bounded and divisors above zero: a bad value is a black pixel, and `check` counts them.
- `node orby.mjs check --part my-part.mjs` tries it with every body and every matter.
