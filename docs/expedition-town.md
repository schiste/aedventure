# Evening gatherings at Studio Echo

## Player outcome
Bring two neighbours together around the fire. Hear how their beliefs affect the work, discover their habits, save an unfinished project and decide what to do if another branch of the village asks to leave.

## Authoritative layer
The existing campaign worker owns the Common Yard. The town module in add-core validates every selection and transaction, advances at the 24-second shift boundary, grants keepsakes, and records standing orders. The town protocol carries the live quote. Shared UI components in the existing map sheet display that quote. The bilingual writing and item catalogue live in add-content. No service or runtime generation.

## Affected content IDs and references
The three proposed projects are a Bouche emergency rehearsal, a practice stylus and a travelling vote on the Johnny question. They award item.bouche_whistle, item.needle_gauge and item.johnny_box. Their stories draw on the [crew system](../legacy/add/documentation/crew-system.md), [families](../legacy/add/lore/factions/the_unplugged/major_families.md), [Vinyl Guardian](../legacy/add/lore/factions/the_unplugged/vinyl_guardian.md) and [collection](../legacy/add/lore/factions/the_unplugged/vinyl_collection.md). The lead households retain the names introduced in [the yard](campaign-town.md). Their family ties, precise effects, projects and post-debate choices are new. No original sacred needles are consumed. The Johnny vote remains symbolic.

## Acceptance scenarios
1. Reject a pair before the council, two seats for one resident, a stale plan, and a purchase after Bubble contraction. On failure check both village and Studio balances.
2. Start a project, leave under Watch, save, return and finish. Compare one eligible chunk with the same shifts split across ticks. Preserve the completed keepsake through retuning. Repeated active help within the same shift has no effect.
3. Learn Clockwork, set a bounded repeat and deplete reserves. Ensure that no second project launches without surplus and no policy can make a political decision. Opt into the split, then check regional placement with and without a protected frontier.
4. Read the resident and project disclosures in English and French. The existing builder, assignments, voting, cancellation and map camera remain available.

## Focused verification
Run `cargo test -p add-core --lib campaign::town` and the Common Yard browser test against the rebuilt chapter. Use the same coordinates and six one-hour turns from the grotto (6,0) to Studio Echo (0,3) as the prior build. No changes to the first journey or the underlying grid.

## Likely follow-up
Tune the interactive bonus against real absences and compare the salience of the eight family stories. Check a physical phone as well as browser emulation. The chapter's residential households remain separate from the Crystal crew.


## First pass observations

- The original Town smoke route succeeded before the changes. It reaches the council, builds connected lots, reallocates workers and votes on an actual protected border.
- The expanded route reached the same fork, chose Ada and Jep, saved a paid drill and active cue, completed all three projects through the live worker, cancelled three repeats, requested one repeat and gave the ballot carriers a second independent settlement. It exercised the 1366 × 800 English view and the 350 × 812 and 320 × 640 French views, plus the 320 × 640 English confirmation.
- The first screenshots showed French inventory labels running together. The smallest layout now has two compact lines. The global alert styling obscured the new confirmation. The choice now sits inline with its terms, focuses Cancel, and has an automated hit test covering all 44 pixels of button height and the centre point.
- The isolated build passed the TypeScript project check and all 29 design checks. The first 13 Rust town tests include 84 next-shift previews from all 28 pairings at all three projects. Their work ranged from 85 to 155. A starting pair takes three shifts without help or two with an active cue each shift. New habits only affect the shift after their discovery. The two most recent tests also checked that a succession keeps the names on an old receipt and that a forged quote cannot change a purchase or a shift.
- Watch, Gather and Patrol still use the existing time limits. Spending on repeats is bounded to three additional projects, preserving one meal each and a spare gear at every launch. The first completed object goes in the same inventory as the fan map, even if the stores have no room left for its by-products. The balloting outcome changes no law. An optional pact or revolt by the carriers is a separate choice. The pacing numbers, family specialities and resulting story are proposed adaptations.

