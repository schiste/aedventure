# Campaign systems and authoring APIs

## Brief

A player should see the season, local conditions and likely harvest before starting work, keep a significant decision after the activity log rotates, and resume the same jobs and relationships after loading.

Rust in add-core owns all decisions and time. The existing worker projects a forecast through Horizon and supplies history to Recordings. Keep existing story IDs for field work, expeditions, crew, hearings and regions. Extend the simulation content family with calendar, weather and field rules. Preserve the six one-hour steps from Bresme to Studio Echo, the existing paid return legs and Watch restrictions.

Check a closed route with one broken link, a denied start, cancellation without spending, a split trip, a forecast across an epoch boundary, and a hearing after journal rotation and reload. Run `cargo test -p add-core --lib simulation::campaign::`, the ADD app typecheck and design checks. Follow up with long campaign tuning and phone observations.

## Internal contracts

Start at `crates/add-core/src/simulation/campaign/engine.rs`. Its child modules extend the saved World and keep policy parsing private. Contracts stay inside Rust. The browser only needs the public projections in add-protocol. There is no message bus, extra process or second authoritative copy of the game.

| Module | Entry points | Invariants |
| --- | --- | --- |
| `simulation/tasks.rs` | `Timed::progress`, `schedule`, `advance`, `cancel`, `fraction` | Validate before calling the payment closure. Taking a completed slot grants the right to settle once. Construction supplies paid work units and recruitment advances a list. A cancelled active job leaves its unspent pack available. |
| `engine/tasks.rs` | `Permission::allowed` | Active work pauses offline. A delegated expedition pauses on Watch. Recall converts an outward job to a paid return leg and retains its earned fraction. |
| `clock.rs` | `from_minutes`, `budget`, `next_step` | One game hour costs 60 world units. Both rescue and movement advance world time. Covered recovery uses its own conversion. Only credited productive seconds count during catch-up. |
| `climate.rs` | `World::forecast(cell, after)` | Pure lookup by saved seed, region and calendar time. No gameplay RNG draws. Current and next weather can be identical. Older saves default to climate seed zero. |
| `effects.rs` | `Facts::evaluate` | Select a stat and evaluate typed predicates against one snapshot of facts. This layer prices work. Existing world-action gates and narrative effects still own their mutations. |
| `modifiers.rs` | `Modifiers::apply`, `resolve` | Accumulate in a temporary builder. Persist only the resolved numbers and their sources. |
| `history.rs` | `World::record`, `latest` | One ID sequence. On eviction, keep hearings, recording choices, council decisions, retunings, succession, founding, pacts, truces, captures and gear victories. Entries appear once. No reconstruction of already lost events. |
| `relations.rs` | `relate`, `target`, `retire` | One target per subject and role. Refresh live staff links from roster state, including reciprocal duets. Retuning preserves living relationships, lineage, gear ownership and origin. Former occupants remain in history. |
| `knowledge.rs` | `survey`, `report`, `relay`, `known` | Evidence expires independently of log rotation. Relaying cannot refresh its lifetime. |

## The living settlement

| Domain | Source of truth | Replay boundary |
| --- | --- | --- |
| [Learning](../crates/add-core/src/simulation/campaign/town/learning.rs) | A practice records four observations, four methods and the sources of those methods. Claims and the Hero’s own theory travel separately. | Recheck the teacher, pupil, generation and cost. Teach once. Practice on spare shifts and exchanges at gatherings have separate triggers. |
| [Governor](../crates/add-core/src/simulation/campaign/region/governor.rs) | The chosen relay and named signer hold one mandate. | A petition waits for a decision. A vote needs explicit absence consent and Patrol to continue offline. A successor cannot take over an unresolved ballot. |
| [Tuning](../crates/add-core/src/simulation/campaign/tuning.rs) | The simulation computes the offer from current field costs, records, people and routes. | At confirmation seal the amounts and suspend competing commands. Settle mastery and migration once at the end of evacuation. |
| [Recovery](../crates/add-core/src/simulation/campaign/tuning/recovery.rs) | The saved phase, remaining seconds, reserve goal, rate and headcounts drive the transition. | Take time from the same credited budget as production. Resume at the next boundary with any remainder. Save phase transitions in the browser. |

The browser displays costs and submits intent through the worker. A stale
offer confers no authority. See [the calculation](crystal-tuning.md) for
player consequences and [the test record](../tasks/add/living-world.md)
for replay commands. Keep creator hypotheses out of the protocol and
of the content bundled for players.

## Tuning a rule

Edit `packages/add-content/src/content/simulation.json` and rebuild. Calendar arrays use spring, summer, autumn and winter order. Daylight intervals include sunrise and exclude sunset. Each weather pool contains relative weights. A zone is a block of axial coordinates centred around the Studio grid. The starting balance uses seven days per season, six-hour forecast windows and a width of sixteen cells.

Harvest duration is set at commitment in milliseconds before existing speed adjustments. Yield grade uses conditions at completion. A paused task retains its remaining work while time and weather may advance. The quote assumes uninterrupted progress. Test both sides of each deadline.

A rule can combine `all`, `any`, `not`, season, weather, daylight, report, specialist, regional and terrain facts. For example, this is a possible additional rule, disabled by default.

```json
{
  "stat": "harvestTime",
  "when": { "all": ["specialist", { "weather": "fog" }] },
  "source": "weather",
  "effect": { "percent": -5 },
  "stack": "strongest"
}
```

Source keys form stacking groups. Replace is the default. Strongest keeps the greatest absolute magnitude and the earlier value on ties. Diminishing adds half of each subsequent contribution rounded toward zero. A change of operation replaces the old operation. Independent additions run first, then percentages compound in first-source order with rounding at each step. Overrides apply last. Clamp once to the stat range.

For a new stat, add a typed target, collect the facts in its owning domain, and call the same evaluator from the quote and settlement. Extend protocol labels in both languages for new displayed sources. Keep high-impact mutations and authorization in the domain handler.
