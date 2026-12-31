# Integrated game and level audits

The [next review](first-crossing.md) revisits what the first three passes missed. Reaching the first Studio choice was easy, but the game no longer asked the player to reach the Studio itself.

## ADD brief

**Outcome.** Help the player anticipate a decision, reach it on a phone, act or decline, then recover after leaving the screen. Start at revision 523cdcb. Reuse the [previous findings](design-playtests.md) in the [combined design skill](../.agents/skills/aedventure-design/SKILL.md).

**Authority and IDs.** Chapter I, Play, Restore, Orders, field, town, depths and regional actions. Preserve canonical places, save keys and the offline contract in [First Resonance](first-resonance.md). The chapter simulation in add-core owns costs, progression and legal moves. Chapter content owns authored strings. Browser components project worker state and own focus, input and layout. The archived app stays untouched.

**Scenarios.** Start fresh, navigate on a short phone, trigger a choice, back out, then resume after interruption. Compare automation with a voluntary active move on matched paths. Verify an attempted commitment after its requirements change. Keep warnings readable in English and French and preserve a safe exit.

**Verification.** Use the focused commands in the skill after each change. Run the phone and campaign suites on the combined browser build, documentation checks and npm run verify. Record what still needs human playtesting, further balance work or hardware.

## Pass 1 · The phone turns

A player could read both opening choices in portrait, yet on rotating a French 390×844 phone the Play button started at y=580 on a 390 px high screen. Its page was 685 px tall. An initial split into illustration and story columns still let the footer cover nine pixels of the French phrase at 568×320. We retained the active verb on the painting, moved choices alongside it and hid only the decorative beat icon at the narrowest landscape width.

The first new browser run passed five portrait sizes and their rotations in Chromium and WebKit. At 844×390 the phrase occupied y=284–332 and the page fit exactly. The protocol now probes the top, center and bottom before acting. Next, rotate with a pending decision and verify that the underlying simulation still honors it.

## Pass 2 · The player reads the report

On the original build, active March under Gather advanced from 4.841 to 17.941 seconds into a turn while the player saw only “Continuer”. The test clock moved in three increments of 3.7 seconds plus elapsed browser time. A Rust boundary scenario had just one second left before an attack. No relay fell in the first measurement.

The browser now withholds live ticks from the moment a report is due until dismissal. It resets the live clock on dismissal, preserving the original Rust catch-up calculation. Time spent reading earns no production. Leaving the app starts another absence under the saved policy. March has explicit choices to resume or switch to Hold in Touraine. Other reports retain one Continue action. Orders distinguishes regional Hold from the economic plan. The next question is whether a player can safely leave and re-enter a destination when its first download fails.

One French replay advanced time by 16 increments of 3.75 seconds with the report open. The old countdown went from 175 to 107 seconds and pressure climbed from zero to one. The new countdown and turn stayed fixed. Hold preserved the relay. Resuming instead under Patrol allowed the one approved attack. Two envoys restored the alliance. See [Touraine](campaign-region.md) for the controls and stale authorization tests.

## Pass 3 · The entrance fails to load

Blocking the first Village script left both browsers able to visit Reels. Returning to the Village still failed. The first recovery implementation checked for a live page, awaited a fresh save and reopened the same area once. It passed Chromium. WebKit reused a failed module preload through the reload. Omitting the redundant preload on the four optional scripts restored a real request and kept the opening free of those areas. This can defer a script until its CSS arrives.

Repeating that experiment with a missing Touraine stylesheet revealed a second failure. A return through Reels could display the map without its layout. The chapter now remembers a failed destination for the lifetime of that page and keeps its working recovery action available. The test checks the actual position style of an atlas pin after retrying. It also checks that a connection failure or a rejected save leaves the current document open. A document check cannot guarantee that a connection will last through a reload.

## What changed when the guides were used together

