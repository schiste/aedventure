# Regional corridors and convoy command

## Player outcome

At an existing regional stop, inspect a recent scout report and choose whether to reopen a blocked road through negotiation or risk a guarded convoy. Compare a neutral account of the Paris stations with a trading partner's account. Take direct command of a convoy, then hand it back while another front keeps moving.

## Authoritative layer

Regional contracts, deadlines, cargo and encounter stances belong to `campaign/region/` in Rust. Each uses the current protected routes, holder and regional stock. Resident custody uses the town register. The existing regional sheet presents the quotes and dispatches through `@aedventure/add-protocol`.

## Affected content IDs

Existing regional stop indices and people. New regional orders, tactical actions, and six Paris correspondence episodes use the existing location panel. See the [core plan](../../docs/core-mechanics-plan.md), [region](../../docs/campaign-region.md), and [Paris factions](../../lore/factions/paris_underground/README.md).

## Acceptance scenarios

1. Scout a protected dissident branch. Reopen its corridor by treaty and deliver a convoy in the presence of a second linked settlement. Change field coverage once a convoy is en route. Its cargo returns instead of arriving or settling twice.
2. Assign a resident and accept a bounded guarded run. Take command, change formation, then save at a tactical step. Hand control back while another shipment progresses. Retry a completed escort order with the old revision. Check the people and cargo ledgers.
3. Follow neutral and allied correspondence through the six authored station episodes. Compare the consequences and return safely without conquest.

## Focused verification

Run `cargo test -p add-core --lib campaign::region`, `npx tsc -b apps/add-rpg`, and the existing regional browser smoke after rebuilding. Include a recent report, a denial, a save and the resulting dispatch.

## Acceptance evidence

All 34 regional Rust tests passed. The five new cases cover a three-stop
corridor, refund and retry, save and split-step equivalence across two live
fronts, Patrol permissions, diplomacy and the six station decisions. The Chromium and
WebKit regional smokes also completed the guarded crossing from the 350 px
regional sheet. Set `CAMPAIGN_SHOTS` to capture `region-live-escort.jpg`.

The Paris proof is correspondence at Notre-Dame. Guarded runs use one named
escort, one wagon and a bounded supply stake. Wider station geography,
multi-unit equipment custody and persistent casualties require separate
implementation and acceptance evidence.

## Likely follow-up

Extend individual station scenes once Paris has playable map cells and protected paths.

## Scope guard

Keep the original governor ballot and branch deliveries, use the same map, and keep legacy reference material out of runtime dependencies.
