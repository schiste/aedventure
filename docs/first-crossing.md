# The road back to Studio Echo

## ADD brief

**Outcome.** An inhabited home, an exposed crossing, then a Studio the player has reached by hand. Keep exploration available after the opening. The shortest route and an explicit shortcut preserve the idle path. A returning player can reopen the landscape without risking progress.

**Authority.** Follow the [combined design skill](../.agents/skills/aedventure-design/SKILL.md) and [routing](add-capability-map.md). Rust chapter simulation owns the opening expedition, route, discoveries, completion, offline and save behavior. TypeScript projects it. Hand-authored bilingual content lives in add-content. Keep the existing campaign, map, hero and save slot. No changes to the office archive or classic game's save.

**IDs and references.** First arrival, Studio Echo, Bresme, Hero Lindquist, Julien, Marie, field walks and Tuning. Follow the [original prologue](../packages/add-content/src/content/cinematics.ts), [Hero's origin](../lore/characters/the_hero_origin.md), [geography](../lore/locations/touraine/README.md) and [creative direction](add-creative-direction-interface.md). Year 311 AS. The current journey follows the Hero's eight-hour return and commissions them to go alone. The field sketch compresses fictional distance. Intermediate stops, carried objects and dialogue are proposals.

**Scenarios.** Begin fresh in both languages, choose two different routes, interrupt at a fork, reload, enter the Studio and reopen the world. Check the shortest path, a missed landmark and a detour. Keep a direct path to the established idle start. The old save must bypass the compulsory crossing. Test a rotated phone, reduced motion and keyboard travel. Verify that safe field travel and an exposed opt-in still work.

**Verification and follow-up.** Run chapter Rust tests, a first-crossing browser replay, phone and campaign checks on the production build, docs checks and npm run verify. Record before and after plus limitations. Human recall of the cousins and recognition of the route after arrival need observation.

## Playing the opening

On a fresh slot, choose the ford or the ridge from the cave door. Tap a lit location or one of the two suggested moves. The light line records the last 64 positions, including any turns back. The travel journal keeps the order of every distinct discovery. The mill and orchard can both be visited. The final choice transfers their finds when you enter the Studio. Before finding either, Skip to Studio starts idle play immediately with no extra supplies. The shortcut disappears once it would discard a find. Returning to the Studio later never pays twice.

Production and hazards wait during the solo trip. Walking is turn-based. Departing the opening begins the normal idle clock. Returning players keep the original save, including its offline behavior. Under **Map → Bresme road** the atlas can be browsed in any order. Looking at a place here neither adds a discovery nor grants a reward. The established campaign keeps running. Use **Reels → Journal** to distinguish the earlier expedition from the places this Hero personally visited. On phones, find Reels under More.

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
