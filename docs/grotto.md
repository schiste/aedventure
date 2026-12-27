# From the grotto to Studio Echo

## Player outcome
Begin inside the Bresme grotto on the world map. Walk out, then deliberately follow one road with six individual decisions. The Hero voices fear, obligation and urgency when the player tries to leave the path. Studio Echo comes fully into view on first arrival.

## Authoritative layer
Follow the [capability map](add-capability-map.md). Rust owns the threshold, allowed moves, time, sight and skill. The chapter browser owns targeting and motion. The authored English and French story, paper and reactions belong to add-content.

## Affected content IDs
Chapter I, crossing, item.lindquist_map, Scared of everything, the grotto (6,0), ford (5,0), hollow lane (4,1), marker (3,1), cart track (2,2), gate (1,2), Studio (0,3). The previous build completed the crossing in six game hours by clicking Auto-walk once. Keep the 3 km clock and Bubble corridor. Pre-v1 builds need no save migration.

## Acceptance scenarios
Reject skips, side roads, backtracking and repeated commands without time, movement or discoveries. Leaving the grotto reveals the surrounding mist without spending a 3 km turn. Check the paper and select a hex without moving. Require one decision at each stop. Keep the Studio obscured until the sixth turn commits, then lift the skill and reveal all seven cells. Verify the same map remains mounted. Later map clicks inspect before walking.

## Focused verification
Run `cargo test -p add-core --lib chapter`, `npm run smoke:crossing:built`, `npm run smoke:prologue:built` and `npm run verify`. Check phone and desktop layouts in English and French. Follow up with player observation of how people find the first step from the grotto.
