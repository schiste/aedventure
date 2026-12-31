# The Marchand galleries

## Player outcome
Recognise the Bresme described by the survivors. Choose between the usual floor, a detour for an heirloom and a pressing need, then live with that choice on the next descent. At the gate there is still a safe way to bring home a haul. The galleries are optional and share the existing world map and Hero.

## Authority
The [capability map](add-capability-map.md) directs all moves, protection, equipment, recovery and return rewards to Rust add-core. The Chapter worker exposes them via add-protocol. The ADD app draws chamber layouts and portraits, spells out costs in both languages and sends typed commands. The source for room shapes, names, stories and gear IDs is add-content. No service is contacted during play.

## Affected content IDs and references
The three existing expeditions at `tile.survivor_cave` keep their original commands and relics. The additional route IDs are `cellar`, `garden`, `piaf`, `refuge` and `echo`. Each has a rare object, respectively `item.depths_cork`, `item.depths_spore`, `item.depths_needle`, `item.depths_chalk` and `item.depths_muffler`.

The [Bresme caves](../legacy/add/lore/locations/touraine/les_grottes_de_la_bresme.md) describe the Wine Cathedral, Mushroom Garden, Salle Piaf, Deep Refuge, forbidden Echo Room, Marchands’ maps, record collection, the vinyl guardian and needle bounty. [Ratroaches](../legacy/add/lore/creatures/species/ratroaches.md) are an existing species. The individual finds, scavenged gear, nearby hazards, patrols, interior geometry, reward values and specific voices here are new interpretations. No real address is a claim of a walkable tunnel. [Playable scale](hex-world.md) takes precedence over the old lore distances. The 9×7 interior sits within Bresme’s world location. The normal protected approach and existing step costs still apply.

## Acceptance scenarios
1. The pre-change crossing costs six hours for six adjacent 3 km steps. The first three protected steps and a margin for return still gate the cave. A lit endpoint separated by an unprotected step must fail.
2. Entering a locked chamber, equipping an unearned relic, acquiring a find from a distance, and a duplicate claim after reload must leave resources and position unchanged.
3. Auto and manual movement can reach a find. A decision waits for explicit input and survives offline catch-up. Withdrawal discards the find. A successful return applies exactly one outcome. Prove a new effect on the next run and after tuning.
4. Both authored maps and procedural continuations have a reachable fork, exit and alternate path to the find. Combat allows retreat and the gate never commits a deeper floor automatically. Check narrow French and English UIs.

## Focused verification
Run `cargo test -p add-core --lib depths` then the chapter depths smoke from a built app. Look for an inaccessible detour, an illegal second reward, movement through a guardian or an activation on reload.

## Likely follow-up
Measure first-time comprehension and voluntary risk choices on physical phones. Keep the runner inside Chapter I and keep the original lore as a design reference.

## The outer survey

The source locations are the [Doué mutation nest](../legacy/add/lore/creatures/nests/doue_la_fontaine.md), [Beauval mutation nest](../legacy/add/lore/creatures/nests/beauval.md) and [Le Carrefour](../legacy/add/lore/factions/paris_underground/factions/le_carrefour.md). These passages are new interpretations. The patrol drums, burrowing meerkats, lemur clicks, Shadow Leopards, intelligent gorillas, escaped parrots, Pandas Rouges, tower, treaty and missing drum are in those sources. The case, witnesses, props and outcome of the hearing are original. The hearing obeys the treaty's ban on weapons. The demands on composure and testimony use the existing alternating turn rules.

| Cell | Required discovery | Optional detour | If spent | If equipped on a later descent |
| --- | --- | --- | --- | --- |
| 26526 Doué | `item.fossil` | `item.depths_shell` | Avoid this floor's leopard | +1 parry damage per rank |
| 25847 Beauval | `item.keeper_key` | `item.depths_whistle` | Cancel each remaining foe's first retaliation | Recover 3 HP per rank after a win |
| 9312 Quai A | `item.platform_a` | `item.depths_ticket` | Gain 3 field notes upon return | +1 memory per rank at each gate |

The end of the trail, its solved record and its matching key must all agree. A pending surface job, unresolved encounter or detour prevents entry. Leave the existing party, route and exposure in place upon withdrawal, failure or banking. Declining risk keeps the key and closes that interior to play until accepted. The first floor risks only unbanked finds. Continuing down can add a permanent scar. Auto rolls forward to the fork and gate. Seek prioritises a golden detour and stops until the player decides. A missed opportunity can resurface on the generated floor below. Once used or packed, it cannot reappear in that descent.

