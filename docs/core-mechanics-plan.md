# Aedventure · Core mechanics implementation plan

**Start with one musician who can change two settlements.** A drummer leaves Studio Echo during a voluntary Tuning. At Bresme they teach a rhythm and a thoroughly unconvincing explanation of why it works. A pupil improves it. The player returns to a different recruitment offer, a sound they recognise and conflicting testimony. They can test the story, invite the pupil back or let the Grotto keep its advantage.

The [playable return lesson](musician-passage.md) extends this first campaign through the shared systems. It tests whether time away produces a story worth investigating, whether an apparently simple idle bonus has real causes, and whether a single person can matter even when the map eventually holds half a million.

See the [working implementation and verification notes](world-implementation.md) for what has shipped in the working tree since this plan was written.

**Planning baseline.** The working tree based on `db910fd` includes the Chapter I living-world changes. The [mechanics audit](expedition-audit.md) classifies 41 areas, with 17 implemented at Chapter scope, 23 partial and one missing, population. The [47 work packages](core-mechanics-backlog.csv) give every area a lead, dependencies and an acceptance test, plus six packages beyond that audit. They are planned work, including regression work. No box is closed simply because its prototype exists. Read the [design decisions](living-world.md) and [first implementation brief](../tasks/add/core-mechanics-first-proof.md) alongside this plan.

## 1 · What the player will experience

| Horizon | The decision | Why come back |
|---|---|---|
| First walk | Follow the only road, consult the leaflet, listen to the Hero. | A destination changes from a promise to a real, quiet place. |
| First camp | Keep the road lit or spend reserves on equipment. | Someone can now cross, or someone is waiting for help. |
| First absence | Set a reserve, choose a task and decide who may act. | See what happened to specific people, which order stopped and why. |
| First generation | Teach an expert, mix traditions or investigate a suspicious result. | A pupil may know something their teacher never did. |
| First Tuning | Push for a milestone, invest locally or interrupt protection now. | Find out what travellers brought back and what they left behind. |
| First frontier | Take a personal risk or equip someone else to investigate. | A place, institution or route has changed since the last survey. |
| First split | Limit a governor, accept independence, take their side or contest it. | A former neighbour is now a source of ideas, competition or both. |
| Long campaign | Manage a network, direct a battle or keep adventuring. | Each play style changes opportunities for the others. |

**Direction fixed by the interview.** The foundation is idle play. Active attention grants insight, better timing and tactical control. The world lives through absences within the authority the player chose. Each major increase in risk is optional. The persistent Hero is exceptional. All other people share one set of possibilities. Human knowledge of stable world rules is useful. Characters and players can be mistaken. Factions can emerge from Studio society. A safe, small settlement remains a valid way to play.

**Proposed delivery choices.** The order of implementation, performance targets beyond repository limits, ageing model, simulated examples, multiplayer rules and numbers described as trials below are proposals. Named prices and rules described as current come from Chapter I. Unresolved lore stays unresolved until the writers approve it.

## 2 · Delivery order and release gates

A gate is a playable demonstration with a saved starting state, a denied action, a successful action, a reload and a consequence visible on the map. The CSV lists the earliest dependency for starting each package. Release gates accumulate the previous demonstrations. Production work can proceed in parallel when dependencies allow.

| Gate | Deliverable | Exit demonstration |
|---|---|---|
| G0 · Protect Chapter I | Five baseline packages and reproducible saves | Walk the road on a phone, wake the Studio and recruit without accidentally revealing, producing or moving early. |
| G1 · People and time | One person register, due events, exposure and a return report | Send a drummer away, close the game and account for every person, meal, shift and missed beat after reload. |
| G2 · A living tradition | Life stages, teaching, practices, evidence and visiting Bresme | Follow one family through retirement. A pupil spreads a useful technique and a false belief independently. |
| G3 · A consequential reset | Work, modifiers, supplies, connected coverage and named evacuation | Complete the musician campaign above. Show three distinct rational investment choices using live prices. |
| G4 · A living frontier | Regional packs, local surveys, ecology, parties and common combat | Follow a clue into an interior, retreat, change equipment, return and alter a settlement with the result. |
| G5 · Authored consequences | Story compiler, linked campaigns, collections and sound | Recover evidence in two different orders and hear or see the consequence in the same world. |
| G6 · Continuous 4X | Mandates, political forks, diplomacy, logistics and the Paris routes | Let one settlement secede, learn from its invention, then play through a shortage peacefully and under optional conflict. |
| G7 · Sustained world | Production-scale population, long saves and repeatable frontier arcs | Recover a named traveller and a disputed history after a mass emergency, months of play and a device interruption. |
| G8 · Optional RTS | Live commands, formations and delegation on multiple fronts | Take over one encounter and hand it back safely while an unattended defence continues. |
| G9 · Shared worlds | Authoritative regions, multiplayer consent, guilds and operations | Players across regions exchange knowledge, fight by consent and recover from disconnection without duplicating assets. |

**Where to start.** Run G0, then G1a and G1b together. Join them at G1c–e. Start the G2 people track and G3a–d economy track together. Reunite them at G3e. This is the first major release candidate. Keep one authored district as the test bed. Begin G4 travel and spatial work once person safety is reliable. Begin the G7a scale experiment as soon as G2b has real contacts. It can force changes before regional content multiplies. Prototype server custody after G7b in parallel with live tactics. Only enable shared combat after both pass.

