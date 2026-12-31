# Walking through Touraine

## ADD brief

**Outcome.** From a new or returning chapter the player can choose a destination, see a route and its risk, walk there now, continue from there, explore a local map on foot and get back to work. A tap to inspect never spends a turn. A wall must look like an obstacle at the scale of Touraine. A place should be recognizable from its silhouette.

**Authority.** As in the [capability map](add-capability-map.md), add-core owns routes, commitment, discovery, shelter, time, return, Hero assignment and save restoration. The existing WASM snapshot exposes the offered routes. The Solid chapter uses those offers on the same axial grid as [the world](hex-world.md). The [survey](living-touraine.md) contributes a compact mask of mostly submerged local sections. No network request or browser coordinate can authorize a step.

**IDs.** All 127 world indices, the six-step route from tile.base_core to tile.survivor_cave, tile.mountain_wall, tile.river_shallows and all other terrain families, region stops 0–10, Hero, field.walk, finds, travel, repeat, restore and recruit retain their meanings. No new location or resource IDs.

**Acceptance.** Inspect an adjacent hex before restoring the Studio. Walk, refresh, continue and return. Confirm time, exposure, discoveries, gates, preserved saves, no accelerated idle income and no double assignment. Try a blocked cliff, a distant risky route and a stale move. Repeat inside a detail map on the same parent. Verify scout, return and previous chapter playthrough. Inspect the southwest at phone size and overview.

**Verification.** Start with `cargo test -p add-core --lib campaign`. Rebuild WASM, run the focused chapter movement checks in Chromium and WebKit, compare old saves and run `npm run verify`. Revisit the feel of routes on a physical phone as a follow-up.

## First walk

After the first crossing, select (0, 2) just north of Studio Echo. **Walk here** shows the distance, time and exposure status before confirmation. A tap only selects, even if repeated. Each world step takes one hour in the game and two seconds of playback by default, with a one-second test speed available in settings. The Hero stays at the destination. Refresh, walk east to (1, 2) and choose **Return to Studio**. When the crew joins, a field search remains a separate timed order with cargo, recall and a return trip.

The original build let the player inspect this route but only offered a search after recruitment. It also kept the 500 m survey separate. Two regressions to test are the Hero arriving at the Studio already tired and the camera losing sight of Bresme after a drag. The six-step crossing leaves about 85% exposure. Departure from the sheltered Studio gives recovery before outdoor costs apply. Compare the projected return against the actual trip.

## Movement and access

* The worker offers routes from the Hero’s current cell, preferring sheltered paths. The preview accounts for every departure and the return reserve. Arrival reveals terrain. Manual turns leave production, orders, cooldowns and field loot on their existing clocks.
* The known-limit warning includes the reserved way home. Crossing the first limit can spend the Hero’s one-time recovery. Decline the trip to keep it. The simulation rejects a changed origin, risk or rescue condition. A route that would be fatal is unavailable. When shrinking cover leaves no safe return, the explicit emergency return costs double time and one scar.
* A stop away from home releases the Hero from Studio work. Waiting while exposed at a manual stop costs no additional exposure. A sheltered stop allows ordinary recovery. Stopping at Bresme never supplies the three connected steps needed for recruitment or opens an encounter early.
* The southwest limestone shelves are painted at a smaller scale. The blocked cells stay in the same places. A route must pass around them. Eight outlying sites now use distinct silhouettes and retain the ownership and destination flags.

## Changing scale

Pinch, scroll, use the larger screen’s zoom buttons or focus the map and press + or −. The frame button toggles the overview. At ordinary scale the target brings the opening road back into view. At close range it finds the Hero’s hex without zooming out.

Each zoom button changes scale by a factor of 1.25. Holding a key allows one repeat every 160 ms. A wheel or trackpad gesture can magnify the map by up to 18% immediately and another factor of 1.18 per 120 ms of continued input. Reversing direction responds immediately. Pinch still follows both fingertips. Moving the camera alone spends no turns.

On the opening road, keep the itinerary legible even when the player zooms in. After arrival the bundled OpenStreetMap names fade in by scale. The field and street painting blends in between 135 and 230 screen pixels per world step. Towns and villages start at 165, mills and castles at 215. The detailed canvas follows the same camera and refreshes after the gesture settles. The previous painting stays visible during a repaint.

At 245 pixels the grid appears with markers for [known sites](discoveries.md). Unexplored sections still offer travel previews. Their contents stay hidden until a walk or a lead identifies them. The grid strengthens over the next 50 pixels. Hamlet names start in four groups between 270 and 435 pixels. Smaller survey signs fade in from 315 to 405, other landmark names start at 355 and wayside names at 480. The dedicated magnifier always opens at full detail. These display thresholds never reveal hidden ground or grant movement rights.

At 245 pixels a 500 m step spans about 41 pixels. The [25 eligible hexes](living-touraine.md) reveal the same clipped grid in place as in the magnifier. Both use the compiled section coordinates. Walk within the current parent or walk to the new parent first. Entry uses the nearest dry section to the centre, preferring the west on a tie. A section at least half covered by water blocks passage. This is a conservative movement rule based on mapped cover. It cannot establish individual bridge or footpath access. Local steps do not change the Bubble, yield field cargo or cross the world boundary.

## Reproduction

Run `npm run smoke:roam:built` and `npm run smoke:zoom:built`. Repeat both with `-- --webkit`. The exercises use a fresh save, freeze idle time, verify actual persisted coordinates and compare English touch and French keyboard play. Chromium also drives two touch points across the surface and checks the pinch anchor. Run the existing interface, landscape, terrain and campaign journeys for the connected road, recruitment, field order, old saves and return.
