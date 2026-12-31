# Painting across the grid

## ADD brief

**Outcome.** Follow the road between Studio Echo and Bresme through one luminous landscape. Read the next exposed step and the exact boundary of the Bubble on a phone even with the ordinary grid subdued.

**Authority.** The browser chapter painter and camera own this treatment. Rust still supplies the 127 cells, cost, reveal state, paths and access. Keep the saved indices, routes and movement commands in [the playable world](hex-world.md). The seven IDs and twelve compositions per terrain in [the art catalog](terrain-painting.md) remain available. No content or save changes.

**Acceptance.** Break the third protected step in the same saved corridor. A continuous road cannot authorize travel across a Bubble hole. At full coverage Studio (0, 3) to Bresme (6, 0) remains six steps of 3 km and one game hour each. Inspect in English and French at phone size and desktop zoom. The fields, woods and river should keep their shape with the grid hidden. Check that the selected hex, the trail, exposure and coverage are distinct at all scales.

**Verification.** Compare against 56ab60d. Run `npm run qa:terrain`, `npm run smoke:terrain:built`, `npm run smoke:crossing:built` and `npm run verify`. Inspect the mixed field, orientation changes, portable saves and the fallbacks in both browser engines. Recheck payload and the need for a stronger grid at close zoom on a physical phone.

## What to look for

A line of trees marks the far edge of the wheat. It crosses the cells below the lavender and stays put as the Hero travels. The mist beyond the sixth ring continues the fields but contains no extra locations. In the first crossing the orchard, stone bridge, mill, tower and Studio are still landmarks on the same roads.

- **Layering.** The new artwork uses AI-generated oil painting references with broken brushwork, warm light and cool shadows. The fields run beneath the entire world. The [wood and chalk masks](../apps/add-rpg/src/browser/campaign/terrain/groves.ts) use the actual terrain. Shared edges fill in and exposed edges break into uneven clusters. The original twelve variations in each family supply detail. The forest and cliff paintings share a 1024 × 1536 WebP with the division at row 888. Preserve that division or adjust the source rectangles. The painter crops to fit narrow and tall masks with one scale for both axes. Inspect the long strip of trees in the proof for horizontal stretching.
- **Water.** A continuous blue reflection texture follows the code-drawn bends, banks and vegetation. Reeds and trees cover inland ends. Keep the four playable river cells and their shared edge midpoints. A ford painted elsewhere would misrepresent the rules.
- **Road.** The lane comes from the worker’s ordered Bresme corridor. The [curve](../apps/add-rpg/src/browser/campaign/terrain/road.ts) passes through the center of each step. The same calculation draws the interactive route in SVG with solid protected and dashed exposed legs. The points between centers are for drawing only. The physical distance is the number of adjacent steps multiplied by the world pitch of 3 km. Small paths in the field painting confer no access.
- **Legibility.** Keep ordinary borders faint. Check the actual selection and the perimeter of protected ground against the brightest crops. If the texture cannot load, verify all 127 targets with the fallback symbols. A quiet grid should still respond to touch, pointer and keyboard.

## Repeat a saved journey

Run the following on the built chapter. To exercise a transfer, set `CHAPTER_PREVIOUS_BUILD` to the earlier browser build directory containing its own index.html. With no override the test creates both saves with the current build.

```sh
npm run smoke:landscape:built
npm run smoke:landscape:built -- --webkit
cargo test -p add-core bresme_uses_the_actual_road_and_rechecks_at_dispatch
```

Compare the six segment endpoints against the scale bar. Test recruitment one ring too early, fund the crew, let spending contract the Bubble and restore access. The trip and return each cost 360 simulation seconds. Reload at the caves. The Rust case isolates a missing protected step between safe patches.

## Mobile cost

The crossing illustration and world art together went from 1,499,364 to 1,255,308 encoded bytes. The browser requests the terrain when the world opens. The landscape is composed once per map mount. Camera movement reuses the result. Check total bytes and decoded memory separately. Cold start and texture memory still need measurement on physical devices.
