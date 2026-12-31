# Design and test a living settlement

Use when changing the village, its idle rates, Bubble safety or a council fork. Keep the player in one Hero's perspective. Start from the last visited lot, the next shift and the cost of leaving. Reopen this reference after each playtest and add an observed failure that the previous guidance missed.

## Set a decision and its counterexample

Record the starting save, real viewport, language, orders, stock caps, workers, Bubble reach and elapsed clock. Complete both scripts before editing.

- “I can work an extra batch now, wait for the next shift, or spend my scrap on another building.” / « Je peux produire un lot, attendre le prochain quart ou garder ma ferraille pour construire. »
- “I can make the bell public or keep its output and risk a revolt.” / « Je peux partager la cloche ou en garder le rendement au risque d’une révolte. »

Trace **lot → worker → inputs → output → downstream buyer → opportunity cost**. Follow one scarce unit to a use and one surplus unit to a blocked bin. An attractive upgrade should have a credible rival. Ask which one matters at low and high stocks, why, and when the answer flips.

## Borrow a technique, then challenge it

These are design precedents and test ideas. Keep the game's own art, rules and fiction.

| Precedent | Try here | Counterexample to play |
| --- | --- | --- |
| *Hamurabi* and early resource games | Balance feeding, investment and survival on the same ledger. State what residents need and when. | A full garden hides an empty pantry after depot consumption. Test the shift before a meal. |
| *M.U.L.E.* and *The Settlers* | Use spatial opportunity costs and visible journeys to explain a chain. | An animated courier crosses the court even though the forge is out of metal. Tie motion to work status. |
| *SimCity* and *Civilization* | Offer an overlay for one planning question at a time. Reveal the local effect before commitment. | Two lots look close in the painting but lie across a grid boundary. Test orthogonal, diagonal and wraparound cases. |
| *Dwarf Fortress* and *RimWorld* | Let a named resident's need create a decision. Show job, mood or fatigue and one remedy together. | Eight biographies push the only idle specialist three screens away. Keep reassignment reachable independently of biography. |
| *A Dark Room* and *Kittens Game* | Reveal deeper systems through the next threshold or shortage. Leave the safe exit visible. | A novice cannot find a source of gears until they already possess gears. Try a zero-stock recovery. |
| *Factorio* and *Against the Storm* | Trace bottlenecks and force a choice about which input stream gets priority. | Faster machinery spends the household's last meal. Inspect reserves and compare offline orders. |
| Modern mixed-initiative play | Offer a reversible, deterministic suggestion showing the basis for its recommendation. | Two buildings share the same inputs. A client forecast double-counts the last gear. Replay the entire shift on the authoritative side before promising a yield. |

## Calculate the loop

Verify values in `crates/add-core/src/simulation/campaign/town.rs` and `campaign.rs` before using these examples. Author text in add-content. Keep mutation and legality in Rust. Derive displays from live statuses and quotes. A stale price, missing post, or unrecognised action must leave the ledger intact.

1. For eligible production time `e`, prior remainder `p` and shift length `T`, count `floor((p+e)/T)` completed shifts and carry `(p+e) mod T`. Here `T=24s`. The chapter applies order limits and multipliers once. Do not apply a second discount. A defensive Watch shift permits free production and rest, skips paid recipes, meals, training and the petition clock. Check just below, on and just above a boundary. Check partitioning with and without a regional turn.
2. Run gardens and yards before forges, then depots. For each eligible batch `i` use the current inventory `S`. Require all input costs `a_i ≤ S` and space for at least one output. Compute `S' = S − a_i + min(y_i, cap_i − S_i)·unit_i`. A partly full bin still pays the whole input. A full bin pays nothing. Follow other systems' withdrawals in their actual order. Never sum independent per-site rates and present that as a guaranteed net.
3. For staffed production, start with recipe base, level bonus, covered partner, technology, policy, trust, matching affinity and `floor(skill/25)`. Two missed meals halve yield with floor and minimum one. A clockwork machine alone rounds half its unstaffed base yield up. A rested worker takes a break after five worked shifts. Meals rotate every third paid shift. Test the trust boundary at 79 and 80 and skill at 24 and 25. Verify that working an extra batch consumes ordinary inputs without resetting the ordinary shift.
4. For a rough budget over 3 paid shifts, `food change ≈ total garden output − 2 × depot batches − population` before other spending. Four people and three depot batches need ten food. Three garden shifts at four can afford it. One missed harvest turns the two-unit cushion into a two-unit deficit. Run a longer trace with rest, competition and caps. Report minimum stock and time hungry alongside total production.
5. For two upgrades buying the same output with one scarce currency, estimate break-even shifts as `ceil(cost / marginal usable yield per shift)` after valuing both in that currency. A zero or negative marginal yield has no positive payback. For multiple scarce goods, compare the earliest feasible completion of a concrete goal under each branch. Include a no-purchase baseline, the lost alternative and which branch recovers from interruption.