The images were reviewed in desktop Chromium with narrow viewport emulation. Physical iOS input and performance still need a device check.

## Second pass brief · crew and signal posts

### Player outcome

Send real Crystal crew to gather materials, use the haul to power a forward camp, and decide how long to leave the crew out. See which job loses a worker, how to bring that worker back, where a camp provides shelter and what happens if the Bubble contracts.

### Authority and references

The Chapter I worker owns dispatch, durations, prices, caps and recovery. The [classic catalogue](../crates/add-core/src/game_data/catalog/expeditions.rs) supplies the three target identities, nominal durations, support requirements, risks and expected rewards. The [legacy specifications](../legacy/add/mechanics/specifications.md) describe destination locking and forward safe spots in sections 1.4 and 1.5, the recall formula and the tuning ladder. The opening route supplies the cell indices. The desk sits in the existing Families panel and marker data uses the local world indices. No new destination or hero movement mode.

### Acceptance scenarios

1. A hero or a worker assigned to a garden cannot be double-counted as a departing Crystal crew member. The exact borrowed role returns after the trip, including after reloading the save. Staff away from the Crystal change live production.
2. A sweep provides the makings of a real forward post. A powered post at the marker opens the cave watch. A second post among the ruins in the hollow opens the last crew route. Only safe routes supply posts. Full returns can add map knowledge without completing a hero objective.
3. Online costs draw from the live Chorus budget. Watch protects the stores and freezes dispatch while away. Gather and Patrol run ordered missions, including limited repeats and only when surplus and staffing permit.
4. Recall just before and after each rounding boundary. Lose power during a deployment and check the same partial return, including crew locks, no double payment and automatic recovery when an eligible permanent camp receives power. Check that the hero can still walk manually. Recall parties before Tuning, then restore coverage and power before dispatching again.
5. Check the real desktop and narrow browser interfaces and confirm that the original journey and first three petitions remain usable.

### Proposed Chapter I adaptations

Use the known road to place a listening post by the marker at (3,1) and a remote team searching the ruins of a broadcast booth in the hollow at (4,1). The booth is an authored proposal. A shortened start that skips the Fire Pit counts its council fire for the watch. The normal opening requires the built Fire Pit. The Chapter I ladder uses the whistle, the gauge and learned techniques for the research and automation gates. The roster on that first settlement is much smaller than the legacy maximum of sixteen. A wound delays return to duty. Nobody dies offline.


## Second pass observations

The crew and outpost route passed the isolated worker test twice, including an actual callback across a reload, four local sweeps, a temporary post's expiry, a permanent post upgrade, a manual power cut, two simultaneous trips, an injured ruins crew and a map clue. Twenty focused Rust tests pass in isolation. After detecting a loss of cover on the ruins trip, the default far crew now keeps a Synth and one singer on the Crystal when possible. A divided absence gave the same reports, discoveries and staffing as one longer absence. The tests also exercise an isolated patch of light, release of borrowed roles, the return lag thresholds and a tune during deployment.

Walking time uses the existing field simulation clock of 60 seconds per game hour, independent of the short movement animation. At three steps in each direction the watch spends six game hours travelling and another 240 simulation seconds searching. A camp has time for at least two ordinary round trips, subject to power, coverage and delayed departures. A wound adds one minute of recuperation. Active field posts cost 0.025 Chorus per second, reduced to 0.012 for a permanent post. A powered post doubles on-site recovery subject to the same brownout and perk calculations as the Studio.

The old fully incapacitated party and its 24-hour permanent loss rule remain outside the scope of this pass. A broken route calls workers back automatically. Imported expedition reports retain their existing economy and progression. A lead remains in the expedition record and the scouts' clues add undiscovered adjacent map cells. A player still needs to visit places and resolve discoveries personally.

## Third pass brief · Crystal crew

### Player outcome

Meet the two survivors and the loft duo after the council. See who powers each band, invite further survivors, train and pair real workers, then decide how to respond if a recruit is asked to leave. Crew sent to a listening post cannot simultaneously work at the Crystal.

