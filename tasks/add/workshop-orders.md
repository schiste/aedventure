# Standing quarry orders

## Player outcome
Delegate quarry work to the selected neighbour, let a workshop choose its best worker while preserving rich ore, or trade some immediate stone for apprenticeships. On return, see who worked, what they sent and why work stopped. The choice becomes available after a first delivery and 512 surveyed neighbours.

## Authoritative layer
Rust owns survey identities, the workshop, teaching, deadlines, production, offline permission and bills in `crates/add-core/src/simulation/campaign/census.rs`. Both runtimes use the same commands and saves. The bilingual `RelayCensus` panel reads the last trip and issues orders in the existing game.

## Affected content IDs
Use the existing outbound practice from the practice book and the existing relay census, Watch, Gather and Patrol. No new settlement, person, species or lore ID. Checked G7a, [the capability map](../../docs/add-capability-map.md), [population](../../docs/absence-and-population.md), [scale](../../docs/simulation-scale.md) and the original chapter town and region notes on reserves, protection and delegation.

## Acceptance scenarios
1. Compare individual and bulk work with the same skilled workers, supply floor, vein, capacity and wear. Selection never transfers a person's practice to their workshop by itself.
2. With a paid teaching order, a neighbour learns from the named contact, ages out of the active contact list and returns with the same teacher. Reject a second lesson.
3. Retain the protected stock and cart target. Replenishment permits later work only while the order remains active. Revoking the order, a broken relay and Watch prevent away deliveries.
4. Save, interrupt, return and compare. Keep the existing 524,288-person benchmark and the ordinary courier unchanged.

## Focused verification
Run `cargo test -p add-core --lib campaign::census`, then the regional walkthrough and `node scripts/campaign-census-bench.cjs` with its earned fixture. Run the existing design and type checks for the panel.

## Acceptance evidence
See [the rules](../../docs/workshop-orders.md) and the PR verification record.

## Likely follow-up
A four-person workshop is a work group. Family succession at census scale still needs independent age, kinship and migration checks. Nothing in this order authorises political or military decisions.