**Planning capacity.** Use the backlog as a dependency graph. Core owns Rust and persistence, Systems owns balance and rules with Core, World owns geography and level design, Narrative owns authored decisions and language, UX owns the map and access, Audio owns composition, QA owns repeatable proof, Online owns service operation. One person can cover multiple responsibilities. S means one focused change or fixture, M means several linked changes, L means a milestone requiring smaller briefs. Split each L into a failing example, an authoritative change, a visible result and failure recovery before scheduling it. Limit concurrent integration to one mechanics change and one independent content or test change per available pair of reviewers. Estimate calendar time from completed G0 and G1 throughput and measured authoring time per district.

## 3 · Keep the map and opening intact

**The first fifteen minutes are a playtest window.** The time bands below are targets for a new player. A reader can stop at a diary entry, and an experienced player can move faster. Never lock a decision behind elapsed reading time.

| Window | What happens on the map | Failure that blocks release |
|---|---|---|
| 0–3 minutes | Short illustrated recap in 311 AS. Leave the Bresme Grotto. The old map is a fan’s handwritten Studio prospectus in the quick slot. Show the planned route over uncharted land. | A recap or the leaflet grants discovery, reveals the full Studio or opens an alternate travel screen. |
| 3–6 minutes | Move one edge at a time. Each stop adds a personal, sometimes absurd diary observation. A refused detour gets a red shiver on that hex, a text cue and an in-character reason. | One tap completes the trip, an arrow chord jumps twice or a refusal costs time. |
| 6–10 minutes | Arrival releases Scared of everything and reveals Studio Echo. Investigate the wire and clear the moss. Hear the first change. | Bassline, the drum or Bubble expansion works before cleaning on the ordinary route. |
| 10–15 minutes | Compare a beat, Stone, repair and saving for a protected route. Show the next person who could cross and preview leaving on Watch. | The player cannot explain why the road matters or how to leave safely. |

Walk **(6,0) → (5,0) → (4,1) → (3,1) → (2,2) → (1,2) → (0,3)**. Six 3 km edges cost six game hours. Keep one real second per world edge for the test playback. Each adjacent 500 m step costs ten game minutes. Confirm routes after inspection with mouse or touch. Consume a keyboard chord once. Use the same road geometry for the path, the Hero and the cost. Terrain can change exposure and field impedance. Preserve the chosen hour per world hex even where older material proposes variable travel times.

The Hero sees the current cell. Blur the unseen first ring. Beyond it show the background. Reveal from the arrival edge. Discovered content stays visible in faded colours with its last observation date. Current intelligence requires fresh observation. Studio sight starts at one ring on arrival. Tools and towers can extend it. Keep sight, memory, Bubble, underground cover and audible sound as separate facts. Test all five through a shutdown.

Use the existing shared Chapter components. Keep the map mounted, the current decision and story together at bottom centre, controls and scale at bottom right. One primary action, a visible cost, a short reason when blocked, then optional detail. Save, load, main page, options, settings and the development menu must reopen after dismissal. Keep administrative mutation out of shared worlds. The second object reveals the bag. After the first crew, allow reassignment of the quick slot. No separate story, village or region navigation.

## 4 · Build the authoritative timeline

| Responsibility | Change in this repository | Rule |
|---|---|---|
| Decisions | `crates/add-core/src/simulation/campaign.rs` and `campaign/engine/` | Rust validates, prices, applies and records outcomes. The browser sends intent. |
| People and territory | `campaign/town/`, `region/`, `tuning/`, `field.rs`, `vision.rs` | Store one person and a single location or journey. Offices and jobs refer to that person. |
| Exploration and tactics | `road.rs`, `discovery/`, `depths/`, `equipment.rs`, `scars.rs` | Movement, costs, danger and rewards share the same state and deterministic seeds. |
| Content | `packages/add-content/src/content/` and existing compilers | Stable identifiers, bilingual text, source, prerequisites, consequences, valid targets, tuning values and fixtures. |
| Player experience | `apps/add-rpg/src/browser/campaign/` and its `design/` library | Present worker projections, send commands and play feedback. Keep calculations out of the renderer. |
| Evidence | `scenarios/add/`, Rust tests and `scripts/campaign-*.cjs` | Store reproducible before and after states, screenshots and measurements. |

### Apply one decision once

1. Quote an action against the world revision. Return eligible actors, affected places, cost, duration, potential losses, limits, consequences of declining and a reason if blocked. Reading a quote consumes no randomness.
2. On confirmation, validate actor, authority, knowledge, revision, path, stock and reservations together. If another shift or route change invalidated the quote, return a refreshed offer without spending. Use an action ID to make retries safe.
3. Commit the debit, assignment, scheduled events and a receipt together. A receipt records time, cause, actor, place, visible consequences and evidence links. Keep simulation truth separate from what the player can observe.
4. Save the last accepted action and the timeline cursor. Reload after any step. A retry returns the prior receipt. A refused action leaves the balances, next roll and elapsed game time unchanged.

### Different things run at different speeds