### Authority and references

Use the existing roster, Vibes, recruitment, class progression and post assignments. Worker names and the new local scenes belong to town content. The [crew design](../legacy/add/documentation/crew-system.md) and [mechanics §3.4](../legacy/add/mechanics/specifications.md) distinguish Selection Day trades from the three musical classes. Use the existing chapter's six 3 km steps for recruitment. Preserve the two-person intro, the loft vote and the opening ages of the Bubble. Julien and Marie are memories. This cast does not use either as a living recruit. The same crew keeps its seats through [Tuning](crystal-tuning.md).

### Acceptance scenarios

1. The council preserves the existing sound rates and original opening decisions. A crew member changes focus and can undo the first change only during the ten-second grace period. A valid subsequent change needs the 180-second cooldown. The Hero remains independent.
2. Stored, staffed production grants experience. Passive production, overflow and time deployed cannot grant the same Crystal experience. A trainee's new level only boosts their equipped class. A creed partnership affects real output and breaks off duty.
3. Invitations use the real surviving stock, Vibes and road check. Rooms and living conditions are visible before commitment. A lost gate cancels travel. Every accepted recruit has an identity, affiliation and role.
4. Save during a field assignment and recover exactly that worker after the trip. The original hero, yard, campaigns and legendary journey remain playable.


### Crew implementation

The thirty musicians in `town-crew.json` and their lines in `town-crew-book.ts` are new people descended from families in [the Unplugged census](../legacy/add/lore/factions/the_unplugged/population_census.md). The first five are Lindquist. Subsequent groups follow the census design using a fixed cast playable in either language. The two who found a colony after Charter or Seize cannot also sit at the Crystal. Household labour in the Common Yard remains distinct from Crystal posts.

After council, open **Tune the Crystal → Crystal crew** or use the crew link in Families. Each working seat reserves an actual job, even while the musician is away or recovering. The first lesson unlocks the trade and the gift. A musician learns their second habit after 50 earned XP and their final one on a complete trip. Stored output splits across the crew's active classes and the Hero. The first switch has a ten-second adjustment, then a 180-second lock. Reserve workers travel first. Fire Pit staff produce Vibes and receive the ten-level harmony bonus from §3.4.1. A direct lesson, a returning party and a stored sound all feed the same class curve.

The invitation checks the road, price and missing beds again in Rust. Overcrowding presents the current drain before payment. Watch freezes the pressure while the player is away. An explicit Gather or Patrol uses the debt model and a bounded deficit. Opening the public floor restores bed space. Families can clear up to 100 Vibes of debt with each feast once there is room again. The two floors, cap gains, price of lessons, council shortcut, 72-second hearing and debt remedy are chapter balance proposals. The two-person minimum protects the campaign's initial staffing. A Pragmatist can still send someone home while in debt. A Protector instead improves the fire, a Judge offers a chance to keep a seat through work, and a Manipulator must leave a person off duty for the whole interval and confirm the result. Nobody is dismissed offline.

The targeted tests now exercise a full thirty-person ledger, preserving two or four council seats, timed travel cancellation, debt and restoration, Fire Pit harmony, active-class XP, partnership, three simultaneous classes, locked seats and all four pledges. The continuing browser campaign exercises real local saves, expeditions and the Work sheet at 320 pixels. Names, dialogue and illustrative portraits are local assets. A future balance pass should revisit the rapid overcapacity drain. The initial tuning remains very punishing.


## Further pass brief · Choosing the people who walk

A crew expedition should leave the player with an individual story and a meaningful staffing choice. [Mechanics §1.4](../legacy/add/mechanics/specifications.md) ties the expedition clock and loot to composition. [The crew system §§5–6](../legacy/add/documentation/crew-system.md) supplies the work and background. Keep the existing six-step route and all three destinations in the dispatch desk. The first proposal is to let trained Selection Day trades shape search time and the return. Nobody changes class or leaves their assigned Crystal seat permanently to do field work.

