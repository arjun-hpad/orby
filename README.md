# Orby

Tell your agent what the wait is for. It builds a loading orb for that job and hands you the component.

![Eight orbs, each built from the sentence under it](docs/orby.gif)

Orby has no set of orbs to choose from. It reads the requirement, decides what the orb is, what it is made of, how it moves,
how light falls on it and how progress shows, and writes a shader from those decisions.

> A loader for reading 40 pages of a contract, 64 px, on our dark panel. Our brown is #c98a4b.

> Something for uploading photos, small enough to sit in a button. We know how many are done.

## Install

**Claude Code**

    /plugin marketplace add arjun-hpad/orby
    /plugin install orby@orby

**Any other agent that reads skills:** copy `skills/orby` into its skills folder.

It needs [Node](https://nodejs.org) 20.11 or newer, and Chrome or Edge to look at what it draws. There is nothing else to
install.

## What you get

- a typed React component, or plain JavaScript, with the engine beside it and no dependency
- real progress: `progress={read / pages}`. With no figure, the orb never looks as if it is filling up
- done, failed, and a live level such as a voice
- clean from 20 px up, on light and dark, in your colours
- rests when it is off screen, hidden, done or failed, and holds still for people who ask for reduced motion
- a plain ball where there is no WebGL2

```tsx
<Orb name="reading" progress={read / pages} />
```

## How an orb is made

| | comes from | |
|---|---|---|
| body | what is being done | solid, shell, cut, vessel, cloud |
| matter | what it is being done to, and how many | layers, contours, lattice, strands, grains, cells, folds, blocks, ripples, orbits, plain |
| motion | what is being done, and for how long | turn, flow, churn, twist, breathe, shuffle |
| light | the mood | a passing light, daylight, a lamp inside, its own glow |
| figure | what is being done | from the foot up, across, round, from the middle out, piece by piece |
| colour | your brand and the ground | one colour, or as many as you give |

When no part says what a job needs, a new part is one small file: [PART.md](skills/orby/PART.md).

## Without an agent

    cd skills/orby
    node orby.mjs lab
    node orby.mjs compose "building a 3D model, 4 minutes, dark, #d9643a" --out model.json
    node orby.mjs look model.json --out look.png
    node orby.mjs build model.json --files react --out orbs

`lab` writes one page where a sentence becomes an orb step by step, and every step can be changed.

## Credits

Values that glide and clocks that add up follow
[react-native-shader-orbs](https://github.com/msobkyy/react-native-shader-orbs), whose library code is MIT. None of its code and
none of its shaders are in here. The star lattice is drawn by Hankin's method, polygons in contact.

MIT licensed. The orbs you make are yours.
