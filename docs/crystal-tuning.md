# When to Tune at Studio Echo

**Current Chapter I.** Voluntarily suspend the field to improve the Crystal's long-term efficiency. Keep this Hero, this population and its history. The immediate cost is lost coverage, production time and the work of bringing calibrated equipment back online. Continuing to invest without Tuning is viable.

The [simulation](../crates/add-core/src/simulation/campaign/tuning.rs) owns the offer and the [recovery sequence](../crates/add-core/src/simulation/campaign/tuning/recovery.rs). Prices and coefficients below describe [the initial balance](../packages/add-content/src/content/tuning.json). Use the live quote after changing a dependency. Crystal track upgrades, developer balance overrides and a voluntary Tuning are separate operations.

## Make the decision on the map

1. **Identify the next useful place.** A disconnected patch of light cannot open the road. Compare the next protected road segment or workshop to an expedition or a Storage purchase.
2. **Look at the seven sources of mastery.** Another successful journey, a recovered Fragment, a signed tradition or an independent discovery can matter more than another hour. One good day should leave the player with choices. Time spent in a menu has no mastery value on its own.
3. **Choose a phase.** Permanent Resonance and a changeable specialization serve different purposes. Compare the ring prices before and after the change. Switching away from Reach can make a particular ring cost more even as permanent mastery increases.
4. **Account for people.** Check admittance at Bresme, underground beds, the evacuation route and the restart stock the Studio will need. Recall crews and finish commitments first. If you have nowhere safe to send someone, postpone the shutdown.
5. **Commit deliberately.** A preview makes no political or physical commitment. Buying a room, provisioning a place, refining or mastering spends resources immediately. Confirming Tuning starts a multi-phase transition. Save and return mid-process without reissuing the order.

## Permanent reward

The seven point sources sum once into the award for this cycle. **M** is the cumulative mastery integrated at earlier shutdowns. **P** is the current offer.

```text
new mastery = M + P
permanent Resonance = sqrt(1 + new mastery / 100)
field budget = stored Bassline × 0.36 × polish factor × power factor
               × permanent Resonance × phase factor
```

The previous effective permanent value is a floor. A legacy gain without recorded mastery can be converted by inverting the square root. Check the [simulation field calculation](../crates/add-core/src/simulation.rs) and [the road quote](../crates/add-core/src/simulation/campaign/road.rs) together. The same field coefficient governs both. Tuning does not also multiply the production of all three bands.

| Source in offer order | Chapter I award | What prevents duplication |
| --- | --- | --- |
| Frontier | 7 per additional ring of peak reach | Compare with the highest banked peak |
| Depth | 6 per new level of banked depth | Only the improvement on the previous record counts |
| Journeys | 10 per successful Bresme journey | A new successful return must occur |
| Mastering | 14 per paid investment | Each uses Harmonics and the next price increases |
| Fragments and Refinement | 6 per newly delivered Fragment, plus 4 × Refinement × investments this cycle | Holding an old Fragment gives no fresh delivery credit |
| Practice and tradition | 8 per additional distinct method across both registers above the recorded best and per additional upheld Fair tradition | Repetition by another person preserves a method without claiming another first |
| Stability | floor of 3 × ln(1 + stable production seconds / 300) | Requires crew, positive Bassline generation, no brownout and reach of at least three. Uses production seconds with diminishing returns |

A cycle needs a positive offer. Later cycles have a 180-second eligibility delay. The delay does not make an empty Tuning productive. A new duration or phase rating must survive save/load and replay at the same credited time before it is used for a payout.

### Phase choices

| Mode | Available through | Effect |
| --- | --- | --- |
| Natural | Default | Apply permanent Resonance with ordinary recovery |
| Reach | Mastering, Refinement or the currently active Reach phase | Multiply the field coefficient by 1.10 |
| Reprise | Known practice at the Studio, recorded chronicle progress or the currently active Reprise phase | Double the dedicated restart rate |

This is a first qualitative choice. Future material responses to instruments, performer traditions, neighbouring formations and long-term acoustic history are open research directions. The choice of a mode establishes no claim about sentience, reproduction or a hidden purpose.

## A reproducible decision

Measure the unpolished field at full power, without relays or specialized phase, after restoring Studio Echo. The six [terrain sums](../crates/add-core/src/simulation/campaign/field.rs) are 6, 10.05, 14.95, 13.2, 15.8 and 18.4. The cost of a ring is the cumulative sum divided by the combined field coefficient.

| Radius in hexes | Initial Bassline needed | After 100 mastery in Natural |
| ---: | ---: | ---: |
| 1 | 16.67 | 11.79 |
| 2 | 44.58 | 31.53 |
| 3 | 86.11 | 60.89 |
| 4 | 122.78 | 86.82 |
| 5 | 166.67 | 117.85 |
| 6 | 217.78 | 153.99 |

At the original 90 cap, ring four requires at least 87 whole mastery in Natural. With 80 it still costs 91.51. Ten more points from a successful journey bring that to about 89.07. Alternatively, buy the first Storage upgrade for 20 Bassline and two Chorus when available. It raises capacity to 150. Spending from a full 90 reserve leaves 70 and can endanger the road during refill. Inspect the live hold and decay before committing. A relief expedition, an appointment or a recruit in transit can change the best decision.

