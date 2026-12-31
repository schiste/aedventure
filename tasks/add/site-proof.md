# A walk to a place that was missing from the map

## Player outcome
The Hero can walk to an unmarked 500 m cell. Seeing Studio Echo, opening a survey or previewing a route must never give away the cart, mill or vault. A real clue names a destination without claiming a reward.

## Authoritative layer
Rust owns routes, elapsed time, the discovery journal, first sources and claims. The browser only projects worker state to the map, survey and visit sheet. Browser checks use natural player commands and compare the resulting saved journal after reload.

## Affected content IDs
No new IDs. Studio Echo (0, 3) is parent 0 and addresses 21, 8, 23, 33, 28, 18 and 38 form the existing local chain. The baseline walk from 22 to 21 costs ten game minutes. See [the capability map](../../docs/add-capability-map.md), [discoveries](../../docs/discoveries.md), [walking](../../docs/on-foot.md) and [TE-0009](../../legacy/add/mechanics/specifications.md).

## Acceptance scenarios
1. At normal zoom and deep zoom, check for accidental labels, source links, hit targets, guide targets and actions on an unknown site. Select an unknown location in each map without changing the save.
2. Walk to 21. Preserve its location through a reload before touching the copper. Wind it and follow the earned directions. Preserve the first source during travel and the difference between knowing, visiting and resolving a site.
3. Check that the normal visit still supports the vault, a saved mid-room return and a single payout. Admin reveal shows the catalogue but zooming must never write new site memories.

## Focused verification
Run syntax checks then `npm run smoke:discovery:built`, `npm run smoke:input:built`, `npm run smoke:pace:built` and `npm run smoke:zoom:built` against the new production build. Exercise the English phone and French desktop.

## Acceptance evidence
The discovery, input, pace and zoom scripts check both DOM and durable worker state. Record run results with the integrating PR.

## Likely follow-up
Compare new player reactions to the first anonymous direction on physical phones.

## Scope guard
Only the browser regression paths and this brief are affected. Production code and content are verified through the normal application.
