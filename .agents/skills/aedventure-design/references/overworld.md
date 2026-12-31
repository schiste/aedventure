# Overworlds, real geography and asynchronous 4X

Use this when adding a route, deciding where the first reveal belongs, auditing idle progress, changing offline conflict, or reviewing an atlas on a phone. Start by writing one decision from a real save in the player's words. For example, “Can I spend my first four packs at Ambillou and still trade at the caves later?” Produce a graph, an economy check, a test of a bad outcome and before/after evidence for that decision.

## Find the authority

- Read `docs/campaign-region.md`, the Studio and cave pages under `lore/locations/touraine/`, and `crates/add-core/src/simulation/campaign/region.rs`. Check the funding source in `town.rs` and the time budget in `campaign.rs` before proposing rates.
- Preserve the numeric order of `REGION_PLACES` in `packages/add-content/src/content/region.ts`. Check matching routes, resources and localization in add-protocol and Rust. Reordering two villages silently changes the meaning of old saves. An intentional change needs migration and a replay.
- Render projected offers, owners, connectivity and price in `apps/add-rpg/src/browser/campaign/region*.tsx`. A UI hint may select a legal site. A server-owned command still checks every transaction. Keep a second click or tap between inspecting and spending.
- Separate a canonical event, a modern fact, a proposed story and a tuning value. The original Studio and caves anchor the story. Modern commune references, roads, water and woodland anchor the drawing. A branch founding a relay at a junction is authored fiction. Record the distinction when proposing another chapter.

## Sketch the route before the artwork

1. List vertex, modern anchor, story role, controller, produced good, cost, adjacent IDs, gate, fallback and what survives a reset. Give two neighbouring sites different reasons to visit.
2. Run breadth-first search from home on the full graph. Record how many choices open at each distance and the first competing uses for the same resource. For a connected undirected graph, E − V + 1 gives the number of independent cycles. This measures route redundancy. It cannot tell whether an alternative pays.
3. Re-run on the active friendly subgraph. Remove each relay once and count newly stranded owners, lost income and turns to repair. A political choke point can emerge inside a map with many loops. Write at least one path to recovery that requires no conquest.
4. Distinguish exploration reach from economic reach. A surveyed neighbour can reveal another site. Only a continuous line of friendly relays and allies carries goods home. Test the first tap on an unreachable destination. It should explain a reachable intermediate step.
5. Define each reveal as an action, cost, sensory change and consequence. Mark an old pin with a recognizable landmark, tell one local story and expose the next choice. Give the player a reason to remember the route after the fog lifts.

**Regression to keep.** A road on the political chart once allowed charting Bresme as a direct neighbour of Studio Echo. Load a fresh chapter and attempt that order. Six physical steps separate them. The corridor can bring the first residents through at three protected steps. A regional survey or settlement needs a continuous protected path all the way to its site. Ask the same question with the last hex lit but the approach cut off. Break coverage under an existing holding, advance a regional turn, and restore it. Check distinct outcomes for discovered land, active supply, eligible orders, pending branches and earnings. Diplomacy links never buy physical access.

## Evaluate the four pressures together

| Player verb | Required decision | Review failure |
| --- | --- | --- |
| Explore | Which 4-Bassline survey opens a useful approach? | A borderless sea of identical question marks with no hint about the next step. |
| Expand | Which nearby site deserves the first four packs? | An unaffordable dead end or one strictly dominant opening regardless of council choice. |
| Produce and exchange | Should a supply relay grow another wall or become an autonomous partner? | A passive multiplier without a cost, a disconnected site still earning, or a reserve draining silently. |
| Contest or reconcile | Which branch to approach, and how much loss to allow while away? | Violence as the only way forward, a rebel with no origin, or an active danger hidden by a preview. |

Work out payback in **production turns** before translating to real time. At Ambillou, four packs buy one pack per turn. Four producing turns restore the stake. Fortifying from rank one costs three and adds one per turn. The marginal payback is three turns plus protection from one attack. Trade spends three packs for a memory, two at full trust. With a reserve of four and exactly four in stock, automatic trade must wait until seven are available. A manual exchange can spend the reserve. Test the difference at 6, 7 and 8 packs. Include caps, simultaneous town use and disconnected paths when comparing choices. Compare automation with a human player over the same time interval.

## Make absence a decision

Write a matrix for **policy × offline order × target × reserve × attack cap**. Cover one boundary on each dimension and meaningful combinations. Watch permits passive collection. Gather also permits peaceful automation. Patrol can run March after explicit consent. A manual order may have an effect immediately online. An absence never authorizes a fresh story vote.

