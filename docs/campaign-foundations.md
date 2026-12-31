# Campaign foundations

This design covers priorities 0–2 of the [primitive register](primitive-register.csv). The register preserves the pre-change baseline. The [older delivery plan](core-mechanics-plan.md) uses G numbers for feature groups. Those numbers do not specify implementation order.

## 0 · Preserve one playable game

The campaign opens at /app/. Classic has separate saves. Chapters describe story arcs. The default runtime keeps the same Hero, worker, map and save through an arc. Story choices, movement, Tuning and the economy use Rust state. Preserve the route in [the world contract](hex-world.md) and never depend on a UI-only restriction.

Keep an uncommitted checkpoint distinguishable from a paid receipt. An interrupted advance may replay from its input exactly once. A paid report blocks play until the player acknowledges it. Dismissing a report must persist before navigation or an immediate reload. A stale browser must not overwrite the winning checkpoint. Imported worlds must never silently lose power at the Studio because an older save omitted the office.

## 1 · One timeline with different rights to act

The browser samples elapsed seconds. The Rust calendar drives weather, expiry and the authored communities. The production clock drives stores, local shifts and authorised orders. Travel has its own costs, with 60 units for a 3 km crossing and 10 for a local step. The default one-second walking animation is presentation only. Rest and exposure use their existing conversions. No rebalancing of lifespan or survival is implied.

An absence has a single budget. The browser stages elapsed time against the last committed checkpoint. Extending an interrupted interval does not buy a second allowance. A sequence of offline advances without resumed play shares the same production ceiling. Real resumed play starts a fresh interval. The world still changes beyond the production ceiling. The report explains the credited work and its limits. Never expose the contents of an unseen community as a side effect of a private shift.

On ties use the existing campaign order. Resolve Tuning recovery, advance the calendar, then production and upkeep, staffing and dispatch, travel and expeditions, followed by regional orders. Finish with the unpaid calendar remainder. The chronology of hidden local work belongs to its own period boundaries. UI reads cannot advance those boundaries.

## 2 · Identity and action contracts

A person, a settlement, an office and a workplace are distinct. Current seats, display names and array offsets alone are insufficient evidence of identity. Resolve the generation on both reservation and settlement. A person occupied by an escort cannot take a second post or teach at home. Political appointment can coexist with a day job as designed. A place can retain its allegiance while its commander changes.

The existing world relationship graph records current roles. Keep identity stable across Tuning, record successors separately and retain historical participants in the journal. Make a choice by resolving the actor and subject, checking current permissions and stock, reserving exclusive capacity, applying the change and recording the outcome. A failed operation may explain the blocker but cannot allocate resources, transfer gear or create a history entry. Data authors use the existing rule pack and command vocabulary. A UI quote never conveys authority.

## Regression routes

After rebuilding the worker and bundle run the following from the repository root.

```sh
node scripts/campaign-resume-smoke.cjs
node scripts/campaign-town-smoke.cjs --musician
node scripts/campaign-region-smoke.cjs
node scripts/settlement-smoke.cjs --worker
node scripts/world-content-smoke.cjs --worker
node scripts/campaign-crossing-smoke.cjs
```

[Acceptance brief](../tasks/add/campaign-foundations.md) · [Community authoring](settlement-authoring.md) · [Offline limits and constitutions](settlement-scarcity.md)

## What is saved

| Field | Meaning | Writer |
|---|---|---|
| `world.elapsed` | Calendar seconds. Community work, climate, temporary knowledge and wild harvest replenishment follow this clock. | `advance_world` |
| `clockSeconds` | Credited simulation time. A productive mill uses this clock. | Rust production and travel |
| `campaign.absence` | The current or last receipt. Its ID, calendar start, elapsed time, open flag, cap and rate survive export. | `engine/clock.rs` |
| `lastOffline`, `lastPatrols`, `ledger` | Cumulative totals for that receipt. Never sum successive snapshots of the same receipt. | `campaign_tick` |
| `at`, `until`, `receipt`, `acknowledged` | Device checkpoint date, optional staged end, unread paid interval, or acknowledgement awaiting worker confirmation. | `checkpoint.ts` and `campaign.ts` |