## Verification notes from the first two passes

- Baseline chapter `5fcfd033` survived a manual step, a paid sounding, guard, auto, offline combat resume, banking, equipping all three old relics and withdrawal. Phone captures showed that the cave introduction was hidden. Showing it initially pushed the new controls below the first screen. The current controls share a row, with the key below the actions, and the opening story is readable.
- The 29 isolated `depths::` tests passed across all ten authored layouts and the procedural drift, including 1,000 seeded layouts. The initial sweep found an unreachable loop by the sealed Echo Room. A new opening toward the rim fixed it without unsealing the room.
- With basic equipment, seeking then banking a find left 23, 29, 19, 16 and 18 HP in the five new Bresme galleries in sequence. The three outer journeys finished on 22, 16 and 3 HP with no loadout in the test fixture. This is deterministic coverage, not player research. It points to the case at the Tribunal as the first place to review with new players.
- Run `node scripts/campaign-depths-smoke.cjs` on a built Chapter app. Add `--webkit` for WebKit. The isolated browser replay through all eight Bresme routes passed on Chromium and WebKit, including 320×568, 350×812, 390×844, landscape and desktop. It covers bilingual labels, auto/manual control, paid scouting, reloading with a find pending, the actual voucher payment and the chalk lock.
- Run `node scripts/campaign-depths-outposts.cjs` after rebuilding the WASM bindings. The fixture starts at each destination with a real, connected trail constructed from the compiled dry cells. It performs investigation, exploration, enigma, save, offline, banking and withdrawal through the live WASM command interface. A separate component harness rendered the resulting saves and exercised all three site screens with both browser engines. These checks cover the dungeon and its interfaces. The full map approach from the Studio, including exposure at each outdoor step, belongs in the shared expedition test.
- Shared design validation, the isolated TypeScript project, and the isolated production build passed. The first onsite tests target emulator viewports. Touch feel, accessibility and replay balance still need checks on physical phones.

## Third pass — legacy mechanics and the field guide

### Player outcome

The entrance to every first floor now has a trace. Auto and Seek both walk past it unless a player deliberately opens it. Inspect the trace before making a decision. A player can safely copy one page, commit to an encounter or go back to the board. The field guide is part of the existing cave entrance. Taking a risky option speeds up learning and improves the haul. The knowledge starts paying off after a successful return and survives tuning.

### Coverage audit

