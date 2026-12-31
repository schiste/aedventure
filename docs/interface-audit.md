# The interface after the crossing

## ADD brief

**Player outcome.** A new player should be able to see the route, tell which Studio action will help now, find out what waiting earns and move between maps and rooms without losing their bearings. A returning player should be able to read a result and resume without losing the previous choice.

**Authority.** Follow the [capability map](add-capability-map.md) and [design skill](../.agents/skills/aedventure-design/SKILL.md). The existing ADD browser displays the simulation and manages focus and layout. Rust retains authoritative actions and saves. No new economy, tracking, player identifiers or office changes.

**Affected content.** Chapter I, Bresme road, Studio Echo, field, Village, Depths, Touraine, Reels, orders and return report. Preserve stable IDs, bilingual copy, canonical geography and the options in [the opening](first-crossing.md). Compare to bb80e8e on the public game.

**Acceptance scenarios.** Use touch and keyboard through the opening, restoration, waiting, a menu round trip and a map decision. Try narrow and rotated English and French phones, desktop and reduced motion. Measure targets and obstruction before scrolling. Check loading and an unavailable resource, a returning save and voluntary risk.

**Focused verification.** Build the ADD browser. Run `npm run smoke:crossing:built`, `npm run smoke:design:built`, `npm run smoke:recovery:built` and `npm run smoke:campaign:built`. Compare captures and state. Run docs and gameplay verification. Follow up with physical device testing and uncoached players.

## Decision

Keep the opening. The playable valley gives the destination scale, the two shortcuts match the terrain, and even a first visit can change starting resources. The biggest weakness was the transition into management. A player could tap the right control and still have to work out what changed or where to go. On short screens rotation also put whole parts of a map offscreen.

**Verdict after the changes.** Suitable for an external first-chapter playtest. Long-term play, comprehension and accessibility on physical devices remain open. No player satisfaction, completion or retention measurements were collected.

## What changed

| Journey and priority | Prior finding | Revision and evidence |
| --- | --- | --- |
| Find a way to Studio Echo · preserve | A clear opening, but finds were easy to forget on detours. | After a find the header shows what the Hero carries. Revisiting a landmark gives no extra reward. The same 375 × 431 valley fits at 375 × 667. A direct trip remains available before collecting a find. |
| Earn the first repair · high | An unaffordable repair had the same shape and arrow as a ready action. | Funding shows current stock, price, estimated wait and a bar. Play takes the lead until repair is available. The next enabled story action receives emphasis. On a 375 × 667 screen Play ends at y=551, above navigation at y=607. |
| Learn an idle plan · high | The three production rates vanished after recruiting. Find the flywheel left focus on the document. | All three rates are visible in the header or show Full at capacity. Details retain capacities and rates. A focusable upgrade with a reason and price works before purchase and after enough resources accrue. The existing test used to give the control focus itself. |
| Return after an hour · high | Four lines for one gain and three zeros. Players had to remember the cap to explain 45 seconds. | The named report gives elapsed time, policy, cap, worker credit and only changed rows. Watch at the start credits 25% of the first three minutes. The game stays paused. March still requires a deliberate choice. Retuning opens with focus on Cancel. |
| Go from Reels to Village · medium | Leave, More, Village. Dots conveyed little context. | More, Village. The room switcher shows activity and the origin of the back action. Opening and dismissing the menu preserves the room. Report and menu dialogs take their names from their headings. Reel selectors have 44 px minimum dimensions, a spoken status and a symbol. |
| Build a forge · high | Six unlabelled phone stocks. Four of twelve plot centers visible at 667 × 375 in French. | All stocks named. All twelve centers in view. Build lower edge y=788 → 363. Preview selected vacant A3 and left 14 food, 20 scrap and two gears untouched. A staffed forge suggested an adjacent depot. |
| Chart Ambillou · high | At 667 × 375 five of eleven sites were visible. Chart started at y=732. | Eleven centers in view. Chart starts at y=215. At 375 × 667 the atlas stays 351 × 263 while the smallest captions grow from 10 to 12 CSS px. Zoom grows from 38 to 44. Road unlocks and reserve spending are visible before commitment. |
| Choose a combat turn · high | Parry could finish a foe and could award less focus than stated. Auto shifted when feedback appeared. | Show actual focus gain, likely HP loss and fatal outcomes. Strike and Parry grew from 55 to 80 CSS px tall at 375 × 667. The exploration map stayed 307 × 239. Auto stayed at y=502 after a parry. |
| Decide whether to reset · high | An irreversible confirmation was the first, gold control. | The warning stays visible. Cancel has initial focus. Confirmation uses the risk treatment. |

