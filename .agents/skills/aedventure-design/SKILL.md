---
name: aedventure-design
description: Design and audit Aedventure gameplay and levels together. Use for first playable scenes, exploration, world scale, emotional pacing, idle and active play, automation, mobile UX, pacing, accessibility, authored and procedural adventures, Bubble geography, settlement strategy, story, audiovisual cues, risk and progression. Run one repeatable design review or a sequence of evidence-led fixes.
---

# Aedventure game and level design

Start with AGENTS.md, [routing](../../../docs/add-capability-map.md), [canon and proposals](../../../docs/first-resonance.md) and the [brief](../../../docs/templates/add-task-brief.md). Keep simulation and saves in Rust, scenes and translations in add-content, presentation in the ADD app. Preserve canon, geography, attribution and stable IDs. Before v1, test saving and resuming within the current build. Cross-version save compatibility can wait until v1. Label invention. No live AI or new tracking.

## Author content on the shared campaign

Read the [shared authoring guide](../../../docs/world-authoring.md). The default game opens at `/app/`. Chapters belong to the story. Keep the same campaign, worker, map, save and shared components as stories change. For a new decision, try an authored pack first. Reuse an existing command or fact where its meaning matches. Test one ordinary path, one denial, a stale offer and a reload. For a new engine operation, demonstrate at least one consumer and describe the limitation that prompted it.

For a new settlement read [the settlement guide](../../../docs/settlement-authoring.md) and [vault guide](../../../docs/vault-authoring.md). Author it in a pack. Trace one resident’s teacher, one ecological dependency, a risk the player can decline, the consequences of food shortage, one dungeon denial and one new technique reaching an old household. Compare split time and credited absence. Verify a map tap and a restore inside a room on a narrow phone. Check the physical address before extending the map.

## Identify the governing mechanics first

For world, story, location, balance or layout work, read [the playable world contract](../../../docs/hex-world.md) and inspect the saved coordinates, movement command, access predicates and map selector **before** choosing the composition. Record one path and its cost on the previous build. If the documents disagree, preserve the owner's confirmed map and flag the conflict. For Chapter I that means **3 km per adjacent hex, one game hour, Studio Echo (0, 3) and Bresme (6, 0)**. Each view consumes the same grid. No screen-size exception can change its pitch ratio, shape, step count or access.

The [grotto opening](../../../docs/grotto.md) has one forward road. The Hero steps outside on the same hex and walks six deliberate turns. Reject shortcuts, automatic travel, backtracking and sidetracks until arrival. Use the Hero’s voice for refusals. Keep Studio Echo obscured through the last step. Tap selects at either scale. Walk commits the chosen route. Arrow keys move one step.

Write the denied case first. Keep stock and apparent reach equal, break just one protected step and verify the resulting lost action. Try it from its shortcut, automated order and after loading a save. Navigation tests come after the geography and cost assertions. Preserve earlier audits as history. They cannot overrule the current mechanic.

For the wider map, crew, recovery, regional play and portable saves, use [the expedition walkthrough](references/expedition.md). Check a live worker quote against its committed receipt, and trace every historical place and fictional inference separately. Run the independent journey both ways before deciding it is safe.

## Preserve the people behind the plan

