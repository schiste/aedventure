---
name: aedventure-level-design
description: Design, critique, generate and test Aedventure's authored routes, procedural floors, tactical spaces, acoustic field, settlement geography and Touraine campaigns. Use for difficulty, pacing, encounters, wayfinding, risk and replayability.
---

# Level design for Aedventure

Follow AGENTS.md and docs/add-capability-map.md. Pair with [game design](../aedventure-game-design/SKILL.md). Write down which map you are changing. A hero on an axial tile, an expedition in a cave and a council issuing regional orders obey different movement rules. Preserve canon, stable IDs, authored landmarks and attribution.

## Run one pass on a playable space

1. Draw a directed graph from the actual rules. Name entrance, sight line, feature, threat, commitment, rest and exit. Give each edge requirements, duration, reversibility, exposure and a readable cue. Mark the shortest safe path, the greedy loop, and the place a player learns they made a mistake.
2. Specify the level's lesson as a player prediction. Demonstrate safely, let the player choose it, then vary one condition and test transfer. A procedural surprise should change a decision, not invalidate a previously accurate warning.
3. Budget **space** and **time**. Trace the minimum route and one tempting detour with a weak hero. Count turns to danger, safe recovery windows, camera changes, repeated actions and opportunities to retreat. Repeat with automation and with an interrupted session. Use resources actually available on arrival.
4. Test readability with text, silhouette, geometry and sound independently. Can the player identify home, position, intended destination, route, risk, and return on a small muted screen? Can they act without precisely tapping a tiny polygon?
5. Validate generated content by seed and save. Prove reachability with the actual movement rules. Search for degenerate cases and compare distributions, not just averages. Check a hand-authored chapter with the same constraints. Preserve a minimal failing example.
6. Re-run the same task after the edit. Record the observed cost and trade-off. Revise this skill to catch anything missed. For the next pass change one condition, such as a shortage, handedness, long translation, offline gap or maximal threat.

## Select evidence by scale

- [Field, authored spaces and encounters](references/field.md) for landmarks, previews and movement.
- [Dungeons](references/dungeons.md) for generation, difficulty, threats and tactics.
- [Overworld](references/overworld.md) for regional routing, geographic truth and strategy.
- [Evaluation](../aedventure-game-design/references/evidence.md) for the knowledge base and limits of automated evidence.

Report one imperfect route, not only the successful run. Preserve opt-outs with visible consequences. Use real OpenStreetMap or Wikidata IDs for modern anchors and label invented travel and fictional landmarks. Never infer combat safety from a modern map.

## Regression learned from the approach

A heading and two rows of destinations are a level entrance. Budget the first visible objective and the route back in the same viewport as the establishing shot. Then visit a secondary map from a fresh save. Verify that simplifying the entrance did not hide the **live** boundary of safety. Trace an origin, a protected target, a shadow behind a mountain and an out-of-range destination both before and after hiring a crew.

## Regression learned from a stranded destination

Treat the covered origin → uncovered middle → covered end case as a permanent counterexample. Change one intermediate tile, confirm the preview changes and attempt the previously safe action. A stale prediction must fail without spending or silently authorizing exposure. Repeat through an absence, a confirmed risky trip and a recall. Check that movement and spend controls remain reachable above a fixed footer. Copy the same intermediate-edge check to safe regional supply routes and tactical retreat.

## Regression learned on deeper runs

When two policies hit zero success, do not immediately weaken the enemy. Replay matched seeds with one equipped item changed. Hold movement, healing threshold, hero levels and depths constant, then vary them separately. Run `cargo test -p add-core --lib depths::pacing -- --nocapture`. The rank-three cloak changed the fifth clear dramatically. Test actual acquisition, visibility of the equipment affordance and the unassisted detour before declaring a difficulty wall. Keep the weakest failing case and a successful recovery path in the brief.