| Question | Existing authority | Decision for this pass |
| --- | --- | --- |
| Who owns the hit? | The [v0 mechanics](../legacy/add/mechanics/specifications.md) lines 340–501 describe opposed Tempo, d100, Theory, three major wounds of six, durability, consumables, charges, critical hits and exposure. [CombatSystemConfig](../legacy/add/documentation/object-templates.json) records the historical proposals and tutorial values. | Rust resolves the optional field trials. Ordinary crawl attacks keep their fixed, previewable damage. A heavy attack uses a charge, then cools down for three actions. Light wounds cost 1. A major wound uses the target's track width. Armour absorbs a complete noncritical hit if any durability remains. A critical hit ignores armour, adds 1 wound and applies one dose of load. |
| Which old content actually runs? | The [legacy content folder](../legacy/add/content/README.md) contains a notification and no runnable creature catalogue. [Classic Studio](../packages/add-content/src/dungeons/studio.ts) uses locks, supplies, room states and local spawns. Its [encounter table](../packages/add-content/src/content/encounter-tables.ts) weights ordinary and giant rats 3 to 1. [Two classic templates](../packages/add-content/src/content/creatures.ts) feed Rust's `progress_combat` in [simulation.rs](../crates/add-core/src/simulation.rs). [Loot tables](../packages/add-content/src/content/loot-tables.ts) cover scrap, rations and field kits. | The interiors stay under the current Chapter worker. There is one save owner and no second active classic combat. Old Studio, containers and the unique [Dweller Bane](../legacy/add/lore/creatures/unique/dweller_bane.md) remain Studio concerns. No clone is placed under Bresme. |
| What interrupts a journey? | [Travel encounters](../legacy/add/documentation/travel-encounters-v0.md) describe weighted, filtered, repeatable entry rolls and queued offline choices. [Object templates](../legacy/add/documentation/object-templates.json) include encounter IDs, examples of safe and hot tables and placeholder references. | [The new table](../packages/add-content/src/content/depths-field.json) assigns one optional clue to the actual starting stone, per route and descent seed. The odds favour unexplored subjects. Coming back to a track uses the same lit route as manual movement. It stops on an intervening event. A refresh never redraws a clue. This pass does not add forced mid-edge events to the world map. |
| Who speaks? | [The Vinyl Guardian](../legacy/add/lore/factions/the_unplugged/vinyl_guardian.md) is elected, controls seven needles and can call on the Bouche family when sound fails. [Le Carrefour](../legacy/add/lore/factions/paris_underground/factions/le_carrefour.md) requires four drummers on the central platform and describes Marie-Claire Fontaine's 847 CDs. | A rota, an emergency relief shift, a catalogue entry and a Tribunal substitute are new playable situations. Two rescue or wildlife choices follow from escaped parrots and patient vultures. A witness can ask for a tonic. An associated banked heirloom waives that cost. Paris offers only nonviolent cases. |
| Why learn a creature? | [Ratroaches](../legacy/add/lore/creatures/species/ratroaches.md) have chitin and prefer to scatter. [Lapins Rouges](../legacy/add/lore/creatures/species/lapins_rouges.md) defend their warrens in waves. [Doué](../legacy/add/lore/creatures/nests/doue_la_fontaine.md) contributes the clicking lemur troop and Shadow Leopard. [Beauval](../legacy/add/lore/creatures/nests/beauval.md) contributes the altered giant pandas and fish that escaped into the Cher. | Six authored encounters use different protection, accuracy, load and response patterns. At half wounds, each opponent changes its cadence. The card gives field advice before commitment. The first four signs of play are the clue, the advice, a safe action and a risk with stated consequences. |
| Does progress survive the run? | The [legacy material and encounter examples](../legacy/add/documentation/object-templates.json) preserve some discoveries through tuning. The earlier crawl already preserves banked equipment. | Each of twelve subjects has three ranks. Only banking writes the guide. The first banked report on a subject also gives one expedition note. Spending two expedition notes can raise a known entry one rank at a time. Unknown and completed entries cannot charge notes. Renewals preserve the guide. |

### Specific adaptations and limits

The player's later turn-based direction controls timing. The field trial translates cooldowns into turns and consumes supplies instantly. The opposed roll gives the Hero the original 1.15 advantage in either role. Tempo adds accuracy and defence, Theory improves critical chance, and Sustain increases protective lining. Creature stats, cadence changes, charges, the retreat rule, payoffs, one-use sidestep and witness favours are new proposals. Filter pressure is local to the optional trial so a single detour cannot silently change the outdoor party’s exposure. Reaching 18 wounds or 100% filter load loses this delve and its unbanked findings. Leaving the encounter before the next blow saves the pack and closes this trace. Going offline never decides a case.

The persistent entry benefits are improved field armour, accuracy, evasion, heavy charges, critical chance, bandages, glue, spring recovery, sounding cost, guard and trap absorption, gate memories and starting focus. The complete bilingual text and values live in [the field cards](../packages/add-content/src/content/depths-field.ts). Automatic combat uses the same actions, charges and rolls. Its simple policy repairs broken lining, bandages severe injuries, evades an exposed heavy blow and spends charges on targets without armour.

### Checks and remaining work

`cargo test -p add-core --lib depths::` passed 36 cases against the 16-bit field attributes. The seven new checks include weighted deck coverage, neutral-ground rules, guaranteed outcomes at the limits of d100, direct and absorbed load, one-dose critical hits, supply exhaustion, cooldowns, resume, trust costs, bank-only progression, the shared cap for field reports and Tribunal vouchers, and paid annotation. `node scripts/campaign-depths-field.cjs` uses the real WASM chapter API and the same distant approach fixture as the outer survey. The test closes a live trial, checks the manual and automatic restrictions, pays notes on a banked entry and verifies that a lost report never reaches the archive.

For each creature, the following is the count of wins from 1,000 deterministic automatic contests with an empty guide. Training raises all three field attributes to five. These trials test the optional contest in isolation.

