# The land around Studio Echo

## ADD brief

**Outcome.** Read the Bubble, route and terrain on one light, continuous painted landscape. Each of the seven existing world tile families has twelve authored compositions. Changing the camera or the state of a tile must never reshuffle the artwork.

**Authority.** The catalog in `packages/add-content/src/content/tiles.ts` defines the seven stable IDs. The browser composes the visual layer from those IDs and the existing axial grid. Rust owns every movement, site, cost and save. This change has no new gameplay content or blockers.

**IDs.** tile.plains_open, tile.scrub_patch, tile.ridge_line, tile.mountain_wall, tile.river_shallows, tile.base_core and tile.survivor_cave.

**Acceptance.** Compare all twelve views per family. Check shared edges and uninterrupted water, the original 127 cells, Studio (0, 3) to Bresme (6, 0) in six steps and six Hero hours, and the locked third step across a hole. Inspect the same selection when panning, zooming, reloading and changing Bubble coverage. Preserve the full-screen map and the painted prologue.

**Verification.** Exercise the terrain renderer with all variants, run the chapter interface and crossing journeys with Chromium and WebKit and run npm run verify. Recheck readability of landmarks in a crowded Bubble and the cost of the new art on phones.

See [Painting across the grid](continuous-landscape.md) for the current landscape treatment and the saved-game test.

## How the ground is built

The catalog supplies the terrain ID of each axial cell. The [paint plan](../apps/add-rpg/src/browser/campaign/terrain/variants.ts) orders those cells deterministically, scatters the first twelve illustrations of a family and then favors less-used compositions farther from their last appearance. The same saved geography keeps its art when its input order changes, another ring opens or the player switches language. A different set of cells can give a different layout. No variant is written into a save.

| Family | Art | Cells here | Distinct here |
| --- | --- | ---: | ---: |
| Plains | Meadows, upper half | 81 | 12 |
| Scrub | Meadows, lower half | 28 | 12 |
| Ridge | Limestone, upper half | 0 | 0 |
| Mountain wall | Limestone, lower half | 12 | 12 |
| Shallows | Twelve courses and bank details in code | 4 | 4 |
| Studio Echo | Sanctuaries, upper half | 1 | 1 |
| Bresme | Sanctuaries, lower half | 1 | 1 |

The radius-six disk never reaches the ridge predicate. The Studio and cave are unique landmarks. Inspect the remaining designs on the review sheet without adding sites or changing the cost of a crossing. The opening still has its own continuous illustration with the same axial geometry.

The six land sets are original AI-generated paintings prepared as three WebP sheets. The meadow and limestone sheets are 768 × 512 pixels. The two landmark sets share a 1152 × 768 sheet. Each family has two rows of six square plates in reading order. To replace one plate keep the center of the silhouette clear, match the upper-left light and meadow colors, let ground reach all edges and leave room for feathering. Check the plains names in both languages in the inspector. Preserve stable landmarks at the Studio and cave. A drawn path, bridge, wall or building must never imply an extra legal move.

The [painter](../apps/add-rpg/src/browser/campaign/terrain/landscape.ts) lays fields beneath the disk, shapes woods and escarpments from the cell data, blends the plates, then paints streams, the road, landmarks and light. [Water](../apps/add-rpg/src/browser/campaign/terrain/water.ts) takes its exits from river neighbors. Across each shared edge the paths meet at the midpoint and agree in direction and width. A mouth in an inland hex gets a wooded spring or shallow pool. Costs, coverage and the exact route come only from the simulation.

The six landscape files total 948,148 bytes. They load on the field. The map uses one 2464 × 2112 backing canvas (about 20 MiB in RGBA, excluding decoded images and browser overhead). Zoom and pan move it with the SVG. Selection, route, risk, labels, actions, Hero and Bubble stay live on top. The underlying map remains usable with vector signs if a sheet fails.

## Repeat the review

Run these commands from the repository root with Playwright and the ADD toolchain installed.

```sh
TERRAIN_PROOF=/tmp/Touraine.png npm run qa:terrain
npm run qa:terrain -- --webkit
npm --workspace @aedventure/add-rpg run build:browser
npm run smoke:terrain:built
npm run smoke:terrain:built -- --webkit
npm run smoke:landscape:built
npm run smoke:landscape:built -- --webkit
npm run smoke:crossing:built
npm run smoke:interface:built
npm run verify
```

The optional sheet uses the shipped painter. The check compares all twelve outputs per family at a fixed coordinate, reverses input order and samples 12 × 12 × 6 river joins. A pixel comparison cannot judge a convincing transition. Inspect the mixed field at overview and maximum zoom. Look for an identical skyline on adjacent tiles, mirrored river ends, roads with false exits, square crop seams and forest edges that hide Bubble holes. Test the smallest phone viewport with risk and a selection active, then follow a real route.

**Follow-up.** Measure texture memory and first field paint on a physical phone before increasing resolution. Keep the four existing size limits visible when comparing builds. The JavaScript and combined non-audio checks still exceed their raw and compressed budgets.
