---
name: aedventure-game-design
description: Design and playtest Aedventure's idle economy, active play, mobile interaction, automation, story, settlements, hero progression, risk and accessible feedback. Use for mechanics, onboarding, pacing and UX reviews. Pair with aedventure-level-design for spaces and routes.
---

# Game design for Aedventure

Start with AGENTS.md, the ADD capability map and a player outcome in docs/templates/add-task-brief.md. Read docs/first-resonance.md. Canon lives in lore. Label new mechanics and fiction as proposals. Work on the actual ADD app. Don't silently change the office archive, geography or save format.

## Run one iteration

1. **Name the decision.** Fill in “At [state], I can [action] now or [alternative] later. I know [cost], I expect [effect], and I can reconsider until [commitment].” Write an example in each supported language. Verify this against the worker, including denied actions.
2. **Trace the loop.** Write input → simulation → visible response → delayed payoff → next decision. Repeat at a tap, session and cycle scale. Predict what a returning player will remember. Identify the signal they need if every sound is muted.
3. **Set a falsifiable target.** Choose a fixed build, viewport, seed or save, and clocks. Predict one change in behavior, one measurable proxy and one invariant the change could harm. Measure before editing. A screenshot cannot prove comprehension.
4. **Reduce competing actions.** Count destinations, primary verbs and repeated counters before the first payoff. Put one pertinent decision near the fiction that explains it. Place management detail at the point of use. Keep the route to safety, settings, saving and return discoverable. Don't fix overflow by shrinking text.
5. **Play the same trace.** Use the worker and public actions. Test a fresh, returning, defensive and deliberately ambitious player. Include one mis-tap, a shortage, a failed plan and a voluntary exit. Compare with the baseline, then change the protocol if a false pass slipped through.
6. **Record and repeat.** Capture build, reproduction path, before/after, observed failure, untested assumption and one revision to this skill. Retain the best prior counterexample as a regression test. Start the next pass with it.

## Where to look

- [Systems and feedback](references/systems.md) covers economy, automation, cycles, narrative, audiovisual feedback and player trust.
- [Settlements](references/settlements.md) covers the Bubble, industry, social branches and strategic transfer.
- [Research and evaluation](references/evidence.md) distinguishes evidence, design patterns and hypotheses.
- [Level design](../aedventure-level-design/SKILL.md) owns spatial readability, geography, procedural encounters and route choices.

On handoff include observed facts, what you inferred, changes, contrary evidence, and which questions still require players. Stop if an irreversible choice has no warning, an idle path deadlocks, or loading loses earned progress. Fix it before proposing polish.

## Regression learned at arrival

A page that fits horizontally can still strand the first verb. On 375×667 the original play button started at y=875. Run `npm run smoke:design:built` and inspect actual hit targets before Playwright scrolls them into view. Test at least the shortest screen, a long French label and a resumed save. After reducing the count, immediately spend the first resource. Can the player still tell *how long* to wait and what earns it? Treat redundant navigation and useful feedback differently.

## Regression learned after the first spend

Read the next screen aloud under each permission state. Watch must explain the return cap before any upgrade. A player with no flywheel needs one path to get it, not full patrol instructions. When a stronger policy becomes selectable put its rate, costs, lost protection and offline scope at the decision itself. Check that the warning survives the summary. Reload, compare actual reported time to the player's plan and reverse it. Run the same case in French. Test the lowest useful action with keyboard focus under a fixed bar, not only the first one.

## Regression learned on return

Before shipping, exercise Watch → Gather → Watch from the same save and compare the reported production under equal absences. A successful activation test misses the need to reverse the policy. Keep choices in stable positions when state changes to prevent accidental double selection. Use `npm run smoke:design:built` and `npm run smoke:campaign:built`. Compare cold chapter requests and the repository-wide size report separately. Deferred UI has a first-visit and connectivity cost. Don't equate less text with lower download cost or a scripted click with human understanding.