| Subject | Starting skills | Trained |
| --- | ---: | ---: |
| Ratroach | 1,000 | 1,000 |
| Lapin Rouge | 974 | 1,000 |
| Lemur troop | 1,000 | 1,000 |
| Shadow Leopard | 726 | 994 |
| Panda Rouge | 550 | 980 |
| Cher shoal | 979 | 1,000 |

The difficulty spread gives experienced players a reason to return. Review the early panda warning with new players and test whether the trained encounters stay interesting after rank three. The broad v0 proposals for global equipment breakage, real-time combat, roaming NPC schedules and a complete world encounter queue remain outside this interior pass. Those systems require decisions about the global campaign and can affect survival beyond a voluntary detour.

## Wilderness brief

A first-person walk should occasionally suggest a way down. Only a paid-for survey in time reveals a real choice. Inspect a spar of wood, a brake arm, or a rabbit run. Consider how close the neighbors are and how much noise the hero can afford. Turn away for free. Keep all 37 protected places in the compiled local survey and the 127 cells of the Studio disk free of this system. Keep road and local travel unchanged.

Use the actual [survey compiler](../scripts/expedition-compile.py), [land, road and water masks](../packages/add-content/src/content/expedition-grid.bin) and region neighbors as evidence of surface conditions. Every underground plan and vignette here is an imagined post-Silence adaptation, never a claim about a real building's existence or access. Anchor life below in [Lapins Rouges](../legacy/add/lore/creatures/species/lapins_rouges.md), [Ratroaches](../legacy/add/lore/creatures/species/ratroaches.md), the [nests](../legacy/add/lore/creatures/nests) and a drum civilization's reliance on the body and the ground for signals.

Keep entry, silence versus distraction, special finds, retreat and every escalation voluntary. Reuse the current floor graph, combat, movement, automation, bank, observation and risk decisions. Test the entire real grid for distribution, neighbors, named exclusions and first-floor connectivity. Walk one interior of each kind with a hero. Exercise the alarm, lost finds, replay, conditional rewards, retuning, deterministic seeds, save reloading, and small screens in both languages.

### Data and discovery

The [wilderness selector](../crates/add-core/src/simulation/campaign/depths/wild.rs) reads the same four-byte surface sample as travel. The actual atlas has 38,400 cells including 26,929 land cells. The selector excludes the Studio disk, every authored waypoint and cell 25846. A cell competes with the six cells on its edges. A high score wins only if none of its neighbors score higher, with ties broken by the atlas address. The weights favor rare terrain. First results on the compiled atlas are below. No wilderness entrance borders another.

| Surface evidence | Family | Count | Optional find | Search the surface and bring this object or train this skill |
| --- | --- | ---: | --- | --- |
| Open land, no road or river | Long furrow | 376 | Soles of felt | Seed library or Tempo 1 |
| Forest | Charcoal kiln | 265 | Charcoal wrap | Pigeon’s ring or Sustain 2 |
| Settlement | Caretaker’s shaft | 163 | Brass cuff | Conductor’s punch or Theory 2 |
| Hill | Stone ladder | 273 | Quarry apron | Plumb line or Sustain 2 |
| Wetland | Reed organ | 32 | Reed valve | Paired bowls or Sustain 1 |
| Coast | Salt stair | 100 | Prism lamp | Harbour almanac or Sustain 3 |
| Vineyard | Dry press | 48 | Corked gourd | Six-turn wire cage or Theory 1 |
| Open ground with a waterway | Lost landing | 251 | Bell lanyard | Ferryman’s token or Tempo 2 |
| Open ground with both road and waterway | Hollow arch | 202 | Steel shim | Folding rule or Theory 3 |
| Open ground with a road | Wheel pit | 252 | Mileage wheel | Lap watch or Tempo 1 |

A crewed hero at a valid exterior address sees [a short sign](../apps/add-rpg/src/browser/campaign/depths-wilderness.tsx). Only after investigating can the hero follow it. Waiting, walking around, active travel orders and busy encounters cannot initiate a descent. An ordinary descent remains available without the optional tool. The [entrance](../apps/add-rpg/src/browser/campaign/depths-wildbook.tsx) spells out the missing condition. A [woodcut](../apps/add-rpg/src/browser/campaign/depths-wild-art.tsx) and [bilingual scenes](../packages/add-content/src/content/depths-wilderness.ts) accompany each family. Most creature tracks are ratroaches or rabbits. Vultures follow prey into open terrain. Escaped fish are restricted to freshwater near the nesting story.