The authoritative dispatch and band modules own eligibility, time, return, reserves and earned experience. The browser only requests the people and renders projections. The relevant IDs are `local`, `watch`, `ruins` and the existing names in `town-crew.json`. Check the following cases with `cargo test -p add-core --lib campaign::town` and `node scripts/campaign-town-smoke.cjs` on an updated client.

1. An untouched save still launches the same recommended party on the same clock. A trained specialist becomes a visible option and the old recommendation remains available.
2. Select a party, review terms, recall a person, lose access or switch duties. Check duplicate and stale assignments. A free reserve should be visible before committing active Crystal staff.
3. Start a trip, save, return and repeat. Keep the exact people, charge the agreed costs, credit eligible XP and returns once, freeze in Watch and release the party after recovery.
4. Verify the path from the yard to the desk, a narrow French phone, text labels, no desktop navigation changes and the existing stories before the vote. Later exploration could include a larger party on demanding post routes.


### Named trip results

The yard links directly to the existing crew desk. A player can launch either quick party, or choose each person in a compact roster. The first seat guides the party. Selecting an occupied name swaps seats. A first lesson opens the guide's profession, and their rehearsed partner can shorten the search subject to family, politics and the creed matrix. Solo trips, an extra scout and staffed posts keep their old prices. All walking times remain unchanged.

On complete returns a Digger brings 25 percent more stone before storage limits. The Engineer and Builder add wire and shards. The Teacher brings a map clue and the Cartographer adds a lead as well. A Farmer carries water and a Midwife generates Vibes. A Guard shortens search by 15 percent and a Healer halves infirmary time. The exact numbers are local proposals. They apply to the named party only. A callback forfeits the guide's cargo bonus and XP. The first-person notes in `CREW_FIELD` belong to this trip.

Thirty-four focused town tests passed against the integrated checkout. Browser replay selected Solène and Anouk, checked the exact seat swap, measured the two-name search time, reloaded a double run and read the guide's field note on a 320 pixel viewport. The full pre-guide campaign also passed WebKit from the crossing through first charter and reading the local archive. Hardware iOS testing remains open.

## Further pass brief · A group from Bresme

[Mechanics §3.4.1](../legacy/add/mechanics/specifications.md) specifies x1, x10, maximum and custom quantities, a rising cost paid at commitment and simultaneous travel. A later upgrade can allow rules for unattended hiring. The worker must share the exact instant stock, recruit cost curve, six-step road and cancellation semantics with a single ticket. Keep the existing opening and first hire. Use the existing crew IDs 4 through 29. The thirty-person cap reflects this chapter's cast. The band module owns the queue and reports. The browser selects a quote in the existing invitation sheet.

1. Complete one single invite. Check both quantity presets and a custom size, the cumulative price, bed count and the order in which the named travellers arrive. A route break can lose all unarrived travellers and the paid Vibes. A rejected or repeated quote changes nothing.
2. With Clockwork installed, choose a fixed number of future arrivals, retain a Vibes reserve and consent separately to offline spending. Never overfill beds automatically, never borrow for a hire and never use a gather order by itself as permission to spend.
3. Save in transit, resume and compare one long absence with a split absence. Test a route interruption, the last invitation, exhaustion, cancellation and retuning. Verify on narrow French and wider English screens.
4. Run `cargo test -p add-core --lib campaign::town` and `node scripts/campaign-town-smoke.cjs`. Later work may explore the larger crew scales and population decay described in the legacy design.


### Group travel results

The first invitation stays manual. The next group appears after the first recruited musician actually arrives and there is room. Each member has one ticket in the existing recruitment system. Departures use the cave's remaining fast stock first and all other members of an immediate group travel together. Before commitment the player sees the total charge, arrival times, occupancy and consequences of losing a route. The first ten-person bill from IDs 5 through 14 totals 1,434 Vibes. The first public floor still caps Vibes at 700. The last floor raises the cap to 1,500 to support that particular ten-person purchase. Further quantities depend on room and actual purchasing power.