## Couple the Bubble, homes and factions

- In `simulation.rs`, the budget is `Bassline × field_k_base × (1 + polish × bonus) × power.field_multiplier × permanent Resonance × phase coefficient`. Terrain impedance, sight and paid relay chains in `campaign/field.rs` affect coverage. A purchase can lower the target before the hold expires. Test growth, hold, decay and restored reach separately. A circular distance drawn on a map is insufficient evidence of protection.
- Use `bubble.reachFromBase` and the lot report for the yard. Inner columns require ring one. Outer columns require two until reflectors. An exposed site stops work and covered bed bonuses can vanish. No eviction follows. Test the last garden, last yard, moving a staffed building, a covered partner going dark, and a queue resuming after protection returns.
- Follow one choice all the way to `campaign/region.rs`. For the third petition, check trust change, local benefit, historical ally or rebellion count and actual ownership. The fork prefers free sites over relays, then connected borders and lower index. It cannot replace the Studio. A saturated map can record the vote without changing a site. Test that case explicitly. Check that offline combat requires the intended risky orders.
- On Tuning, keep the same people, employers, relationships, established branches and map. Verify the three emptied band reserves, temporarily suspended work and paid reconnection of calibrated rooms. An actual succession and a Tuning are separate events.

## Test a living settlement

1. **Invest or interrupt.** At the same save compare a storage purchase, Tuning now and Tuning after a real trip. Pick a specific ring or a household to reach. Count emergency beds, admitted travellers, first lost shift, stock at recovery and time to the goal. The [live offer](../../../../docs/crystal-tuning.md) has seven contributions. A repeated record and time spent in a menu must buy no extra record credit.
2. **Prove continuity.** Deny evacuation with a broken road or one unprotected person. Try an all-local plan. Reload during evacuation, Silence, restart and return, then compare one long tick and split credits. Look for duplicated mastery, a lost claimant, an unexplained successor or a worker paid twice. During Silence count stabilized surface hexes, including the Studio.
3. **Prove what a person knows.** Pick the same tired and rested player, two costumes and two clasps. Keep three inputs fixed while testing a fourth. Test an incorrect written theory, redundant claims from a single witness, a taught method without trial evidence and a correction returning across a border. Send a musician away, try the old lesson, then replace a household and use the retired teacher.
4. **Show the price of freedom.** Verify supervised service, the delegation warning, celebration and petition in sequence. Never infer permission for a risky vote from political support alone. Compare Watch, Gather, Patrol, Patrol with the explicit ballot permission, a lost supply road and a new governor before the final turn. A player may welcome the breakaway.
5. **Respect the simulation budget.** Compare an emergency, a steady surplus and a meeting. An inherited disposition changes at succession. The stock of skills can change at real lessons and scheduled opportunities. Camera movement should cause neither. Check [the scale study](../../../../docs/simulation-scale.md) before extrapolating a device measurement.

Run the town replay with `--full-party --another-council`, the regional replay and `scripts/campaign-smoke.cjs`. Inspect the saved evidence, phone view and current totals after the last choice.

## Phone playtest protocol

Use the real chapter save and worker. Begin with `cargo test -p add-core --lib campaign` for rule changes, then use `node scripts/campaign-town-smoke.cjs` against a fresh ADD browser build. Also start the **first** construction and assignment at phone width. A desktop opening followed by a phone resize misses the highest-friction transition.

1. Take a screenshot before touching the page, then after a lot selection, a rejected or blocked plan, a successful batch, a break and a return. Record the root height and the bottom edge of the first useful action relative to the village root. Compare that edge with the available height after the actual header and navigation. Check 320 and 350 pixels wide, French and English, keyboard, touch and reduced motion.
2. Inspect 44 CSS pixel hit areas, the four edges of the painting and diagonally close lots. Confirm centres and near-edge taps activate only the intended site. Track the number of undersized controls independently from the word count. Keep permanent loss warnings and status text legible. Never rely on colour alone.
3. Ask a new player to explain the next shift, recover a stalled recipe and identify what a revolt changes. Record the first tap, corrections, scroll distance and answer. Automated checks establish reachability. They cannot establish understanding or appeal.

