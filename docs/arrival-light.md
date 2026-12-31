# Entering a painted hex

## Player outcome
Watch the mist lift along the road as Lindquist walks into a new place. Read the next decision in the same illustrated field journal, from the cave mouth to the settlement. Keep the world visible at both scales.

## Authority and affected content
Following the [capability map](add-capability-map.md), the Chapter I browser owns painting, the camera and interface. The campaign worker still owns the ordered route, position, cost, sight, discoveries and Bubble permissions. No new content IDs. Preserve the [opening](grotto.md), the inherited map, the Studio Echo settlement and the [3 km world](hex-world.md) with its 500 m sections.

## Prediction and checks
In build fd30191 I leave Bresme (6,0). One westward step to the ford costs one hour. All six steps to Studio Echo (0,3) cost six hours. At the gate the flag is visible but the Studio building and watch only appear when I arrive. Previously every road step held a flat blur until arrival, while ordinary exploration jumped to its next viewpoint mid-step.

- A refused, inspected or unconfirmed step leaves the painting and save unchanged. No motion with reduced motion. A reload during travel restores the departure.
- Compare samples near opposite edges of the destination during a westward and diagonal walk. Only the arriving side should be clear first. Check the rotated bearing, clipping, the wide view and a phone. Keep details hidden until arrival. A local step never lifts world fog. Return over visible terrain without covering it up.
- Keep the route, refusal, next action, diary, old map and repeated menu access usable in both languages. Preserve the same map node, saved steps and ability to walk. Test strategy and recovery on the same build.
- Run the painted arrival, prologue, mouse, menu and journey checks against a real build in Chromium and WebKit, then run gameplay verification. Follow up by observing whether a first-time phone player can spot the approaching edge at the default one-second pace.