**Balance concern.** Three storage levels raise capacity to 270, exceeding every starting ring cost on the current six-ring terrain. A wider atlas is not equivalent to a functioning wider Bubble. Beyond Chapter I, test the value of recurring demand, difficult terrain, relay investments and additional field regions before inferring an endless expansion curve.

## Evacuation, Silence and restart

The [world rules](../lore/the-truth.canon-draft.md#surface-rule-and-its-exception) distinguish deep protection from sound. An underground room has protection from the Filter and needs its own continuous sound. Drums or speakers alone cannot make exposed surface beds safe.

* The plan counts Crystal crew and current yard residents. Local-first uses protected rooms before requesting places at Bresme. Send-first uses available Grotto places before local beds. The Hero directs recovery. Chapter I handles groups, taking cultural contacts from the end of the resident register, then from the end of the named crew register until all travellers are accounted for. A named placement now overrides the automatic order. Unpinned people fill the remaining routes. Detailed family negotiations remain future work. See the [rehearsal](../tasks/add/bresme-rehearsal.md).
* A persistent room costs eight Stone and adds two beds, up to 20 rooms. Admission starts at four places plus signed standing and temporary provisions, capped at twelve. Eight Chorus supports one additional place for this Tuning. A journey requires a continuously open road and enough current Bassline to hold it. A fully local plan can proceed without that journey.
* Idle at home with a staffed Studio, no overlapping travel, construction, incompatible work or parties away. The engine can also reject cooldown, no points, unprotected people, a broken crossing or inability to store the restart target. A safe refusal leaves all people, orders, stock and progress where they were.
* On confirmation, the plan freezes, the cycle advances, standing orders return to Watch and regional operations stand down. People headed for Bresme travel before the field falls. At the transition into Silence, bank mastery and cultural exchange once, release temporary reservations, empty the three band pools and withdraw the Bubble. The workshop, mix console and research booth become inert shells. Re-attune them with Chorus.
* After the 12-second interruption, recharge to the first ring for an entirely local population or the protected road threshold for evacuees. The forecast assumes the base source without relay assistance. The initial dedicated rate is 1.5 × (1 + 0.15 × local sheltered people + 0.05 × previous recoveries capped at eight). Apply the Reprise factor where selected. Then multiply the restart rate by one plus the strongest matching object bonus in the [affinity table](../packages/add-content/src/content/tuning.json), expressed as a fraction. The [playtest guide](world-implementation.md) lists the four objects. A return journey completes the recovery. Protect the same people through all four phases and settle excess credited time only once.
* Travellers carry practices and explanations. Bresme can acquire a new method, hear the hat story or receive a correction. Total standing stays between −3 and +3. Each new method adds one. An uncorrected rumour costs one until corrected. The next household invitation costs 6 minus standing in food. A practice learned abroad can re-enter through an arriving household or musician. The crew's Vibes quote is a separate system.
* A Tuning is no longer an automatic generation change. The earlier settlement, elected branches and knowledge remain part of the world. Check the individual season resets for recordings, Fair, equipment, band promises and dungeon progress. An old story receipt remains evidence even when a temporary benefit ends.

## Where the design came from

The [earlier specification](../legacy/add/mechanics/specifications.md#312-resonance-calculation-draft) used the current multiplier, performance pairs and a lethal roster reset. In the previous Chapter implementation the time factor jumped by approximately 41%, 22% and 15% at 15, 30 and 45 minutes respectively, holding the previous run fixed before clamping. The older penalties rewarded watching the clock. The current model gives new information, material investments, working settlements and route milestones a direct effect on the timing choice.

[NGU Idle's rebirth guide](https://sayolove.github.io/ngu-guide/en/chapters/campaign-1/#rebirths) and [community breakdown](https://github.com/jshepler/jshepler.ngu.mods/blob/publish/source/ImprovedNumberBreakdown.cs) describe opposing incentives from repeatable boss experience, training cost reductions and improving the current and previous factors of NUMBER. [Pecorella's survey](https://www.kongregate.com/en/pages/the-math-of-idle-games-part-iii) contrasts lifetime, best-run and per-run curves. Aedventure uses cumulative mastery, first records, renewable work, and the very tangible cost of moving people.

The independent early decision study compared three options in 4,050 deliberately chosen circumstances. Storage was fastest to fund ring four in 3,086, immediate Tuning in 752, and waiting in 212. That study used hypothetical investment and timing, omitted stabilization and assumed safe evacuation. Its distribution measures neither player preferences nor the balance of this revised game.

## Verification

Run `cargo test -p add-core --lib campaign::tuning` and the complete `cargo test -p add-core --lib campaign` before rebuilding the browser. Exercise a local plan and an evacuation, an unaffordable purchase, a route loss before confirmation, reopening the save halfway through each phase, a household correction and a pending governor petition. Check mastery, projected cost at all six rings, standing, branch ownership and the same working residents after return. See [the task](../tasks/add/living-world.md) for the current verification record.
