# Walking into the mist

## Player outcome
Watch the nearest edge of unfamiliar ground clear first. Keep distant landmarks a surprise until arrival, even on a long route.

## Authoritative layer
The [capability map](../../docs/add-capability-map.md) assigns the painting and animation to the ADD browser. The campaign worker still owns the ordered route, cost, sight, visited cells and clues. Only the terrain mask follows provisional waypoints. Labels and survey actions use confirmed sight.

## Affected content IDs
The Hero, the six steps from Bresme to Studio Echo, field travel and the 127 home hexes. No new IDs. Reviewed the [grotto road](../../docs/grotto.md), [arrival light](../../docs/arrival-light.md), [journey timing](../../docs/journey-timing.md) and the legacy reveal and safety rules in legacy/add/mechanics/specifications.md.

## Acceptance scenarios
1. Walk west from Bresme and diagonally from the ford. At halfway the arriving edge is clearing and the middle remains obscured. Near the end the far side opens. A refusal or inspection leaves the save and sight unchanged.
2. Keep the whole planned road and final Studio reveal. During a multi-step order, the terrain follows each leg while new labels and 500 m content wait for the worker. Previously known content remains available.
3. Keep the same duration with reduced motion and skip the wash. Local walks and already clear destinations never lift world fog.
4. On a slow compositor the last painted stroke must be visible before the timer hands control to the worker. After the midpoint of the destination clears, ease toward the far edge and reserve the final tenth for the feathered fringe. Preserve the same travel clock and movement.

## Focused verification
Run `node scripts/campaign-map.test.mjs` and `npm run smoke:arrival:built` in Chromium and with `-- --webkit`. Check the first road, diagonal, reduced motion and ordinary field travel on the same build.

## Acceptance evidence
The timing test covers the shared side, centre, far side and final blend for a full leg. The browser probe samples the clipped painting and checks the committed save. In the 1366 px WebKit field walk the first version could lose the last stroke before the worker reply. The adjusted curve exposed the three regions in order in 13 sampled frames. The same browser sampled 98 frames west and 38 southwest.

## Likely follow-up
Observe whether the far side becomes legible at a comfortable pace on a physical phone. The existing Studio and Bubble sight rules and separate outer atlas are unchanged. Legacy references stay outside the runtime.