Clockwork plus the flywheel allows the player to approve a fixed group without paying it all at once. Each completed yard shift can commit one more person if the chosen reserve, a vacant bed, live road and stock allow it. Offline payments start disabled, require explicit opt-in and stop in Watch. An already paid traveller continues walking, as in the original intake model. The receipt exposes arrivals, total paid, losses, offline payments and why the process stopped. The bed cap for a group leaves the choice of deliberate overcrowding to a separate single invitation.

The focused suite reached 38 tests, including a ten-person arrival, two instant arrivals followed by a road loss, stale cost checks, two forms of cancellation, split absences and a reserve that prevents invitations. The browser replay at 320 pixels checked group sizes, cancellation, parallel prices, a manual departure, an inactive offline order, later consent and the saved receipt. A first phone review found the confirmation jumping past its own price. The replay now checks that the price, offline consent and both decisions are visible together. Multi-quantity controls here cover crew intake. Batch construction and the unbounded populations discussed in the legacy design remain separate future work.

## Who follows a musician

[Crew system §8](../legacy/add/documentation/crew-system.md) described a fatal reset. [The Unplugged census §§2, 8](../legacy/add/lore/factions/the_unplugged/population_census.md) traces extended families across ten to twelve generations. Chapter I now requires a place for each musician and resident during [Tuning](crystal-tuning.md). A return keeps the people, their jobs and what they learned. A former musician's record in an older save is historical evidence. It does not imply a death at the Crystal.

[Household succession](campaign-town.md) is a separate voluntary decision. Verify that retirement leaves a teacher and that a returning resident resumes the same seat. Compare a local shelter and a crossing to Bresme. Check a fork's signatures and its learned methods across the interruption and a reload. Generation length and family-specific encounters remain open.

### Archived succession results before evacuation was introduced

Each recruitment slot now advances only after the family has answered the call. A new holder has a different first name, a new portrait colour or silhouette, a family line and fresh progression. Later holders may reuse a family name with an explicit number. The archive keeps at most one remembrance per seat for those who were on the Studio roster when the Crystal fell silent. It does not declare anyone lost merely for being in transit, sent home or named in a charter. The founding party's actual names are written on the charter and travel with it. No caste, abilities or perks are inherited from a particular person's achievements.

The integrated checkout passed 41 town and 20 region tests. An extra browser route, `node scripts/campaign-town-smoke.cjs --another-council`, returns to the Crystal after the branch campaign. The second council has Anaïs and Martin in the Studio, Iris and Noé at the loft fork, and Solène's first-cycle work in the family register. Pronunciation, generation length and whether a successor is a direct descendant remain open.

## Further pass brief · What two musicians hear

Use [the crew notes §§3.4, 4 and 5](../legacy/add/documentation/crew-system.md) and [major families](../legacy/add/lore/factions/the_unplugged/major_families.md) to let pairings develop into authored moments. Offer a decision after three shifts at one station or a joint full expedition. A participant in the Studio or at the fire must be free to speak. Check both partners before charging shared stores. A choice is never made while away. Show a single way into a ready scene from the crew desk, with context in the two biographies.

The town band owns eligibility, price, duration and outcomes. A fixed bilingual script supplies dialogue at the existing member IDs and does not change the creed table. Check a family pair, a hard disagreement, two workmates from different families, the same pair on tour, a callback, separation, blocked payment, repeating a paid meeting, Watch, split return and retune. Use `cargo test -p add-core --lib campaign::town` and the live town browser script. Further work could draw larger family conflicts back to a named charter.


### Duet result

Fifteen bilingual episodes draw on the family histories. The two Lindquists make wristbands from a sketch in Kaylee Jo's story and refuse one another entry. Sharing supper spends four food to restore a poor relationship to +10% or add 10 points to a positive one. Teaching together spends three notes for 25% more XP from stored Crystal production. Either choice lasts for eight shared shifts. Watch, unstaffed posts and tours pause the countdown. Ending a partnership early ends its remaining benefit. The first-person answer stays in both biographies until the next paid choice or Tuning.