| System | Compute when | Avoid |
|---|---|---|
| Production and reserves | Integrate a steady rate until stock, staffing, a purchase or a threshold changes. | Updating each worker every frame. |
| Travel, health and exposure | Settle edges, changes in protection, care and injury thresholds. | Charging a route again after reload. |
| Inheritance and ageing | Sample inherited traits at birth. Schedule life-stage changes and exceptional health events. | Rerolling a person at promotion or on opening a panel. |
| Culture and knowledge | Meetings, practice, transfers, discoveries, crises and earned learning windows. | Generating inventions from time spent in a menu. |
| Governance | Term deadlines, votes, shipments, threshold crossings and player instructions. | Treating silence as authority. |
| Combat | Explicit turns, authorized automation or a bounded live encounter. | Advancing an unapproved fight while away. |
| Rendering and audio | Visible region, camera and audible state changes. | Letting frame rate affect outcomes. |

Extend `engine/clock.rs` in small steps. First record the existing tie order in tests. Advance to the earliest due event or budget boundary, integrate gains, settle ties in that order with stable IDs, invalidate affected quotes and continue. A pending decision stalls only its dependent work. Derive separate seeded draws for a person, region or encounter from stable IDs and counters. Persist fractional remainders. Compare one granted interval against many subdivisions including saves at boundaries.

See [campaign foundations](campaign-foundations.md) for the current time contract and verification examples.

Preserve three clocks. Real absence determines permitted catch-up. Credited production time drives paid shifts. Travel and world chronology record in-fiction time. Define an explicit conversion at each event. Prototype ageing with a calendar milestone per productive season, then test short, irregular and very long absences before binding a generation to elapsed time. A weekend away should never silently erase the first cast.

### The contract for leaving

| Order today | Current budget and requirements | Extension |
|---|---|---|
| Watch | Default, 25% of up to three minutes, extending to six with springs. | Defensive maintenance, explain unused time, hold consequential decisions. |
| Gather | Flywheel, 65% of up to an hour. | Renewable tasks with food, storage and staff floors. No independent political escalation. |
| Patrol | Flywheel and one memory, 85% of up to eight hours. Eight Bassline per successful 90 production seconds subject to reserve. | Explicit mission limits and separately granted political powers. Patrol alone never authorizes a ballot. |

Checkpoint the start, allowed interval, consumed portion and last settled event. A restart during catch-up consumes only the remainder. Test backward clock changes, duplicate tabs, stale saves and offline caps. Keep the current cap per absence while comparing later alternatives. A repeated internal chunk cannot renew a cap. A player who returns sees **what changed, who caused it, what stopped and one next choice**. Let them follow that person or location, review details or close the report. An uneventful return merits a short line.

## 5 · Genetics, culture and knowledge

### Give each person the same possibilities

Convert the separate 30 named musicians, eight household places and regional signatories by issuing durable person IDs and resolving references. A seat is a role. A successor gets a new identity and relationships to predecessors. A retained elder keeps their skills. Distinguish office, residence, shift, travel and party commitments. Allow a correspondence office alongside a compatible job. Prohibit two full shifts or being physically present in two places.

Migrate a copy of each pilot world. Record old register, slot, generation and any unresolved alias. Reject ambiguous automatic merges. Retain the old reader until every fixture validates references, population, inventory, progress and office ownership. A person born in a breakaway settlement can eventually become a Studio musician, scholar or governor under the same eligibility rules. The Hero alone retains exceptional resistance and continuity across successions.

### Share principles while keeping three histories

| System | Unit and transmission | How the player can investigate |
|---|---|---|
| Genetics | A small inherited profile shapes timing, endurance and sensory tendencies. Recombine at birth with bounded variation. Environment, practice and injury affect expression. | Compare relatives raised and trained differently. Keep innate values hidden during ordinary play. |
| Culture | A practice has carriers, origin, context, adoption, prestige, opposition and local variants. People can copy, reject or reinterpret it. | Compare two workshops with the same method and different norms, then exchange teachers. |
| Knowledge | A method records prerequisites, procedure, teacher, parent variants and measured outcomes. A belief records a claim, source and supporting or opposing evidence. | Repeat a result with controlled inputs. A trusted witness can repeat a wrong explanation. |

Use common operations for origin, variation, selection, transmission and retention. Keep transmission rules distinct. A child can inherit aptitude, learn from a neighbour and reject a family superstition. Do not assign beliefs or loyalty by ancestry. Store personal proficiency separately from understanding and teaching ability. A written record preserves instructions after the last performer dies. Reconstructing performance still requires practice.

### Decide when discovery happens

Begin with the existing four methods, two aptitudes, one-note lessons and eight eligible shifts in `town/learning.rs`. During hunger or immediate danger, retain direct teaching, encounters and emergency invention opportunities but freeze ambient research. Stable food, sound, safety and paid free time accumulate learning credits. Spend credits on an actual meeting or rehearsal with a teacher, a question and available inputs. A school permits parallel groups. A library reduces loss. Neither creates knowledge from nothing.

For the first experiment, take a fixed rehearsal budget. Compare specialists, a mixed group with one shared technique, and strangers without common practice. Let proficiency and similarity improve repeatability. Let complementary techniques and a shared basis open new combinations. Require trials before a new combination becomes reliable. Record failed trials too. A mixed group can fail to communicate. An expert group can innovate through an exceptional observation. Test distributions over fixed seeds, then show individual surprising histories to playtesters. Prevent a dominant roster by checking output, reliability and novelty separately.

