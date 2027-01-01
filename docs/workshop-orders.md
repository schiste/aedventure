# Quarry workshops

[Task brief](../tasks/add/workshop-orders.md) · [Regional rules](campaign-region.md) · [Population limits](absence-and-population.md) · [Storage and simulation scale](simulation-scale.md)

## Play a workshop

After the council and flywheel, connect a relay. In **Letters from the quarries**, survey the first district. Teach the first contact staggered turns. Send an ordinary delivery, pause and unload it. Survey twice more on separate study periods until you know 512 neighbours. Repair worn tools if necessary. Write to contact № 1 and open **Workshop orders**. This option needs a first unloading and 512 surveyed people. The original delivery buttons remain available.

Give the first workshop a target of four stones in an empty cart. With rich ore, no extra witness bonus and full tools, these three choices produce different histories.

| Assignment | First shift | Second shift | Lasting effect |
|---|---|---|---|
| My contact | № 1 delivers three | № 1 delivers one | The selected worker keeps the job even when another person could do better. |
| Protect the vein | № 1 delivers three | № 1 delivers one | In a richer workshop an expert can take over. Nobody may dig into the last 16 units. |
| Train apprentices | № 1 sends two and teaches № 2 | № 1 sends two and teaches № 3 | The cart still has four. Two extra stones paid for demonstrations. |

Write to № 2 after training and look for the teacher's number. This neighbour already had an aptitude for metalwork. They now know the same technique as № 1. With rich ore they can deliver four in one shift. Select № 1 again and delegate protection to see the workshop choose № 2. Alternatively, let № 2 finish teaching the last neighbour or carry the practice to a newly surveyed district. Each learner keeps their own aptitude and first teacher. These are work groups of four, with no claims about family relationships or geography.

## A local custom

Once two neighbours learn the same technique through this workshop, practitioners using it here earn one extra Stone when the vein contains 16 or fewer units. The four-Stone limit still applies. Only successful local demonstrations count. The four workers, their [individual abilities](individuals.md) and their teachers determine the effect. Changing the selected contact, closing the game and revisiting an evicted contact preserve the lessons.

## Limits on authority

The target refers to the current load in the cart, including stone already there. A workshop stops at the target. Teaching also stops when everybody in the group knows a method. Unloading after an automatic stop cannot restart work. During an active order an early unloading creates space and postpones the stop. Select **Stand down** to cancel, even if the relay is disconnected. Tuning also stands down the courier.

Each delivery spends one supply above the selected floor and one point of tool life. An active order waits for supplies, repair or ore. The vein recovers four units every fourth connected study period, up to 30. A demonstration needs one sample and at least one saleable stone. An empty trip spends nothing. The workshop uses the actual worker's method, expertise, ore and completed witness comparisons. For equal potential yields, protection favours the nominated contact, then the lowest census number.

A new workshop defaults to work during play. The player can explicitly allow delivery under Gather and Patrol while away. Watch always pauses the census while away. Without that permission, Gather and Patrol continue local study and ore recovery, with no trip, supply debit, tool wear or lesson on behalf of the Studio. The ordinary delivery retains its existing permission under Gather and Patrol. The last workshop trip records the actual shift, worker, pupil if present and stone sent.

A broken road pauses a workshop. Losing the Studio mandate or automation cancels the order at the next simulation step. A connected relay outside the Hero’s authority cannot support deliveries. Restoration of office requires a fresh order.

## Authoring and verification

These proposed gameplay settings operate on existing neighbours. The map gains no settlement sites. The existing `method.turns` entry in [practices](../packages/add-content/src/content/practices.json) supplies the transferable skill and quarry effect. No external service or legacy code runs during play.

[The Rust simulation](../crates/add-core/src/simulation/campaign/census.rs) resolves up to four people per workshop opportunity. The wider population works in aggregate. A taught pupil has a sparse entry keyed by 32-person page, method and teacher seat within the workshop. The mask records each pupil once. The teacher's permanent number follows from the pupil's workshop and that seat. This relationship survives contact eviction. A census wave remains a separate source of teaching. No recursive lookup of earlier teachers is needed.

Run `cargo test -p add-core --lib campaign::census` for direct, apprentice and bulk comparisons. The [benchmark](../scripts/campaign-census-bench.cjs) tests Watch, active-only instructions, consented away work, repeated delivery and a reload before revisiting the pupil. Passing a second, new output path also runs [the phone walkthrough](../scripts/campaign-workshop-orders.cjs) in English and French at 320 pixels. The two browser contexts use separate copies. The original timing fixture and the large recovery save remain untouched.

The current census knows one practice per neighbour. These tests demonstrate transmission, worker choice and storage at scale. Birth, death, kinship and long-distance movement at that scale remain open.
