# Chapter I · Return to a living world

## Player outcome
Complete six deliberate road steps on the same map. Leave a camp with safe orders, return to its dated decisions, exchange a method and supplies with another camp and choose whether to risk a single prize.

## Authoritative layer
Rust in `crates/add-core/src/simulation/campaign/` owns local rules and the shared host uses the same Simulation commands. The private host owns shared time, membership, custody and revisions. The Chapter worker and Solid components in `apps/add-rpg` project the current save. Transport never imports a player's local slot into a shared world.

## Affected content IDs
Existing crossing stops 0,1,8,3,9,10,6, Studio Echo, Bresme, chapter orders, town learning, field sites and regional branches. The campaign and proposed Guild relay rules extend the [design](../../docs/core-mechanics-plan.md) and [brief](core-mechanics-first-proof.md). Keep [legacy rules](../../legacy/add/mechanics/specifications.md) as evidence.

## Acceptance scenarios
1. Reject a detour, duplicated save, stale host revision, excessive expense, unauthorized contest and overlapping traveller. Keep the route and costs unchanged.
2. Walk the opening, reload, wake the Studio, run a productive shift and resume a capped absence. An interruption must not purchase a second interval.
3. Two invited devices play separate Heroes. One dispatch arrives exactly once. A mixed guild gains different options. A disconnected competitor cannot lose unpledged assets.
4. Compare a compact district population against an individual reference and restore a named worker after a long absence.

## Focused verification
Start with `cargo test -p add-core --lib`, `npm run smoke:crossing:built`, `npm run smoke:studio:built` and the Chapter smoke. Add host and population cases. Finish with `npm run check` and focused flows for changed mechanics.

## Acceptance evidence
The integrated `npm run check` passed on the working tree based on `db910fd`. The core passed 542 tests and the excluded 36-stop atlas replay passed separately. Focused Chromium runs passed menu, input, crossing, Studio, Chapter and prologue. WebKit passed the musicians, frontier, regional campaign, shared campaigns and resume checks, including the large-save retry. The full host replay refused a deliberately inconsistent database and restored its verified backup. No changes were made to the original pack or performance limits.

See the [measurements and remaining scope](../../docs/world-implementation.md) and [coverage by target](../../docs/core-mechanics-coverage.csv). The software renderer missed its frame cadence targets. Physical devices, production multiplayer and long-run balancing are open. Test worlds, credentials and logs stay outside the source tree.

## Likely follow-up
Real devices, sustained multiplayer load, multiple regions, moderator operations and multi-generation balance require separate proof before public release.

## Scope guard
Retain the single ADD app and use shared components, Rust rules and versioned saves. Never publish a private test host by default or relax delivery limits.