The integrated checkout passed 46 town and 20 region tests. Each of the 435 possible pairings can be heard once per generation. Tests replayed all of them and measured under 3,600 extra saved bytes of relationship memory on the full starting cast once the pairs split up. Fifteen active cards plus an inscription in all thirty biographies took under 6,400 additional bytes on a fresh cast. Both sets restored exactly. The Chromium and WebKit campaigns heard the story, switched both answers before paying for supper, checked the 320 px controls and reloaded both inscriptions. Chromium continued to a second council. The prices and dialogue are chapter proposals.

## Further pass brief · A full field party

[Mechanics §1.4](../legacy/add/mechanics/specifications.md) assigns up to sixteen Studio workers to one expedition and ties time, quantity and rare materials to the party. Keep both quick choices, the first extra scout and the guide's profession unchanged. Only a second dormitory floor opens the option to send more people with that scout. The player should be able to reverse every staffing choice before departure, read who leaves and what it costs, recall them and see the same terms on any repeat. The Studio must lose their production while deployed. Each trip pays for its own supplies and reserves its own people.

The dispatch module owns the worker allocation, quote, timing, recalls and full return. The band module still owns each musician's assignment, classes, training and XP. The manual team selector stays inside the existing yard desk. Test a maximum party, one too many, a stale quote, overlapping jobs, a missing floor, an outpost blackout, returning wounded, repeat reserves, absence and restore. Check the narrow bilingual mobile layout and preserve the original first guide trip. Use `cargo test -p add-core --lib campaign::town` and `node scripts/campaign-town-smoke.cjs --full-party --another-council`. The next open issue is how to time long pushes as the map extends beyond the chapter road.


### Full party result

The three original destinations `expedition.local_scavenge_sweep`, `expedition.survivor_cave_watch` and `expedition.far_ruins_probe` all take up to sixteen named workers. Choose a guide in the Yard after the second floor opens. Selecting the party size starts with reserve staff. Open the list to swap a porter, or change any primary seat to trade places with a porter. The quote displays the crew leaving each role, the trip length and the full price. Making a selection costs nothing. Confirming sends that exact group. A lost seat or altered reward invalidates the earlier quote.

Each pair of additional porters shares a pack. A lone porter takes one too. Each shortens search by one percentage point and adds four percent to the full crew's stone haul before storage limits. The walking clock stays the same. A trained pair adds one wire and each set of three different classes adds one residue. These rates are local proposals. A callback forfeits the carrying bonus. Repeats reassign and repay the same team, reserving at least one pack per household after each departure. If they cannot afford the next run, the crew comes home.

The integrated checkout passed 51 town and 20 region tests, including a sixteen-person delivery, a denied seventeenth seat, a wounded return with fifteen workers, a second parallel route, a power cut and a split absence. Test saves are generated by the worker. Screenshots, logs and test profiles remain outside the repo.

## Further pass brief · Crossing the storage limit

A full 90 Bassline bank can leave the fourth ring out of reach. In `campaign/view.tsx`, use the current route quote to surface this limit in Stocks. Show a path to the live storage offer and whichever Studio task still blocks it. After inviting the first survivors, show the duration of their trip in Stocks and Orders. Opening a shortcut should focus the destination and preserve savings, location and prior order. Use the existing worker price and guard even if the upgrade lacks Chorus. Do not change the route budget, travel time or economy. Check both locales on a 320 px viewport, including the first invitation, unavailable actions, cap increase, a stabilized fourth ring and restore. Keep the existing flywheel route and the late march warning intact.


### Storage result

[Mechanics §§1.3 and 3.1.0](../legacy/add/mechanics/specifications.md) describe cumulative field costs and stored pools. Chapter I keeps the live 90 Bassline start. At the limit the map header now flags storage. Reserves shows the next ring, its current cost and the current cap. Open the shortcut to inspect the relevant Studio task. During a walk before the invitation the Hero needs to return first. In transit, the crew's remaining seconds replace the link in Reserves and Orders. If the crew is present the link focuses Expand storage with the actual price, extra capacity and a Chorus estimate when needed. The worker decides each purchase.

