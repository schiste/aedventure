# Chapter I design playtests

These measurements describe release 523cdcb and its predecessors. See the [subsequent combined audits](design-audits.md) for updated layouts, dungeon results and return behavior.

## ADD brief

**Player outcome.** On a phone, find a meaningful action before scrolling, understand the idle alternative, read the terrain and cost of a commitment, and return to the same hero after an absence. Make late strategy easy to find without presenting every system at arrival.

**Authority.** Chapter state, offers, procedural floors and time belong to `crates/add-core/src/simulation/campaign*`. The UI reads worker snapshots in `apps/add-rpg/src/browser/campaign`. Bilingual story and hints belong in `packages/add-content/src/content/campaign.ts`. Preserve the existing save keys, IDs and lore. No new engine or archive dependency.

**IDs and references.** Chapter I, arrival through home, play, restore, recruit, travel, cross, descend, tune, watch, gather, patrol. Field, town, depths, region and chronicle command families. Consult [routing](add-capability-map.md), [canon and proposals](first-resonance.md) and [campaign](campaign-overview.md).

**Scenarios.** Start empty at 375×667, in English and French. Verify a tap changes a resource, then restore and reload. Test a route with and without combat. Check the relationship between the local six-hex journey, the cave runs and the wider map. Verify pause, offline production, opt-outs, repeat play, saving and pointer access.

**Verification.** Use `npm run smoke:design:built` after a browser build, then `npm run smoke:campaign:built`, Rust chapter tests and `npm run verify`. Record results, failed predictions and the next design question here. Screenshots are local evidence. Human play and physical phone tests remain separate.

## Pass 1 · Finding the first beat

Prediction: one bar and a shorter opening would show both first actions without a swipe. Tested the public release files and a new production build with the same Chromium touch profiles, fresh storage and reduced motion. Controls count includes links, disabled buttons and duplicated shortcuts in the rendered document. Counted before browser automation could scroll to a target.

| Viewport and language | Old page height | Old phrase top | Revised page height | Revised phrase top |
| --- | ---: | ---: | ---: | ---: |
| 320×568 EN | 970 | 869 | 568 | 369 |
| 360×640 FR | 944 | 843 | 640 | 463 |
| 375×667 EN | 976 | 875 | 667 | 460 |
| 390×844 FR | 961 | 861 | 844 | 582 |
| 430×932 EN | 991 | 891 | 932 | 597 |

On all five screens the opening went from 19 controls to eight. Both choices fit and Play → Restore → reload reached the survivors. The action and the result are closer, but the reply still showed a disabled 12 Bassline cost, no rate and no wait estimate. The old Bubble bar also disappeared. Revised both skills to check the second decision, actual hit visibility and the boundary of safe movement before treating a compact screen as a win.

## Pass 2 · Recovery and route reading

Applied the new second-decision check. The initial 4 Bassline and +0.14/s now sit next to the first cost. After spending, the survivors need 12 and production is about 0.19/s. The disabled choice estimates the remaining idle wait. EN and FR reloads brought the same scene back. With no starting crew the header prioritizes Bassline. The full breakdown is available in More.

Applied the boundary check. The previous map inferred safety from one hex. A lit endpoint surrounded by inactive neighbors is reachable only by leaving protection. The Rust planner now previews the preferred full path, duration and cargo. In the regression test a two-hex destination changed from protected (+1) to exposed (+3) after losing the inner ring. The game rejected the protected dispatch, suspended the exposed trip offline and returned with the stated cargo after eight normal seconds. Web tests selected both route classes, banked one memory and marked a searched site.

A new problem surfaced on the return to Orders. The defensive player had to read about raids and reserves before even fitting the flywheel. A 320×568 screenshot also showed a fixed bar covering part of a lower control. Added a pre-unlock disclosure check and a focus/occlusion test to the next pass.

## Pass 3 · Returning with a plan

Applied the disclosure test. Orders now presents Watch and a route to the next unlock, then shows Gather and Patrol only when available or active. A named active row keeps the alternatives in the same positions. Each shows production rules and risk. The selected policy, reserve and explicit opt-in to a regional attack remain separate decisions. The new automated trace changes the clock without creating resources or editing a save.

