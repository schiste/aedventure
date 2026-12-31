# From a beat to a civilization

Read `docs/first-resonance.md`, `docs/campaign-overview.md`, the current chapter offers and their command handlers. Verify any numerical example against the current build. Distinguish the fiction of the Silence from the modern villages. In this world music supports life, a single Hero persists, and other factions grow from the settlement.

## Model the economy before tuning it

For each resource make a table of initial stock, cap, sources, drains, threshold, purchase effect, whether production survives departure, and offline rule. Include workers as a constraint. For constant independent flows use

    seconds_i = max(0, cost_i - stock_i) / (production_i - upkeep_i)
    time to purchase = max(seconds_i) across actual costs

If the remaining cost is zero return zero even at zero income. A positive deficit with non-positive income or a price above capacity has no finite wait. Show the missing source, prerequisite or storage upgrade. When actions consume each other's inputs solve the ordered event trace. Never extrapolate this formula through a shift, staffing change or a collapsing Bubble. Price a job change using the lost old production too.

A fresh 4 Bassline at 0.14/s needs about 29 s for an 8 purchase. One +4 phrase can pay immediately. Compare no taps, one tap and the fastest legal repeated tap. A 12-second cooldown gives at most 4/12 extra per second in the long run. Count storage clipping and don't advertise +4 when only 1 fits. Check whether a hold or repeated tapping would outperform the intended planning game. Preserve a patient path through the first chapter.

For a proposed permanent upgrade, break-even time is price divided by the **change** in net production, including displaced labor. For geometric cost growth r and current unit cost c, a bundle of n is c × (rⁿ − 1)/(r − 1), with nc when r = 1. This is a diagnostic for future economies. The actual storage offer uses a linear step. Plot time to next meaningful decision around each purchase and prestige. Separate multiplicative from additive bonuses, test stacking order, overflow and any cap.

## Return contracts

| Player plan | Online or absent test | Failure condition |
| --- | --- | --- |
| Watch with no springs | Leave for 60 s, 180 s and 8 h | Beyond 180 s the player receives more than 45 s of production, an attack or an irreversible decision. |
| Gather | Check before fitting the flywheel and again after. Return after two hours. | More than 2,340 s credited, raid executed, supply consumption not explained. |
| Patrol | Compare reserves 10 and 80 with the same crew at the 90 s boundary. Check an eight-hour gap. | Patrol spends below reserve, credits over 24,480 s, or treats patrol alone as authorization for March. |
| Interrupted choice | Hide during manual combat, a hazardous field search, a council vote and Tuning. Reload. | A choice advances, exposure increases offline, or the same reward is paid twice. |

Credit = min(absence, cap) × efficiency. Apply production and consumption in event order. Distinguish real time, credited time, storage lost to a cap and goods deliberately spent. A return report should name the plan, show the result, call out any stand-down and give a way to change the next absence. Never punish someone for declining a high-risk plan.

## Story as code and long-term progression

A scene needs stable key, location, voice, prerequisite, visible claim, two-language text, transition, consequences now and later, retry behavior and a test. Keep the transition in Rust and words in the content layer. Use the actual ink path only for arcs already integrated there. Check the same beat at arrival, after a failed trip and after Tuning. Test a contradiction, such as an absent family speaking from the old settlement or a unique reel awarded twice. Put remembered responses in subsequent actions, dialogue and offers. Repeatable loops need new trade-offs, while an authored chapter still needs closure.

For reset, list exactly what survives, what is spent and the first action unlocked. Preview the actual difference. Confirm explicitly, allow cancellation and test that the same Hero and memories remain. Compare cycle 1, the first repeat, perk caps and an extreme duration. Distinguish a deeper strategic choice from mandatory inflation. Use [settlements](settlements.md) to trace how a local constraint becomes diplomacy or rebellion.

## Feedback, visual language and performance

Treat the painting as an establishing shot. Preserve one silhouette or landmark through the mobile crop. Never place a paragraph across the high-detail subject. At each state, rank the decision, its prerequisite and ambient context. Defer low-frequency destinations to an explicitly named collection. Change one hierarchy variable at a time. Compare loaded bytes, decoded pixel area (roughly width × height × 4 bytes per RGBA layer), main-thread work and controls in the first screen. Split infrequent views and avoid loading offscreen art on a cold visit. Check return latency and failed downloads too.

Build original reactive sound in `sound.ts` with a common clock, one distinct material per canonical source and a clear off switch. Draw event → voice → parameter → audible tail → matching visual. Inspect a silent first visit, gesture unlock, rapid tapping, tab switch, background/resume, combat, victory, story choice and muted return. Schedule from the audio clock, limit overlapping voices and decay transients to avoid clicks. Motion should communicate the same event with static alternatives. Test with sound disabled and listen on a small speaker before claiming a successful mix. No commercial recording, generated music at runtime or network generation is needed.

### A concrete size check

Run `npm run smoke:design:built` for the first-screen network inventory, including the worker. Compare `npm run qa:add-rpg:size:built` for the entire shipped catalog. Report both raw and compressed deltas. If a lazy module is introduced, visit it on a fresh page, cancel that transition, reopen it, and navigate away after a load error. Keep the saved game outside the deferred component. Test a session interrupted by a deployment. Inspect input latency and the main thread on target phones before asserting a speedup.

## Separate catch-up, review and resumption

A paused army can be one second from attacking. A ledger can be accurate even when live time has already undermined the return choice. Mark these instants separately.

1. Hide the game at the edge of a regional turn. Apply a known real absence and compare credited production against the selected order. Try a short absence as well as a capped one.
2. While the report is visible, rotate the screen and read for a full turn. Advance the test clock in small steps and also in one jump. Check the visible timer, saved turn and resources. A wall clock jump could otherwise masquerade as another absence.
3. Try Escape, then stop the campaign from the report. Verify the policy and the fate of the threatened relay. Replay the other branch. A regional Hold must leave the economic order intact. Keep the two uses of French “Veille” qualified by scope.
4. During ordinary play, try the same cancellation in Touraine. Then preview a competing policy, change its target and cancel. Check the prior policy's actual saved target and reserve as well as its name.

The controller owns whether to send a live tick. Rust owns every economic and military result. A modal alone cannot enforce the timing contract.
