# Beyond the first six rings

## Player outcome
Walk from the grotto to the Studio, then keep going across a survey of France. Use a single world and a single hero. Find evidence, solve local puzzles, claim keepsakes, weigh further exposure, build safe staging points and dispatch crews. A quiet choice must remain viable. Retain the time, stakes and slightly ridiculous human side of the story.

## Authority
The [capability map](add-capability-map.md) assigns progression, legal movement and costs to add-core. Authored lore, route IDs, localised text and map data belong to add-content. The existing Chapter I view and worker consume those projections. Use the same grid, camera, inspector, design system, field and local saves. Real-world data is baked in at build time. Keep both lore directories and legacy/add as reference, without a runtime dependency. No live AI.

## Affected content IDs
Keep tile.base_core, tile.survivor_cave, item.lindquist_map, item.wire_tag, the 127 Studio indices and the 500 m surveys. New outer addresses use the same axial 3 km pitch and a separate, stable row offset. New authored objects, expedition, town and depths IDs live under their own content families. Source the canon decisions from lore/data and lore/CANON_DECISION_MATRIX.md. The owner's confirmed Chapter I geography overrides prototype scales and the earlier settlement dates. Clearly mark inferred geography and authored additions.

## Acceptance
* Before the Studio arrival, crossing a side, shortcutting the road or inspecting a distant point spends nothing and grants no sight. Walk all six real one-hour steps in the old and new builds.
* A discovered place stays legible when beyond sight. A geographic dataset or a gear preview grants no movement or sight. No phantom duplicate Hero on return.
* Select an adjoining dry place beyond the original disk. Check the preview against the committed origin, time and exposure. Reload, refuse overreach and return the same way. Show the real price of the next push and an affordable way back.
* Take a reward only from a completed action. Recheck supplies and geography for scheduled work. Load a blocked action and check that cancelling it never charges a second time.
* In both languages follow a clue, open its actual location, earn equipment or a choice, then make an intentionally different decision. Test the smallest target at 320 by 568 and after rotating it.

## Focused verification and follow-up
Run `cargo test -p add-core --lib chapter`, build WASM and the browser, replay the Chapter scripts including expeditions and existing saves, check source attribution and budget changes, run `npm run docs:check` and `npm run verify`. Record the previous working build, iteration results, legacy gaps and technical risks below. Keep release gating, real-device evaluation and the remaining unverified lore explicit.


## A route through this build

Open Chapter I with `/app/?chapter=1`. The crossing still starts at the grotto in Bresme (6,0). Open the folded fan map, follow the six adjacent road legs, and try to leave the line once. The refusal costs no time. The Studio at (0,3) opens on arrival. Explore the premises before cleaning. The Dweller is optional. The first active Bass and Bubble still need their own actions. Give the Hero time in cover before leaving again. A red confirmation means the journey could eat into the reserve needed for a return. Look in the bag for the Hero’s shelter estimate.

Once you have a crew, the Hero sheet at the Studio offers a field recorder. Record on both sides of the Bubble and compare what you hear with the archive. Follow an actual road past Fondettes (2,4) and enter Bel-Air (2,5). Inspect a nearby 500 m section, return to its parent, and see what a survey turns up. A wrong answer at a named stop leaves a chance to reason it out. Recover a page of Lost property at three different places of the same kind for an object with a local effect. Train the indicated skill or bring the required working equipment for the final recovery.

On a later expedition, set a pin and prepare a six-step order with the postal atlas and flywheel. Expect a possible interruption in the middle of a hex. A separate permission under Patrol is needed to continue the trip while away. For a quieter run, leave Watch in place. The regional dispatcher, spending and choice of a reply all have separate limits. At home, pair two residents for an evening project. Compare the work they expect to finish on their own with the additional progress from intervening. You can sponsor an independent branch without picking a fight.

For the longer underground story, bring the Le Havre and Bayeux evidence to the Studio, then compare the accounts. A commitment in Salle Piaf has consequences at the next return. See [the compiled stories](expedition-depths.md), [recordings](expedition-recorder.md), [investigations](expedition-investigations.md), [relics](expedition-relics.md), [scars](expedition-scars.md), [settlements](expedition-town.md) and [regional branches](expedition-region.md).

## Evidence from the iteration

The starting point was public build 22 and source `5fcfd033`. The [survey](expedition-geography.md) separates water and isolated land from the 26,816 connected land hexes. The [source inventory](expedition-audit.md) separates canon from adaptations and unresolved work. The [painting tests](expedition-rendering.md) cover the camera, fallback paths and compositing. Initial failures included stale sight on a test reload, too little contrast on parchment, a button hidden behind a narrow confirmation, and exposure recovering at a different rate while walking than while resting. Keep checking both the story and the stored balances.

* `npm run qa:expedition -- --full` passed all fourteen simulation groups. The soundcheck took 3,795 crossings to visit all 83 reachable venues, exercising both premieres and a save. Other replays include all 64 Fair replies, the Aiguille commitments, 24 lost-property finds, scar outcomes, common and authored caves, and the 36-stop inquiry.
* `cargo test -p add-core --lib never_edit_a_save_on_the_way -- --ignored --nocapture` visited all 36 named stops with legal moves. There were 981 outward legs, 313 return legs, 53 camps, 75 outward incidents and 939 distinct records. The save went from 335,647 to 39,230 bytes. At 512 records or more the export folds visits into indexed columns. Import validates references and unfolds them before play. The view and the simulation still see individual records. A synthetic 26,689-visit test also fits the import limit and a byte-for-byte export round trip, including decimal travel costs.
* Run `npm run qa:expedition -- --chromium --full` and `npm run qa:expedition -- --webkit --full` after rebuilding the application. Use `--only revisions,bag,orders` for a smaller set. The replays include two tabs writing the same slot, interrupted trips, return estimates and a 320 px council after Tuning.
* Existing aggregate size limits are still exceeded. The new atlas, individual districts and portrait sheets load as needed. Use `node scripts/chapter-payload.cjs` to distinguish the title, first map and arrival from the cost of the full install. Do a physical iPhone pass on a slow network. The browser checks use the desktop engines and emulated touch.

Continental demographic parameters, a full faction strategy beyond the home region, the remaining lore arcs and the full legacy combat and economy designs need more work. The draft population grid is kept out of the playable map. Future authored sites should use the [design review](../.agents/skills/aedventure-design/references/expedition.md) and refer back to the exact lore claim, its status and what the player can do about it.
