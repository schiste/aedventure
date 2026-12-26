# Designing a route with incomplete information

## Layer the maps deliberately

| Scale | The player should be able to predict | Gameplay evidence |
| --- | --- | --- |
| Studio and village | Which work reaches a neighbor and what moving a worker displaces | Compare adjacent and separated lots under the same shift. Inspect a full store and a disconnected workshop. |
| Acoustic field | Whether the whole outward and return path stays under coverage | Use the Rust route, including the Studio, the target and all intervening tiles. Inspect a shadow behind a mountain and a severed relay. |
| Authored chapter | How much risk buys access to the buried reels | Cross the lit cistern without combat, then replay through the lower tunnel and retreat before banking. |
| Generated depths | When to detour for a resource, retreat or spend a turn | Compare the shortest valid solution, a greedy detour and full automation on the same seed. |
| Touraine | Where a road can extend support, where it breaks and which family claims it | Follow one settlement through a rebellion, reconciliation and an offline policy change. |

For a new landmark record location, anchor, visible silhouette, approach, local action, remembered change, outbound cue and fallback. Trace sight lines from the **phone crop**, including any fixed UI. Use value and shape first, hue and animation second. Keep an unambiguous exit. The real geography supplies names and a sense of distance. The six-hex crossing is authored fiction.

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
- Local search currently takes two seconds per normal step. For three outbound edges show about 12 seconds round trip. Forced return can take longer. Compute value from the actual rules, not from detour length. On the board, distinguish current position, planned route, previously searched cells, active relays and the next available destination.
- At zero coverage, verify that a named nearest-safe button disables rather than silently selecting danger. At full coverage the inverse applies. Test no target, searched target, home, blocked goal, unsupported endpoint, route around a wall, interrupted return, recall before the first step, exhaustion and shrinking coverage.
- Validate a language-independent alternate selection path with native controls. A player should preview without moving and choose without color, fine pointing or sound. Test one-handed reach and keyboard focus after accounting for the mobile bottom bar. Include previous-cycle saves and variable height text.

## Failed entries and alternate exits

Draw each deferred door as unloaded → loading → ready or unavailable. A missing area must leave the Studio, another destination and existing progress accessible. After the first failed Village download, exiting and entering again reproduced the rejection. A reload restored Chromium but WebKit reused a failed module preload. Omitting that one speculative fetch per area allowed a real retry.

Run `npm run smoke:recovery:built` in Chromium and repeat with `-- --webkit`. Block one area script and a different area's stylesheet. Leave for Reels, return, turn the phone and retry. Simulate an unreachable page and a rejected write. Either should leave the running game intact. Restore connectivity and storage, verify a fresh checkpoint, the correct destination, locale and original chapter. Reload once more. A one-shot recovery must not trap the player. A successful document check cannot guarantee connectivity for later downloads. Track that residual risk separately.

A second failure mode appeared on the regional stylesheet. After switching destinations, the DOM contained eleven valid labels while the unstyled pins were out of place. Assert a computed layout property and actual hit region after recovery. Keep failed areas distinct so another door still works. For one-shot retries, test that a failed write or a second tap cannot discard the active game.
