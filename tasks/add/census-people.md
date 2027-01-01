# What apprentices remember

## Player outcome
Give a small quarry a reason to train its own people before the stone turns poor. Two pupils learning the same practice locally establish a custom. Practitioners in this workshop can then recover one more stone on a lean vein. The four-stone cap, the payment for demonstrations and the existing protection order still apply. These are proposed game rules.

## Authoritative layer
The Rust campaign in `crates/add-core/src/simulation/campaign/census.rs` reconstructs each neighbour from their permanent census number and teaching record. The shared individual model evaluates participants. The ordinary courier, workshop orders, reload and offline settlement use the same production calculation. The current [workshop](../../docs/workshop-orders.md) panel consumes the trip receipt. There is no second population or clock.

## Affected content IDs
Existing census survey, send, visit, plan and quarry commands and the outbound `method.turns` practice. See [the capability map](../../docs/add-capability-map.md), [simulation scale](../../docs/simulation-scale.md), legacy ADD mechanics on quarry quality and the Unplugged census. Workshop membership establishes neither kinship nor a settlement site.

## Acceptance scenarios
1. A distant introduction or direct Studio lesson gives a worker a practice but cannot establish a workshop custom. An untrained worker cannot teach.
2. With the same workers and ore, compare zero, one and two paid apprenticeships. The second local pupil establishes a benefit on the following lean trip only. A neighbouring workshop, an untrained worker and a different method receive nothing.
3. Stand down or refuse offline authority and no pupil is taught. Evict the teacher and pupils, save, reload and repeat the comparison across the 524,288-person census.
4. An apprentice can teach the next person. Retain the original teacher, do not double count a pupil and preserve exact work receipts through split time.

## Focused verification
Run `cargo test -p add-core --lib campaign::census` including the bulk and sparse storage checks. Run the existing census and workshop walkthroughs in the integration gate.

## Acceptance evidence
All 11 focused tests passed. In `only_paid_local_lessons_establish_a_custom_on_lean_ore`, a teacher on 16 units of ore sends one stone per paid demonstration. With both pupils trained, that teacher sends three on a later trip after eviction and reload. The same worker without this history would send two. A second test rejects credit from a Studio letter or a survey introduction. The bulk replay keeps all 524,288 potential contacts and compares 100,000 shifts against individual advances under every order. Browser evidence belongs to the integrating PR.

## Likely follow-up
A census neighbour remains a specialist with a single method. Census-scale families and changing workshop membership need separate simulation and evidence.

## Scope guard
One existing campaign and shared individual rule. Derive custom from the local apprentice record. No new per-person storage, tick over the population, external service, live legacy dependency or change to geography.
