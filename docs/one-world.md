# The crossing on the world map

## Player outcome
Start in Bresme, walk on the same full-screen map through arrival and read each story beat in its location. Consult the carried paper at will. Remember visible terrain and use Studio Echo as the first permanent vantage point. Reach the game menu as often as needed.

## Authoritative layer
The [capability map](add-capability-map.md) assigns road permissions, skill expiry, inventory, sight radius and discovery history to add-core. Add-content owns dialogue. The browser handles the camera, input, presentation of knowledge, local slots and device settings. Reuse the [playable world](hex-world.md) and [old map](old-map.md) discoveries.

## Affected content IDs
Chapter I, Hero Lindquist, item.lindquist_map, Scared of everything, the seven stops on the [grotto road](grotto.md), the 127 world cells, 500 m landmarks, saved crossing and Studio opening. Preserve the playable six-step route, Studio (0,3) to Bresme (6,0). The previous release charged six hours for that crossing and another hour for the next field step. Compare the earlier ADD player and tools menu with the chapter menu.

## Acceptance scenarios
1. Reject a step off the road without charging time. Leave the grotto. Refuse the ridge. Walk to the ford. Save and reopen. A six-step arrival at Studio costs 360 clock units. The last step releases the road restriction immediately. The same mounted world remains usable.
2. Opening the paper, panning and changing zoom spend no travel turns. The paper remains in the Hero’s belongings. Journal entries only document visited stops.
3. Distinguish an unknown blurred neighbor from a previously seen tile. After arrival the Studio and its six neighbors stay in live sight wherever the Hero goes. Returning or reloading preserves previous exploration. Bubble access still depends on the protected route.
4. Open, close and reopen the same menu on the road and at Studio. Check local saves, player preferences and tools on a phone.

## Focused verification
Run `cargo test -p add-core --lib campaign`, `npm run smoke:prologue:built`, `npm run smoke:menu:built`, `npm run docs:check` and `npm run verify`. Check Chromium and WebKit. Future tools and buildings will use the sight radius owned by the worker.
