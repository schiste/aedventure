# Keep survey clues earned

## Player outcome
Zoom or inspect a 500 m cell without learning the name or exact pin of an undiscovered site. A person, object or visit can supply the missing information. A revealed name need not imply a visit, a safe route or a reward.

## Authoritative layer
The Rust campaign owns discovery and the physical visit. The two maps project confirmed addresses using the same survey section assignment and discovery book. The compiled geographic atlas supplies land cover and sources. It never grants knowledge. See the [capability map](../../docs/add-capability-map.md) and [living landscape](../../docs/living-touraine.md).

## Affected content IDs
No new IDs. All 127 survey parents, their existing OSM marks, the local section indices and the world-only stop at index 46 retain their meaning. The example uses Studio Echo (0, 3), mill section 8 and OSM way 75990683. Consulted the [legacy exploration rules](../../legacy/add/mechanics/specifications.md) and [playable world](../../docs/hex-world.md).

## Acceptance scenarios
1. Inspect an unlearned section on both maps. Terrain, scale and movement remain available. No name, source link, count of hidden places or dedicated hit target appears. No turn is spent.
2. Learn the address and inspect again. Its survey links and discovered sign become available with the location. Unrelated addresses remain unknown. Opening a survey cannot itself grant the discovery.
3. Regional commune context and ODbL attribution remain visible. Admin preview may show the whole survey without changing the saved journal.

## Focused verification
Run `node scripts/compile-discoveries.cjs --check`, the built discovery, input and living-map browser tests and the normal campaign checks. Compare the embedded and ground views before and after the first earned clue.

## Acceptance evidence
The geography check resolved 825 unique OSM IDs. All 58 authored local anchors matched their exact survey sections and all 85 world anchors matched their parents. The compiler's address check and smoke syntax check passed. The living-map replay checks that Admin preview clears on reload, a mill preview is free, and the cart's clue exposes the mill link without allowing a remote repair. Consult the integration PR for browser results.

## Likely follow-up
Review crowded urban sections with multiple geographic points and the readability of linked sources on physical phones.

## Scope guard
Only the existing campaign rendering changes here. This does not hide the downloadable geographic source data or alter movement, eligibility, scale, home sight or geography.
