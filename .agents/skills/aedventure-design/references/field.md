# Designing a route with incomplete information

## Layer the maps deliberately

| Scale | The player should be able to predict | Gameplay evidence |
| --- | --- | --- |
| Studio and village | Which work reaches a neighbor and what moving a worker displaces | Compare adjacent and separated lots under the same shift. Inspect a full store and a disconnected workshop. |
| Acoustic field | Whether the whole outward and return path stays under coverage | Use the Rust route, including the Studio, the target and all intervening tiles. Inspect a shadow behind a mountain and a severed relay. |
| Authored chapter | How much risk buys access to the buried reels | Cross the lit cistern without combat, then replay through the lower tunnel and retreat before banking. |
| Generated depths | When to detour for a resource, retreat or spend a turn | Compare the shortest valid solution, a greedy detour and full automation on the same seed. |
| Touraine | Where a road can extend support, where it breaks and which family claims it | Follow one settlement through a rebellion, reconciliation and an offline policy change. |

For a new landmark record location, anchor, visible silhouette, approach, local action, remembered change, outbound cue and fallback. Trace sight lines from the **phone crop**, including any fixed UI. Use value and shape first, hue and animation second. Keep an unambiguous exit. The real geography supplies names and a sense of distance. The [six-step, 18 km route](../../../../docs/hex-world.md) comes from the original playable grid. The mill and orchard are authored stops on that grid.

## Draw the decision before decorating

A useful encounter sheet has the following rows.

1. Teach. At the Studio a growing ring covers the first meadow. A short safe walk yields a banked memory. A covered journey can finish offline.
2. Contrast. An exposed destination pays more and pauses offline. Preview the entire crossing, estimated round trip, cargo and potential loss. Do not equate the destination's color with the route's protection.
3. Twist. A hill changes the cost of bringing light around a wall. A relay extends reach and consumes part of the same budget. Show the result of disconnecting that relay or spending its support before encouraging expansion.
4. Recovery. With zero spare budget, a recall, return or patient rebuild must still be legible. Test what happens if the Bubble contracts after departure. Track the fate of both cargo and the Hero.
5. Transfer. The council and the 4X map revisit the same question at a longer timescale. Which territory can you afford to support, and what is safely deferred?

Measure alternatives by different consequences. Two corridors with identical cost and outcome supply visual variety, not strategic diversity. A meaningful short loop might trade one fight for a longer exposure or a missed recovery item. For branching story, count non-dominated outcomes across reward, safety, time and future relationships. Don't collapse them into one gold equivalent unless the rules really allow conversion.

## Implementation and adversarial tests

- Use breadth-first search for equal-cost legal steps. Use Dijkstra for nonnegative travel costs if turns change by terrain. Don't use acoustic impedance as travel duration. The current model needs two breadth-first trees, one on fully stabilized cells and one on all passable cells. Prefer a legal covered route. A disconnected safe-looking endpoint is the regression example.
- Let the same authoritative planner feed the selection and dispatch. A preview is ephemeral. Revalidate it at departure, including exposure consent. Serialize the committed path, direction and cursor so the return follows the original route across save/load. Never backfill a route from a screenshot.
- Crossing a world hex costs one game hour. An idle search currently takes 60 seconds per normal step. Three outbound edges and three back cost six minutes and cover 18 km. Check the saved cursor at 59 and 60 seconds and a one-step round trip at 119 and 120. Forced return can take longer. Compute value from the actual rules, not from detour length. On the board, distinguish current position, planned route, previously searched cells, active relays and the next available destination.
- At zero coverage, verify that a named nearest-safe button disables rather than silently selecting danger. At full coverage the inverse applies. Test no target, searched target, home, blocked goal, unsupported endpoint, route around a wall, interrupted return, recall before the first step, exhaustion and shrinking coverage.
- Validate a language-independent alternate selection path with native controls. A player should preview without moving and choose without color, fine pointing or sound. Test one-handed reach and keyboard focus after accounting for the mobile bottom bar. Include previous-cycle saves and variable height text.

## Failed entries and alternate exits

Track each local interaction from unloaded to loading, then ready or unavailable. A missing area must leave the Studio, another destination and existing progress accessible. After the first failed Village download, exiting and entering again reproduced the rejection. A reload restored Chromium but WebKit reused a failed module preload. Omitting that one speculative fetch per area allowed a real retry.

Run `npm run smoke:recovery:built` in Chromium and repeat with `-- --webkit`. Block one area script and a different area's stylesheet. Leave for Reels, return, turn the phone and retry. Simulate an unreachable page and a rejected write. Either should leave the running game intact. Restore connectivity and storage, verify a fresh checkpoint, the correct destination, locale and original chapter. Reload once more. A one-shot recovery must not trap the player. A successful document check cannot guarantee connectivity for later downloads. Track that residual risk separately.

In a retired version, a failed stylesheet left labels in the DOM while the pins were out of place. On the current map verify ten interactive sites, 127 hexes and no duplicate atlas. Assert a computed layout property and actual hit region after recovery. Keep failed areas distinct so another door still works. For one-shot retries, test that a failed write or a second tap cannot discard the active game.