Use the red hat and brass test as the first mystery. Let two people copy the hat story. Repeat with and without the hat while holding performer, brass and setting fixed. Change the brass alone. The real bonus in the pilot comes from brass. Show observations and sources, never an omniscient correction banner. Copies share a source and count as one line of evidence. A player who already understands the effect may use it on a fresh playthrough when the physical inputs are present. Institutional teaching can still require evidence.

On departure carry skills, beliefs, relationships and methods with the person. A destination can improve a method, sell a variation back or refuse contact. Preserve both parent histories. A method can vanish locally while another faction still remembers it. The first public test ends when a retired elder can demonstrate a lesson through a student in another settlement and the player can reconstruct how it got there.

## 6 · Idle economy, Bubble and Tuning

### Give each resource competing uses

Preserve the first beat of up to four Bassline every twelve seconds. Let personal performance improve timing, diagnosis or efficiency. Repetitive clicking should have a ceiling. Hire the first musician, learn their method and unlock a repeatable job. Then delegate station priorities, then a workshop, then a settlement. A knowledgeable player should be able to outperform a poor plan and teach someone to reproduce the improvement.

For each job define input grade, tools, site yield and regeneration, compatible staff, output, storage, wear, by-products and transport. Provide stop conditions for stock floor, blocked route, fatigue and full storage. Resolve simultaneous jobs in the player's priority order with a stable tie break. Expose which competing use won the last unit. Test a camp with exhausted Stone, a sole teacher needed on shift, a broken speaker and no available expedition crew. Every safe configuration needs a recovery action.

Apply the same price and effect calculation to manual and delegated work. Check eligibility, base value, additive modifiers, grouped multipliers, cap and rounding once. Give modifiers a source, scope, expiry, stacking rule and conflict group. Convert one existing station, item and scar first. Compare old and new results at rounding, maximum and expiry boundaries before moving the rest. Apply object affinity only through explicit authored rules. Show the sources the player has discovered.

### Make protection legible

Keep the existing field coefficient, terrain impedance, hard blockers, relay connectivity, hold and decay. Calculate the protected chain from Studio outward. Three contiguous protected steps along the road enable recruits to cross the remaining three. One isolated illuminated tile grants no corridor. A reserve purchase can break protection during refill. Project that risk before payment.

Track each traveller’s remaining exposure, protection, recovery opportunities and return route. Quote the first vulnerable member. The Hero’s endurance never silently covers a companion. A deep shelter still needs continuous sound. A loud surface camp alone fails the Filter test. Use sight upgrades for finding places and field upgrades for surviving them.

### Make the player wonder whether to push

Keep the [Tuning contract](crystal-tuning.md) and `tuning.json` as the initial mathematical baseline. Let M be banked mastery and P the current offer.

```text
Resonance after commitment = sqrt(1 + (M + P) / 100)
Field budget = stored Bassline × 0.36 × polish × power × Resonance × phase
```

Preserve seven sources. Record improvements in peak ring and depth once. Credit successful journeys, paid mastering, fragments with refinement, new practices and traditions, and productive stability with diminishing returns. Natural gives ordinary recovery. Reach multiplies field efficiency by 1.10. Reprise doubles restart speed. Permanent Resonance affects coverage. The reward must never accidentally multiply production a second time.

**A real choice at ring four.** Under the current unpolished Natural example with a 90 cap, 80 cumulative mastery gives a price of 91.51. One more successful journey adds ten points and brings it to about 89.07. Alternatively, the first Storage upgrade costs 20 Bassline and two Chorus and raises capacity to 150. Spending from full leaves only 70. Compare the road's hold time with refill before buying. Present the best known next threshold, the cost of waiting and what could be lost in each option.

1. **Prepare.** Choose individual destinations, family preferences and whether Bresme will accept them. Start from the current eight Stone for two beds, four Grotto places plus standing, and eight Chorus per temporary provision. Reserve sound, supplies, admission and a return path. Reject a stranded person, a busy party, an expired offer or insufficient restart capacity.
2. **Evacuate.** Freeze the confirmed manifest. Stand down operations and revert to Watch. Move travellers while the route is safe. Preserve the same identities and their practices.
3. **Silence.** Drop coverage to zero for the current twelve-second shutdown. Bank mastery and settle cultural contacts exactly once. Empty the three band pools. Keep the workshop, console and booth as shells awaiting reconnection. Retain the Hero, people, evidence, places, political history and outstanding obligations.
4. **Restart and return.** Recharge to the first ring for local shelter or the protected corridor for evacuees. Reopen services deliberately. Return or renegotiate a visitor's stay under explicit terms. Explain changed standing, admissions and recruitment cost. Reload in each phase, including just before and after the single award.

**Balance experiment.** Simulate identical starting worlds under immediate Tuning, waiting for the next milestone, Storage, and continued development without Tuning. Measure time to useful coverage, protected person-hours, lost output, discoveries, cultural exchange and recovery burden. Include a food crisis, a full Grotto, a valuable teacher abroad and several active fronts. Today 270 storage can cover every initial ring. Prototype recurring relay demand and competing fronts before increasing map radius or price exponents. Require at least one understandable win for each strategy and a long safe campaign without Tuning. If one strategy dominates, adjust one demand or reward curve, replay the fixed worlds, then ask players to predict the trade-off.

