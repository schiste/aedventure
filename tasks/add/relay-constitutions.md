# A disputed shipment

## Player outcome
An independence petition reveals a local argument over who should receive the next shipment. A relay that stays can change its rules. An ordinary renewal keeps the old rule. Applying a change needs a separate decision and a successful vote.

## Authoritative layer
Rust owns proposals, authority, ratification and each allocation in `campaign/region`. The existing worker and shared host use these commands. The governor sheet explains the case in English and French. The journal and local dispatches use the existing regional event catalogue.

## Affected content IDs
All protected relay sites in REGION_PLACES and the governor sequence from appointment through petition, hearing, vote and renewal. The consent events are `assembly` and `awayAssembly`. The two enactments are `kitchen` and `school`. Consulted the legacy chapter-region notes, A11, the living constitutions guidance, settlement scarcity and the Empty Chair proposal. Neither outcome is established lore.

## Acceptance scenarios
1. Compare the same dispute under two workshop traditions. See two different proposals. A hearing can affect a later dispute. The facts at the time of a proposal survive a reload.
2. Decline the amendment or recall the governor. An ordinary vote, a stale order, secession or a recalled vote must never ratify a new rule.
3. Accept the mandate, renew the oath and pay the new share on the next eligible turn. Reappoint another governor. The law belongs to the relay. The next dispute can revise it.
4. An in-person vote waits during absence. An away vote needs Patrol and explicit consent. Watch and loss of coverage cannot divert a bonus.

## Focused verification
Run `cargo test -p add-core --lib campaign::region` and `node scripts/campaign-region-smoke.cjs` with the rebuilt game. Check the proposal, consent, cancellation and pending vote at 320 pixels. The release gate covers the shared worker and pack ceilings.

## Acceptance evidence
The focused Rust run passed 49 regional scenarios, including four new [governor cases](../../crates/add-core/src/simulation/campaign/region/governor/tests.rs). One retires the signer, grants independence and lets that same elder migrate to the branch. The office closes, the old order fails, the council retains command and the earlier law stops paying. A replayed migration costs nothing. The focused TypeScript check, design check and browser script syntax check passed.

The [browser scenario](../../scripts/campaign-region-smoke.cjs) earns the mandate from a new game. It compares an ordinary confirmation and a proposed amendment at phone width, then exercises the protection against an absent vote. See the PR for release checks.

## Likely follow-up
Generalise to other institutions once an actual dispute calls for it. This change leaves Studio office removal, universal constitutions and additional governors open. Keeping simple orders remains viable.