## Zoom without losing a decision

Use the overview to answer “where is home and where does protection end?” and close inspection to answer “can I go there and get back?”. Preserve the selected world ID across zoom, a changing Bubble and reading a journal or dispatch. A small overview mark needs a larger equivalent control. Test every marker center in the overview and measure the focused cell at inspection scale. Use Home, directional focus and the location selector as well as a direct tap. Keep inspection distinct from dispatch. Show an unreachable cliff and an exposed expedition without making either a default commitment.

Run `npm run smoke:design:built` for the continuous frontier and `npm run smoke:crossing:built` to select the cave, view the old journey, then return to the same selection. Compare the first frame with the most crowded overlay. One clear map can turn unreadable when its path, names and traveller appear together.

Test the production build again after changing what loads first. One small entry bundle left the journal dependent on a failed Village import. Another mounted the title screen over a perfectly valid chapter. Assert the active root, inspect the actual asset requests and open a second area while the first is still unavailable. The player must still be able to export a save.

## Test a decision across screens

Start with the exact words a player could use. “I want my village to gather while I’m gone.” Record the first available action, the price and what will still be true after leaving the screen. Then deliberately arrive *too early* and repeat when funded. A player following the same link should find the same destination in both states.

1. For each primary action, compare waiting, ready, exhausted, unaffordable and dangerous states. Use emphasis for the useful action now. A cost that is already accumulating should look like progress. Name what a risky action could take. Let the player inspect a plan without committing it. Check the underlying inventory and selection before and after the preview.
2. Follow the actual link, then inspect `document.activeElement`. Calling `focus()` in the test hid a broken link to the flywheel. Do this before the automation can scroll the destination into reach. Check both edges and the center against `elementFromPoint`, including fixed bars. Re-run after a language change and a rotation. Open another room, dismiss its menu and go back to the original selection.
3. For an atlas, count reachable centers and label collisions on *every selected location*. A clear default view can still cover a neighbour on selection. Preserve the playable extent while resizing text. For small map points offer zoom or roomy controls that reach the same decisions. Do not equate reach with comfort.
4. Predict the return in words using only the screen. Separate real absence, credited production, net stock change and remaining danger. Compare against the worker after a brief absence, an absence beyond the cap, full stores and a plan that spends while away. Verify that time stays stopped while reading and that safe exit retains the order.
5. Turn off color, sound and motion cues in turn. Can you distinguish a selected recording from an unanswered one? Can you find the next move without hearing or seeing a flash? Announce discrete changes. Avoid reading every production tick aloud. Verify the spoken result on a device before claiming assistive technology coverage.

See [the interface review](../../../../docs/interface-audit.md) for before and after measurements, a test script and the limits of automated checks.

## Compose a landscape that preserves the rules

Review the [painted landscape](../../../../docs/terrain-painting.md) at three distances. In the overview trace a connected river and follow the forest edge without reading text. At travel scale identify the first exposed step, the selected hex, the Hero and the return route. At close zoom inspect cliff tips, bank curves, the ends of painted paths and the corners where three different terrains meet.

- Pair the twelve compositions within each world terrain family by shared edge. Use a continuous underpainting and matching lighting. Keep ports and tangents exact on water. Check all six directions and then read a mixed neighborhood. A seam test can pass while a river still looks like a pipe.
- Compare play against the actual 127-cell save. A gallery may show twelve Studio designs and twelve cave designs. The opening world has one of each and no ridge tiles. Preserve each identity through idle ticks, Bubble growth, reload and camera changes. Never introduce extra geography to showcase an asset.
- Keep gameplay in the world model. A farm lane through wheat has no bearing on whether a third exposed step is safe. Confirm this by previewing a route across a Bubble hole. Inspect the same selection when a sheet fails to load.
- Use `npm run qa:terrain` to check the artwork and `npm run smoke:terrain:built` on the playable build. Compare first arrival bytes and memory on a small phone. The visual layer should move with the camera without repainting every tile for an idle tick.

For an art change, trace a single hedge across at least three hexes with the grid visually suppressed. Follow it through a pan, then look for the actual river crossing and the end of safety. The decorative paths can continue beyond protection. Only the worker’s trace decides where a party can go. [Repeat the saved journey](../../../../docs/continuous-landscape.md#repeat-a-saved-journey) with `CHAPTER_PREVIOUS_BUILD` set to the last release. Compare each leg’s two endpoints and the cost of the trip, never the number of intermediate drawing samples.

## Check the page and the map together

Use the [shared design contract](../../../../docs/studio-interface.md). Inspect the lower-right controls on the road, at the quiet Studio and immediately after cleaning. Rotate a 320 × 568 device without resetting the save. Test both edges of the primary action before the runner scrolls. A visible secondary action can hide the actual decision. Check both header labels and map accessibility text against the worker's unlocks. Repeat in French and English.