`node scripts/campaign-town-storage.cjs` walks out from Studio Echo before inviting anyone and checks that neither link returns the Hero automatically. Add `--story` to play the full opening, leave the freshly cleaned Crystal unattended and resume the stone job through the shortcut. Add `--fr` or `--webkit` to exercise the other locale or engine.

At 320 × 640, the first route needed 122.8 Bassline to hold ring 4. A 20 Bassline and 2 Chorus purchase raised the cap from 90 to 150. After a reload, the same test explicitly fitted the flywheel and switched from Watch to Gather. Ring 6 then needed 178.6 Bassline. The next 32 Bassline and 2 Chorus purchase raised the cap to 210 and the remaining rings lit. At full reach the hint disappeared. These prices and thresholds are examples from the test campaign. Other equipment, relays and crew can change the quote.


### Combined settlement checks

The integrated chapter passed all 51 focused settlement tests and all 20 regional tests. Both the Chromium and WebKit campaigns reached a sixteen-person deployment and returned that party. The Chromium campaign continued through Tuning and the second council. They also exercised construction, work assignments, petitions, evening projects, branch creation, a field contract, permanent posts, a blackout, named guides, ticket batches, signed spending, an unanswered invitation, a duet and its remembered answer.

The merged storage runs covered the unskipped first visit in English Chromium and a walk out of the Studio before inviting the crew in French WebKit. Both reached all six rings without changing the saved route or discovering any locations through the shortcut. During screenshot review the loot receipt showed a plural label after one lead. The corrected receipt now uses the same label-first format as the yield forecast. A focused browser replay through the first ruins expedition checked this change separately. The smallest emulated screen was 320 × 640. These runs did not use physical iOS hardware.

## Further pass brief · Estimating the walk to shelter

[Mechanics §1.4](../legacy/add/mechanics/specifications.md) measures the shortest travel time to any current Bubble tile and recomputes when a route changes. Add a read-only surface estimate in the Hero's existing protection section. Every regular 3 km step currently costs one game hour, or 60 simulation seconds. The path uses the 127 Studio cells and the outer expedition atlas. Compare travel time first and prefer the better shelter on an equal-time route. Report the first direction and coordinate, distance, duration and the estimated margin before the current protection runs out. No position, encounter, travel command, discovery or stored memory may change. The estimate assumes current coverage, an immediate departure and no stops.

The dedicated escape module should cache one reusable path field per worker, keyed by travel weights, blocked cells and current coverage. Verify a changed Bubble, uneven movement costs, a new blocker, equal routes with different exposure, an isolated coast, the full reachable atlas, multiple requests, saves and reloads. Confirm the prologue still hides this information and test both languages and a narrow phone screen. An automatic return is outside this pass.


### Shelter result

`campaign/escape.rs` adds a transient estimate to the Hero sheet’s existing Career offer. Each currently stabilized and walkable home cell starts the reverse search. A step charges the terrain being left. For equal walking times, the better sheltered route wins. The worker keeps one frontier and resumes it on demand, rebuilding only when a movement cost, blocker, position in the home grid or cover pattern changes. The larger surface uses the immutable terrain mask and shelter factors already used by the expedition worker. The current protection budget is read again for each answer. No named locations, inventory IDs, automation or persistent records were added.

`cargo test -p add-core --lib campaign::escape -- --nocapture` passed five checks. Independent breadth-first distances across all 38,400 grid slots agreed with every shortest path, including every first hop and 26,689 reachable cells outside the original 127. A nearby query settled fewer than 127 cells and repeating it settled no more. The tests also tried multiple possible destinations, a moving border, a wall, an isolated position, a slower walking speed, a more expensive tile, a tie with different shelter values and a changing protection budget.

