# Finding a place in a distant district

## Player outcome
Open a surveyed 3 km district, pick a dry 500 m section and get a route without knowing what is there. Learn a specific address by walking, working the district or bringing evidence. Visiting and searching stay separate. A name from a previous journey stays on the page even if no one searched it.

## Authoritative layer
The [capability map](../../docs/add-capability-map.md) and [world contract](../../docs/hex-world.md) assign movement, exposure and persistent memory to the Rust campaign. The worker validates the path, records only confirmed addresses in Horizon and still pays a search once per site. The existing map and inspector project the same memory and known leads. They never mint addresses, rewards or rights.

On the current survey, Explore identifies the first address and any water landmarks, Theory identifies the second address and a road encounter identifies the last. A solved waymark and its object identify the third address, except for the Bel-Air stamp which points to the château at section 32. These hints use the existing order of each survey. Walking to another dry address works without a hint. Admin reveal only affects the display.

## Affected content IDs
Existing horizon.local, horizon.search, horizon.start, horizon.train, item.bel_air_stamp and the 519 dry addresses in 37 surveyed districts. See legacy/add/mechanics/specifications.md TE-0009 and [the expedition](../../docs/expedition.md). The Bel-Air walk starts at section 22, after an adjacent 3 km move from (2,4) to (2,5) costs one hour. Each further 500 m edge costs ten minutes.

## Acceptance scenarios
1. The district initially shows the terrain and current address only. Looking at an unknown section does not reveal a name, mark a visit, grant a search or change the quote. The postmark identifies the château without claiming its reward.
2. Declined, busy and stale commands add no memories. Confirm a route and keep only the dry addresses actually crossed, including the departure, after a save, reload and Tuning.
3. No two districts share memories for the same section number. Search once on site. A second attempt pays nothing. Existing records of earlier searches still show on the map.

## Focused verification
Run the Rust horizon tests, then scripts/campaign-expedition-smoke.cjs on the built campaign. Check the names, canvas, route quote, actual walk and search on the Bel-Air visit.

## Acceptance evidence
The focused Rust horizon suite passed 29 tests with one ignored, including district_visits_survive_without_search_or_remote_rewards. The district replay passed in French at 390 px and English at 1366 px. It checks the missing unearned château, the postal clue for Bel-Air, the ensuing walk and the separate search. The atlas panel fixture also passed.

## Likely follow-up
Author individual stories for the remaining addresses with regional source notes. Nearby place names can guide travel but do not grant rights.

## Scope guard
One existing map, local assets, worker-owned routes and standard campaign saves. The atlas and ledgers remain distinct from the Studio's 127 indices. No runtime network lookup or legacy dependency.
