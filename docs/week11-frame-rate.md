# Week 11: cheaper walls

December 2026. Built on `dev` at 61255f4 (after #31 and #37).

## Why

[Week 9](week9-frame-rate.md) fixed the frame rate standing in a room, but the Poco stayed at about
40 fps with a work open, and neither the ceiling nor the particles explained it. With a work open the
walls fill most of the screen, and they were a lit `MeshStandardMaterial`: full PBR, light and
environment-map shading on every pixel, the same cost the ceiling had.

## What changed

Each wall is rendered with the same lit material into a 256x128 texture, and drawn unlit from it
(`src/gallery/wallBake.ts`). The walls have a faint sheen that depends on where the visitor stands, so
the picture is taken from the visitor's eye, and taken again when they have moved 2 cm or the theme
changes. Standing still costs nothing extra. During the opening reveal, and in a browser without
float render targets, the walls are lit live as before.

| Address | What it draws |
|---|---|
| `?fps` | The new walls, plus the frame-rate recorder |
| `?fps&walls=lit` | The old live-lit walls (the *before*) |

## Laptop check (software renderer)

Headless Chromium with SwiftShader, Room 8, 390x844 at the capped pixel ratio of 1.75. Median time to
render one frame. SwiftShader is far slower than a phone: this shows which version costs less, not
what a phone's frame rate will be.

| Room 8 | Old walls | New walls | Change | New walls, retaken every frame |
|---|---|---|---|---|
| Standing | 197 ms | 148 ms | -25% | 155 ms |
| Viewing, back wall (#85) | 274 ms | 158 ms | -42% | 172 ms |
| Viewing, side wall | 277 ms | 189 ms | -32% | 202 ms |

**Same look:** old and new were compared pixel by pixel in all nine themes, in those three views. The
largest difference anywhere was 1 step of 255.

## Phone

To be filled in from the live site: Room 8, about 10 s standing, then 10 s viewing one work.

| Phone | Walls | Standing | Viewing a picture |
|---|---|---|---|
| Galaxy A17, Chrome | before (`?fps&walls=lit`) | | |
| Galaxy A17, Chrome | after (`?fps`) | | |

## Checks

On a local build of this branch:

- `npm run walk`: **PASS**. 232 picture files, 10 rooms at both sizes, a fly-in in every room, 0 blank
  works. Peak wall-art GPU memory 19.3 MB at phone size, 20.9 MB on desktop.
- `npm run pass`: **PASS**, 62 of 62.
- Run one at a time. With another software-rendered check running beside it, the walk can report "did
  not fly in" in rooms 7 and 8, because it waits a fixed 3 s. The old walls do the same.

## Not tested

A real VR headset. In VR both eyes share one picture of each wall, so the sheen is the same in both.
