# People on the other end of the line

## Player outcome

Follow the Studio's own people into a new settlement. Hear why a branch split, send help across a protected road, settle a quarrel and let trusted neighbours found a daughter settlement. Choose how much may leave the Studio on future turns and read the actual outcome after returning.

## Scope and authority

Chapter I keeps the world grid, the Studio at (0,3), Bresme at (6,0), the protected route test, the existing relay names and the sixty-second turn. Political names belong to the people living at a place. They never replace the name of the physical location. [The roads of Touraine](campaign-region.md) documents the trade graph. [The Unplugged census](../legacy/add/lore/factions/the_unplugged/population_census.md), [major families](../legacy/add/lore/factions/the_unplugged/major_families.md) and [the crew model](../legacy/add/documentation/crew-system.md) supply kin, creeds and political disputes. The new local characters, anecdotes, treaties and prices are Chapter I proposals.

The region simulator owns branch identity, relationships, supply quotes and standing orders. The town supplies real signatories and pays the exact local stores. Protocol projections drive the bilingual region sheet. No separate map, new navigation layer or running story generator is needed.

## Acceptance scenarios

1. A vote can wait for a real protected road. The founder and cause survive a delay, a rupture of the Bubble and a reload. A mutiny can arise from an existing relay but never creates a hostile polity on its own while at peace.
2. Help an adversary in person twice and recover a friendly route without war. Raise local confidence, then use an existing adjacent relay as the seat of a daughter charter. Verify a lineage back to the Studio and protect the official placenames.
3. Preview a bounded delegation with all payments and reserves visible. Reject stale, forged and unaffordable terms. Watch holds all offline deliveries. Only with explicit offline consent may the player spend during Gather or Patrol. Never target a different branch automatically.
4. Save halfway through. Resume a live agreement and return to Hold when it ends or the road breaks. Confirm that existing trade, expansion, March, offline attack budgets, retuning and mobile play remain intact.

## Focused checks

Use the Chapter I town and region unit tests and the matching live browser scripts. Test the narrowest French phone state, cancel every permanent choice with Escape, and verify state in the worker save.


## Implemented and checked

The signatories come from the actual worked shifts, family generation and council result at the moment the branch leaves. A pending group waits for a connected border and prefers unused land, then an independent relay. If every reachable relay has a prior history, a fresh party joins the occupied settlement. The new petition retains the old signatories, stories and earned favours. The original population can also change allegiance through an uprising. A conquered branch must recover its independence for letters. If a revolt leaves three favours locked, an envoy can reopen talks.

A favour costs a pack and the named goods. Three favours buy a recording, reinforcement of a connected relay or an independent charter at a neighbouring relay of rank 2 or 3. A daughter inherits its parent's family tree and one favour, and replaces the relay's income for the current cycle. These terms and the regional letters in `region-branches.ts` are Chapter I adaptations. Local recordings can be reread in the settlement's current file. They do not create inventory items. [Tuning](crystal-tuning.md) preserves surveys, branches and their histories. It suspends active orders. The [governor rules](campaign-region.md) describe delegation and autonomous votes.

A delivery replaces the Trade order while assigned. It cannot change the approved recipient, consume the reserve, divert to another trade or initiate war. Permission for offline spending starts off even under Patrol. On completion, interruption or recall, the dispatcher returns to Hold. The latest receipt displays the effective spend, offline count and any truce. The log remains a rolling list of the last five regional events.

Run `cargo test -p add-core --lib campaign::region`, `node scripts/campaign-region-smoke.cjs` and `node scripts/campaign-town-smoke.cjs` against an updated build. The first twenty focused tests cover all three generations, signatures under a second occupation, duplicate or stale letters, hostile claims, reserve gaps, authority loss, restoration and existing campaign rules. Chromium replayed the full town campaign through a French 320 px colony, refused and accepted a contract, verified the resulting paid deliveries, signed a charter, made a first recording and recovered it from disk. The separate regional replay checks reserve, March, a real lost relay and the road to peace. A useful next test is a longer campaign where players decide when to keep the income of a relay instead of sponsoring a dependent.


### Combined campaign checks

The integrated chapter passed 20 focused regional tests. The full Chromium replay restored the save and paused the live campaign while the player considered a March warning. Hold protected the relay. The separate decision to authorise Patrol permitted a raid that lost it, followed by two envoy visits that restored the alliance. The town campaign independently opened the daughter charter and recorded its first account in Chromium and WebKit. The second Chromium council still showed the proper names of the loft founders. The automated sessions do not measure whether players will favour income or independence in a long unscripted campaign.
