# Working on Orby itself

To use it, read `skills/orby/SKILL.md`. To change it:

    cd skills/orby && npm run check

The check needs Chrome or Edge. It runs headless and opens nothing.

- **Orby makes orbs; it does not hold a set of them.** Never add a finished orb. Add a part, as `skills/orby/PART.md` says.
- `parts/*.js` are the parts. `engine/glue.glsl` joins them, and `source()` in `engine/orb-engine.js` writes the shader of a recipe.
- `engine/compose.js` holds the words: `JOBS` decide body, motion, light and figure, `STUFF` decides matter.
- `engine/orb-engine.js` is a template: its `@@` marks are filled in by `engine()` in `orby.mjs`.
- The engine file is `orb-engine.js`, never `orb.js`: beside `Orb.tsx` that is one name on Windows.
- The measuring pages switch `KHR_parallel_shader_compile` off, because headless virtual time outruns a real compile.
- With `CI` set, Chrome draws in software and the time a frame takes is not judged.
- No dependency. No shader or code from another library goes in.
- Raise `version` in `.claude-plugin/plugin.json` with every release, or installed copies do not update.
