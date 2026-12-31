# How many communities survived?

**Decision.** Very few settlements remain. At about 2,000 residents, Bresme is typical of a successful underground community. **In 311 AS, 40% of humanity lives in a handful of underground metropolises.** Of roughly two million people, 800,000 live in those cities and 1.2 million live elsewhere. Smaller, struggling refuges may also survive. Finding another living community must retain its weight late in the campaign. The number and locations of cities and other settlements, the definition of a settlement and conditions for first contact remain open.

The [current population checks](absence-and-population.md#population-and-storage) enforce separate city and non-city budgets before play. The allocation of survey capacity is an engineering assumption. Geography and migration remain open.

## What the population records tell us

The [decision matrix, D-06](../lore/CANON_DECISION_MATRIX.md) and [population ruling](../lore/the-truth.canon-draft.md#population) retain about two million humans worldwide in 311 AS. D-06 leaves the split between underground living and Crystal Bubbles open. The 40% decision measures the population of large underground cities. Other underground refuges, including Bresme, also count toward the underground total. In particular, the old 350,000 people assigned to Sacrifice Cities have no settled allocation. The [structured checkpoints](../lore/data/population_model.json) are a working reconstruction. Their fertility, mortality, migration and carrying capacity parameters are unknown.

| Time after the Silence | People worldwide | Annualised change since preceding row |
|---|---:|---:|
| First day in shelter | 400,000 | — |
| 1 AS | 120,000 | −70% in the initial collapse |
| 50 AS | 200,000 | +1.05% |
| 200 AS | 800,000 | +0.93% |
| 250 AS | 1,200,000 | +0.81% |
| 290 AS | 1,800,000 | +1.02% |
| 311 AS | 2,000,000 | +0.50% |

From 1 to 311 AS the population grows 16.7 times, about 0.912% per year compounded. The annual rate is the final count divided by the initial count, raised to the reciprocal of elapsed years, minus one. At 0.5% for 310 years, only 563,000 people would remain. At 1%, the result is 2.62 million. These are sensitivity tests. A smooth curve hides epidemics, famines, discoveries and losses of entire communities.

For comparison, [Our World in Data's historical series](https://ourworldindata.org/grapher/population) gives about 503 million in 1500 and 983 million in 1800, or 0.224% annual growth. From 1900 to 2000 the corresponding rate was 1.34%. These are comparisons of scale. Underground communities face different pressures. The draft already has 90% of the present headcount by the working date of the first viable Bubble, 290 AS. **The main demographic question is how the underground world supported this growth.** Food production, energy, fresh water, habitable chambers and succession matter before surface expansion.

### Count people, places and political groups separately

- [Bresme's prologue](../lore/worldbuilding/prologue-before-the-surface.md#canonical-starting-state) puts about 2,000 people near capacity in one cave community. Its internal dispute is about finding room for families. The [old cave account](../lore/locations/touraine/les_grottes_de_la_bresme.md) calls year ten the present. Its 120 residents do not describe the opening.
- The [Paris account](../lore/factions/paris_underground/README.md) suggests roughly 125,000 people spread across ten territories in 300 AS. Treat the size as a claim to test against food and energy budgets. Counting every faction or entrance as a separate place would change density without changing where people live.
- The [Toulouse census of 65 AS](../lore/timeline_quiet_centuries_26-75.md#year-65-as-the-toulouse-census) reports 23,000 people in 147 communities in former France. The same account extrapolates 800 million globally and reports functioning Crystals centuries early. Preserve it as a disputed source. A player might follow an old address and find a sealed hall, a branch of a larger refuge or descendants who moved away.
- The [Paris regional model](../lore/data/regional_survivor_model.json) has 4,996 cells of 25 km. None has a 2034 population or refuge capacity assigned. The [regional envelope](../lore/data/macro_population_envelope.json) estimates the pre-disaster population. [INSEE for Indre-et-Loire](https://www.insee.fr/fr/statistiques/2011101?geo=DEP-37) records 437,866 residents in 1968 and 619,362 in 2023. [Tours](https://www.insee.fr/fr/statistiques/2011101?geo=COM-37261) held 29.3% then and 22.5% in 2023. This helps locate former activity and infrastructure. It cannot tell us which refuges survived 311 years.

## What 40% means for the map

Eight cities was the working example. Their actual number and sizes remain open. The same 800,000 people could be spread across cities of very different sizes.

| Underground metropolises | Mean city population | People elsewhere |
|---:|---:|---:|
| 5 | 160,000 | 1,200,000 |
| 8 | 100,000 | 1,200,000 |
| 10 | 80,000 | 1,200,000 |

The other 1.2 million people equal 600 groups the size of Bresme. That comparison leaves room for small refuges, larger centres and communities split across several sites. It sets no settlement count or spacing rule. The same global count can produce enormous empty regions and several neighbours in one limestone basin.

The founding population is another constraint. For instance, 120,000 survivors grouped in sites averaging 120 people would give 1,000 sites in 1 AS. If half those sites subsequently closed or merged and no others opened, only 500 would remain. Residents could move between them. The 70% loss of life in year one does not establish a 70% loss of sites.

## Isolation varies by relationship

**Decision.** Geography, culture, technology and history determine who can communicate, whose testimony survives and who gets to hear it. Some communities may believe themselves alone, others have fragments of inherited knowledge, and some maintain intermittent contact. These conditions coexist. A message can travel in one direction only. See the [authoring examples](../lore/worldbuilding/community-classification-framework.md#isolation-and-first-contact).

## The world advances before discovery

**Confirmed design rule.** Other communities live on the same timeline as the Hero. They can act first. A player who visits early might meet a teacher. A late visitor might meet the pupil elsewhere and find the school deserted. The first map reveal never rolls a fresh history. See the [community framework](../lore/worldbuilding/community-classification-framework.md#life-before-discovery) and [La Gare du Sud example](../lore/factions/paris_underground/factions/la_gare_du_sud.md#the-return-address).

**Implications for implementation.** Keep local world state separate from each observer's knowledge. Distant populations can advance in batches or at events. Resolve any effect that can reach another community at its due time, even if neither place has been visited. Apply production allowances to the work they govern. An exhausted local allowance cannot freeze independent events elsewhere. A visitor can bring an offer without accepting it on the player's behalf.

### Offline protection follows each governor’s mandate

**Confirmed design rule.** During an absence the wider world keeps evolving. A settlement under player control retains protection according to the autonomy explicitly granted to its own governor. Wider authority increases both opportunity and exposure in the delegated area. The player can keep one camp defensive while entrusting another to an ambitious governor.

**Proposed resolution order**

1. Resolve external events on their own dates. A destroyed bridge, a discovery or a travelling family can change what will be available on return. A neighbouring crisis alone cannot charge the player's stores or accept a treaty.
2. Check which governor held office there when a decision fell due. Apply the powers in force then, the current offline orders, spending limits, reserves and route constraints together. Keep the defensive default when authority is absent. A replacement inherits no dangerous powers automatically. A later grant cannot approve past actions.
3. Before expanding a mandate, show the benefit, the worst credible loss, the warnings to expect, how to limit or recall authority and what staying safe forgoes. Trading discretion alone cannot authorise a war or a binding independence vote. Political escalation must leave dated evidence, including positive signs, even if several stages pass during one absence.
4. On return, distinguish news received from decisions taken. Show who acted, where, when, under which permission and with what result. Keep an unresolved request separate from an expired opportunity. Reloading must never charge a second time.

See [the clerk’s account](../lore/factions/paris_underground/factions/la_gare_du_sud.md#the-price-of-a-reply). Exact powers, protection levels and the conversion from long real absences to world dates remain open. The existing regional orders and delivery checks cover parts of this design. Independent world advancement and multiple simultaneous governors remain implementation work.

### From a mandate to a constitution

**Confirmed direction.** Political settings and their effects grow together. Start with simple autonomy choices. Introduce permissions by area, conditional instructions and eventually constitutions that can evolve through local culture and history. People can develop institutions before the player learns how to influence them. Keep simple orders viable throughout.

**Proposed progression.** Carry one housing decision through the game. Each row introduces a decision the previous controls could not express. The names, triggers and outcomes are examples.

| What the player can decide | Example at the shelter | What becomes politically important |
|---|---|---|
| A simple mandate | Ask me before admitting anyone, or let the governor offer a bed. | A family might move on while waiting. A quick welcome consumes a bed. |
| Separate permissions | Allow temporary shelter and food, reserve permanent housing and citizenship. | Wardens gain influence. Guests can work beside residents without sharing their vote. |
| Conditional instructions | Offer shelter while the winter reserve holds. Refer exceptions to the council. | A storekeeper who measures the reserve can sway migration. An appeal may expose favouritism. |
| Constitutional powers | Decide who may speak for an absent household, hear appeals or change the rule itself. | A group that gains representation can later alter succession, land rights or the limits of the governor’s office. |

**Presentation.** Introduce the next control when a real dispute makes its purpose clear. On the existing settlement sheet, show the current instruction, who can act and the likely cost of declining. Let the player inspect the precedent, competing accounts and affected people on demand. A local proposal should show the old and proposed rule, the deciding body, what changes immediately and what remains uncertain. Offer a safe way to keep the current degree of delegation.

**Autonomous change.** Use the [community framework](../lore/worldbuilding/community-classification-framework.md#living-constitutions) to trace a dispute through a decision and its effects. A resident may change the law without a player command when local institutions allow it. Recheck a pending instruction against the law and the grant in force when it executes. If it is blocked, report the reason and any appeal. A new legal power alone grants no extra offline permission. The [Empty Chair](../lore/factions/the_unplugged/faction_id_card.md#the-empty-chair) illustrates how the same incident can lead to different reforms.

### Foundations before policy detail

D-16 allows the same playable Hero to lose every political right, including any reserved for founders. This requires informed opt-in and warning signs. Declining that exposure protects the player. A founder’s place in history survives a change in office.

| Foundation | What runs today | What still needs to work before removal can ship |
|---|---|---|
| World time | The [calendar](campaign-foundations.md) advances through the accepted absence. Watch can credit 45 seconds while a day passes. Authored communities and harvest replenishment use the full day. | Local work, succession and knowledge must respect the same dates even outside contact. |
| Identity and command | Regional sites store who holds command separately from allegiance. Independence transfers command to the local council. Targeted expansion stops. A stale fortification order cannot spend supplies. | Apply the same check to every civic action, pending delegation and offline order. Preserve personal movement, possessions and relationships without office. |
| Consent and evidence | The player confirms a relay charter. A test can replace the Studio office directly. | Store the permitted risk per settlement, show escalating evidence, then test refusal and complete removal through normal play. There is no live constitutional removal trigger yet. |

### Acceptance cases for the simulation

| Experiment | Expected result |
|---|---|
| Run the same seed and orders to the same date. In one run inspect a revealed location repeatedly. | Opening a view never changes local history, rolls a new outcome or resets the next work period. |
| Let a village teach a pupil before contact. Arrive on either side of the lesson. | The early visitor can see the teacher at work. The late visitor finds the trained pupil. Both histories agree until somebody intervenes. |
| Deliver a letter from an unseen community while the Hero stays home. Repeat with the route broken before departure. | Only a delivered report grants knowledge. Receiving it gives no free path, alliance, trade or reciprocal map reveal. |
| The camp reaches its production cap before a migration starts. | The migrants still travel. An unmandated camp stays defensive. No extra production or unearned knowledge. |
| Two camps face the same request. Only one governor has permission to spend. | Only that governor may spend and only within limits. An empty reserve margin blocks the exchange. The other camp may miss the offer. |
| A governor is recalled before a decision falls due. Another is appointed. | The old mandate cannot authorise the replacement. Decisions already resolved remain part of history. |
| Compare one absence with the same absence resumed from a checkpoint, preserving world dates, orders and local credit. | Each event and authorised debit occurs once. A report reveals only evidence that reached the camp. |
| A family migrates, then the original refuge closes before discovery. | Count each survivor once at the correct location. Preserve knowledge carried away and old clues. Visiting the ruins cannot restore the departed residents. |
| Give two branches the same founding rules and housing dispute, but different memories of exclusion and service. | Their residents can pursue different amendments without player input. The next housing decision reflects who actually won a voice. |
| A petition fails, then succeeds on appeal. Save and reload between hearings. | Only the adopted change applies, once, from its effective date. Old decisions keep their original legal basis. |
| The council restricts resettlement while a governor has a standing order. A later council removes the restriction. | The order cannot override the restriction. Removing it never restores a revoked mandate or expands offline consent. |
| A daughter community loses contact before the parent changes its law. | The daughter follows its own institutions. A later messenger can bring news or inspire an independent reform. |

The rates of upheaval, exact simulation cadence, scope of world generation and which specific communities know of Bresme remain open. These cases describe intended behaviour for future verification.

## What the player could discover

**Proposal for discussion.** Trace the founding group, how its descendants obtained food and protection, and where they lived when sites merged, failed or divided. Test the history against the map. Decide separately what the Hero can learn. A refuge can exist long before a visitor can reach it. A known address may be wrong. People with a reason to hide can refuse contact.

1. Early on, Bresme and the new Studio give the player a reason to care about distance. Preserve the [six 3 km steps](hex-world.md) and the exposed return journey. A sealed intake, an abandoned watch or a piece of unfamiliar weaving can reward exploration immediately.
2. Later, compare a family account to a physical trace. A living settlement might lie well beyond the find. A failed search can still reveal a technique, a dungeon or the fate of a previous expedition.
3. With protected routes and trusted intermediaries, seek a reply. Establishing trade or moving residents requires its own viable route. A defector may carry a technique to people the player has never met. Player-founded branches and later rebellions have known origins and should be counted separately from discoveries of pre-existing communities.

## Decision and test

A single metropolis may contain several factions. Its existence, what Bresme knows about it and whether the Hero can get there are three separate questions. Decide what evidence of distant cities survives in Bresme, how reliable it is and what a player can verify independently.

**Review scope.** The scarcity estimates remain design guidance. The table above distinguishes current mechanics from future acceptance cases. Future playtests should compare the same route and seed, record the first clue, verified encounter and viable exchange separately, and check that a player who stays close to home still has meaningful discoveries. Verify the documentation with `npm run docs:check`.