### Replays and stakes

- The cave graph uses the existing drift algorithm. A small wilderness record identifies the actual cell. The first seed packs all 16 address bits and a 16-bit variation from the surface sample and previous successful returns at that address. The generator is the existing xorshift stream. Neither opening the door nor taking a different approach redraws a plan. The next floor advances the stream. Banking generates a new layout on the next visit. The settlement and map RNG stream remains untouched. A save stores the active graph, the tools and only the return counts of successfully banked sites.
- A quiet approach lets the hero slip past two sentries while below alarm. Each evaded patrol gives one memory. Breaking a chest starts with two noise, extra unbanked memories and a stronger guardian on every floor. The hazard of the site sets that guardian’s bonus. At two noise ordinary blows gain one damage, at four they gain two and sentries cannot be skipped. Traps, disturbed sentries, map pulses and crescendos make noise. Lie low between fights to cut up to three noise. A surface search, equipped felt earplugs and the charcoal wrap each supply one hiding opportunity. The revealed enemy intent already applies all modifiers.
- The player can consume a special find to quiet the room, slip past a sentry and heal up to 12 HP, or bring it out to benefit on all future wilderness descents. These passive tools live in the cave log and survive retuning. A spare gives two extra unbanked memories. No wilderness route grants a Bresme heirloom. All first-floor losses cost unbanked finds only. The gate previews each family’s deeper rule and scar risk. The same player, map coordinate, trail, surface discoveries and exposure remain after returning.
- [The walking replay](../scripts/campaign-depths-wilderness.cjs) starts at the grotto, recruits the crew, walks 190 full hours through actual available links, earns and banks every tool, checks an active save and an interrupted auto search, and ends without a forced return. The [atlas test](../crates/add-core/src/simulation/campaign/depths/wild_play.rs) checks every generated first plan and all 1,962 first seeds. A second sweep compares the quiet and noisy approaches over those plans with no gear. The first tuning allowed 1,961 untrained raid wins and paid 2.75 times as many memories as quiet scouting. Rewarding evasion and making a forced chest audible to the warden reduced that imbalance.

| First seeded visit with auto | First floor wins | Second floor wins | First-floor memories if banked |
| --- | ---: | ---: | ---: |
| Quiet, no gear | 1,962 | 1,722 | 11,743 |
| Force the chest, no gear | 1,802 | 508 | 16,069 |

With all ten passive tools, auto won all 1,962 first-floor raids. Those are deterministic test outcomes for the current seed and route policy. Optional fights, special finds, future visits, hero builds and manual play change them. The 320×568, 390×844, 812×375 and desktop component checks in Chromium and WebKit exercised the signposted entrance, hiding, both approaches, withdrawing, claiming a tool and reading the log. The 320-pixel layout was adjusted after testing to keep the warning and both approaches together. These are isolated browser checks, with the full map flow covered separately by the worker replay.

## The people at Bresme

### Audit and scope

The original [web implementation](../legacy/add/apps/web/src/App.tsx) around lines 1126 and 1203 shows the crew invitation and remaining distance to a Bubble gate. [The old design](../legacy/add/mechanics/specifications.md) lines 215–223 and 1034–1080 binds a dungeon to an accessible home tile and calls the caves a safe place. The Chapter's ordinary [Bresme story](../packages/add-content/src/content/campaign.ts) adds the lit cistern and a riskier three-room route. Both lead to an archive decision. In testing, the separate deeper expedition selector became entirely disabled after following the signal or reaching the cave on foot. It still required a worker at Studio Echo.

The [active geography](../lore/locations/touraine/les_grottes_de_la_bresme.md) and its [legacy source](../legacy/add/lore/locations/touraine/les_grottes_de_la_bresme.md) match aside from a cross-reference. Both [sets](../lore/characters/post_silence_traits/) of [trait descriptions](../legacy/add/lore/characters/post_silence_traits/) agree on dialect, training, beliefs, social standing and exposure. Cave speech treats loudness as brightness. A field guard, mushroom farmer, relief operator and bell keeper can read different things from the same wall. The two species files match as well. [Ratroaches](../lore/creatures/species/ratroaches.md) are timid scavengers that defend a cornered family. [Lapins Rouges](../lore/creatures/species/lapins_rouges.md) defend vegetables and warn each other by vibration. They live at the surface. The [Vinyl Guardian](../lore/factions/the_unplugged/vinyl_guardian.md) coordinates shifts, needle care and the Bouche family's emergency backup. We leave that office unnamed.

