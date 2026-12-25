---
name: orby
description: Make a loading orb from a requirement - what the wait is for, what it works on, its size, ground, colours and length. The orb is built from parts (body, matter, motion, light, progress), not picked from a set, and delivered as a React component, plain JavaScript or HTML with real progress, done and failed states. Use whenever someone asks for a loader, loading animation, spinner, thinking orb, shader orb, progress orb or waiting state for a website, app or card.
---

# Orby: making a loading orb

There is no set of orbs. A requirement becomes six decisions, and the engine writes a shader from them:

| decision | it comes from | kinds |
|---|---|---|
| **body**, what kind of thing it is | what is being done | solid, shell, cut, vessel, cloud |
| **matter**, what it is made of, one or two | what it is being done to, and how many | layers, contours, lattice, strands, grains, cells, folds, blocks, ripples, orbits, plain |
| **motion**, up to three | what is being done | turn, flow, churn, twist, breathe, shuffle |
| **light** | the mood, and what draws the eye | a passing light (round, up, down, across, out, wander, none), daylight, a lamp inside, its own glow, glass |
| **figure**, how progress shows | what is being done | rise, across, round, out, each; a cut and a vessel have their own |
| **colour** | the brand and the ground | four roles: deep, body, light, spark |

`HERE` is the folder this file is in. It needs Node 20.11 and, for `look` and `check`, Chrome or Edge. No install step.

1. **Read the requirement** for the job, the thing it works on, the size, the ground, the colours, how long it takes, and
   whether the job can say how much is done. Look in the project's own code for the last ones before asking.
2. **Compose:** `node "HERE/orby.mjs" compose "reading 40 pages of a contract, 64 px on #1d2430" --says "Reading the contract" --out orbs/reading.json`.
   It prints why it made each decision. Exit code 2 means it understood neither the job nor the thing: decide yourself.
   `--take 1`, `2`, `3` are other honest readings of the same words.
3. **Question every decision.** The words are a start, not the answer. Ask of each part: does it mean this job? Would the
   person who waits here know what is going on? Change the JSON. `node "HERE/orby.mjs" parts` lists every part, its numbers
   and their ranges. Leave out numbers you do not change. `seed`, 0 to 63, is which piece of the material it is.
4. **When no part says it, make one.** Read `HERE/PART.md`, write `my-part.mjs`, and add `--part my-part.mjs` to every command.
5. **Check:** `node "HERE/orby.mjs" check orbs/*.json`. It draws at 20 px, at the recipe's size and at 160 px and reads the
   pixels back. Fix the orb, not the check.
6. **Look:** `node "HERE/orby.mjs" look orbs/*.json --out look.png`, and once more with `--only small`. Open both and judge them.
   In the sheet: three moments, 30%, 70%, done, failed. `look --say "the requirement" --takes 8` puts takes side by side.
7. **Show the person before it goes into a live screen**, moving: `build --files html`, or `lab` for the page where they can
   change each step themselves and copy the recipe back.
8. **Build:** `node "HERE/orby.mjs" build orbs/*.json --files react --out src/components/orbs`. Only the parts in use are shipped.

## In the page

```tsx
<Orb name="reading" />                          // still going, amount unknown
<Orb name="reading" progress={read / pages} />  // the real figure, 0 to 1
<Orb name="reading" state="done" />             // "failed" cuts it in two
```

- Never invent a progress figure. No real number: leave `progress` out, and the orb claims nothing.
- One orb for one wait. Say what is happening in words beside it.
- The engine already stops when off screen, hidden, done or failed, holds still for reduced motion, waits 250 ms before it
  shows, and draws a plain ball where there is no WebGL2. Add none of that again.
- Never edit `orb-engine.js` in a project. Change the recipe or the part here and build again.
