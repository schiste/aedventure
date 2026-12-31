# Aedventure game mechanics

**Chapter I · The First Resonance** · Implemented rules at [db910fd](https://github.com/schiste/aedventure/commit/db910fdc4661a6951c0dd1607a4c95f5791a2f91). Contains spoilers.

The immediate problem is getting home alive. Restoring Studio Echo makes time work in your favour. The Studio can produce while you explore, but a long trip can outlast a report, use up protection or leave the crew short of supplies. After the council, your settlement also has neighbours with plans of their own.

Use this guide for the Chapter I entry point (`/app/?chapter=1`). The original [ADD specifications](../legacy/add/mechanics/specifications.md) describe an earlier design. When a figure changes, follow the linked Rust rule and its authored inputs. The browser displays the simulation’s decisions.

1. [From the grotto to a working Studio](#from-the-grotto-to-a-working-studio)
2. [Studio economy and crew](#studio-economy-and-crew)
3. [Bresme, the Archive and the council](#bresme-the-archive-and-the-council)
4. [Time and orders while away](#time-and-orders-while-away)
5. [Seasons, reports and harvests](#seasons-reports-and-harvests)
6. [Walking, scouting and bringing finds home](#walking-scouting-and-bringing-finds-home)
7. [Field progression and investigations](#field-progression-and-investigations)
8. [Equipment and combat](#equipment-and-combat)
9. [Delegating an expedition](#delegating-an-expedition)
10. [Village production and succession](#village-production-and-succession)
11. [Recordings and testimony](#recordings-and-testimony)
12. [Regional diplomacy](#regional-diplomacy)
13. [Depths and retuning](#depths-and-retuning)
14. [Saves and lasting consequences](#saves-and-lasting-consequences)
15. [Checking a rule](#checking-a-rule)

## From the grotto to a working Studio

1. Walk the six one-hour legs from Bresme to Studio Echo. Investigate, explore and clear the moss in that order. Until the Crystal is clear, the Studio has no active Bubble. Once available, the drum adds up to 4 Bassline every 12 seconds, limited by storage.
2. Gather stone, restore the Studio, assign the Hero to Chorus and accumulate at least 1 Chorus. Build and tend the Fire Pit for Vibes. Switch back to Bassline to extend protection along the road.
3. Invite the **first pair together** while the road is ready, the Hero is idle and two bunks are free. The full opening costs 12 Bassline and 56 Vibes (24 + 32). Arrival takes six seconds. The abbreviated opening skips the Vibes charge.
4. With crew, buy the Flywheel for 14 Bassline and 4 Chorus to enable automation and raise output one level. Storage costs `20 + 12 × current level` Bassline and 2 Chorus up to level 4. Field polish costs 24 Bassline and 5 Chorus up to level 10.

The [opening jobs](../crates/add-core/src/simulation/chapter/opening.rs) and [road test](../crates/add-core/src/simulation/chapter/road.rs) control access. A disconnected road can block recruitment even when the ring indicator looks sufficient. The [Hero’s career](../crates/add-core/src/simulation/chapter/career.rs) allows a ten-second correction after the first focus choice. Switching starts a 180-second wait. The [workshop](../crates/add-core/src/simulation/chapter/workshop.rs) quotes construction and upgrades from current facilities and resources.

## Studio economy and crew

Studio crew occupy bunks alongside the Hero. Village households have their own beds and jobs. Building a village Loft lets you invite a household. It cannot solve a Studio bunk shortage.

* **Crystal Circle.** Assign staff to Bassline, Chorus or Harmonics. Each channel multiplies its per-worker rate by effective staffing, crew efficiency and its power multiplier. The assigned Hero contributes separately, subject to work efficiency and band bonuses. Removing Moss adds 0.04 passive Bassline per second even without a worker.
* **Construction.** Work per second equals `crew efficiency × (builders + assigned Hero efficiency)`. A paid job advances only as far as the available Bassline covers. For example, the Output upgrade requires `35 + 12 × level` worker-seconds at 0.45 Bassline each. Two fully efficient builders halve the elapsed time at the same total cost. Time-only jobs need labour alone.
* **Crew progression.** Named crew earn XP in their current class. The next level threshold depends on their combined levels across classes.
* **Morale.** The Fire Pit produces `0.06 + 0.075 × effective staffing` Vibes per second before festival and presence modifiers. With M missing bunks and C crew, overcrowding drains `M × (1 + 236 × (M / max(1,C))²) × 2^(overcrowdedSeconds / 180)` per second. Providing enough bunks stops the drain immediately. Negative Vibes reduce crew efficiency to `exp(Vibes / 144)`, otherwise it is 1. Chapter I limits debt to −1,000.

Sources include the [simulation](../crates/add-core/src/simulation.rs), [recruitment curve](../crates/add-core/src/game_data.rs), [crew progression](../crates/add-core/src/simulation/chapter/town/crew.rs), [balance](../packages/add-content/src/content/balance.ts) and [construction options](../packages/add-content/src/content/construction.ts).

## Bresme, the Archive and the council

After recruitment, take the road to Bresme. At the threshold, Cross visits just the Cistern for free. Descend spends 16 Bassline and 6 Chorus to shuffle the Cistern, Gallery and a giant rat fight. In either noncombat room, Listen adds 1 cargo. Salvage spends 3 Chorus for 3 cargo. Returning early forfeits cargo.

In the rat fight, Strike advances a round. Echo costs 2 Chorus and deals 5 damage before advancing the round. Victory adds 4 cargo, or 8 after Seize. Defeat sends the Hero home without the haul.

At the Archive, Share adds 2 field polish levels (cap 10). Keep adds 1 cargo. Both convert the full haul to Memory. For example, crossing, listening and keeping yields 2 Memory without spending Chorus.

At home before the vote, the Loft requires ring 2, 38 Bassline and 12 Chorus. It raises the crew to four. The vote starts the region with 4 extra supplies.

| Vote | Immediate result |
| --- | --- |
| Stay | Keep all four crew. |
| Charter | Pay 6 Chorus. Keep two crew, gain one ally and one storage level (cap 4). |
| Seize | Keep two crew and record a rebellion. The Bresme rat gains 15 HP this cycle, on top of its 3 HP per prior cycle (up to 20 prior cycles). |

See [chapter offers and outcomes](../crates/add-core/src/simulation/chapter.rs) and [regional founding](../crates/add-core/src/simulation/chapter/region.rs).

## Time and orders while away

**World time** drives forecasts and report expiry. One game hour costs 60 world seconds. Travel and rescue advance this clock directly. They give no idle production. For example, a journey priced at six game hours uses 360 seconds of a fresh 600-second report, leaving 240 before other time passes.

Watch is available with crew. Gather requires automation. Patrol also requires positive Memory.

**Production time** pays for work. For a single absence, multiply the smaller of elapsed seconds and the order’s cap by its rate. The engine caps any one production update at 28,800 seconds.

| Order | Absence counted | Rate | Credited after one hour away |
| --- | ---: | ---: | ---: |
| Watch | 180 s + 60 s per recorded spring | 25% | 45 s with no springs |
| Gather | 3,600 s | 65% | 2,340 s |
| Patrol | 28,800 s | 85% | 3,060 s |

Every 90 credited seconds under Patrol, the Studio attempts to spend 8 Bassline for 1 Memory. It must leave the configured reserve intact. With a reserve of 20, a balance of 27 misses that opportunity and 28 pays it. Production and spending alternate during catch-up, so the final balance alone cannot predict the number of patrols.

Active field work and automatic cave attacks pause during absence. Delegated expeditions can advance under Gather or Patrol. An ordered walk has a separate allowance. It requires Patrol and explicit permission to continue away, with at most one step per whole second of absence, up to six planned steps. The engine checks each leg again.

Sources · [Clock](../crates/add-core/src/simulation/chapter/engine/clock.rs) · [Settlement order](../crates/add-core/src/simulation/chapter.rs) · [Task permissions](../crates/add-core/src/simulation/chapter/engine/tasks.rs) · [Itineraries](../crates/add-core/src/simulation/chapter/horizon/itinerary.rs)

## Seasons, reports and harvests

The calendar starts at 06:00 in spring. Each season lasts seven days. The saved seed, local region and six-hour window determine the forecast. Reloading preserves the weather. Neighbouring windows can have identical conditions. Daylight includes sunrise and ends at sunset.

| Season | Daylight | Harvest condition |
| --- | --- | --- |
| Spring | 06:00–19:00 | Standard rules |
| Summer | 05:00–21:00 | 10% shorter unless there is heat |
| Autumn | 07:00–18:00 | +1 grade on rich terrain |
| Winter | 08:00–17:00 | Frost and snow can reduce grade |

**At the start**, take 7,000 ms. Clear daylight shortens the job by 10%. Apply the summer adjustment separately, then divide by field work speed. Clear summer daylight at normal speed takes 7 × 0.9 × 0.9 = **5.67 seconds**. Pausing preserves the remaining work.

**At completion**, check stock and evaluate the cell again. Start at grade 1. Add one for each applicable bonus and subtract any penalty, then clamp once to 1–3.

- A specialist, a locally active [Rooster Clock](../crates/add-core/src/simulation/chapter/horizon/archive.rs), rich terrain (terrain IDs 2, 5 or 6) and a valid guide report each add one.
- Rich terrain can also earn the autumn bonus above and another point for daytime rain.
- Downpour, storm, frost or snow subtract one if the party lacks a specialist.

A successful harvest spends one local stock and adds the final grade to **both** packs and town supplies. A grade 3 harvest gives three of each. Stock capacity is four on terrain 2 or 3, three on 6 or 7, and two elsewhere. Base replenishment is one unit per 360 seconds since the last harvest, up to capacity. Equipment and regional benefits can shorten that interval.

A guide report applies only to its cell. Its 600-second deadline survives relaying and saving. A personal survey gives permanent map knowledge but no report bonus. If the report expires exactly as work finishes, the bonus is gone. For example, a non-specialist harvesting an ordinary cell in clear spring weather with no regional bonus gets grade 2 with a valid report and grade 1 after expiry. An interruption can therefore change the quoted yield.

Sources · [Balance and weather weights](../packages/add-content/src/content/simulation.json) · [Calendar](../crates/add-core/src/simulation/chapter/engine/climate.rs) · [Evidence](../crates/add-core/src/simulation/chapter/engine/knowledge.rs) · [Harvest and stock](../crates/add-core/src/simulation/chapter/horizon.rs) · [Grade calculation](../crates/add-core/src/simulation/chapter/engine.rs)

## Walking, scouting and bringing finds home

The Bresme crossing takes six one-hour legs. A route preview does not move the Hero. On the Studio map, routes minimize steps, then favor stabilized ground, then roads. A road breaks ties without discounting time. On the outer map each adjacent crossing also costs one game hour. Its 240 × 160 grid contains 38,400 addresses, including impassable terrain.

- **Exposure.** The [Hero’s protection](../crates/add-core/src/exposure.rs) starts at six game hours outside. The first exhaustion spends the one-time immunity and reveals the full 24-hour base. A second exhaustion is fatal. Multiply either duration by `1 + 0.05 × Sustain`. Ordinary humans have four hours of base protection.
- **Walking** charges exposure for the ground the Hero leaves. Outside cover, the load increment is `leg duration × (1 − shelter) / outside endurance` in matching units. Covered travel provides recovery. If no safe adjacent step remains outside, rescue costs two game hours per entry in the recorded trail.
- **Studio scouting walks** prefer a fully covered route. For a route of N edges, budget 2N hours. Exposed walks pause offline. Recall turns the Hero back, and loss of cover or an unsafe return budget can force a slower return. Reaching the destination loads `ceil(destination ring / 2) + 2 if exposed` Memory, payable only on delivery. A paid destination cannot be collected again.
- **Local discovery** uses dry sections within the parent hex. A repaired mill needs wire and stabilized ground. Operating mills pool their production time, yielding one supply per 90 mill-seconds up to a stock of 999. Losing cover stops that mill's contribution.

Sources include [walking](../crates/add-core/src/simulation/chapter/roam.rs), [scouting](../crates/add-core/src/simulation/chapter/field.rs), [discovery](../crates/add-core/src/simulation/chapter/discovery.rs) and the [outer grid](../crates/add-core/src/simulation/chapter/horizon/grid.rs).

## Field progression and investigations

Investigate an unfamiliar cell, then explore it. The two jobs take 5 and 10 seconds respectively before speed modifiers. A searched cell can offer a puzzle, finds and harvests. Rest on surveyed ground with positive load normally costs one pack, clears load and applies wound recovery. An active local rest aid waives the pack cost.

Each training purchase raises Tempo, Sustain or Theory by one. The next price is `3 + Tempo + Sustain + Theory` notes. Tempo speeds surveys and attacks, Sustain improves endurance and rest speed, and Theory strengthens some equipment effects and critical chances.

The [six investigation files](../packages/add-content/src/content/horizon-investigations.json) each list six sites. A clue counts only when the site is solved and its item is held. Two clues unlock three possible interpretations. A correct link locks in one part, with a second for all six clues. After linking three cases, sign at the Studio. Sharing pays one Memory per part, sealing pays two notes per part. The first signature fixes the choice. Future claims pay only newly earned parts.

See [Horizon](../crates/add-core/src/simulation/chapter/horizon.rs) and [investigation settlement](../crates/add-core/src/simulation/chapter/horizon/investigations.rs).

## Equipment and combat

Bandages and glue share four spaces before scar penalties. One bandage removes one light wound unit. Glue reduces gear wear, while a full repair spends town supplies. Each non-ring slot holds one piece. Rings start with ten spaces, reduced by scars and lost fingers. Worn-out gear stops contributing.

**Cache fights** run only while online. A Warren has rating 9 and attacks every 5 seconds. A Nest has rating 7 and attacks every 4 seconds. The encounter saves its own random sequence.

- A d100 hits when `roll × (attack + defense) > 100 × defense`. Equal positive ratings give 50% odds. Ordinary attack cooldown is `max(0.35, 3 × cooldown multiplier / (1 + 0.08 × Tempo))` seconds.
- A usable necklace starts the fight with two chords. A chord adds 4 attack, targets each remaining group and takes 25% longer to recharge. Usable armor at the struck slot absorbs a normal hit as wear. Critical hits bypass it.
- Victory settles the site once, pays two notes and three supplies, and offers leg gear from a Warren or a necklace from a Nest, with glue as fallback. Withdrawal diverts the Hero. Exhaustion also adds an echo scar and costs one pack if available.

See [gear](../crates/add-core/src/simulation/chapter/equipment.rs) and [skirmishes](../crates/add-core/src/simulation/chapter/equipment/skirmish.rs).

## Delegating an expedition

A [dispatch](../crates/add-core/src/simulation/chapter/town/dispatch.rs) reserves actual crew. They leave production and cannot take a second assignment. Check the party, guide, route and available supplies before sending them. A functioning outpost needs power, supplies and a connected route.

Recalling an outward job cancels repeats and starts the return. Let `p` be the completed fraction and `D` the job duration in seconds. Return time is `60 + D × p` below 5% progress. From 5% onward, round the fraction **up** to the next quarter for time only. [Recalled materials](../crates/add-core/src/simulation/chapter/town/dispatch/returns.rs) pay on arrival, each rounded down from `expected amount × 0.66 × p`.

For example, recalling a 200-second job at 30% progress takes another 160 seconds. An expected 20 shards yields 3 on return. The rounded time fraction of 50% does not increase loot.

## Village production and succession

The first council decision opens a 4 × 3 yard with two residents staffing a Garden and a Yard, 14 food, 20 scrap and two gears. Stay starts at 70 trust, Charter at 60 and other decisions at 45. The outer columns require Bubble reach 2 until Reflectors reduce that to 1. An orthogonally adjacent partner inside the Bubble gives one bonus unit, even if several qualify.

| Building | Build cost in Bassline / Chorus / scrap | Base result at level 1 | Adjacent partner |
| --- | --- | --- | --- |
| Garden | 8 / 0 / 3 | 3 food | Loft |
| Yard | 8 / 0 / 3 | 3 scrap | Forge |
| Forge | 12 / 2 / 6 | 2 scrap → 1 gear | Yard |
| Depot | 14 / 3 / 6 | 2 food + 1 gear → 2 supplies | Forge |
| School | 12 / 4 / 4 | 1 note | Belfry |
| Loft | 10 / 2 / 4 | 2 beds, no worker required | Garden |
| Belfry | 16 / 6 / 6 | 2 Harmonics | School |

A shift takes 24 simulation seconds. The Garden and Yard run before the Forge, then the Depot can use the new gear immediately. Each recipe checks stock before paying. Food, scrap, gears and notes cap at 240 each, supplies at 999. Offline Watch skips the Forge and Depot, rests residents and advances neither meals nor the ordinary shift counter.

* **Output.** Add one per level above 1, one for a partner, one at trust 80+, one for matching worker affinity and one per 25 skill. Irrigation adds two food to Gardens. Votes can boost specific workshops. Hunger of 2 or more halves output rounded down, minimum one before storage limits. At fatigue 5 the worker rests. An automated shop without a rested worker produces half rounded up. Lofts use only level and adjacency.
* **Growth.** Improve up to level 3 by paying 12 Bassline, 3 Chorus, 4 scrap and 2 gears multiplied by the current level. Study Irrigation, Clockwork, Apprenticeship or Reflectors for 5/1, 10/3, 14/2 or 18/4 notes/gears respectively. Clockwork enables automation at 5 gears and 5 Chorus per workshop.
* **Households.** Start with three beds and expand to eight. An invitation costs six food and three Chorus. Every third ordinary shift, serve one food per resident in rotating order. A full meal adds one trust, any shortage costs three. A festival spends six food and four Chorus to clear hunger and fatigue and grant 12 trust.
* **Inheritance.** Three notes buy 15 skill, capped at 75. At 75 with Apprenticeship, spend four food and six notes to start the next generation at 25 skill without hunger or fatigue. This adds 10 trust and two memory and records the predecessor. Retuning rebuilds the village while preserving techniques, family lines and the crew archive.

See [town rules](../crates/add-core/src/simulation/chapter/town.rs) and [survival settings](../packages/add-content/src/content/simulation.json).

## Recordings and testimony

Enable the [field recorder](../crates/add-core/src/simulation/chapter/recorder.rs) at the Studio. Each of 12 distinct recordings grants 1 field note when kept at its location. If safe, lingering advances the journey by 20 units for 1 pack, 2 supplies or 1 scrap metal, depending on the episode. With at least three recordings, winding at the Studio restores `2 + floor(recordings / 3)` Chorus up to capacity, with a 60-second cooldown. Completing the tour opens a one-time premiere worth 4 supplies if shared or 3 field notes otherwise.

After the vote, the Hero can answer [18 hearings](../packages/add-content/src/content/hearings.json) at a populated Studio with no recording pending. Each case needs its own evidence. Two Voices requires two recordings. Successor needs a Bresme ruling from a previous cycle. A same-cycle follow-up waits for another shift. The first answer spends the listed supplies for 2 trust (cap 100). A first answer on the parent reduces this price by 1, to a minimum of zero. The second answer costs nothing and grants 1 town note subject to storage. [Receipts](../crates/add-core/src/simulation/chapter/hearings.rs) prevent repeating a case across cycles.

The [fair](../crates/add-core/src/simulation/chapter/fair.rs) offers up to 32 two-choice tickets in order. The offer count starts at one, increases every five accumulated shifts and also counts charts, Horizon discoveries and Depths clears. Return to the populated Studio to claim a ticket.

## Regional diplomacy

Every 60 simulation seconds, each connected relay produces its rank in supplies, four times its rank in Bassline or twice its rank in Chorus, according to its goods and subject to capacity. An Envoy or Strike reduces opposition rank by one. At zero, an envoy creates a rank 1 ally and a strike creates a rank 1 relay.

[Regional orders](../crates/add-core/src/simulation/chapter/region.rs) need automation beyond Hold. Trade exchanges goods. Expand prioritizes settling over fortifying. March requires positive Memory and only runs offline on Patrol. Every third eligible March turn costs the weakest connected relay one fortification level, or turns a rank 1 relay into a rank 2 rebel. An automated spending reserve of 0, 4, 12 or 24 supplies leaves manual purchases unrestricted.

## Depths and retuning

[Depths](../crates/add-core/src/simulation/chapter/depths.rs) use a separate run from the Archive route. Auto acts every 0.75 seconds while online and pauses offline. Withdraw before clearing to abandon the haul. Bank a cleared run to add the haul to Memory and carry one fragment toward tuning. At a cleared gate you can instead descend and risk the haul. Eligible relics gain up to three ranks. Defeat on the first floor ends the run. Defeat deeper adds one echo scar and light wounds.

Tune at home to start a new cycle. The first cycle has no cooldown. Later cycles require 180 elapsed seconds. The [tuning preview](../crates/add-core/src/simulation/chapter/tuning.rs) multiplies current gain by factors for frontier, depth, time, activity, mastering, accumulated fragments and refinement (including fair traditions), and stability. The result stays between 1× and 64×.

The [new cycle](../crates/add-core/src/simulation/chapter.rs) starts at base with no crew. It keeps Hero progress, perks, echo scars, Memory, ally count, hearing receipts, recordings, town technology, charted sites and banked relics. Rebuild the workforce and regional holdings. Starting Bassline is `min(45, 4 + Memory)`, crystal output level is `min(10, floor(Memory / 2))` and storage level is `min(4, allies)`.

## Saves and lasting consequences

Use **Reels → Move a save** to transfer Chapter I between browsers. A saved deadline, a permanent discovery and an event in Recordings have different lifetimes. Reloading preserves a job’s remaining work and a report’s original expiry.

The [history](../crates/add-core/src/simulation/chapter/engine/history.rs) keeps the latest 48 events. As they leave the list, council decisions, recordings, hearings, succession, retuning, founding, pacts, truces, captures and victories involving gear move to the archive. Routine entries can disappear while their consequences remain. A saved reward cannot be earned again by rotating the log.

## Checking a rule

Follow the [internal APIs](chapter-modules.md) for calculation order and the [simulation brief](simulation-foundations.md) for tuning. When changing a value, update the corresponding example here. Useful regression cases include [first recruitment](../crates/add-core/src/simulation/chapter/opening.rs), [report expiry and overnight orders](../crates/add-core/src/simulation/chapter/horizon/tests.rs), [recall and payment](../crates/add-core/src/simulation/chapter/town/dispatch/tests.rs) and [weather, archives and reloads](../crates/add-core/src/simulation/chapter/engine/tests.rs).