- Quote the cost, affected asset, maximum loss, timing and safe exit before the dangerous confirmation. State what remaining peaceful locks. Separate what is running from what the player is previewing.
- Simulate one second before and at the attack boundary, with zero and ample packs. An exhausted convoy budget does not prevent an attack. Check default stand-down, finite and unlimited limits, target loss, reloading, and two absences separated by a return.
- Three March turns accumulate one attack. A rank-one relay can rebel. A fortified relay loses one wall. The Studio survives. Standing down preserves pressure. A future offensive needs fresh consent after automatic stand-down.
- Verify a concrete counterplay. Two envoys can convert a resistance-two branch. Price its recovery and show how to obtain supplies even after losing the last regional producer. A disconnected branch or several simultaneous revolts must still have a recovery path.
- Reconcile the return ledger against pre/post stock, ownership and elapsed production seconds. Report a capped or paused absence in plain language. Treat active time and wall time as separate clocks.

## Map discipline

Use [the confirmed playable scale](../../../../docs/hex-world.md). The story crossing, local field and strategic map are projections of the same pointy-top grid with shared indices. Inspect center-to-center distance in all six directions at two zoom levels. Each should match one increment on the distance bar. Test the exact saved position and remaining travel time after rotating on a detour.

Use WGS84 for the references. Preserve original source references, license, attribution, acquisition date and query. The imported modern map supplies context. Project anchors to passable cells once and review each proposed placement. Do not equate geographic nearness with a traversable path. Identify off-map approaches and preserve the names and history of currently unreachable holdings. The map can never relocate Studio Echo or Bresme to fit a modern longitude or a phone crop.

## Prior art as design experiments

| Reference | Technique worth testing | Where it can fail here |
| --- | --- | --- |
| Civilization II (1996) | Compare a permanent productive site with an immediate tactical purchase. | A city-management dashboard overwhelms the first idle turn. Test one marginal purchase at a time. |
| FTL (2012) | Reveal enough route structure to make the next fork intentional. | A pursuing deadline makes a safe absence punitive. Use optional pressure. |
| A Dark Room (2013) | Let a changed condition introduce a new verb. | Hidden rules make the council gate opaque. Show its prerequisite. |
| Mini Metro (2015) | Use continuity of line to teach where goods can move. | Color alone obscures broken or hostile links. Add symbols and a text explanation. |
| The Battle of Polytopia (2016) | Inspect a site, then choose from its local actions. | Small terrain targets on phones need an alternate selector. |
| Into the Breach (2018) | Make delayed consequences predictable before commitment. | The player may leave for hours. Bound the total exposure as well as the next hit. |
| Slipways (2021) | Make one new connection change the value of an existing network. | Evaluate the alternate route after a revolt, including the cost to build it. |

These are comparisons of mechanics. Build new maps, images, writing and characters for the project.

## Run a compact-screen review

Capture the same save, language, viewport and motion setting on both sides of each change. Start with a 375 × 667 CSS-pixel phone. Repeat at 320 × 568, a larger phone and desktop. At scroll position zero, measure the bottom of the first useful action, visible outcome and price, panel height, warning and confirmation positions, number of obscured pins and horizontal overflow. Measure relative to the panel top too, to separate shared navigation changes from map changes. Use 44 CSS pixels as a working touch target for primary actions. For dense pins inspect centers, actual hit regions and the availability of full-size alternate controls. Verify keyboard, focus, zoom, French text and reduced motion. A screenshot cannot establish player comprehension. Ask a first-time player to name the next legal move and the maximum unattended loss before calling the design learnable.

Use `cargo test -p add-core --lib campaign::region` for transactions and `node scripts/campaign-region-smoke.cjs` after a browser build for the supported journey. Read the assertions and supply any missing negative cases. Save test captures outside the worktree. Record the missed decision, the change, measurement, remaining uncertainty and next prompt for each pass.

### Correct the first false positive

Scoring only the opening action let the first compact version pass while the French campaign warning still ended below the fold. Repeat the test on the most expensive decision. Measure **the complete warning, the cap, and the confirmation**, including the return after a language change. A player should be able to compare them without scrolling past a duplicate map. If spatial context is irrelevant to a pane, spend those pixels on risk and preserve a stable way back to the same selection. Do not solve this by trimming the consequence or reducing the text size. Check that selecting a preview alone leaves the running policy untouched.