Use the [living world record](../../../docs/living-world.md) and
[settlement checks](references/settlements.md#test-a-living-settlement)
for any change to research, automation, multi-day play, sovereignty or
Tuning. Trace a claim from its first witness to a pupil or a different
settlement. Distinguish the player's theory, the witness's observations,
the technique in use and what the simulation actually resolves. Only
expose facts the player has earned. Carry identity through the next
interruption. Record which offline permission allowed each consequence.

## Keep the map in play

Read the [continuous world contract](../../../docs/continuous-world.md). The map fills the viewport from the opening onward. One location owns the people, event, costs, choices and consequences there. Treat every place name proposed for a global navigation control as a prompt to locate its hex. A separate story screen, village menu or regional atlas fails this check. Earlier interface audits are historical evidence.

In a running build, hold a reference to the map element. Select an ordinary hex, then a settlement. Play through a scene and close its controls. Prove the same map remains interactive, and check that inspecting a site changes neither the Hero’s coordinates nor the clock beyond ordinary production. Let the simulation tick with a location open, return from the journal, rotate and retry after a failed download. Confirm the selected hex still owns the action. Test the denied action and the occupied controls as well as the map’s outside dimensions.

## Start with the experience at risk

Before counting controls, play the old route and the current one. Name one player verb and one feeling the revision must preserve. Identify the first moment they become possible and the first visible consequence. Use the [exploration and opening guide](references/exploration.md) for staging, agency and a before/after test. If a smaller screen hides the world, restore the decision in its landscape and move supporting details out of its way.

For each proposed change record **what we gain**, **what could disappear**, **the cheapest test that could prove us wrong** and **the next decision that shows the effect**. Review the strongest alternative under the same seed, phone and constraints. A good usability score cannot compensate for a lost core action.

## Write one player prediction

“At [place and state], I can [action] now or [alternative] later. This costs [resources and time]. I expect [effect], can reverse it until [boundary], and will return to [place and state].” Verify the prediction through the real worker. Write the visible cue in English and French. An inaccessible control, missing cost or misleading forecast breaks the same prediction.

## Follow one decision from entry to return

1. **Audit before editing.** Record build, seed, unlocks, viewport, input, language, clock and save. Choose a measurable proxy, an invariant and a possible disproof. Reproduce the smallest failure on a real path. Read [prior failures](references/regressions.md) first.
2. **Trace rules and space together.** Draw entrance → cue → commitment → threat → rest → exit → delayed payoff → next decision. Write each edge's requirements, duration, cost, exposure, cancellation and feedback. Include the weak hero's safe path and tempting detour. Count turns, recovery windows and camera changes. Separate the absence, time spent reading a decision and the first tick after release. Check who can still act at each point. Repeat at tap, session and cycle scale.
3. **Choose the right guides.** Read at least one systems guide and one spatial guide below. Explain the link between them. A mobile menu is also a route. A dungeon also has an economy. Test an authored case and a seed distribution when the same rules govern both.
4. **Fix at the owning layer.** Teach safely, offer a voluntary risk, then vary one condition. Preserve the exit, opt-out consequences, muted feedback, keyboard access, saving and opportunities to recover. Avoid shrinking text or adding another persistent bar. Pause polish for hidden irreversible loss, a stalled idle path or lost progress.
5. **Replay and challenge.** Use public actions and the same inputs. Try the denied action, mis-tap, shortage, voluntary exit and interrupted session. Compare active and automated policies under matched resources. Test fresh and returning saves, touch, keyboard and silent play. Rotate mid-decision and test the hit area before scripted scrolling, including its bottom edge. Check silhouettes and labels without color. Interrupt one delayed reward or first download. Check the same exit with an unavailable save slot. Record the first contradictory example.
6. **Merge evidence.** Repeat the original verb and the simplest route with the combined changes. Reopen any failure that disappeared only because the feature became unreachable. Review diffs and compatible saves together. Keep the failing example as a test. Record before, after, uncertainty, contrary evidence and a new check in the relevant guide. Run the new check on a second case before the next change. Separate measured behavior from assumptions about fun. End each round with an unanswered question.

### Before accepting a cleaner screen

Use two separate checks. First, see if the player can still *perform* the old action in its original setting. Next, see if they can *tell what changed* from the fiction and the saved state. Do this before optimizing the control count. Record a failure on either check even if every size target passes. In a journey, challenge the result with a different path, a missed landmark and a prior save. See the [Bresme counterexample](../../../docs/first-crossing.md).

## Choose a pair

| Player decision | Rules | Place | First check |
| --- | --- | --- | --- |
| Start a journey or rediscover a place | [Story and return](references/systems.md) | [Exploration and opening](references/exploration.md) | `npm run smoke:crossing:built`, then resume a mid-route save |
| Read costs, switch rooms or return to an upgrade | [Player decisions](../../../docs/interface-audit.md) | [Target and focus checks](references/field.md#test-a-decision-across-screens) | `npm run smoke:interface:built`, repeat with `-- --webkit` |
| Play, wait, return or dispatch | [Economy, story, automation and feedback](references/systems.md) | [Field, encounters and authored spaces](references/field.md) | `npm run smoke:design:built` |
| Build, assign or split | [Bubble and settlements](references/settlements.md) | [Field](references/field.md) | `npm run smoke:campaign:built` |
| Recover a closed or unavailable area | [Return and save rules](references/systems.md) | [Alternate exits](references/field.md) | `npm run smoke:recovery:built` |
| Descend, equip or retreat | [Systems](references/systems.md) | [Dungeons](references/dungeons.md) | `cargo test -p add-core --lib depths::pacing -- --nocapture` |
| Grow, negotiate or march | [Settlements](references/settlements.md) | [Overworld](references/overworld.md) | `npm run smoke:campaign:built` |

Use [evaluation methods and sources](references/evidence.md) to choose between seed sweeps, differential replay and observation. Compile the actual browser before built checks. Record results in [integrated audits](../../../docs/design-audits.md). Re-run gameplay verification before handoff.

## Run a three-pass review

1. **Enter.** Find the first player prediction that fails. Trace it before the test runner scrolls. Preserve one actual failed decision as a regression.
2. **Interrupt.** Apply the revised check beyond the original screen. Change orientation, time or authority during an unresolved decision. Compare the preview, live state and saved state on both sides of the boundary.
3. **Recover.** Remove a supporting resource, route, download or save permission. Try an alternate exit. Restore the missing condition and replay. Check a second system or input method, then rerun the previous regressions against the merged build.

For each pass write a short record with the prediction, exact setup, contrary observation, fix, measured retest, new rule and what would disprove it. Keep the practical check beside the affected guide. Use the root instructions for steps that apply to other systems too. Run `npm run docs:check` to catch broken links and missing test commands after a move.