## Corrections from the village trials

**Trial 1 — measure recovery.** Fitting the Yard into a phone screen left the third hire's job picker over 1,100 CSS pixels down Families. An unstaffed forge led directly to an upgrade. For every status, write the cheapest useful recovery and where it appears. In particular, test paired versus unpaired lots with the same blueprint. Select a different location without paying, cancel, then buy. Require the price, pairing basis and consequence to sit together. If a valid alternate exists, let the player inspect it without sending a command. Keep a direct path to invite and allocate a neighbour from the vacancy. A shorter screen alone fails the test.

**Trial 2 — test the second tap.** The first input fixed the forge but the help button disappeared during cooldown. The upgrade moved under the pointer. Capture the old action's bounding box, tap, then probe its centre again after the worker response. A cooldown, full bin or shortage should leave a stable control or a harmless explanation at that point. Check before and after the shift boundary. Reserve distinct buttons for irreversible actions. Test the direct workaround and the ordinary roster path separately. A shortcut to recruitment left the normal roster just as deep.

**Trial 3 — check the counterexamples.** At 350 px three assignments fit in one view. That says nothing about the eighth family, a translated shortage or a keyboard user. Reopen the ordinary roster, expand one biography and change the job back. Verify the name and current value survive reopening. Inspect a disabled purchase, a disappearing Bubble, and a pending revolt. At the final petition, a cancellation test alone missed that a second tap at the same coordinate could confirm a revolt. Put confirmation on a physically separate target and test a repeated tap, cancel, then explicit confirmation. Review both the raw receipt and regional ownership. The phone smoke must keep these checks independent from the shortcut.

For a deeper run, visit each reachable state with full, empty and nearly full stores. Track **share of shifts spent blocked**, **time to first useful action**, **median and worst-case meal deficit**, **realised marginal output**, and **changed decisions per return**. Group by orders and risk choice before comparing. If a simulated search finds an overwhelmingly dominant plan, replay the trace through the normal worker before adjusting balance. Generated policies are useful for finding contradictions. Check the fun and clarity of the choices with people.

**One final false pass to retain.** On a 320 × 640 French touch emulation the last of three selectors ended at 643 px. The centre was reachable and the label was legible, yet the bottom border was below the viewport. Reducing the row padding by two pixels per side brought the lower edge to 633 px while preserving the 44 px control. Report those three facts separately. Check the visible interval against the screen and sticky elements using the actual bounding rectangle. A full-page screenshot or a browser automation click may scroll the target into view and conceal the issue.

## Integrated checks

1. **Carry one partner through the whole action.** Trace a planned link by name and coordinate across the preview, the map and the working building. Hide tooltips and try in the longer language. The original forge showed just B3 after moving the plan. Ask which building supplies the bonus and locate it by touch. Repeat with housing to catch units and with duplicate neighbours to avoid implying a stacking bonus. Distinguish the base bonus from the clipped batch. Compare the next manual action’s visible output and input with stock changes before any shift ticks. A cooldown alone gives no receipt.

2. **Check the next decision at the cap.** Carry the stock comparison from the workshop to a returning player's petition. A vote once promised food and trust even at 240 and 100. For a one-time grant show the bounded change, with trust on both sides of any threshold. Keep the durable rule separate. A later receipt cannot reconstruct the initial gain from today's stocks. Recheck a loss starting at the same cap, then compare the promised relationship with the actual regional holder. The first free town, an existing relay and a saturated map are different cases. Name places from the live map and avoid claiming that a vote caused unrelated changes.

3. **Undo the plan before leaving the place.** Preview a swap without writing it. Check the source, target, displaced worker and *every other lot* whose eligibility changes. Move a linked forge to occupied housing. A two-lot swap in this yard removed four bonuses. Repeat at a shrinking boundary. Terrain stays put while personnel move. Disable an exposed target, warn if the displaced building would stop, and check if a return trip is possible. Keep Cancel apart from Confirm. Test a second tap on the target, keyboard cancellation, deliberate commitment, reverse travel, departure and re-entry. Log the selected lot and saved worker index after each step. An Escape test that only checks for a vanished prompt passes even if the whole settlement closed. Reuse this check for revolt and dismantling. A native dialog must retain first claim on Escape.

A second trap surfaced in the revolt test. A browser tap scrolled before measuring confirmation. Compare the button’s lower edge against the viewport at zero scroll and after tapping. Capture the scroll offset, the actual clipped container and the visible sticky headers. Preserve 44 px controls and readable text. Remove duplicate headings or secondary information before reducing touch space.
