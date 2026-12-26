---
name: aedventure-design
description: Design and audit Aedventure gameplay and levels together. Use for idle and active play, automation, mobile UX, pacing, accessibility, authored and procedural adventures, Bubble geography, settlement strategy, story, audiovisual cues, risk and progression. Run one repeatable design review or a sequence of evidence-led fixes.
---

# Aedventure game and level design

Start with AGENTS.md, [routing](../../../docs/add-capability-map.md), [canon and proposals](../../../docs/first-resonance.md) and the [brief](../../../docs/templates/add-task-brief.md). Keep simulation and saves in Rust, scenes and translations in add-content, presentation in the ADD app. Preserve legacy saves, canon, geography, attribution and stable IDs. Label invention. No live AI or new tracking.

## Write one player prediction

“At [place and state], I can [action] now or [alternative] later. This costs [resources and time]. I expect [effect], can reverse it until [boundary], and will return to [place and state].” Verify the prediction through the real worker. Write the visible cue in English and French. An inaccessible control, missing cost or misleading forecast breaks the same prediction.

## Follow one decision from entry to return

1. **Audit before editing.** Record build, seed, unlocks, viewport, input, language, clock and save. Choose a measurable proxy, an invariant and a possible disproof. Reproduce the smallest failure on a real path. Read [prior failures](references/regressions.md) first.
2. **Trace rules and space together.** Draw entrance → cue → commitment → threat → rest → exit → delayed payoff → next decision. Write each edge's requirements, duration, cost, exposure, cancellation and feedback. Include the weak hero's safe path and tempting detour. Count turns, recovery windows and camera changes. Separate the absence, time spent reading a decision and the first tick after release. Check who can still act at each point. Repeat at tap, session and cycle scale.
3. **Choose the right guides.** Read at least one systems guide and one spatial guide below. Explain the link between them. A mobile menu is also a route. A dungeon also has an economy. Test an authored case and a seed distribution when the same rules govern both.
4. **Fix at the owning layer.** Teach safely, offer a voluntary risk, then vary one condition. Preserve the exit, opt-out consequences, muted feedback, keyboard access, saving and opportunities to recover. Avoid shrinking text or adding another persistent bar. Pause polish for hidden irreversible loss, a stalled idle path or lost progress.
5. **Replay and challenge.** Use public actions and the same inputs. Try the denied action, mis-tap, shortage, voluntary exit and interrupted session. Compare active and automated policies under matched resources. Test fresh and returning saves, touch, keyboard and silent play. Rotate mid-decision and test the hit area before scripted scrolling, including its bottom edge. Check silhouettes and labels without color. Interrupt one delayed reward or first download. Check the same exit with an unavailable save slot. Record the first contradictory example.
6. **Merge evidence.** Review diffs and compatible saves together. Keep the failing example as a test. Record before, after, uncertainty, contrary evidence and a new check in the relevant guide. Run the new check on a second case before the next change. Separate measured behavior from assumptions about fun. End each round with an unanswered question.

## Choose a pair

| Player decision | Rules | Place | First check |
| --- | --- | --- | --- |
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