For total elapsed time *t*, paid seconds are the smaller of the simulation limit and `min(t, cap) × rate`. Apply only the difference from the previous total. Freeze the terms on departure. A spring adds 60 seconds to the Watch cap. A new Watch without springs, Gather and Patrol grant at most 45, 2,340 and 24,480 production seconds respectively. The calendar advances for the entire accepted absence. Production slices retain their original ordering. Approximate floating point resource totals can differ in the last decimal across slices.

A device stages the exact input and end time before resuming a saved campaign. If interrupted before payment, repeat from that input through the later of the two ends. After payment, reopen the same report until acknowledged. Persist the receipt ID synchronously on dismissal, then close that interval in Rust. Replaying a matching acknowledgement is safe after an immediate reload. A different or closed ID is refused. Hold must finish saving before dismissing an active March warning. Short silent intervals close on the next active tick or accepted action. The shared host owns its own receipt and handles Dismiss there. Receipt acknowledgement grants no attendance, work or story progress.

Example from the opening Watch save after recruitment, using the compiled runtime and an export/import between calls.

| Elapsed input in seconds | Calendar advance | Credited work |
|---|---:|---:|
| 3,600 | 3,600 | 45 |
| 60 + 3,540 | 3,600 | 45 |
| 1,800 + 1,800 | 3,600 | 45 |
| 86,400 | 86,400 | 45 |
| 28,800 + 28,800 + 28,800 | 86,400 | 45 |

## Author and developer contracts

- Keep the person's generation in a staffing order. For example, `{"town":{"assign":{"person":0,"generation":1,"lot":5}}}` addresses the original occupant. Passing the craft on invalidates this order. A vacant post uses `null` for the lot. Use the same key on a lesson, political appointment and escort. An elder can still teach from their retained practice.
- A household occupies slots 0–7. The band starts at 8. Resolve live capabilities with `Town::person`. Fresh founding chairs have a separate pre-council travel check. Exposure on return belongs to the reserved generation. A substitute receives none of it.
- Rebuild current assignments at campaign sync. `assignedTo` represents a workplace or a mission, `governs` an office. A contacted community contributes its people by cell and stable content seed. Unseen people remain outside this public graph. The distant census retains its compact waves and exceptions.
- Preserve the existing compiler transaction for an authored rule. Validate its revision and guards, then apply on the candidate state. A rejected rule does not publish its candidate. Use `engine::Charge` to reserve a stock balance until settlement. When a command also needs the whole town, calculate the checked balance once and install it after the other checks succeed. A protected reserve applies only where the underlying order calls for it.
- Recheck Studio authority on dispatch and delivery. A lost mandate withdraws an ordinary escort and returns its escrow once. A spent guard retains its existing cost. Recheck local office rights on appointment. Pre-office imports infer the original rights only when **every** site omits the field. Explicit vacancies and councils stay intact.
- A piece has one serial, wear value and origin. Wear and Stow change its custodian between the Hero and bag. Check the current custodian before transfer. A second Stow cannot create a new item, change its origin or record a second success.

## Remaining acceptance work

For the shared calendar, journal and census implementation, read [Following a night in Touraine](absence-and-population.md).

The [Bresme exchange](musician-passage.md) now carries a named musician and a stowed piece through Tuning and back, with an onward lesson. These stages establish shared rules where there are live consumers. Track the wider targets by the IDs in the register.

| IDs | Current boundary | Next proof |
|---|---|---|
| A04, G1a | The departure mandate, timed public events, household and relay history survive reload. Work and calendar deadlines share a conversion. | Extend the governor trace to independent governments and compare long segmented returns across concurrent decisions. |
| A05, G1b, G1c | Household, musician and office checks share a resolver. Foreign inhabitants still have a local simulation. | Extend the Bresme result to independent expeditions with arbitrary hosts. Recheck the weakest traveller on both legs, including rescue. |
| G1e, G3b | The Hero persists independently of command rights. Regional and authored transactions check live stock. | Exercise complete loss of authority while travelling and quote expiry under changed conditions across every activity. |
| G4g, G5a | Personal gear has custody. Existing authored rules and tasks still use the common dispatcher. | Extend the Tuning loan to independent expeditions and foreign recipients. Add a two-camp teaching and recovery scenario entirely as data. |

The browser checkpoint check detects an already changed save. It cannot provide a transactional lock across truly simultaneous tabs. The community calendar uses signed 32-bit whole seconds and advances individual local periods. Invalid durations and advances beyond that representation are refused. Measure multi-year catch-up separately before changing that representation. No live multiplayer deployment, population distribution or constitutional reform is implied.
