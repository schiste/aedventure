# Aedventure · the living world

See the [implementation and playtest guide](world-implementation.md) for the newer musician, frontier, regional, census and private guild campaigns.

The reason to come back is to find out what happened to the people you entrusted with a plan. At Studio Echo that might mean seeing who learned a rhythm, who would take a family in during a shutdown, or who has become popular enough to lead a neighbouring settlement. There should always be a place to investigate or a decision worth revisiting. Keeping people safe is a valid long game.

This is the design record for the playable Chapter I campaign. **Current** describes supported play. **Direction** records design commitments that extend beyond today's implementation. **Open** records hypotheses, choices and balance experiments. The [capability map](add-capability-map.md) routes changes. [Historical ADD](../legacy/add/) remains evidence for intent. Where it differs from this document, keep the difference visible.

**Core rule · settlement scarcity.** Very few settlements remain in 311 AS. Bresme, with about 2,000 residents, is typical of a successful underground settlement. A handful of underground metropolises house 40% of humanity, about 800,000 people. The other 1.2 million live outside those cities. Discovering another living community should still matter late in the game. A community may be cut off, preserve old stories of its neighbours or exchange messages intermittently. Give each side its own history of contact. The [world advances before discovery](settlement-scarcity.md#the-world-advances-before-discovery). Other communities can change, move, disappear or discover the Studio first. Keep exploration rich between encounters. See the [population evidence and open decisions](settlement-scarcity.md) before allocating people to the map.

## A world the player can read

The campaign opens in 311 AS. Follow one persistent Lindquist Hero out of the Grotto at Bresme. Their resistance buys time. They can still be hurt. New skills, injuries, objects, field notes and choices attach to that same life. Each other inhabitant should eventually have the same possibilities as every other inhabitant, whether recruited, sheltered, politically opposed or living elsewhere.

| Current Chapter I experience | Protected behaviour |
| --- | --- |
| [The opening journey](grotto.md) | Show the entire six-step path on the full-screen map. The Hero leaves the Grotto and decides at each stop. The skill *Scared of everything* limits travel to the next road segment and expires on arrival. A refused step shows a red warning on the attempted hex, an explanation in character and no lost turn. |
| [The fan's leaflet](fan-map.md) | The commercial prospectus carries a fan's handwritten directions. It is an object in a quick slot. Reading it grants no travel, new sight or field protection. A second object reveals the bag. After the first crew arrives the slot can be reassigned. |
| [Sight and memory](one-world.md) | The Hero sees the current cell. Unknown neighbours are indistinct. Beyond that is background. Remembered terrain stays visible with faded colour. Reveal a new hex from the edge of entry. Arrival reveals the Studio and establishes live sight out to one ring. The Bubble and sight have different rules. |
| [Waking the Studio](studio-interface.md) | The normal route requires the investigation and removal of moss before production and Bubble expansion. The quick start is an explicit choice. Let the player learn the drum's active benefit after they hear and see what it changes. |
| [Travel](journey-timing.md) | Bresme (6, 0) to Studio (0, 3) is six 3 km edges, one in-world hour each. Manual playback defaults to two real seconds per edge. A chord buys one edge. Tapping inspects first. Prefer roads for the route and draw the path the Hero will actually follow. Panning, opening the menu and changing zoom are free. |
| [Getting closer](living-touraine.md) | Zoom reveals finer information where available. Selected parents have a six-wide 500 m survey. Entering a local neighbour costs ten game minutes. A mapped building proves neither current habitation nor an available reward. |
| [The first settlement](first-resonance.md) | Work accumulates while the player considers a decision. A timed drumbeat rewards attention. A protected corridor along three road steps lets ordinary recruits cross the remaining three. A disconnected lit patch never opens the route. |
| [Beyond the road](discoveries.md) | A location can depend on possession, timing, skill, previous testimony, discovery and shelter. Reward discovering a link even when it changes how to interpret a familiar place. [Procedural floors and authored interiors](campaign-depths.md) share manual and delegated turns. Higher stakes require another decision. |

The default map remains mounted. Keep story and action together in the lower central sheet. Let the landscape, characters and current location carry the story. Give the player a reason to remember the last conversation when visiting the same place again. Use the Hero's diary for perspective, including conspicuously absurd observations about serious institutions. A diary entry records what the Hero understood. The underlying history can prove them wrong.

### Art, sound and interaction

* Use the [shared design components](studio-interface.md#adding-a-chapter-i-control), spacing tokens and translated copy in both languages. Reserve enough space for long French warnings and 44 px controls. Keep the scale and map controls together at the lower right. Preserve menu reopening, local save/load, options, access to the title and development tools. Review the [mobile audit](interface-audit.md) before adding another permanent button.
* Preserve [twelve compositions per terrain](terrain-painting.md), softly joined [roads, rivers and land cover](continuous-landscape.md), a quiet hex grid, wind, water, cloud shadows and smoke. Use impressionist light, painted edges and restrained movement. Reduced motion preserves readable arrival and denial. A painted cliff cannot authorize or deny a path.
* Geography uses [real sources](expedition-geography.md), including OpenStreetMap and linked public place records. Keep provenance and licences with the corresponding pack. Modern facts, fictional places and authored 3 km travel costs answer different questions.
* Compose original sound from state. Workers, powered stations, settlements, danger and choices should have distinguishable parts on a shared clock. A player can hear what changed or read it with sound off. See [the campaign](campaign-overview.md#sound-art-and-saves). Art may be prepared in advance. Gameplay makes no generative AI requests.
* One artistic direction must fit [the delivery budgets](add-generated-files.md#delivery-packs). Measure each independently loaded pack, both starts and the total download. Keep the map legible if an optional survey has yet to load.

## Progression and consequences

| Stage | What the player can delegate | What rewards personal attention |
| --- | --- | --- |
| Current · one camp | Repeated production, later workshop automation and standing orders | Planning the road, investigating a lead, beating the drum, timing purchases |
| Current · people | Work assignments, repeating projects, expeditions and tactical turns with limits | Choosing a pair, testing a belief, protecting a teacher, deciding how far to descend |
| Current · territory | Bounded trade, convoy, regional and governor orders | Hearing a petition, intervening in a dispute, taking a side, protecting a supply line |
| Direction · continuous 4X | Delegate several settlements, research programmes, border policy and logistics according to individual trust and ability | Discovering a cause of unrest, negotiating sovereignty, trading knowledge, joining a breakaway |
| Direction · real-time strategy | Delegate formations and repeated operations with explicit authority | Tactics, coordinating concurrent objectives, responding to strategic surprises |
| Direction · shared world | People still act under orders on a shared clock. Guilds can combine field investigation, industry, strategy and tactical play | Members bring different practices and discoveries. A group specializing in one activity misses contributions from the others. |

The transition should be felt when a task that once occupied a whole session can safely be entrusted to someone else. Keep earlier forms of play rewarding. A guild should have a reason to call its explorer even with an excellent army. A person playing mainly through absences can continue with defensive orders. The private host links invited local campaigns through the guild. Guarded convoys support live orders. The common geographic world and large-scale tactical simulation remain future work.

**Direction · offline protection.** The outside world keeps evolving after local production credit runs out. [Each governor's mandate](settlement-scarcity.md#offline-protection-follows-each-governors-mandate) determines which chances they may take on behalf of their settlement. The current campaign models one relay governor and still uses credited time for the wider world.

**Direction · living constitutions.** [Political controls](settlement-scarcity.md#from-a-mandate-to-a-constitution) grow from simple mandates through separate permissions and conditional orders to local constitutions. A community’s culture, conflicts and precedents can change who holds power without waiting for the Hero. Show how an amendment affects the next decision and preserve the player’s explicit offline safeguards.

**Risk is a choice.** Name the upside, affected people, warning signs, possible losses, offline scope and escape route. Explain what remains unavailable if the player says no. The first Watch must not take political decisions for a new player. A stronger automation privilege needs an earned capability and separate consent where severe consequences become possible. Familiarity, save/load, changing camera and silence in response to a prompt never constitute consent. Use [the current order rules](first-resonance.md#decisions-for-this-build) and [governor sequence](campaign-region.md) to check that distinction.

## Why old and new systems coexist

Aedventure draws its idle rhythm from competing returns on investment. There is no single required duration for a productive session. A player can increase storage, improve ordinary production, spend Harmonics, wait for a particular expedition or prepare for [a voluntary Tuning](crystal-tuning.md). Tuning interrupts protection to improve future efficiency. A civilization can keep building without it. Turn-based expeditions and repeatable descents create risk within that continuous history.

**Direction.** Let the strategies that make future growth faster also change who holds power. A better technique frees workers. An elder can teach it after retiring. A defector can take it to a rival who changes it and sells a variant back. A celebration can be the first credible sign that the settlement would rather govern itself. The player can rationally welcome that outcome.

See [Living traditions](living-traditions.md) for the playable rules on inheritance, refinement, evidence and teaching. Read [the Common Yard](campaign-town.md), [its people and work](expedition-town.md), [settlement branches](expedition-region.md) and [simulation scale](simulation-scale.md) together. Households and named musicians share the rehearsal record and can teach each other. Their jobs, succession rules and eligibility for office still differ. The region also tracks branch signatories separately. Unifying them as one world population requires explicit identity and migration work.

## When the records disagree

The [legacy specification](../legacy/add/mechanics/specifications.md) records earlier intentions and alternatives. The [playable world](hex-world.md) governs the current scale and the [Tuning contract](crystal-tuning.md) governs survival. The [mechanics audit](expedition-audit.md) lists historical gaps. Keep old results labelled by the behaviour they tested. The Studio at (0, 3) is the centre of its local field calculation. A relative origin inside that calculation does not move the Studio on the world map.

For a new story check the [writer’s account](../lore/the-truth.md), [chronology](../lore/timeline.md), [Studio](../lore/locations/touraine/studio_echo.md) and [Bresme](../lore/locations/touraine/les_grottes_de_la_bresme.md). A character may lie, repeat a story or mistake two rats for one. Keep the claim, its source and the actual rule separate. New speculative causes belong in the repository’s internal design notes. Keep the public game independent of any writer-only answer.

## Acceptance across systems

1. Walk the opening in both languages with mouse, touch and keyboard. Reject an off-road attempt. Load a save between steps. Keep the same position, route and discovery evidence.
2. Fund the third ring, then interrupt the corridor. Test a new recruitment, a working relay and a Tuning quote against the broken path. Keep historical discoveries visible.
3. Save a technique and its teacher. Pass it to a different generation or settlement. Compare inherited ability, tradition, actual tested performance and an unverified claim. Do not duplicate its origin on reload.
4. Save before an escalation. Compare defensive orders with a deliberately widened mandate, including a split absence. Test peaceful independence as well as an explicitly risky choice.
5. Interrupt a Tuning with save/load. Confirm the same residents, branch histories, outcome and single permanent reward. Compare another run that keeps working instead.
6. On both desktop and a small phone check the first visible consequence on return, long translated labels, reduced motion and keyboard dismissal. Use [the task brief](../tasks/add/living-world.md) for executable checks and evidence.

## Open decisions

* Balance recovery against a safe storage purchase over several settlements and generations. The example constants in the experiments are hypotheses.
* Decide which Crystal behaviours belong to mineral structure, environment, phase, or the performers’ acquired knowledge. Treat local reports as evidence with sources. The internal lore retains contradictory testimony and unresolved history.
* Decide how world time, ageing and player-controlled tactical encounters coexist on a shared planet. Establish multiplayer consent and ownership before giving a remote client authority.
* Test long campaigns on physical mobile devices. Establish robust local save capacity and recovery before scaling population.
