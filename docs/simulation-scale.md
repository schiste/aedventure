# Computing a living world

Read [the design record](living-world.md) and [the current simulation modules](campaign-modules.md) first. The live game uses one local Rust simulation in a browser worker. The target of hundreds of thousands of persistent individuals is an engineering direction. A world of this size has yet to run through the full game.

## What changes and when

Separate the world's calendar, elapsed real time, playback and production entitlements. In Chapter I a game hour is 60 ledger units. The default manual walk plays one hour in one second. A six-step trip charges six hours of exposure accounting and advances dated reports, without manufacturing six hours of worker output. A 24-second settlement shift operates on credited production time. [The offline clock](../crates/add-core/src/simulation/campaign/engine/clock.rs) limits each absence by order, then multiplies by its fraction. A comparison between split and single runs must start with the **same credited work**, since two separate absences may receive two allowances.

| Question | Preferred frequency | Implementation boundary |
| --- | --- | --- |
| What did a child inherit? | Once at birth | Chapter I models generational succession with two dispositions. A complete family model needs birth dates, parents and a distinction between inherited traits and later expression. |
| What do they practise? | Finishing work, a lesson, an encounter, a gathering | Current household work, [rehearsals](campaign-town.md) and contact events. Ordinary survival doesn't require waiting for a technology clock. |
| Who has spare time? | At changes in work, security or provisions | The chapter checks eligibility at shifts. Later, integrate an unchanged rate until a threshold or interruption. |
| What did they learn? | A real attempt, observation or encounter | Keep the actor and originating evidence. A copied explanation can circulate successfully while being false. |
| What became a tradition? | Replication, family succession or migration | The chapter tracks particular practices, votes, signers and testimony. Independent cultures, languages and their whole histories remain future work. |
| When does politics change? | Connected regional turns and explicit choices | Notice successful service and escalation before a vote. Orders have distinct permissions. Preserve a blocked petition through an absence. |
| Who is in danger? | Movement, field or route change, deadlines and commitments | Always resolve protected seats, exposures, interruptions and permission checks accurately, even without an observer. |
| What do we draw? | Camera, zoom and frame | The view may sample crowds and paint movement. Never let a zoom, inspection or animation frame advance authoritative random state. |

Danger, stability and discovery can overlap. A famine can end a class and trigger an invention born of necessity. A long peace can bring repeated rehearsals with little novelty. Partial contact can keep distinct approaches alive until a festival gives people a chance to combine them. An isolated apprentice must retain the opportunity to invent something. Excessively frequent contact might suppress diversity, but this depends on what happens at meetings.

## A minimal model for believable discoveries

Give inheritance, culture and knowledge the common operations of copying, variation, expression, selection and loss. Keep their rules separate. An aptitude can make a particular technique easier. A household determines which instrument a child first encounters. A new instrument can change which aptitudes matter. An elder who cannot play a long shift can still teach.

Store a method once with parents, version, requirements and demonstrable effects. Associate each practitioner with mastery, teacher and ability to perform or teach. A defector can carry that version, improve it abroad and teach a visitor the variant. A book can outlast the last practitioner without producing a master by itself. Shared versions need no new record until something consequential changes.

Separate **event → observation → explanation → retelling → player hypothesis**. Never award three independent observations when the town crier, an inscription and a teacher all quote the same witness. Preserve contradictory explanations and offer a way to try a controlled comparison. The player can apply knowledge from a previous campaign without an artificial ignorance gate. Costs, commitment and irreversible risk warnings remain reliable even if a narrator is wrong.

The current notebook has a small method vocabulary and bounded evidence per person. The [existing report store](../crates/add-core/src/simulation/campaign/engine/knowledge.rs) and [narrative rumours](../crates/add-core/src/narrative/knowledge.rs) serve different purposes. Neither represents the complete future provenance graph. Routing all reports through an owner/subject overwrite would erase competing accounts.

### Lessons from Creatures