The proposal is to let local people ask for a field report, one quiet or active option at each peaceful story stop. Add original replies that change later trips. A player already at Bresme must rejoin the right stop after banking, withdrawal, loss or reload. Preserve any manual position, chapter room, cargo, Bubble gate and protection. Keep active fighting exclusive. At 320 pixels make one local request and the way back to the story immediately usable.

### Two ways into the caves

1. **Follow the signal** from the Studio for the inhabited caves. In the split passage, crossing with the handrail takes the safe path to the cistern and archive. Descending into the lower tunnels instead provides the longer expedition, the rat fight and the relief shift. The old cargo and decision remain intact. The Chapter travel turn consumes one hour for each of the six 3 km road steps from Studio Echo (0,3) to Bresme (6,0). A manual walker who already reached (6,0) pays that outward cost once. The existing six-hour return starts when the story sends the hero home.
2. **Explore the depths** is also available on the Bresme pin from the Studio, once the path is sufficiently protected and the crew is home. This original shortcut runs the playable 9 × 7 dungeon and returns to the Studio. The trip charges six hours each way automatically, with no resident request. For an in-person visit choose **Ask about the side passage** while at the cave. This opens a local speaker and an optional report. **Cave maps** still exposes the full choice of ordinary plans and equipment there. A manual arrival offers the watch at the entrance. The other three people require the corresponding story scene.

Both approaches retain the [travel check](../crates/add-core/src/simulation/campaign/road.rs), including the return exposure margin and crew gate. The direct entry keeps its original shortcut. The physical entry requires an idle hero at the correct coordinate and rejects another fight, a timed walk, an active world operation, a pending crew arrival, a rescue or a fatal exposure. The existing classic combat suppresses the passage. During a local descent the story and crew assignment pause. The [return code](../crates/add-core/src/simulation/campaign/depths/duties.rs) preserves the exact field index or story room, branch and cargo. Saving and loading mid-descent no longer drops the foot position.

### Local reports

All four named people, portraits, errands and bonuses are original additions. Each starts a drift run with one fixed observation at the entrance. Watch safely to bring back one page or choose the riskier favour for two pages and a different answer. Banking either at the gate secures the same lasting service. A retreat, defeat or skipped report leaves the request open. On the first floor only the new pack is at stake. Only the opt-in deeper floors can add an Echo Scar. People of Bresme in the cave maps preserves the actual answers. The services stack across future Bresme descents and survive a retuning. They do not modify the ordinary story, wilderness routes or distant landmarks.

| Place | Original resident | Report | Future Bresme benefit |
| --- | --- | --- | --- |
| Split passage and exterior | Perrine, gate guard | Track the Lapin Rouge warren on the surface | +1 light radius from the first stone |
| Cistern | Gabin, mushroom grower | Find evidence of the ratroaches near the growing beds | +1 guard and trap absorption |
| Gallery | Luce, relief Disciple | Learn the emergency Bouche signals | +1 tonic on entry |
| Archive | Aubin, bell keeper | Check the Vinyl Guardian's roster | +1 memory per gate |

The requests reuse [field encounters](../crates/add-core/src/simulation/campaign/depths/traces.rs). The local jobs are short reports. The crew members are story speakers with permanent aid, without autonomous travel schedules, recruitment or a full population simulation. The [English and French dialogue](../packages/add-content/src/content/depths-duties.ts) is hand-authored. The surface rabbit field is a side scene at the entrance, without new overworld coordinates.

The [worker replay](../scripts/campaign-depths-duties.cjs) begins at the grotto. It tests a real walk, export and reload, a withdrawal and successful bank at the same physical cell, direct signal travel from that spot, both classic routes, both archive decisions and all four services. The manual arrival cost 360 simulation seconds. An explicit 120-second auto test tick brought the clock difference to 480 seconds. The next story turn at the same cave cost zero additional travel. Returning home brought it to 840 seconds. The Studio shortcut independently charged 360 seconds outbound and 360 back when withdrawing immediately. Five targeted Rust tests also cover refusal when there is too little exposure margin, the classic fight lock, skipping a report and losing at depth.