## 7 · Exploration, encounters and a world worth revisiting

### Build regions in layers

The current atlas has 38,400 addresses including water and 26,929 dry cells. There are 37 detailed districts. Those counts describe geography. Play quality needs a separate measure. Start with the Studio–Bresme corridor, a wet boundary and a neighbouring district with a functioning trade route. Expand by connected river basin or travel corridor. Settle a region's population separately from map area.

1. **Source.** Pin OSM extracts, Wikidata IDs, associated article references where available, timestamp, transformations and attribution in the existing expedition source register. Keep the redistributable geographic database and ODbL notices separate from fiction. Record uncertainty, conflicting names and manual changes.
2. **Compile.** Compute roads, crossing points, water and land footprints, woods, fields, settlement density and parent-to-local anchors. Large water coverage must read as a real lake, river or coast. A real building establishes historical evidence only. Give it a distinct present-day state.
3. **Paint.** Build at least twelve compatible treatments per terrain family. Use common world coordinates for rivers, roads, shadows and forest edges. Select seeded brush variation within a shared palette. Review seams from every direction, including the southwest of Studio. Keep a light grid and restrained Impressionist colour. Wind, current, smoke and shadows react to weather and occupancy. Reduce animation on phones and honour reduced motion.
4. **Author.** For each advertised playable district supply an identifiable landmark, an ordinary source of something useful, a question with at least two ways to investigate, a risk the player can refuse and a state that changes a later visit. Let some cells remain quiet. Mark unresearched areas honestly.
5. **Observe.** Reveal smaller details with zoom only where knowledge allows. Selected 3 km parents open six-across 500 m surveys. Resolve each access condition from position, time, situation, prior event, object, knowledge, skill, local relationship and Bubble state. Resolve walking and discovery separately.
6. **Verify.** Generate a reachability report for dry entrances, neighbouring districts, coastlines, hard barriers and isolated land. Review a stitched viewport at several zooms and a phone at the entry edge. Verify that changing a pack preserves existing addresses and unique rewards.

### One worked district proposal

At a real surveyed mill or another verified riverside building, author a fictional sound leaking across the water. A nearby child calls it the municipal frog orchestra. A recorder, a local drummer or a low-water visit yields different evidence. The Hero can inspect the mechanism, hire a team to repair it or leave it to the nesting creatures. Repair helps a relay but alters a route used by wildlife. Preserving the nest offers a later guide. Returning after a dry season changes the site. Verify the geographic source before assigning an address. The joke and institution are inventions.

### Make danger repeatable and fair

Merge global incidents, entry events and local conditions into a deterministic queue. Resolve immediate physical safety, keep authored decisions pending, then select eligible ambient encounters with cooldowns. A paused story cannot silently execute while travelling. Nests have habitat, pressure, recovery and migration events. Reconnaissance changes what a later party can prepare for.

Use the existing authored interiors and procedural tables. Seed each run by site, visit and generation version. Construct entrance, meaningful fork, optional risk, exit and consequences before assigning rooms. Validate solvability, key order, alternatives and retreat across a fixed seed suite. Store generated choices or retain the generator version so reload cannot move a door. Unique lore and items need stable claim IDs. Repeated visits can yield materials, witnesses and changed hazards.

Share injuries, healing, load, exposure, skills and equipment effects across contests, cave fights and expeditions. Map temporary run HP to explicit consequences at the edge of a run. Resolve initiative, intent, resource cost, effect, injury and withdrawal in one turn engine. Automatic play chooses legal intents through that same engine. Let players set retreat health, cargo, tool and risk limits. Wounds, optional scars, treatments and unbanked loot explain the cost of continuing. Reject an order that strands a party without an agreed risk. An unresolved dangerous turn waits offline by default.

## 8 · Story, lore and sound as game systems

Give each scene an ID, source status, speaker, location, prerequisites, observation, choices, authoritative effects, evidence links, follow-ups, repeat rules, EN and FR text, illustration and sound cues. Validate references, unreachable choices, dead ends, duplicate permanent rewards, localization gaps and accidental leaks at build time. Reuse relevant older story patterns through compiled data. Keep historical runtimes outside the game.

| Campaign thread | First implementable decision | Persistent consequence |
|---|---|---|
| Grotto, Dadi, Julien and Marie | Compare an earlier expedition account with the Hero's present memories. | A different interpretation of a warning, with the six-step solo opening intact. |
| Studio and Bresme | Investigate the optional tenant, keep or share an archive find, or promise equipment. | A relationship, a real obligation or a different invitation. |
| Aiguille and vinyl | Deliver a banked spare, elect a Guardian and choose what to preserve through the Five Silences. | Collection wear, backups, access and trust affect performances. |
| Traditions and performance | Follow a Fair receipt, repair a souvenir, challenge a ban or share a premiere. | A teacher gains prestige, a technique spreads or a recording survives for another generation. |
| Alpha and the founding records | Compare dated recordings and competing testimony about Marc Delacroix. | People change allegiance or practices according to the account they trust. Keep evidence distinct from the writer's truth. |
| Paris and the wider network | Preserve neutrality or intervene in station disputes. Continue through the Water War, lost objects, Warren and Mediterranean routes. | Access, trade, diplomacy and later testimony respond to the decision. |
| Later campaign | Connect the Unmasking, missing album, Unplugged, infiltrator and Crystal questions through approved clues. | Completing an arc changes a place and makes a new question possible, with no compulsory ending. |