Steve Grand and Dave Cliff describe interacting artificial genetics, biochemistry, drives and learning in *Creatures* (Autonomous Agents and Multi-Agent Systems, 1998). One useful lesson is how few moving parts a player needs to see. An animal approaching food can reflect an inherited disposition, a present need and a learned association. Watching a familiar behaviour change under controlled conditions makes the underlying complexity discoverable. That work addressed a much smaller active population. The browser experiment below tests a separate scheduling idea.

For Aedventure, design an ordinary action with several plausible causes. A drummer repeatedly arriving late might be poorly rested, crossing an unsafe road or following a custom of waiting for another performer. Can a player test one explanation without changing the others? Can a visitor adopt that custom without sharing the drummer’s disposition? Introduce a new causal variable only when it creates a testable distinction or a meaningful tradeoff.

**Direction for the shared population model.** Assign dispositions at birth. Evaluate condition and learned skill when a performance matters. Treat culture as what the group rewards, repeats, teaches or suppresses. A workshop that hires only fast drummers affects who meets whom. Its tradition might then favour techniques adapted to that group, influence who is recruited next, or leave it ill equipped for a new instrument. A mixed group might instead discover a new arrangement. Preserve overlapping outcomes. A family, creed or profession must never determine a person's ability to lead or invent.

## What can be computed less often

1. **Keep persistent identity.** Represent ordinary state in dense arrays and rare exceptions by stable ID. A person belongs to several shared rosters. A family of 10,000 needs one roster. Copying all 9,999 other members into each person's list would create 99,990,000 directed entries before the first conversation.
2. **Integrate stable work.** Maintain a workshop's summed rates. Advance unchanged output by rate × elapsed time. Stop first at the earliest consumption limit, capacity, illness, arrival, departure, weather transition, Bubble threshold or scheduled interruption. Settle the prior interval before changing contributors.
3. **Schedule opportunities locally.** Keep regular shift buckets and a queue for one-off deadlines. Resolve ties by time, effect phase and stable ID. Stage message delivery to avoid crossing a continent in one tick. Where attempts have independent rates, sample a combined next event and choose an eligible actor weighted by their contribution. Recalculate accumulated opportunity at rate changes. A promised meeting or a coordinated rehearsal still needs its actual appointment.
4. **Preserve rare outcomes.** Sampling may decide which ordinary conversation takes place. Record a consequential discovery when it occurs, with the actual participants. Never choose a culprit retrospectively. If an event is investigated, preserve its sources even after routine log entries expire.
5. **Use geographic dependencies.** Index roads, expeditions and settlements by the hexes that protect them. Losing the third road cell can interrupt recruitment without rechecking unrelated workshops. A large crisis must settle in ordered batches, with a resumable checkpoint if needed. Pause when consent is required.
6. **Keep observation independent.** A distant army and its nearby formations must agree on supplies, casualties, travel and history. Key future random draws by seed, entity, event and occurrence so inspecting one workshop cannot change another. The current game already has saved streams and deterministic weather. A new scheme requires replay tests before migration.

## Bounded browser experiment

The [independent Rust experiment](experiments/experiment.rs) compares scanning every person per shift with recalculating individual contributions only at scheduled contacts. It uses 20 people per workshop, a fixed seed, a directed ring of workshops and one staggered contact per workshop every 60 shifts. A heavy workload changes that interval to six shifts. Occasional exchanges use the next workshop. A person stores an ID, aptitude, tradition, technique, belief, teacher, encounter count and source. This model omits navigation, full genealogies, combat, politics, networking, checkpoints, rendering and game content.

Eight hours under Patrol gives 24,480 production seconds at 85%, equivalent to 1,020 whole shifts. At 500,000 people a scan evaluates 510 million contributions. The scheduled version handles 425,000 contacts and settles 25,000 workshops at the end. Raw arrays cost 32 bytes per person and 16 bytes per workshop, or 16.4 MB total for that case.

The initial standalone measurement used single-threaded WebAssembly in a Web Worker on a Linux AMD EPYC 9V74 host. Times below are medians in milliseconds, rounded. Only time advancement was measured. Chromium 148 and WebKit 26.4 were desktop browser engines.

