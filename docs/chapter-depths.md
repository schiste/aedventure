# The lower galleries of the Bresme

## Player outcome
The Hero can take a side trip at the Studio. Read a hidden floor, hunt the
tuning fork, and beat the guardian by hand or delegate the whole floor. A
cleared floor offers a choice between taking the haul home and staking it
on the next descent. All the original Chapter I story paths stay open.

## Authoritative layer
`crates/add-core/src/simulation/chapter/depths.rs` owns the run, legal moves,
random stream, Hero assignment, loot, HP, scars and settlement rewards. Chapter
ticks pause this expedition while offline. The protocol mirrors its serializable
state. The Solid panel in `apps/add-rpg` renders it and submits commands.
The authored layouts and bilingual copy live in `packages/add-content`.

## Affected content IDs
Routes `drift`, `bells`, `well` and equipment `mallet`, `cloak`, `flask`
are proposed additions under the canon Bresme caves. These are fictional
interiors. Neither the old adventure simulations nor a map provider is needed
at runtime.

## Acceptance scenarios
1. At departure with a full ring, start a new drift. Only revealed paths
   are navigable manually. The fork always has a path around the sealed gate.
2. Save during a fight and spend a night away. No damage or turns elapse.
3. Delegate a floor. At the gate the expedition waits for an explicit choice.
   Banked relics and the deepest record survive the next cycle.
4. Escalate from the gate. Retreat forfeits the pack. Defeat on a deeper
   floor additionally leaves one Echo Scar.

## Focused verification
Run `cargo test -p add-core --lib depths` and the ADD TypeScript build.
Exercise the Chapter I panel in English and French at narrow and wide sizes.

## Likely follow-up and scope guard
Tune enemy damage and relic progression against playtest results. Keep this
feature inside Chapter I and its current worker. No separate game runtime,
external service, or live AI is involved.

## Playing the side route
After recruiting the first two residents, let the Bubble reach its first ring.
Open **Depths** and select **Shifting drift**. The first map changes each visit.
Two fixed plans unlock after one and two cleared floors. The Hero leaves their
Studio job during the run, while residents continue producing resources.

- Select a lit stone to walk to it. Movement stops at the first event.
  Focus the map for arrow-key movement. Spend three Chorus to reveal the
  whole floor. The two signals show the tuning fork and gate through the fog.
- Take the fork to the warden. Caches supply two memories and a tonic.
  A spring heals up to ten HP. Snares cost two HP plus the current depth.
- Strike gains one focus. Parry blocks eight damage and builds two focus until full.
  Crescendo spends three focus on a heavy hit. Drinking a tonic heals up
  to fourteen HP without advancing the enemy turn.
- Auto seeks the fork and gate, fights, and drinks tonics as needed.
  It never spends Chorus or chooses a deeper floor. Manual takes back
  control and the Hero waits between turns.
- Bank the haul to gain memories and improve the route's relic by one rank
  per floor, to rank three. Equip one relic for extra attack, damage
  reduction, or spare tonics. Going deeper regenerates the map, adds
  one attack, heals up to ten HP, and strengthens every enemy.
- Retreat and defeat lose the unbanked pack. Only defeat below floor one
  adds a permanent Echo Scar. Banked memories, equipment, and records
  persist across retuning.

## Acceptance evidence
The focused Rust tests cover a thousand procedural seeds, both fixed layouts,
single-use loot, resource deductions, manual turns, both loss tiers, relic
rewards, chapter command routing, save restoration and offline safety.
Run `node scripts/chapter-depths-smoke.cjs` after the browser build. The
test starts from a fresh chapter, examines the persisted save, and shifts
the page clock without editing game state. Set `CHAPTER_SHOTS` to an output
directory to capture the entrance, board, French combat, gate and relics.

Verified in headless Chromium at 1366 × 768 and 350 × 812. The built
browser test passed, including a manual step, a paid sounding, guard,
auto combat resumed unchanged after an hour away, a banked relic and
the transition back to regular travel. The ADD TypeScript build and
all focused Rust tests passed. Longer-run balance still needs
playtesting, particularly the relative value of a cloak and a flask.

## Three design passes on Shifting drift

The [dungeon guide](../.agents/skills/aedventure-level-design/references/dungeons.md)
contains the reusable procedure. The intended player prediction is “I can
take the quickest route or walk around the snare to find a tonic.” In French,
« Je peux prendre le chemin le plus court ou contourner le piège pour trouver
un tonique. » The alternate reward is a design intention for generated
floors. It does not describe every authored passage.