The [app smoke test](../scripts/campaign-depths-smoke.cjs) now follows the signal after finishing the three original plans and all five Marchand side passages. At 320 × 568 it checks that both the report and the way back are in view, opens ordinary plans, answers Perrine by observation, reaches the gate on auto and resumes at the split passage. The next story action reaches Gabin. This passed in a Chromium build with the isolated gameplay changes. The independent Chromium and WebKit component tests used real worker saves at all four stops and an outdoor arrival at 320 × 568, plus 390 × 844, 812 × 375 and 1240 × 880 checks. Each replay opened the normal plans and the request, banked the reply and inspected the log. No physical iPhone test was performed.

## Operation Aiguille · A promise and a practice model

**Purpose.** Bring the distant [Le Havre manifest and Bayeux embroidery book](../packages/add-content/src/content/horizon-treasures.ts) to the Studio. Compare them with the [practice gauge](../packages/add-content/src/content/town-keepsakes.ts) from the Common Yard. The manifest's first crate contains sewing needles. Only a separate working stylus from Salle Piaf qualifies for the [existing bounty](../lore/factions/the_unplugged/vinyl_collection.md). The [Guardian's cabinet](../lore/factions/the_unplugged/vinyl_guardian.md) stays closed.

**Authority.** Chapter depths owns this optional comparison, the commitment, the return and any later bonus. Reuse item.manifest, item.needle_book, item.needle_gauge, the grade of item.depths_needle and the existing 999-supply ceiling. The new comparison, training copy, offer and outcomes are original proposals. No original needle, record or player object is taken.

**Acceptance.** Accept the comparison at Studio Echo only. A mistake, cancellation, retreat, loss or ordinary choice to keep the stylus must not pay the bounty. The ordinary witnessed return still pays at most seven supplies. Explain the permanent outcomes before commitment. Keep both benefits local to Salle Piaf. Save and restore during a promise and after either final decision. Verify with `cargo test -p add-core --lib depths` and the authored replay. Follow up with a handset check at the cave entrance and after returning.

### Playing and checking the return

While idle at Studio Echo, open Bresme → Explore the depths → Galleries → Operation Aiguille. Recruit the crew, clear three floors, recover both travel clues and finish the Common Yard’s drill and stylus shifts. The [illustrated comparison](../apps/add-rpg/src/browser/campaign/depths-aiguille.tsx) lists missing objects. A rejected claim costs nothing. Sorting out the sewing sample opens two [choices](../packages/add-content/src/content/depths-aiguille.ts).

- Confirm the cardboard lesson for one more point of guard and hazard protection in Salle Piaf. This closes the special promise permanently. Ordinary bounties remain.
- Promise a working spare. In Salle Piaf choose **Seek relic**, pledge the find at the gold mark and bank it. Until delivery, keeping the find, retreating or losing a fight leaves the promise open. Withdraw the promise at the Studio. Delivery locks in one more memory at each future Piaf gate and closes the lesson permanently.

The [standing mission](../lore/factions/the_unplugged/vinyl_collection.md#standing-missions) calls finding a working needle an automatic expedition success and promises a week of rations. Chapter I adapts this to its existing exit rule. The player has to return safely with the spare for up to seven supplies within the 999 cap. The [new decision](../crates/add-core/src/simulation/campaign/depths/aiguille.rs) survives retuning and never pays a second bounty.

All 52 focused depths tests passed. Three new cases cover missing evidence, mutually exclusive choices and a return with 997 supplies. The [worker replay](../scripts/campaign-depths-aiguille.cjs) used normal game actions to reach 36 sites in 1,294 steps with 295 rests, solve six investigations and complete both yard projects. It checked the lesson, cancellation, retreat, packing, receipt and persistence through retuning.

In an isolated app build the [touch replay](../scripts/campaign-depths-aiguille-smoke.cjs) loaded a save earned in that simulation. Chromium and WebKit both passed the English lesson at 390 × 844 and the French promise, cancellation, reload and delivery at 320 × 568. The first 320-pixel pass exposed an overlap between the quick slots and map controls. The cave entrance now leaves more space at the top. The replay checks their separation. Component checks also covered 812 × 375 and 1240 × 880. Physical iPhone performance remains untested.
