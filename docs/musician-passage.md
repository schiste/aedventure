# A musician returns from Bresme

**Playable design.** The player can choose who brings a custom home while the Bubble shuts down. Studio Echo remains at (0,3) and Bresme at (6,0). The Hero stays at the Studio. The traveller is a named member of the band. This extends the [first musician scenario](core-mechanics-plan.md) and [shared foundations](campaign-foundations.md).

## Play the exchange

1. Reach the first council and open the Yard. Build and staff the School. Train a resident in Staggered turns. In Study, select a drummer and take that lesson from the resident. Keep the resident's name and the drummer's original account of the hat in mind.
2. Open the Tuning review at the Studio. Under **Choose each destination**, explicitly send the drummer to Bresme. Automatic evacuation still works, but never volunteers a teacher. Choose the drummer under **Exchange teacher**. Leaving **No exchange** selected preserves the original trip.
3. Choose between clapping by hand and lending a stowed, serviceable item. The review shows total exposure and recovery time. For an equipment run, build and power the workshop first. Forge a stagehand's belt with one scrap metal and stow it. Other gear works too. A loan costs one durability point, including the last one. The Hero keeps ownership. Cancel the exchange or change the teacher's destination before confirmation to release the plan free of charge.
4. Provide enough beds and invitations, restore the road if necessary, and confirm the Tuning. Watch takes over. The party travels on the existing route. At Bresme the visiting teacher shares methods and testimony. The pupil develops Soft return. The drummer takes a different lesson home.
5. On return, open the rehearsal notebook in Study. Offline Watch pauses the existing safe recovery window. Stay in play or authorize Gather or Patrol to let that time run. The notebook shows seconds remaining. Select another performer to learn Echo roll call from the rested drummer for one note. A holder working at the School adds one unit of work. The method also counts towards performance. Invite the pupil for Soft return or let Bresme keep it and recommend another recruit. A controlled comparison of brass and hats still works independently.

**Proposed local custom.** Classes underground take attendance twice because the echo has a habit of enrolling. A silent beat between names keeps the tally honest. The custom makes no claim about the origins of the Crystals. A drummer may return better at teaching and still be completely wrong about the hat.

## Behaviour and storage

| Boundary | Authoritative effect |
|---|---|
| Review | Rust projects eligible generation keys, the selected exchange, possible health cost and recovery delay. A selection stores a key and optional gear serial. No stock, wear, health or knowledge changes here. |
| Confirmation | Recheck eligibility, the exact party, route, exposure, current custodian, wear, shelter and admission. A failed loan blocks the order. The player can cancel or switch to clapping. A successful loan changes custody from bag to worker before departure. |
| Outbound | The existing worker retains their employer. The temporary assignment follows the travelling group. Watch limits paid travel time. A save retains the borrower and serial. |
| Silence | The chosen teacher goes first in the existing visitor sequence. Bresme keeps the methods, belief and any correction separately. The receiving class offers its roll call. The teacher cannot use or transmit it at home yet. |
| Restart and return | The town stays paused during field recovery. The assignment changes from the Bresme cell back to the road. Completion restores the bag, applies wear or added strain, charges normal return exposure and awards the lesson once to the same generation. |
| Home | The ordinary role projection resumes. The notebook keeps the most recent receipt. The journal retains the teacher, host cell, optional item and link to that Tuning. A completion during an absence is announced on its own paid report. Reopening the report repeats no transaction. |

The initial walkthrough sent four guests and sheltered two people. The six-edge road took six seconds per leg on the crew clock. The unassisted exchange added eight strain to the ordinary fifteen, for 23 exposure and 46 seconds of recovery. The same journey with a belt cost 15 exposure, 30 seconds of recovery and one wear. Those numbers belong to that route and policy. The quote recalculates them. Splitting a long Watch into deliveries cannot renew its 45 seconds of ordinary work.

## Authoring and verification

- [Practice catalog](../packages/add-content/src/content/practices.json) binds the exchange to the appended practice `method.roll_call`. Preserve the source slots of older practices. Select a distinct performance method for the exchange. Its effect and localized name come from the catalog. The [rehearsal text](../packages/add-content/src/content/town-learning.ts) owns the local account.
- [Passage](../crates/add-core/src/simulation/campaign/tuning/exchange.rs) coordinates the existing live person, custody graph and settlement notebook. [Recovery](../crates/add-core/src/simulation/campaign/tuning/recovery.rs) owns phase boundaries. [Learning](../crates/add-core/src/simulation/campaign/town/learning.rs) stores the Grotto as first source. Subsequent lessons refer to the teacher's slot and generation. No extra production loop or second musician object is created.
- Use `{"mastering":{"place":[[8,1],true]}}` to pin the first founder. Use `{"mastering":{"exchange":[[8,1],null]}}` for hands or replace the inner null with a real serial from the equipment quote. Serial zero is valid. Use `{"mastering":{"exchange":null}}` to cancel. A worker slot and generation identify a person. Gear serials are independent of array position and are displayed starting at one.
- Run `cargo test -p add-core --lib tuning`. After rebuilding the application, run `node scripts/campaign-town-smoke.cjs --musician`. The latter plays from the Grotto, checks the unassisted trip and onward teaching, then forks the earned reservation in a separate test context for the [belt walkthrough](../scripts/campaign-musician-loan.cjs).

## Boundaries

One exchange can accompany each voluntary Tuning. A drummer who already knows this method can teach it at home. They cannot buy it again at Bresme. The Grotto uses the existing persistent practice register, witness and pupil model. This does not yet simulate its entire population. Independent travel to arbitrary settlements, negotiation with individual hosts, mid-road rescue and onward foreign custody remain later milestones. See the [acceptance brief](../tasks/add/musician-passage.md).
