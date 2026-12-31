# Reading the landscape at walking pace

## Player outcome
Zoom deliberately from the 3 km map through streets and town names to the 500 m grid. A trackpad fling or a held key should leave time to see the ground and its landmarks. Keep the introductory road legible and preserve direct pinch and survey controls.

## Authoritative layer
The active campaign map owns camera pitch and presentation in `apps/add-rpg/src/browser/campaign`. Rust owns movement, discovery, visibility inputs and cost. The browser continues to use the same readable cells, subcell projection and worker quotes. See [the capability map](../../docs/add-capability-map.md), [walking](../../docs/on-foot.md) and [geography](../../docs/hex-world.md).

## Affected content IDs
No changes to IDs. Studio Echo (0, 3), Bresme (6, 0), the six-stop approach, all 127 world cells and the 25 eligible local maps retain their coordinates. The original region notes distinguish modern place names from the fictional road.

## Acceptance scenarios
1. A large wheel event or a burst cannot skip from world scale to a close survey. Reversing immediately responds. Holding a zoom key advances at a bounded rate. Pinch keeps its anchor.
2. Read streets, larger names and then smaller names by scale. At 245 pixels per world step the local grid, actual site targets and 500 m input must agree. Secondary survey signs follow at closer zoom.
3. Zoom and inspect without spending time. Confirm a local step west of Studio for ten game minutes. Zoom out and retain the saved position. Admin reveal still shows all 25 eligible grids.

## Focused verification
Run `node --test scripts/campaign-map.test.mjs`, `npm run design:check`, then `npm run smoke:zoom:built` and `npm run smoke:discovery:built` on a fresh game build.

## Acceptance evidence
The prior build passed the existing Chromium zoom and local travel scenario at 375×667 and 1366×768. Record the updated checks in the PR.

## Likely follow-up
Compare high-resolution trackpads and touchscreens on physical devices. Zoom changes only camera presentation. Journey timing and sight during movement have separate checks.