Run `cargo test -p add-core --lib depths -- --nocapture` to compare seeds
0 through 999 with an unequipped Hero, no levels or field polish. The
audits use the production movement and battle functions. They deliberately
accept each subsequent risk for calibration. Real play always stops for
consent. All three passes preserve the chapter commands and save shape.

| Pass | Measurement and change | What the next review must catch |
| --- | --- | --- |
| 1 · Pace | The original automatic route hit danger in two moves on 144 seeds, skipped all ordinary foes on 85, had adjacent dangerous steps on 373, and left no side cache on 196. Placing encounters by actual first visits brought all four counts to zero. | The resulting order became predictable. Counting rooms cannot show whether a loop is worth taking. |
| 2 · Decisions | Paired a shortcut snare with a detour cache, varied the middle encounter, increased deeper enemy pressure, and disabled unlimited parries at full focus. 996 routes had a cache reachable around a snare in at most eight extra steps. | The first exception was seed 229. A loop might miss the critical route. A path that solves automatically might still be hard to play by touch. |
| 3 · Exceptions and input | Retry at most twice if the pairing fails. All 1,000 sampled layouts passed. Moved mobile equipment into a disclosure, focused the journal on available actions, and gave the compact combat board less space than the interactive board. | Keep the connected fallback. Check tiny phones, long copy, portrait rotation and an already damaged Hero separately. |

The initial automatic first floor took 31 median actions, with 40 at the
95th percentile and 20 median HP remaining. The final result was 32,
40 and 21 respectively. At 0.75 seconds per auto action this corresponds
to 24 seconds at the median. Of 1,000 attempts, 1,000 cleared the first
floor, 998 reached the second clear, 839 the third, 208 the fourth and
none the fifth. This steep tail applies to the unequipped baseline.

### Test the active alternative

Holding the automated path and one-third-health tonic rule constant,
a scripted player chose strike for a kill, burst at full focus and parry
otherwise. The first floor required 35 median actions with 23 median HP
remaining. The same 1,000 seeds yielded 1,000, 1,000, 1,000, 544 and 0
successive clears. The fourth-floor improvement from 208 to 544 shows the
value of changing tactics on this path. Neither strategy looted the
optional supplies or used a relic. A matched loadout comparison follows.

### Does the fifth floor require preparation?

The same 1,000 seeds, drummer and vocalist starting levels, one-third-health
healing threshold and automated route were replayed with one banked rank-three
relic. These are **cumulative fifth clears**. They measure a loadout given to
the test Hero, excluding the cost of earning it.

| Gear | Auto | Scripted active turns |
| --- | ---: | ---: |
| None | 0 | 0 |
| Mallet | 269 | 337 |
| Cloak | 526 | 919 |
| Flask | 182 | 428 |

The cloak's repeated mitigation outperformed extra healing on this route.
Test detour-seeking players, incoming damage by enemy, lower relic ranks and
how quickly each relic can be earned before rebalancing. The benchmark
checks that some prepared policy still reaches the fifth clear. It does
not enforce a particular winner. Reproduce with
`cargo test -p add-core --lib depths::pacing -- --nocapture`.

### Phone evidence

Using a fixed French UI fixture with a 106-pixel shell allowance, the
350 × 812 entrance, walk, fight and gate initially needed 87, 144, 153
and 121 pixels of extra scrolling. The first compact pass fit those four
states. At 320 × 568 it still exceeded the budget by 40, 157, 71 and 21
pixels. Compact objectives, a smaller read-only board and regrouped
controls brought those four fixture results to zero.

Built Chromium checks with a real worker also measured the full document.
The live shell occupied 108 pixels. The English entrance on the short
phone still needed five more pixels, which prompted a final spacing fix.
The rerun fit the 320 × 568 entrance, manual fight and charged turn, the
350 × 812 walk, French delegated fight, gate and closed inventory, and
the 1366 × 768 entrance and floor. It also checked disabled parry at full
focus, active burst, equipment selection, offline restore and regular travel.
The built test used the chapter dungeon smoke sequence with extra viewport
changes and checks on the second guard and the inventory disclosure.

These checks use simulated viewports and scripted decisions. Test a real
handset with enlarged text and someone unfamiliar with the controls. Try
the same snare with a fresh player before and after the Chorus reveal.