The trade-off in short landscape is deliberate. Touraine fits the atlas and decision side by side, so the overview becomes smaller. Zoom, the named location controls and the adjacent panel matter more in this posture. At 568 × 320 a Village cost may still need a short scroll.

## Sources and decisions

- [Apple, Designing for games](https://developer.apple.com/design/human-interface-guidelines/designing-for-games) recommends teaching through play. Keep the ford and ridge interactive and teach the economy with a real choice. [Buttons](https://developer.apple.com/design/human-interface-guidelines/buttons) informed which choice to emphasize and how to treat resets.
- [Nielsen Norman Group, usability heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/) informed visible progress, clear exits and prevention of accidental spending. [Progressive disclosure](https://www.nngroup.com/articles/progressive-disclosure/) supports keeping current rates and consequences in view while moving detailed reserves to an expandable section.
- [Xbox accessibility guideline 101](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/101) informed caption size and the legibility review. [Guideline 112](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/112) informed focus, return and consistent navigation. [Game Accessibility Guidelines](https://gameaccessibilityguidelines.com/basic/) informed single-input access and the text and shape alternatives for color or sound.
- [WCAG 2.2 minimum target size](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) uses 24 CSS px with exceptions. [Enhanced target size](https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced.html) uses 44 CSS px with exceptions. We aim for 44 on primary controls. Apple’s 44 pt recommendation is a separate platform measure. Neither guarantees comfort. [Reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html) motivated the 320 CSS px tests and [focus visibility](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html) the obstruction checks.
- [Contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) sets a 4.5 to 1 benchmark for normal text and 3 to 1 for large text. Illustration overlays need manual inspection. [Status messages](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html) informed announcing readiness without live resource ticks. [Animation from interactions](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html) informed the reduced-motion replay.

## Evidence and limits

Run `npm run smoke:interface:built` and repeat with `-- --webkit`. To compare to an earlier built application, set `CAMPAIGN_BUILD` to its dist-app folder, set `CAMPAIGN_SHOTS` to a separate capture directory and append `-- --measure`. This measures a prior version without requiring the new controls. Reuse an empty browser context per size. The protocol uses touch in Chromium and WebKit with reduced motion, EN 375 × 667, FR 320 × 568 and 390 × 844, plus EN 1366 × 768. Wall time is accelerated. Gameplay still goes through the worker. Other chapter checks cover keyboard, rotated screens, missing downloads, world routes, credit caps and deliberate risk. Crop positions and balances can vary slightly with live ticks.

The [axe-core](https://github.com/dequelabs/axe-core) 4.10.3 check in Chromium at 375 × 667 used WCAG 2 A/AA, 2.1 A/AA, 2.2 AA and best-practice tags. It covered opening, Studio, repair ready, return, recruitment, menu, flywheel, Reels, locked Village, Depths entrance and region. Five screens lacked the first heading level. Fixing those exposed a skipped heading level in the Village. The final replay had zero reported violations in these eleven states. Neither the old menu focus bug nor the initial ambiguity of the offline credit was caught by that scan. This is a sample, with no conformance claim.

The crossing requested 2,052,932 bytes of assets before the first move, 1,062,795 when independently gzipped, up from 1,061,525 compressed. These are build estimates. Network headers, cache and device timing vary. The full catalog still exceeds four repository limits. Raw and gzipped JavaScript measure 2,219,608 and 613,084 bytes against 2,050,000 and 600,000. All non-audio assets measure 7,412,833 and 4,681,299 against 4,205,000 and 1,470,000. The catalog includes classic renderer code and art that the opening never loads. No limits changed.

### What to test next

Recruit first-time players and returning players on a short iPhone and a larger Android handset. Use one language per run. Ask them to travel to the Studio, repair it, improve offline work, explain the first return, preview a workshop and choose a safe battle action. Avoid giving menu names. Record the first wrong turn, prompts needed, the expected cost before committing and the recalled result after a pause. One mistaken belief that a preview spends resources, a plan attacks safely or a reset is reversible warrants investigation. Check VoiceOver, keyboard, enlarged text, saving after a device sleep and glare over the map.

Small targets remain on dense boards. Regional overview pins can be 26–40 px and manual dungeon tiles 29–34 px. Try zoom and alternate controls as well as direct touch. The browser mirrors combat preview rules and order terms. Test them whenever the Rust rules change, and consider moving those projections to the worker. No new runtime dependency or player telemetry was added.
