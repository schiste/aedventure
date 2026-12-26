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

One French replay advanced time by 16 increments of 3.75 seconds with the report open. The old countdown went from 175 to 107 seconds and pressure climbed from zero to one. The new countdown and turn stayed fixed. Hold preserved the relay. Resuming instead under Patrol allowed the one approved attack. Two envoys restored the alliance. See [Touraine](chapter-region.md) for the controls and stale authorization tests.

## Pass 3 · The entrance fails to load

Blocking the first Village script left both browsers able to visit Reels. Returning to the Village still failed. The first recovery implementation checked for a live page, awaited a fresh save and reopened the same area once. It passed Chromium. WebKit reused a failed module preload through the reload. Omitting the redundant preload on the four optional scripts restored a real request and kept the opening free of those areas. This can defer a script until its CSS arrives.

Repeating that experiment with a missing Touraine stylesheet revealed a second failure. A return through Reels could display the map without its layout. The chapter now remembers a failed destination for the lifetime of that page and keeps its working recovery action available. The test checks the actual position style of an atlas pin after retrying. It also checks that a connection failure or a rejected save leaves the current document open. A document check cannot guarantee that a connection will last through a reload.

## What changed when the guides were used together

| Question | Observed result | Remaining question |
| --- | --- | --- |
| Can a player see and undo a settlement move? | [Village](chapter-town.md) labels partners and displaced bonuses. Escape kept all 12 lots open. Confirming and reversing moved a worker from 2 to 4 to 2. At 320×640 French, revolt confirmation ended at y=624 before scrolling. | Can a player predict loss of Bubble support during a shift? |
| Does scouting justify its cost? | In 1,000 matched two-leg plans, routing through known space reduced snare crossings from 1,000 to 110. Hidden bypasses give no advantage. [Bresme](chapter-depths.md) also tests actual paid movement and relic acquisition. | How often will a new player deliberately spend Chorus to discover a bypass? |
| Does Auto waste tools? | In 1,000 rank-three flask runs, losses with unused tonics fell from 141 to zero. All still failed by floor six. The mantle led the scripted fifth-clear comparison. | Compare acquisition costs and manual detours over a long campaign before adjusting armor. |
| Can an experiment change live orders? | Previewing March used to redirect an active convoy and lower its reserve. The active settings are protected during the preview. | Can players distinguish the regional Hold from economic Watch when both are called Veille in French? |

## Reproduce

Run from the repository root with its browser, Node, Rust and WASM tooling installed. The recovery and design tests also accept `CHAPTER_BUILD` pointing to an existing Vite output. Set `CHAPTER_SHOTS` to an existing directory outside the checkout for the phone trace. The browser scripts run against local production assets. Simulation progress uses the real worker. Time, storage write failures and unavailable network responses are controlled in the tests.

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
