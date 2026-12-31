# Living world and the first voluntary Tuning

## Player outcome

From the same hex map, decide whether to prepare underground refuges, seek
admission to Bresme, or postpone a Tuning. Learn from named people and delegate
to a settlement whose autonomy can have consequences. Keep the people and
relationships the player has spent time developing.

## Authoritative layer

- Owning layer/path is crates/add-core/src/simulation/campaign and simulation.rs.
- Authoritative state or rule is the saved Chapter, with one timeline and explicit consent.
- Browser/domain/renderer consumers are the existing ADD worker, protocol and Chapter I sheets.
- Why this boundary is correct follows from offline and manual commands sharing validation.

## Affected content IDs

- IDs include tile.survivor_cave, station.workshop, station.mix_console, station.research_booth and the existing Chapter actions.
- Families include chapter, simulation, town, crew, region and their bilingual projection.
- Legacy references consulted include legacy/add/mechanics/specifications.md sections 3.1 and 3.2 and legacy/add/lore. See [the decision record](../../docs/living-world.md).

## Acceptance scenarios

1. Given the first trip to Bresme, compare field costs, refuse an unsafe evacuation and complete a safe one. Protect the same people through shutdown and reload.
2. Given a staffed settlement, observe a reported belief and investigate, then transmit a method and observe its effects.
3. Given a branch, distinguish protected orders from explicit autonomy. Escalation must precede a break.
4. Keep pre-Studio production, exposure, movement, 3 km geometry, evidence and local saves intact.

## Focused verification

- First command is cargo test -p add-core --lib campaign.
- Additional commands include npm run docs:check, npm run lore:check and npm run verify.
- Browser/screenshot/state evidence comes from scripts/campaign-smoke.cjs and focused checks.

## Acceptance evidence (required before completion)

- `npm run check` passed the full workspace gate, including renderer fixtures, the classic game, startup and pack budgets, and interrupted download recovery. The existing Phaser test measured 1,048 frames across 21 windows on SwiftShader. Map update p95 was 8.1 ms against the enforced 12 ms target. Frame interval p95 was 76.4 ms against 22.2 ms. The gate labels frame interval, maximum duration and loop lag as environment-bound on this software renderer. All three exceeded their reporting targets.
- `node scripts/campaign-lore-audit.cjs` passed the source inventory checks. The review covers 22 imported design sources, 28 numbered sections, 61 templates and 24 curves. Its 41 scopes include 17 implemented, 23 partial and one missing continental population model.
- `npm run verify` passed. The normal Rust run passed 518 library tests and 20 scenario tests. A separate `cargo test -p add-core --lib -- --include-ignored` passed all 519 library tests, including the 36-stop road and reverse walk. The 67 town and 29 regional tests are included in these counts.
- `node scripts/campaign-smoke.cjs` passed the optimized split build in Chromium. It confirms the field survey, two story routes, a combat reload, a charter, French Tuning at 375 px, Escape, evacuation reload, zero reserves, one permanent award, protected return and restoring the older portable save.
- `node scripts/campaign-town-smoke.cjs --full-party --another-council` passed. The notebook kept distinct readings for a resident and a named musician. The same people, generations, partner, learning sources, research and mistaken personal theory survived evacuation and reload. `node scripts/campaign-region-smoke.cjs` passed the 320 px ballot and later political consequences. See [the governor record](relay-governor.md).
- `node scripts/campaign-crossing-smoke.cjs --webkit` passed at 320, 375, 390 and 1366 px, with six confirmed 3 km turns from Bresme. `node scripts/campaign-depths-aiguille.cjs` covered 36 locations, six inferences, two decisions, a completed shutdown and keeping the correct promises.
- `npm run docs:check`, `npm run lore:check` and `npm run lore:refs:check` passed. The lore checker examined 2,133 Markdown references. Its inventory allows 95 planned pages across the wider setting. The two missing Touraine targets now have pages, as does Pernay. All 98 entries in the linked families have sources. Some are draft witness accounts. The checks do not certify every story as canon.
- `npm run qa:add-rpg:size:built` passed both cold starts and 14 packs under the unchanged limits. Chapter startup used 1,050,110 compressed bytes and Classic 1,010,521. The combined download across every optional pack was 9,030,908 compressed non-audio bytes plus 5,077,709 audio bytes. A separate French 375 px run with `node scripts/campaign-payload.cjs` measured 3,635,068 estimated bytes at the Grotto and 3,644,062 at Studio Echo, including additional packs after the start screen. That script uses the default gzip setting and counts each request once.
- The [standalone browser study](../../docs/simulation-scale.md) matched the full scan and scheduled result under six conditions in each of Chromium and WebKit. It measures a scheduling model, with no multiplayer network or full-game population load.
- These checks use scripted play on a cloud machine. Physical phone performance and long-term balance remain open. Three storage upgrades already cover the six local rings under ideal conditions.

## Likely follow-up

Scale the bounded Chapter I simulation against the recorded design. Multiplayer, RTS
and any secret cosmology require separate decisions.

## Scope guard

This change extends apps/add-rpg, keeps mutation in Rust and authored data in
add-content, adds no unused shared framework and imports no legacy runtime.