| People | Engine | Full scan | Scheduled | Scheduled at 10× contacts |
| ---: | --- | ---: | ---: | ---: |
| 100,000 | Chromium | 187.5 | 1.7 | 17 |
| 100,000 | WebKit | 215 | 2 | 16 |
| 500,000 | Chromium | 1,462.9 | 33 | 164.8 |
| 500,000 | WebKit | 2,133 | 24 | 249 |
| 1,000,000 | Chromium | 4,605.7 | 77.4 | 827.5 |
| 1,000,000 | WebKit | 5,459 | 59 | 623 |

[Run the comparison](experiments/run.cjs) from the repository root with installed project dependencies, Rust, the wasm target and Playwright's browser runtimes. It writes the binary and raw results only under ignored temporary storage. A custom browser path can be supplied in `WORLD_BENCH_EXECUTABLE`.

```sh
rustup target add wasm32-unknown-unknown
npx playwright install chromium webkit
mkdir -p tmp/living-world
rustc --edition 2021 --target wasm32-unknown-unknown -C opt-level=3 -C strip=symbols -C panic=abort --crate-type cdylib docs/experiments/experiment.rs -o tmp/living-world/experiment.wasm
node docs/experiments/run.cjs chromium
node docs/experiments/run.cjs webkit
```

Per condition the runner takes nine scheduled trials, three ordinary scans or one heavy reference scan, and one five-part advancement. It compares the final scheduled arrays and split arrays byte for byte with the reference and checks contact counts. This equivalence relies on additive uncapped production with piecewise constant rates. Heavy activity alone exceeds today's [80 ms runtime and 100 ms worker p95 targets](../performance/add-budgets.json) at 500,000 people. Median results cannot certify a tail-latency target or a phone.

## What still needs to scale

* First exercise the real game with a small school, a breakaway camp, an elder and a disputed claim. Check a single rare inventor as well as majority behaviour. Compare exact saved states after equivalent time partitions. Compare sampled changes across many seeds for distribution and preservation of rare events.
* At 10,000 people vary the rate of contact between schools, holding other inputs fixed. Measure independent inventions, variants lost, convergence and the survival of a minority method. Test a cohort of similar specialists and one with different training. Do not prescribe an optimum.
* On phones and desktop measure 100,000–500,000 under repeated saves, a festival, a simultaneous Bubble collapse and long archives. Report cold load, memory peak, tick and catch-up p50, p95 and worst case. The existing [local saves](../apps/add-rpg/src/browser/campaign/campaign.ts) use JSON and browser storage. At these sizes use versioned binary pages in IndexedDB with committed checkpoints, a previous manifest, quota handling and portable backups. Send only the visible subset to the interface.
* Shared worlds would need a server clock and authority per region, handoffs with dated unique IDs, retry deduplication and one authority per contested battle. A shared world keeps advancing while a player is away. Orders affect that player's policy and protection. Never send hidden world truth to an untrusted client.

## Research behind the choices

[Derex and Boyd](https://pmc.ncbi.nlm.nih.gov/articles/PMC4801235/) found that in one six-person discovery task, 58.3% of partly connected groups and no fully connected groups found both advanced branches. The result motivates comparing different contact patterns. [Weaver et al.](https://pubmed.ncbi.nlm.nih.gov/17484607/) give a reason to distinguish repeated testimony from independent evidence.

[Victoria 3's employment work](https://forum.paradoxplaza.com/forum/index.php?threads/1570277/) illustrates the cost of fragmenting groups. [Factorio's belts](https://factorio.com/blog/post/fff-176) and [radar](https://factorio.com/blog/post/fff-421) illustrate invariant state and local updates. [Rez Graham](https://www.gameaipro.com/GameAIProOnlineEdition2021/GameAIProOnlineEdition2021_Chapter02_Efficient_Event_Based_Simulations.pdf) describes event-driven game simulation. [SimPy](https://simpy.readthedocs.io/en/latest/topical_guides/time_and_scheduling.html) documents deterministic tie ordering. [MDN](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria) explains origin quotas and eviction.