| Question | Observed result | Remaining question |
| --- | --- | --- |
| Can a player see and undo a settlement move? | [Village](campaign-town.md) labels partners and displaced bonuses. Escape kept all 12 lots open. Confirming and reversing moved a worker from 2 to 4 to 2. At 320×640 French, revolt confirmation ended at y=624 before scrolling. | Can a player predict loss of Bubble support during a shift? |
| Does scouting justify its cost? | In 1,000 matched two-leg plans, routing through known space reduced snare crossings from 1,000 to 110. Hidden bypasses give no advantage. [Bresme](campaign-depths.md) also tests actual paid movement and relic acquisition. | How often will a new player deliberately spend Chorus to discover a bypass? |
| Does Auto waste tools? | In 1,000 rank-three flask runs, losses with unused tonics fell from 141 to zero. All still failed by floor six. The mantle led the scripted fifth-clear comparison. | Compare acquisition costs and manual detours over a long campaign before adjusting armor. |
| Can an experiment change live orders? | Previewing March used to redirect an active convoy and lower its reserve. The active settings are protected during the preview. | Can players distinguish the regional Hold from economic Watch when both are called Veille in French? |

## Reproduce

Run from the repository root with its browser, Node, Rust and WASM tooling installed. The recovery and design tests also accept `CAMPAIGN_BUILD` pointing to an existing Vite output. Set `CAMPAIGN_SHOTS` to an existing directory outside the checkout for the phone trace. The browser scripts run against local production assets. Simulation progress uses the real worker. Time, storage write failures and unavailable network responses are controlled in the tests.

```sh
npm run docs:check
npm run verify
npm --workspace @aedventure/add-rpg run build:browser
npm run smoke:design:built
npm run smoke:design:built -- --webkit
npm run smoke:recovery:built
npm run smoke:recovery:built -- --webkit
npm run smoke:campaign:built
npm run qa:add-rpg:size:built
```

The phone matrix uses 320×568 in both languages, 360×640 French, 375×667 English, 390×844 French and 430×932 English, rotating each in place. The same-origin upgrade trace loaded the saved repaired Studio, chapter scene, Hero, memories, cycle and portable save controls from release 523cdcb. These are simulated devices. Physical Safari, large type, VoiceOver, a first-time player's understanding and an overnight strategy campaign remain open.

Opening files total 2,158,318 bytes, up 6,090 from the previous release. Estimated gzip changed from 1,055,521 to 1,057,586 bytes. The separate size check still fails three full-catalog limits. JavaScript is 2,196,436 bytes and combined non-audio assets total 6,872,724 bytes, or 4,179,542 gzipped. The budgets are unchanged. Both WebAssembly limits pass.

## Follow-up · Walking and finding the controls

The [journey timing and screen review](journey-timing.md) carries forward the full-screen map, unbroken Bubble corridor and local story requirements. These checks cover simulated keyboard and touch input. Physical devices still need a separate check.

1. **Enter.** On build `813f5a2`, direct arrival at Studio Echo with idle time held fixed started at clock 360. Down followed 48 ms later by Right landed at (0, 4) at clock 480 on 375 × 667 and 1366 × 768. A coordinate assertion alone would accept this two-hour detour. Group the keys and compare time as well as coordinates. Both screens reached (0, 4) at 420, with the Hero still en route at 410 ms. Disprove the fix by reversing the key order or adding a repeat.
2. **Interrupt.** Overlapping input could replace the previous animation, and the previous 1.05 second cap made a long route look like one step. The new walk ignores mid-trip orders. A reload before submission leaves the Hero at the departure. The pace test checks opposite keys, both orders, a touch while moving, the exact charge, local movement, a two-edge walk and a reload. Old saves at rings two and three still deny and allow crew access respectively. The short approach and return still cost 720 clock units in total.
3. **Recover.** Inspect previously hid the Bubble and left the instruction to tap to walk. On a 375 × 667 screen the spring sheet also repeated distant road controls below Return. Status now persists, the active mode has a visible label, and the unexpanded spring sheet starts at y411 instead of y344. This gains 67 pixels of map height. Expanding the same sheet recovers the field information. The crossing log remains in the utility menu. Verify its exit focus, clearing the map, rotating the phone, changing language, reading a location and resuming movement. A hidden Play or Restore, clipped choice, lost return, changed cost, or unintended movement while closing the menu fails the review.