Keep any speculative explanation for the Crystal network, deliberate terraforming, the Silence and outside intervention in the private writers' track. Before treating one as true, audit the timeline, established Crystal origins, contradictions and multiple credible interpretations. Avoid shipping a hidden answer in client strings, debug data or asset names. Build the public mechanics so an alternate account can still fit.

Compose original sound from event-driven layers. Link audible instruments to staffed stations, rhythm to a practised method, texture to the environment, tension to a decision and silence to an actual interruption. Schedule changes on musical boundaries with smooth fades, concurrency limits and separate ambience, music and feedback controls. A player gesture enables sound. Muted play retains visual cues and text. Test speaker balance, headphones, backgrounding and resumed audio. Keep art and sound authored or generated before shipping. No live generative service is required.

## 9 · From a workshop to continuous 4X

### Earn delegation, then decide how much authority to grant

First automate one task with a predictable limit. Next assign a person a goal, input reserve and reporting threshold. Later let them allocate people and supplies. A governor may then negotiate, change policy or seek independence only under powers the player understands. Each mandate stores the signer, place, purpose, permitted actions, spending and loss limits, expiry, offline permissions, recall conditions and escalation point. Revalidate it after a change of office, a broken route or a Tuning.

Skill controls execution. Local knowledge affects choices. Ambition influences projects and appetite for power. Loyalty is a changing relationship, influenced by treatment, competence, kinship and agreements. Avoid using a hidden random betrayal as a shortcut. Show witnessed behaviour and known interests before a consequential decision. Manual play can uncover a motive, strike a better bargain or prevent a mistake. A competent delegate can sometimes do better than the player.

Extend the [governor pilot](../tasks/add/relay-governor.md) as the first political state machine.

1. Appoint a known person after the local vote and automation unlock. Complete two supervised protected turns. Offer wider freedom with the expected advantage, risk, possible loss and powers withheld if declined.
2. On the pilot cadence two successful autonomous turns earn a celebration. Another two lead to a petition. Let a popularity signal be sincerely positive. A petition waits for a decision, even over a long absence.
3. Hear the person, limit the mandate, recall them, recognize sovereignty or authorize a ballot. A contested ballot needs separate offline permission plus Patrol to conclude while away. For the initial three-turn ballot retain the pilot comparison of ambition and loyalty. A successor inherits no risky permission.
4. Save the founding identities, people, goods, territory, techniques, claims and debts on both sides. A split conserves assets. Individuals can disagree with their household. A player can sympathize, support the new government or continue with it while remaining the same Hero.
5. Add negotiated federation, trade, sanctions, persuasion, covert dissent and military conquest in that order. Each needs intelligence, cost, opposition, warnings, a peaceful alternative and a way to de-escalate. A voluntary conflict order names targets, losses and expiry before acceptance.

**The safe route.** Refusing wider authority retains predictable supervised work and the player's final say. It limits independent expansion and autonomous diplomacy. Declining dangerous expeditions excludes some relics and better rewards. Declining a campaign foregoes coercive territorial gains. Show these trade-offs when the player chooses. Offer a way to reconsider later. A political simulation cannot bootstrap consent from a prior unrelated risk.

### Make every 4X verb operate on real places

| Activity | Ongoing process | Test across three linked settlements |
|---|---|---|
| Explore | Scouts, stale knowledge, travel, shared testimony and observation rights. | A rumoured quarry is empty. A returning scout changes the next convoy order. |
| Expand | Survey a site, negotiate land, commit founders, supply a route and sign a charter. | Founding spends actual labour. A blocked road delays settlement without duplicating people. |
| Exploit | Allocate work, research, exchange, extraction and transport against ecological limits. | A new method improves harvest. Neighbours adapt it and compete for the same scarce input. |
| Contest | Borders, treaties, espionage, defence, optional warfare and aftermath. | A shortage can end through trade, autonomy or controlled force. Survivors remember the result. |

Run these systems on scheduled deadlines. A road has capacity, travel duration, protection and access rights. Escrow dispatched resources until arrival, interception or return. Preserve provenance for discoveries received by trade. Each settlement can propose actions with the same legal checks as a player. Start with one human camp, one allied branch and one dissident branch. Keep historical communities distinct from the player's descendant factions. Use the same map with summary overlays, selectable leaders and drill-down into a familiar 500 m site.

## 10 · Scale without losing people

The [scale experiment](simulation-scale.md) compared a simplified workshop calculation with a full scan. At 500,000 individuals, scheduled medians were about 33 ms in Chromium and 24 ms in WebKit. The heavier contact case reached about 165 and 249 ms. Those are laboratory workloads. Production cost still includes travel, families, politics, serialization, scenes, rendering and adverse events.