`node scripts/campaign-escape-smoke.cjs` walks to (0,2) and then into the larger atlas through (2,4). The live estimate points southeast to (0,3) before the Bubble grows. At (2,5) in the tested campaign it led northwest to (2,4), with 9 km and 3 game hours to the nearest light. A save before and after each reading compared equal. Reopening the game preserved the estimate. The current margin excludes unspent reprieves and assumes the terrain and Bubble remain as they are right now. A later feature could let a player approve a return walk from the map after checking each hazard.


### First return after the crossing

On a fresh run, the six 3 km legs leave about 85% exposure. At that point a walk north would leave too little protection for the return. In both Chromium and WebKit the first arrow press selected the neighbor and showed the red confirmation in English and French. The save, position and reprieve stayed unchanged. After the Hero rested, the warning disappeared and the same key started a normal walk.

The shared browser checks now advance the Studio clock in five-second increments, waiting for each worker save and checking that exposure has fallen. Each scenario reserves only the protection its planned walks require. The diary and map position must stay fixed during recovery. The mouse route and the shelter reading resume after one increment. The keyboard route reserves two exposed hours and resumed after 45 seconds. Walking time is measured separately.

The existing Chromium checks for mouse, input, pace, roam, arrival, discovery, landscape, zoom, interface, design and escape all passed on the same integrated build. In separate timing runs Chromium took 1,014–1,038 ms for a 3 km leg and WebKit took 1,018–1,094 ms. A 6 km leg took 2,013 and 2,020 ms respectively. The two 500 m steps took 684 and 182 ms in Chromium and 197 and 275 ms in WebKit. The slower first local step in Chromium still merits profiling on a phone.

WebKit also passed the five checks that use Studio rest, including mouse-only movement through both openings, the first warning, directional arrival light and the shelter reading after reloading. From (0,2) the estimate showed less than 1% spare protection after an immediate return. From (2,5) after recovery and Bubble growth the estimate showed 15%. Both readings survived a reload. The light test samples canvas pixels to verify the direction and order of arrival. These measurements do not establish frame rates on physical mobile devices.

## The first shortage and the next council

Once the fire is built and more than two people have joined, a bunk deficit brings the latest arrival to the fire. The drum has claimed the last bed. The settlement keeps the witness’s name and the original shortfall even if you open another floor. Three choices trade food or Vibes for a different mix of song and salvage over the next three shifts. The office offers the current terms again after loading. Accepting once pays once. Watch leaves the agreement pending. A musician at the fire can change what people hear. The original source is the [third draft hook](../lore/worldbuilding/hero-story-hooks-after-prologue.md). The drum, dialogue, costs and three agreements are local inventions.

The crew and families now have eight on-demand sheets with 114 small painted portraits. Each of the 30 crew identities and eight family identities has three versions. The face follows the identity through the register, contracts and later letters. A drawing remains available while the image loads. The portraits are interpretations for this chapter.

The current Chromium replay keeps the historical command `--full-party --another-council`. The last step now confirms recovery with the same council and workers. A 320 px French layout, a three-shift agreement, a sixteen-person deployment and a return all precede Tuning. The previous version passed in both Chromium and WebKit with the older succession rules. See [the new replay](../scripts/campaign-town-council.cjs) and [the verification record](../tasks/add/living-world.md). Long-term staffing incentives, economic balance across several generations and performance on physical phones are open questions.

## A method can cross the yard

The [rehearsal notebook](campaign-town.md) is available in Study. Working at the Crystal and living in the yard are distinct assignments. Both registers use the same practice record. A musician can demonstrate a technique to a resident. That resident can pass it to a second musician. Each lesson spends one note and identifies the immediate teacher and generation. Only a personal trial fills the observation log. A copied method cannot produce a second discovery award by itself.

For a migration test, change who has a safe place in the cellar, then watch the next food quote after Tuning. A new method carried to Bresme helps the next household invitation. An unchecked rumour can do the opposite. Compare a repeat trip with the same evidence. The standing change must reflect a new exchange.
