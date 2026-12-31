# Find a place within a hex

## Player outcome
See the shape of the land before learning its secrets. Discover a site by walking there or by following a trace from equipment, knowledge, events or people. Keep the first lead across saves and Tuning.

## Authoritative layer
Rust campaign discovery owns a sparse journal of addresses and sources. A visit costs the normal quoted movement. A lead charts a location only. The worker's separate action checks still require attendance and any equipment or coverage. Both map views and accessible descriptions project the same journal. The 3 km road, fog, Studio sight, offline clock and 500 m costs remain unchanged.

## Affected content IDs
Existing discovery-sites.json, foot.local, foot.move, foot.discover, item.wire, item.mill_lamp, key, ear, Tracking and the traveller. See docs/add-capability-map.md, docs/hex-world.md, docs/discoveries.md and legacy TE-0009. The baseline at Studio (0,3) let the Hero walk from 22 to 21 in ten game minutes but advertised every site immediately.

## Acceptance scenarios
1. Zoom or inspect a neighbouring cell. No named site or invisible hit target is offered. A refused order cannot disclose it.
2. Walk onto the cart and find it. Learn where the mill lies by stripping the cart. A remote repair still fails. A later visit cannot erase the original source.
3. Learn from the traveller and from Tracking. Check known and uncharted locations in both views after reload. A discovered site cannot be collected twice.
4. A successful idle search returns a spring location on a detailed parent. A recall, lost cargo or an exposed journey paused offline cannot produce that report.

## Focused verification
Run add-core discovery tests, compile-discoveries --check, browser discovery, input and zoom suites and the integrated gate.

## Acceptance evidence
All 606 add-core library tests including ignored scenarios and eight world-pack tests passed. The first-source replay follows the cart to the vault, checks each intervening address and rejects stale orders and remote rewards. The return test checks a recalled scout and a successful report. See [the discovery rules](../../docs/discoveries.md) and the PR for browser evidence.

## Likely follow-up
Tune the density of leads in new content. Physical device playtesting remains a separate check.

## Scope guard
One existing campaign, no alternate unlock service or map, no live external dependency. New clue links are game design proposals.