With the same hour away, the worker credited 2,340 s on Gather, then 45 s after returning to Watch with zero springs. In the 320, 375 and 390 profiles, keyboard focus reached the upgrade, mobile taps reached all four destinations, exit returned focus to More, and a short field search banked the advertised memory. The campaign trace restored a manual battle and the previous save through the portable import. In final framing at 375×667 the opening illustration uses some of the space recovered in pass 1. The phrase now spans y=510–558 and both opening actions still fit. Across the five portraits the final phrase bottoms were 432, 559, 558, 681 and 704 pixels in ascending width order.

### What the other spaces taught us

| System | Evidence from the three local passes | Unresolved question |
| --- | --- | --- |
| [Common Yard](campaign-town.md) | At 350 px the yard went from 1,098 to 671 px tall. The third assignment's lower edge moved from 1,299 to 535 px within the village. Placement preview costs nothing. | Can a newcomer discover the partner star and explain a change in faction loyalty? |
| [Bresme](campaign-depths.md) | All 1,000 final Drift samples had a bypass cache. On identical routes, the fourth clear rose from 208 to 544 with scripted tactics. | Rank-three cloak plus active turns reached 919 fifth clears. Compare the time to earn it with other relics before changing armor. |
| [Touraine](campaign-region.md) | At 375×667 the French March confirmation moved from y=1,030 to 529 with warning and cap visible. The next important stop toward Tours changed after the charter. | Do players understand that choosing Patrol also permits a separately authorized March to execute offline? |

### Reproduction and limits

Use the repository's normal setup and browser dependencies. Build before measuring. To compare with an earlier production tree, point `CAMPAIGN_BUILD` at its Vite output and pass `--measure`. Set `CAMPAIGN_SHOTS` to an existing directory outside the checkout for screenshots. Measurements include a local browser, real WASM and simulated touch. Seed tests model explicit policies. They cannot establish enjoyment, thumb accuracy, accessibility conformance, iOS memory behavior or the long-term balance of a live strategy campaign.

```sh
npm --workspace @aedventure/add-rpg run build:browser
npm run smoke:design:built
npm run smoke:campaign:built
cargo test -p add-core --lib depths::pacing -- --nocapture
cargo test -p add-core --lib previews_cover
npm run verify
```

The [combined design skill](../.agents/skills/aedventure-design/SKILL.md) contains the revised procedure, including cases the first two passes missed. Next observe first-time and returning players without coaching. Ask them to predict an offline outcome, find the safe alternate path and recover from a failed trip. Check one-handed play, VoiceOver, 200% zoom, phone rotation and real overnight returns. Use those observations to judge which actions still feel buried.

## Release evidence

- The final browser production bundle passed the phone and campaign suites. Reloading a real save from the previous release on the same origin preserved the repaired Studio, survivor scene, Hero progress, cycle and memories. Compare floating XP with a tolerance of 10⁻¹⁰ for serialization noise.
- Measuring the *unique files requested* through the first Studio screen at 375×667 gave 2,867,668 → 2,152,228 uncompressed bytes (about 25% less). Approximate individually gzipped bytes were 1,280,777 → 1,055,521 (−17.6%). This measures file payloads, excluding headers, server compression choices and device latency. Four specialist panels now load at first visit. A newly visited panel can therefore require connectivity.
- Browser-only size optimization and link-time optimization reduced WASM from 1,969,658 to 1,338,870 bytes. Both engine budgets pass. The original strict catalog check failed five limits. The new one still fails three. JS totals 2,185,596 bytes against 2,050,000. Non-audio assets total 6,858,336 against 4,205,000 and 4,174,939 gzipped against 1,470,000. This includes all the paintings and the classic renderer whether visited or not. The budgets are unchanged. Reproduce with `npm run qa:add-rpg:size:built`.
- The documentation checks and `npm run verify` passed, including 287 core tests and 20 scenario tests. After publication, all 33 live files fetched without authentication matched the tested release byte for byte.