**Proposed implementation.** First build an exact small-world reference. Run the production rules through a queue ordered by due time, priority and stable entity ID. Keep compact birth profiles, offices, relationships and exceptional events persistent. Cache common shift contributions by workshop. Invalidate those totals only when inputs change. Index neighbours, routes, teachers and contacts locally. Avoid global pair comparisons.

| Resolution | Keep | Advance |
|---|---|---|
| Active | Named people, parties, governors, visible work, conflicts and pending decisions. | Exact events, individual choices and full recent receipts. |
| Distant but participating | Durable IDs, sparse changes, travel, practice lineages and obligations. | Scheduled contacts and accumulated rates between changes. |
| Dormant | Compact person records, regional inventories, age buckets, route state and archives. | Aggregate homogeneous work only after comparison with the reference. Promote before a causal interaction. |

Promotion must restore identity, lineage, knowledge and inventory before a person teaches, travels, takes office or appears as a witness. Never approximate an agreed risk, death, contested transfer, unique artifact or consent. Preserve history for significant events. Summarize repeated identical production in periods. Keep archive references when old receipts are compacted.

**Test ladder.** Differential replay at 100 and 1,000 people. Load at 10,000 with a multi-generation campaign. Run the actual game at 100,000 then 500,000. Treat one million as a stress case. Use ordinary shifts, a festival, a mass evacuation, simultaneous elections, tenfold contacts, a partitioned road network and months of archived evidence. Compare uninterrupted, chunked, restored and promoted worlds. Require exact currencies, custody, unique events and authorizations. For any approximation, declare its permissible distribution error before the test and disable it if an individual consequence changes.

Profile cold load, worker latency, frame times, peak memory, save volume and eight-hour return time at median, p95 and worst case. Trial goals beyond the existing budgets are visible progress within one second and a usable first return summary within five seconds at 100,000 on the agreed reference phone. Avoid showing spendable totals until settlement completes. If the device fails, keep exact near-world play, partition work, stream summaries and lower the advertised local population ceiling. Expand scale only after measured device results.

**Storage.** Version save schema, content manifest, world seed, due queue, authority, action IDs and region revisions. Keep small local worlds exportable. For larger campaigns write changed regions to transactional local storage and publish a new checkpoint pointer only after validation. Keep one previous known-good checkpoint. Simulate quota exhaustion, tab contention, corruption, pack mismatch and app termination. Until v1, a deliberate schema break may use an explicit fresh-start path. Never silently overwrite a player's only world.

## 11 · Real-time tactics and shared worlds

### G8 · Take command when it matters

Start with one convoy ambush at an existing location. Reserve its people, equipment and supplies. Feed terrain, cover, objectives and withdrawal limits into a bounded encounter. Implement move, hold, formation, defend, focus, rally and retreat commands. Use a fixed simulation step independent of rendering. Trial ten updates per second with interpolation and profile on phones. A turn-based controller and delegated doctrine can issue equivalent intents at defined decision boundaries.

Let the player enter or leave live command at a synchronization point. Show what the delegate will do. If input stops, return to the last authorized doctrine or a defensive hold. Keep other settlements and deliveries on world time. Convert battle time once and cap reinforcement arrivals by actual travel. Escrow casualties, equipment and territory in the encounter until a single committed result. Test a paused local encounter, a delegate handoff, two simultaneous fronts, reinforcement failure and reconnection. Match resources and authority across controllers even when tactics differ.

### G9 · A persistent world across regions

1. **Private cooperative world.** Run the same Rust decisions on an authoritative host. Separate local saves and administrative tools from online authority. Start with two invited players exchanging a technique and a shipment. Authenticate membership, version commands, reject repeated or stale intents and redact unknown information in projections.
2. **Regional simulation.** Give each entity a single home region and revision. Transfer a convoy through a durable pending record, destination acknowledgement and one committed handoff. Retry safely after either side restarts. Split busy regions by measured contact traffic. Use periodic snapshots plus replayable accepted commands. Rehearse restore and region evacuation.
3. **Fair time.** Use server time for shared routes and diplomacy. A player's local pause cannot freeze other participants. Prototype bounded action windows for asynchronous disputes and scheduled meetings for live combat. Show the protection period, maximum stake, deadline, withdrawal terms and disconnect policy before commitment. A shared world requires an explicit policy for idle settlements before launch.
4. **Conflict by consent.** Start cooperative. Enable opt-in contests between consenting groups with protected home assets, cooldowns and server-enforced loss limits. An offline defence obeys agreed rules. Test region outages, latency, replayed orders, abusive invitations and collusion. Provide blocking, reporting, moderation, appeals, deletion and recovery before a public trial.
5. **Mixed guilds.** An explorer maps a safe crossing. Idle producers provision the caravan. A strategist negotiates passage. A tactical group covers the crossing. Record actual contributions with expiry and diminishing duplication. A guild of excellent tacticians can still fight, but lacks the other advantages. Permit trade, allies and solo alternatives. Limit treasury rights, log changes and handle member departure without stealing their discoveries.
6. **Rollout.** Two-player replay, invited guild, multi-region weekend, persistent closed test, then measured public expansion. At each stage test server cost per active settlement, latency by region, recovery, fairness between time zones, mobile disconnects and moderation capacity. Pause new admissions on a failed restore or custody discrepancy. Preserve local play independently.

## 12 · How to prove the game works

### Acceptance campaigns

