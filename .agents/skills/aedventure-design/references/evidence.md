# Evidence for a design decision

Use this as a reading map, not a catalog of universal rules. For each change name the observed behavior, an explanation, a different explanation, a test that could distinguish them and the cost of being wrong. Read the relevant source before treating a pattern as a requirement.

## Lenses, from tabletop procedures to current practice

| Lens | Adaptation for this game | What could falsify it |
| --- | --- | --- |
| Early expedition play, such as the exploration turn and the reaction roll in Moldvay's *Basic D&D* (1981) | Time is a cost. Make negotiation, retreat and hauling a find home matter alongside winning a fight. | A fully automated run always returns the same prize and makes the same decisions as an attentive one. |
| *Rogue* (1980), *NetHack* (1987), and branching dungeon traditions | Keep recognizable rules amid unfamiliar layouts. Teach the player about a hazard on a reversible approach. | On the next floor a previously safe cue conceals unavoidable loss. |
| Church, *Formal Abstract Design Tools* (1999) | Name the intention and trace the perceivable consequence. Draw a causal line from storing sound to covering a tile to recruiting a scout. | A player can name the meter but cannot predict the next playable action. |
| [Hunicke, LeBlanc and Zubek, MDA](https://www.cs.northwestern.edu/~hunicke/MDA.pdf) (2004) | Work backward from a desired feeling. For relief on returning home, introduce uncertainty about the haul, a visible retreat option and explicit banking. | “Relief” might actually be fatigue. Compare one short run with one longer run and ask why the player stopped. |
| Ryan, Rigby and Przybylski, *The Motivational Pull of Video Games* (2006) | Test autonomy by keeping the low-risk route viable, competence by asking the player to predict an upgrade, and relatedness by following the fate of a named family. | Rewards alone drive the choice even when the family's outcome changes. |
| *Left 4 Dead* pacing, *FTL* attrition, *Into the Breach* intent, *Hades* return dialogue | Vary pressure and rest, show the next threat before commitment, give earlier failures narrative consequences. Reuse no scenes or assets. | A new player cannot distinguish an enemy tell from decoration or gets the same welcome on every return. |
| [Anthony Pecorella, The Math of Idle Games](https://www.kongregate.com/pages/the-math-of-idle-games-part-i) | Plot income and next cost. Compare changes in time to afford rather than bigger numbers alone. | A nominal production increase makes the next meaningful choice slower because of upkeep or storage. |
| [Shaker, Togelius and Nelson, Procedural Content Generation in Games](https://pcgbook.com/), chapters 2, 10 and 12 | Separate construction, evaluation and perception. Filter impossible layouts, chart the surviving variation and test recognizable differences. | Different seeds produce the same route decisions. |
| [Game Accessibility Guidelines](https://gameaccessibilityguidelines.com/basic/), [Apple HIG](https://developer.apple.com/design/human-interface-guidelines/accessibility) and WCAG 2.2 | Use redundant sensory cues, adjustable audio and readable interaction regions. Check text enlargement, a screen reader and motor access separately. | The touch script passes but a keyboard user cannot select a hex or escape a sheet. |

## Physical and semantic access

WCAG 2.2 [2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) gives a 24 CSS pixel minimum with exceptions for spacing, alternatives and other cases. Prefer 44×44 CSS pixels for frequent individual actions here. This is a project target, distinct from platform points. For a dense map provide equivalent named choices and a selection preview. Under [2.4.11](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html) a focused item should not be entirely obscured by authored content. Aim to expose its full text and hit area. Test with the actual fixed bar, safe area and sticky elements. Use document.elementFromPoint before allowing scripted scroll. Check both orientations, translations, 200% zoom, no color, no sound, reduced motion and a slow device. A simulated viewport cannot prove VoiceOver or Safari behavior.

## Experiments for difficult cases

- Quality diversity, inspired by Mouret and Clune's *Illuminating search spaces by mapping elites* (2015). Bin runs by detour ratio and exposure. Keep one valid, readable example in each occupied bin and inspect empty bins. Reject invalid maps before ranking. Don't select on reward alone.
- Differential replay. Drive a fixed initial state through equivalent command traces, once in regular ticks and once around a save boundary. Compare paid actions, irreversible events and net balances. For idle catch-up compare to the deliberately capped reference duration. Use numerical tolerances for continuous quantities and exact equality for choices.
- Counterfactual review. Remove a shortcut, replace color with one shade or withhold the strongest upgrade. A player should retain a viable line. Document how many **distinct choices** are lost. A path count can hide identical decisions.
- Small-sample observation. Ask a newcomer to explain what happens if they close the game now. Keep silent through the first action. Note the first hesitation, recovery, missed cue and verbal prediction, then repeat with a returning player. Separate direct quotes, behavior and your interpretation. Get consent for any recording. Never ship tracking for a playtest by default.

These are design tools and experiments. Nothing here requires runtime AI, training on player data, new telemetry or adaptive difficulty behind the player's back.