Reproduce with `npm run smoke:pace:built`, `npm run smoke:input:built`, `npm run smoke:interface:built`, `npm run smoke:landscape:built` and `npm run smoke:crossing:built`. Use the previous browser build in `CHAPTER_PREVIOUS_BUILD` to create the two saves before the landscape test.

## Diary and pointer review

1. **Enter.** In the 1866 × 900 French layout, zoom tools occupied the middle of the distance readout. The story was on the right, and desktop tests used Enter for confirmation. Separate the tools and header, center the story below the map and offer Walk beside a selected hex. The [mouse test](../scripts/campaign-mouse-smoke.cjs) uses actual pointer coordinates and checks the hit targets, overlap and the stored position.
2. **Interrupt.** A first prototype could lose the quoted cost when confirming removed the preview. Keep the click bound to the displayed quote. Reopen the diary after the ford and try turning a page. Neither reading nor reselecting a destination should spend an hour.
3. **Recover.** On arrival, the Studio sees seven cells. Only the road belongs in the diary. Walk north, return and reload. The same extra page must appear once in the pocket diary and the old map. The French desktop test passed that route. Whether players understand the link between the two expeditions still needs observation.

## A walk through the mist

In fd30191 the next patch of ground stayed blurred for the whole approach to Studio Echo. In the field it snapped into focus at mid-step. Both made a walk hard to distinguish from an instant move with a delay. The [arrival test](arrival-light.md) samples the near edge, centre and far edge during a westward step out of Bresme, a diagonal step and a field crossing. Both Chromium and WebKit showed the edges clearing in order. The test stretches each step to four seconds to take measurements. At normal speed the separate Chromium timing check measured 1.04–1.08 seconds per 3 km step.

The illustrated paper panels exposed a second problem. On short screens the lower edge of Restore fell outside the visible page. Let the folded panel use more height for this action and remove its repeated hint. The first action and machine choice now pass the Chromium visibility check at 320, 375 and 390 CSS pixels. Try the ordinary one-second walk on a physical phone next. Check whether a new player can see where the mist starts to lift while following the traveller.

## The first beat

1. **Enter.** In 4067c9c a new arrival got four Bassline, an expanding frontier, a production rate and an unexplained Play button before inspecting the floor. The [opening rule](studio-interface.md) now gates all four at the worker. Before cleaning, the Hero can walk or wait without a musical income. A report, an interrupted construction job and a return from the field retain that rule. A normal test run on the revised build took 704.75 credited seconds to bring the two survivors home.
2. **Interrupt.** A French 568 × 320 screen rotated after cleaning showed the drum but clipped Gather Stone. Put the optional strike in the heading row in short landscape, the story on the left and the decision on the right. Check top and bottom hit points before any scroll. The same 320 × 568 phone in portrait keeps the decision under the passage.
3. **Recover.** Keep one map mounted from the road through the sleeping Studio and the first sound. Across 320 × 568, 568 × 320, 1366 × 768 and 390 × 844, those three phases passed Chromium and WebKit checks for the instruments, scale, hero, page, button edges and header. These are emulations. Ask a first-time phone player to predict what a drumbeat will do and to find the optional yard inspection without a hint.

## The Lindquist leaflet and the second object

The first phone capture placed Kaylee’s hearts on the printed scale and ran the tent arrow through the cart track. Offset the annotations from the route labels, then read the leaflet at 320, 390, 844 and 1440 pixels in English and French. Tapping the sheet zooms into the selected spot. Keep the printed prospectus, fan annotations and present-day locator distinct. The hero’s comment explains why a family would preserve a discount coupon for three centuries.

An initial reload test waited for an autosave at two seconds. The actual interval is four. The revised test stops at that checkpoint, exactly one second before the label becomes a possession. On both browser engines a reload there retains the job and shows only the map. Completing the job adds one label and the bag. Folding the map returns to the expanded tag. The [playable brief](fan-map.md) covers the shortcut and later field finds.