| Campaign | Run from the same seed | Pass condition |
|---|---|---|
| A · Road | Mouse, touch, arrow chord, reload, refusal, full walk, cleaning | Six paid edges, no off-road movement, correct reveal and one first beat. |
| B · Away | Watch, Gather and Patrol, then repeat with interrupted catch-up | Same credited time and final receipts per policy. No charge or vote beyond authority. |
| C · The teacher | Expert and mixed groups, retirement, two rumours, controlled trial, travel | One traceable variant, one transferable error and a reproducible explanation. |
| D · The shutdown | Block a bed, fix admission, choose local or Bresme, save in every phase | No stranded or duplicated people. Field reaches zero. Mastery and contact settle once. |
| E · Frontier | Zoom, scout, inspect a clue, retreat, change kit and return | Same site, persistent consequences, no premature reveal or duplicate unique reward. |
| F · The dance | Decline freedom, accept with limits, support independence, then allow an offline ballot | Each path follows the stated powers. A departed teacher can teach the rival. |
| G · Long winter | Mass event, blocked convoy, promotion, save interruption, archive lookup | Population, unique items, evidence and political authority reconcile after restore. |
| H · Shared front | Simultaneous tactics, duplicate messages, disconnect and regional recovery | One result, bounded losses and a useful role for each guild play style. |

### Build and player checks

Use the [capability map](add-capability-map.md) to choose the smallest relevant test first. For gameplay changes run `cargo test -p add-core --lib campaign`, validate content and rebuild before browser tests. Retain the seed, before and after snapshot, command trace and measured result. Exercise the real worker and WASM, then run `npm run check` at integration. Documentation changes use `npm run docs:check` and `node scripts/campaign-lore-audit.cjs`. Attach evidence to the package brief before marking it complete.

- Walk both EN and FR at 320, 375, 390 and desktop widths in Chromium and WebKit. Include rotation, safe areas, zoom, reduced motion, muted mode, keyboard focus, large text, pointer cancellation and repeated opening of the menu. Test actual iOS and Android hardware before claiming mobile readiness.
- Keep [original budgets](../performance/add-budgets.json) unchanged. Enforce 1,470,000 compressed non-audio bytes for each startup and each independently loaded pack, WASM at 1,600,000 raw and 580,000 compressed, and total encoded audio at 6,000,000 bytes. Also report combined unique bytes, cumulative bytes to Studio, cache behaviour and cold-start performance. Splitting a pack must actually defer the request.
- Run a fresh-player test without coaching. Ask what the next decision is, why the road closed, who is authorized to act and what a Tuning would cost. After an absence ask for one person, one cause and a next step. Track time to first meaningful choice, unintentional commands, repeated dead ends and explanations players can give in their own words.
- Run returning players through three cycles. Compare a careful idle player, an active explorer and a delegated expansion player. Preserve viable progress in all three. If one strategy makes the others irrelevant, adjust one lever and repeat from the same seeds. Repeat the test after a balance change and record counterexamples.
- Use opt-in playtest records and anonymized fixtures. Measure whether people understand risk before accepting it. A surprise outcome can be good. A surprise permission is a defect.

### First implementation sequence

| Change | Deliver | Stop condition |
|---|---|---|
| 1 · G0 | Record the current road, activation, saved worlds, phone layouts and a working first recruitment. | An existing regression gets its own fix and new fixture before changing rules. |
| 2 · G1a | Add a failing split-resume example and expose the existing timeline's paid intervals and holds. | Any difference in authority, order, credited time or balances. |
| 3 · G1b | Issue IDs for one existing musician and one household teacher, then convert all references in the pilot. | Any duplicate, silent alias, missing family relationship or double assignment. |
| 4 · G1c–e | Move a worker, recalculate coverage and staffing, return a causal summary on the map. | No way to explain the absent worker or recover from a blocked order. |
| 5 · G2 | Deliver the controlled rehearsal, retirement and a traceable visit at Bresme. | A repeated claim counts as independent proof or a save changes a discovery. |
| 6 · G3 | Let the player choose who goes during a quoted shutdown. Replay the opening musician story. | Any compulsory risk, lost person, duplicate mastery award or permanently dominant timing. |

### Decisions to revisit only when there is evidence

| Question | Starting position | Evidence needed |
|---|---|---|
| How fast should a generation pass? | Separate ageing milestones from travel speed and idle income. | Observe whether players know the first adults before successors matter. |
| How much can a practice change? | Combine authored ingredients with bounded variations and a recorded lineage. | Compare novelty, readability and reproducibility across several generations. |
| What keeps Tuning valuable? | Test competing infrastructure demand before expanding multipliers. | Compare opportunity cost across several fronts and periods of scarcity. |
| What can a distant region approximate? | Exact rare events, aggregated steady work only. | Differential tests, physical phone measurements and player-visible parity. |
| When can a shared conflict proceed? | Cooperative by default, scheduled optional risk. | Disconnect and time-zone tests with a real mixed guild. |
| What is the ultimate cause of the Crystal response? | Preserve multiple accounts. | Writer review and a playable investigation before a canon commitment. |

Review the next development investment after G3. Put the musician campaign in front of returning players. If they can say who changed Bresme, why they care, what they still doubt and what they intend to try next, expand the map and the population with that same standard.
