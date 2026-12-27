# The road back to Studio Echo

## ADD brief

**Outcome.** An inhabited home, an exposed crossing, then a Studio the player has reached by hand. Keep exploration available after the opening. The automatic walk takes every step of the shortest route for idle players. A returning player can reopen the landscape without risking progress.

**Authority.** Follow the [combined design skill](../.agents/skills/aedventure-design/SKILL.md) and [routing](add-capability-map.md). Rust chapter simulation owns the opening expedition, route, discoveries, completion, offline and save behavior. TypeScript projects it. Hand-authored bilingual content lives in add-content. Keep the existing campaign, map, hero and save slot. No changes to the office archive or classic game's save.

**IDs and references.** First arrival, Studio Echo, Bresme, Hero Lindquist, Julien, Marie, field walks and Tuning. Follow the [original prologue](../packages/add-content/src/content/cinematics.ts), [Hero's origin](../lore/characters/the_hero_origin.md), [geography](../lore/locations/touraine/README.md) and [creative direction](add-creative-direction-interface.md). Year 311 AS. The current journey follows the Hero's eight-hour return and commissions them to go alone. Follow [the playable world](hex-world.md) and its original game scale for travel and access. The earlier geographic prototype has a different origin and scale. Intermediate stops, carried objects and dialogue are proposals.

**Scenarios.** Begin fresh in both languages, choose two different routes, interrupt at a fork, reload, enter the Studio and reopen the world. Check the shortest path, a missed landmark and a detour. Keep a direct path to the established idle start. The old save must bypass the compulsory crossing. Test a rotated phone, reduced motion and keyboard travel. Verify that safe field travel and an exposed opt-in still work.

**Verification and follow-up.** Run chapter Rust tests, a first-crossing browser replay, phone and campaign checks on the production build, docs checks and npm run verify. Record before and after plus limitations. Human recall of the cousins and recognition of the route after arrival need observation.

## Playing the opening

Studio Echo is at (0, 3) on the playable 127-cell world. Bresme is at (6, 0). One adjacent step travels **3 km in one game hour**, charged as 60 seconds on the existing world clock. The solo journey opens in a close view of this same map with the playable approach highlighted. Select a neighbouring hex or one of the two suggested moves. The camera may change size, but each hex remains regular and costs the same hour. The score, background painting and dialogue never determine which moves are legal.

The direct route retraces the [original movement test](../crates/add-core/src/lib.rs). From Bresme, pass (5, 0), (4, 1), (3, 1), (2, 2), (1, 2) and (0, 3). This is the same continuous road the Bubble must protect when the first residents make their journey. The displayed distance follows the shortest available road to the Studio. Hours count real steps including backtracking. The Hero’s exposure depends on shelter at the departure hex, the Bubble and the one-time proving restore. Exposure and the clock advance on each step. Reading, closing the tab and waiting offscreen leave the player at the last decision. Studio production starts after entry.

The opening offers three ways through the valley. The mill and orchard can both be visited on a detour.

| Route from Bresme | Game hours | Studio supplies on arrival |
| --- | ---: | --- |
| Auto-walk or manual primary path | 6 | 4 Bassline |
| Ford, hollow lane, marker, mill, gate and Studio | 6 | 4 Bassline and 2 Chorus |
| Ridge, tower, yard, wall, orchard and Studio | 6 | 7 Bassline |
| Ford, lane, marker, mill, cart track, orchard and Studio | 7 | 7 Bassline and 2 Chorus |

Auto-walk resolves actual moves with the same clock, tile visits and exposure. Stopping auto-walk finishes the current turn. Resume it from any fork. The Studio can only pay out once. Repeating a stop never duplicates an item. Before a risky detour can strand the Hero, the simulation narrows choices to moves that leave enough protection for a path home. A blocked hex removes that option from both automatic and manual travel.

Consult the Lindquist map under Belongings to review the route without moving the Hero, collecting extra finds or changing the saved ledger. The established idle campaign continues. The journal under the book icon distinguishes the earlier three-person expedition from the places this Hero personally visited.

Older saves retain location IDs, finds and the journal. A player already in the Studio stays there. A player partway across resumes at the matching landmark on the playable grid. The former route is preserved as a historical list. No line or distance is invented for historical jumps between markers. From the first new step onward, only adjacent open world hexes count.

## Earlier evidence on the playable grid

See [One world](one-world.md) for the current opening and the checks that replaced the separate crossing view.

- `cargo test -p add-core --lib chapter::crossing` covers the original six steps, automatic and manual exposure parity, a blocked road, stale and illegal steps, the last viable retreat, one-time finds and migration from the old journal.
- `npm run smoke:crossing:built` and the same check with `-- --webkit` exercise touch, keyboard, French and English. They compare each recorded move to the Hero’s saved axial coordinates, the one-hour clock charge and the true neighbor distance. They also check regular hex pitch, 127 underlying world cells, 13 authored stops, a missing background, a rotated fork and a return from the read-only atlas.
- In a same-origin Chromium upgrade from version 5, the old mill visit resumed at (2, 1). The old jump to Studio Echo was unavailable. The Hero stepped to (1, 2), reloaded and entered (0, 3). The journal retained the old four positions and the two new steps. Those steps cost 120 seconds of game clock and the mill paid two Chorus once.
- These checks exercise the opening corridor. The full world is available on the subsequent field map. Character silhouettes and the clarity of the first choice on a physical phone still need observation.

## Historical review of revisions 4 and 5

The measurements and routes below describe the retired landmark graph. Use the current rules above and [the new replay](../scripts/chapter-crossing-smoke.cjs) for development.

## Review 1 · What went missing

The existing mobile test began with the repair offer already in reach. A successful tap on Play could hide the disappearance of a core action. In revision e8a0635, no surface movement separated the first frame from the Studio. The original game made the Hero leave the caves.

The new scene shows home and the goal together. The first turn changes the location and the available paths. Muted play retains the broken arch, the distant towers and the return sheet. With sound enabled the cave drum falls away as the Hero leaves. A second departure fits the chronology of Year 311 AS. The cousins died on the earlier attempt. The mill, orchard, tower, route sketch, signature boxes and character details are authored proposals. The painting is an original AI-assisted illustration and has no geographic scale. The existing regional atlas retains its sourced geography.

| Route taken | Travel turns | At the first repair offer | Lasting evidence |
| --- | ---: | --- | --- |
| Skip immediately | 0 | 4 Bassline, 0 Chorus | The shortcut and only the cave visit |
| Ford, marker, mill, Studio | 4 | 4 Bassline, 2 Chorus | The copper wire sounds on the console |
| Ridge, tower, orchard, Studio | 4 | 7 Bassline, 0 Chorus | The orchard rhythm calls to the Crystal |
| Orchard, mill and repeated visits | 5 or more | 7 Bassline, 2 Chorus | Both objects, one journal entry per discovery |

The entry button is separate from movement. The chapter still offers an immediate active phrase worth 4 Bassline or the option to wait. Neither path through the valley is timed. The experience costs four turns on a short route and one explicit entry. One tap bypasses it. Will players grasp what the drum is holding back before they leave?

## Review 2 · Keep the map legible in motion

The live map at the caves measured 375 × 431 in English, 390 × 544 and 320 × 312 in French. The desktop map measured 691 × 768. These are CSS pixels at the initial frame. On the ridge a French tower caption overlapped the traveller even though every center passed a tap test. Moving it up obscured the orchard. A lateral label and a separate orchard anchor keep both free. The replay now checks marker centers, target dimensions, visible captions and avatar intersections on both routes and when viewing the atlas. It rotates at the first fork and checks that progress survives an eight-hour simulated absence.

A similar check in the acoustic field grew visible terrain at 320 × 568 from 125 to 222 px. The covered scouting action ended at y=481 before navigation at 509. All 127 hex centers could be hit in overview. Zoom, keyboard inspection and the selector provide larger ways to inspect a cell. Opening the atlas while inspecting cave 87 now preserves that selection and returns focus to the road button. Can someone new use the horizon and the Bubble boundary to explain the difference between the two map scales?

## Review 3 · Restore access after a failure

The painted valley is independent of route geometry. With the image request blocked the player could still leave the cave, choose the other bank and take the shortcut. That save contained exactly three real visits.

A test build that deferred classic game code introduced an unexpected dependency from Reels to Village. When the Village download failed, the player lost access to the portable save. Moving recording data to a separate content module isolated the two. A second build shared a startup helper with the classic title screen, which intercepted input even when the chapter action was present. A named chapter entry point now loads only the intended game. Regression checks inspect requests, the rendered root and the actual element under the tap. Both browser engines reproduced the failures and passed the corrected recovery path.

The previous public build loaded 2,158,318 bytes before its first decision. This release loads 2,048,837 before the first move. Estimated gzip changed from 1,057,586 to 1,061,525 bytes. This is a local response inventory, not a radio latency measurement. The Studio painting loads on entry. The whole catalog still fails four strict limits. Measured again with the same script, the earlier release already exceeded the compressed JavaScript budget as well as the three breaches in the previous write-up.

| Full catalog measure | Prior build | This build | Budget |
| --- | ---: | ---: | ---: |
| JavaScript | 2,196,436 | 2,213,116 | 2,050,000 |
| JavaScript gzip | 603,289 | 610,802 | 600,000 |
| Non-audio assets | 6,872,724 | 7,399,959 | 4,205,000 |
| Non-audio gzip | 4,179,542 | 4,677,524 | 1,470,000 |

Run `npm run smoke:crossing:built`, `npm run smoke:design:built` and `npm run smoke:recovery:built` against a built chapter in Chromium and repeat each with `-- --webkit`. Run `npm run smoke:campaign:built` for the campaign. For the upgrade test, serve the previous build at the same origin, repair the Studio, switch to this build, reload and inspect the scene, Hero, memory, cycle, repair and portable save. The old route is unknown. A prior save never acquires invented memories.

Human follow-up should start with the five-second observation in the [exploration guide](../.agents/skills/aedventure-design/references/exploration.md). Does the last door feel like leaving home? A physical iPhone, a slow connection and an uncoached player's reaction remain untested.