### Test the wrong first tap

Try the most distant named station on an untouched save. At Tours, all four immediate neighbours were initially unavailable. A hint to chart a neighbour sent the player to another locked stop. Start a shortest-path search at the requested destination and stop at a **currently offered** action. For discovery, require a survey quote. For a severed supply chain, look for a build, survey or envoy quote on the live frontier. Offer one route as a suggestion. Show its next cost and leave spending to the player. Recompute after each action and after returning from an absence. Verify the suggested stop in the UI and record a shortest path and an alternate. Check that the selected destination, an inspected waypoint and an ongoing automatic order remain distinct.

Apply the same test to a strategy. Select a trading partner, then preview March. A friendly settlement cannot be besieged. A known target can be incompatible with a new order while the rest of the map still takes damage. Name both consequences. A green success path through the controls misses this case.

### Re-test a changed frontier

In round three a fixed assertion for Saint-Roch failed. On a new map the suggested trail from the frontier to Tours ran through Saint-Roch and Fondettes. A charter at Bresme opened an equally short option through Luynes and Fondettes. Before changing the map, check whether the save changed the legal frontier. Assert the following properties on both saves.

1. The first suggestion has the promised offer. Its remaining edges exist and no legal source is closer. Accept ties unless a specific tie-break has story significance.
2. Inspecting the waypoint neither spends resources nor retargets a standing order. A confirmed survey spends exactly the quoted amount once. Confirm each step separately and check the new frontier.
3. After the last survey, evaluate connected supply again. A charted path may still require a chain of relays. Fork a save and sever one link. Verify the proposed recovery against live offers and make sure no route is invented when all offers disappear.
4. Repeat the longest French warning on a 320 × 568 phone. A pass at 375 × 667 missed wrapping that pushed the commitment out of view. If the warning needs to scroll at a larger text size, keep it before the action in reading order. Never let a fixed button cover it.

## Integrated audit 1 · Revoke authority between two views

After any cutoff, list every offer before and after the next full sync. The first automatic stand-down revoked March but the regional projection still listed Strike until the outer chapter sync. At 179 and 180 production seconds, inspect the weakest relay, remaining resistance, offers, and the ledger. Repeat with a serialized March whose flywheel or memory requirement is absent. This second case tests compatibility with inconsistent saves. It does not imply a normal player can lose a flywheel. Restore the requirement, wait another turn, and require a fresh commitment for war. Test a peaceful envoy from the same state.

Now check the converse. Watch and Gather are temporary absence restrictions. They should leave consent and pressure intact, including a risky return. Ask which other decisions share the running policy's target, reserve and cap. Can previewing an alternative change any of those before confirmation?

## Integrated audit 2 · Treat a preview as a possible command

With Trade running at Bresme, open March, choose Luynes and set the reserve to zero. On the original screen the active policy still said Trade, yet the saved convoy had silently changed destination and lost protection. Compare a tuple of policy, target, reserve and cap across preview, back, reload and a paid turn. Require an unchanged tuple during inspection. Read each control as a command and distinguish a setting saved under Hold from editing a live convoy. If controls are locked, show where to unlock them and test that route. Repeat with March running. Selecting Unlimited must never silently widen a live campaign through an unrelated preview.

A locked limit bounds the number of offline attacks but says nothing about first exposure. If Gather pauses fighting yet the regional turn advances, how long after reopening could the next attack land? Test one second before the hit with and without standing down.

## Integrated audit 3 · Follow the first second back

Set pressure to 2/3 with two active turns. Give Watch or Gather 59 credited production seconds. In the next active second March loses a rank-one relay while Hold keeps it. Pressure stays at 2/3 on Hold. Converting production time to wall time requires the current rate and cap. A policy that freezes attacks can still advance the turn clock. An offline cap can leave online attacks unlimited.

Check the forecast at the actual commitment, when standing down and after a return. Inspect the active choice, cap and localized countdown even when the map target cannot be besieged. Confirm an immediate stop is available from the map, the order panel and the return report. Exercise the report for at least one full regional turn with clock increments shorter than the idle threshold. Compare the countdown displayed behind the dialog and the persisted turn. Test both a protective exit and an explicit continuation. The next Patrol absence must still honor its cap, allow a rebellion and leave diplomacy usable.

Stretch the check to a boundary the replay does not settle. Does a short absence with an active campaign always recover its report, particularly after a reload or a second interruption? Observe the first action after a real interruption. Preserve the difference between signed consent to risk, a temporary truce, and losing command authority.
