# A world you play on

See [the painted landscape](terrain-painting.md) for the twelve compositions per terrain family, the current world distribution and the visual checks.

## ADD brief

**Outcome.** The player follows the Hero on an edge-to-edge map, touches a site and acts there. The opening, shelter, inhabitants, expeditions and story belong to the same world. No destination bar or separate narrative mode.

**Authority.** The [playable world](hex-world.md) and add-core retain all contracts. Studio Echo (0, 3) to Bresme (6, 0) costs six steps, 18 km and six Hero hours. Access requires continuous coverage. The browser owns presentation, camera and inspection only. Keep all existing chapter, crossing, site, tile, action and save IDs. No simulation or balance changes.

**Acceptance.** Choose a fork, restore from the Studio hex, grow the Bubble and call the survivors. Inspect a distant site without granting access. Follow the Hero into Bresme and return. Open a workshop, issue orders, survey, manage a settlement, export and recover a save without a destination switcher. Dismissing an interaction leaves the map ready for play. Test small phones, rotation, keyboard and desktop in both languages.

**Verification.** Rebuild the app and run chapter browser journeys, docs check and npm run verify. Re-check previous saves. Follow up with player observations of which sites are discovered first.

## What stays on the map

The painted crossing uses the Hero’s existing route and choices. After entry into the Studio, the [painted ground](continuous-landscape.md) and a single interactive SVG share one camera. Select a hex to see local choices, dismiss the details to inspect the land, and drag, pinch or zoom without moving the Hero. The map keeps its identity while you inspect a household, manage a convoy, read a recording or run a dungeon. Interiors keep their own rules and scale. The earlier destination switcher and regional atlas are retired.

| Gesture | Result to verify |
| --- | --- |
| Tap Studio Echo | Investigate the floor, follow the wire and clear the moss. Beat the drum, restore the Studio and meet the crew. |
| Inspect Bresme | See the cost of the same six steps. Recheck access before travel or entry into the depths. |
| Inspect a named settlement | Its story, local costs, faction and supply line appear together. Inspecting its ground also permits ordinary field orders. |
| Inspect open ground | Preview a path, choose whether to risk exposure and check the return before leaving. |
| Choose Walk here | The [Hero](on-foot.md) spends the shown turns, stays there and can resume on the next launch. |
| Zoom closer | Lanes and named landmarks appear. In detailed hexes the same camera reveals 500 m ground. Select a dry section, walk and zoom out without changing the enclosing hex. |
| Revisit the first crossing | Read the prior route. Close the log at the same selected hex, with no second reward. |
| Restore after a failed download | Reopen the action and selected site once. Never reroute the next launch. |

## Regression examples

A simulation tick during an inspection once returned the player to the Studio even while they were reading the record. Observe changes in scene and walking state, rather than a new snapshot object. On a marked hex an active scout once yielded to settlement details and hid recall. The active field order must retain its controls. Keep the two cases in the crossing and campaign journeys. After a viewport change, test the bottom edge of both repair and play with hit testing before a tool scrolls either into reach.
