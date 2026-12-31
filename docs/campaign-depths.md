# The lower galleries of the Bresme

## Player outcome
The Hero can take a side trip at the Studio. Read a hidden floor, hunt the
tuning fork, and beat the guardian by hand or delegate the whole floor. A
cleared floor offers a choice between taking the haul home and staking it
on the next descent. All the original Chapter I story paths stay open.

## Authoritative layer
`crates/add-core/src/simulation/campaign/depths.rs` owns the run, legal moves,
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
1. At departure with the Bresme road open, start a new drift. Only revealed paths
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
After recruiting the first two residents, keep the first three steps of the [Bresme road](hex-world.md) protected. A broken route or exhausted Hero closes entry until recovery.
Tap Bresme, choose **Explore the depths** and select **Shifting drift**. The first map changes each visit.
Two fixed plans unlock after one and two cleared floors. The Hero leaves their
Studio job during the run, while residents continue producing resources.

- Select a lit stone to walk to it. Movement stops at the first event.
  Focus the map for arrow-key movement. Spend three Chorus to reveal the
  whole floor. The two signals show the tuning fork and gate through the fog.
  A manual destination tap tries known paths up to eight steps longer to
  skirt snares without adding a fight. Tapping the snare itself commits.
- Take the fork to the warden. Caches supply two memories and a tonic.
  A spring heals up to ten HP. Snares cost two HP plus the current depth.
- Strike gains one focus. Parry blocks eight damage and builds two focus until full.
  Crescendo spends three focus on a heavy hit. Drinking a tonic heals up
  to fourteen HP without advancing the enemy turn.
- Auto seeks the fork and gate, fights, and drinks tonics at one third HP
  or before an otherwise lethal reply when the Hero can still heal.
  It never spends Chorus or chooses a deeper floor. Manual takes back
  control and the Hero waits between turns.
- Bank the haul to gain memories and improve the route's relic by one rank
  per floor, to rank three. The first reward equips itself. Later rewards
  offer a switch and keep your current selection until you accept.
  Equip one relic for extra attack, damage
  reduction, or spare tonics. Going deeper regenerates the map, adds
  one attack, heals up to ten HP, and strengthens every enemy.
- Retreat and defeat lose the unbanked pack. Only defeat below floor one
  adds a permanent Echo Scar. Banked memories, equipment, and records
  persist across retuning.

## Acceptance evidence
The focused Rust tests cover a thousand procedural seeds, both fixed layouts,
single-use loot, resource deductions, manual turns, both loss tiers, relic
rewards, chapter command routing, save restoration and offline safety.
Run `node scripts/campaign-depths-smoke.cjs` after the browser build. The
test starts from a fresh chapter, examines the persisted save, and shifts
the page clock without editing game state. Set `CAMPAIGN_SHOTS` to an output
directory to capture the entrance, board, French combat, gate and relics.

Verified in headless Chromium at 1366 × 768 and 350 × 812. The built
browser test passed, including a manual step, a paid sounding, guard,
auto combat resumed unchanged after an hour away, a banked relic and
the transition back to regular travel. The ADD TypeScript build and
all focused Rust tests passed. Longer-run balance still needs
playtesting, particularly the relative value of a cloak and a flask.

## Historical first three passes on Shifting drift

These observations predate the integrated audits below. The newer
experiments replace the original healing and relic comparison.

The [dungeon guide](../.agents/skills/aedventure-design/references/dungeons.md)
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
95th percentile and 20 median HP remaining. At that point the result was 32,
40 and 21 respectively. At 0.75 seconds per auto action this corresponds
to 24 seconds at the median. Of 1,000 attempts, 1,000 cleared the first
floor, 998 reached the second clear, 839 the third, 208 the fourth and
none the fifth. This steep tail applies to the unequipped baseline.

### Historical active comparison

Holding the automated path and one-third-health tonic rule constant,
a scripted player chose strike for a kill, burst at full focus and parry
otherwise. The first floor required 35 median actions with 23 median HP
remaining. The same 1,000 seeds yielded 1,000, 1,000, 1,000, 544 and 0
successive clears. The fourth-floor improvement from 208 to 544 shows the
value of changing tactics on this path. Neither strategy looted the
optional supplies or used a relic. A matched loadout comparison follows.

### Historical fifth-floor comparison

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
This prompted the check for actual acquisition and a fair recovery policy below.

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

## Integrated review of equipment, navigation and recovery

Run `cargo test -p add-core --lib depths -- --nocapture` for current
measurements and `node scripts/campaign-depths-smoke.cjs` after building
the browser. These checks cover an unaided Hero and earned equipment.
They preserve the original save shape and enemy damage.

### 1 · What did I earn, and what am I wearing?

The old comparison gave the test Hero a top-rank item. It skipped the
question of how to get it. The mobile entrance also hid the loadout
inside a closed drawer. The new entrance shows each available route's
reward and projected bonus. Banking the first item equips it. A later
reward offers a direct switch while preserving the previous choice.
The receipt distinguishes “Equip” from “Equipped” and « Équiper » from
« Équipé ». The inventory remains accessible for changing back.

The Rust test banks the first floor three times per route using the
regular commands and equips the reward after each bank. Shifting drift
delivered a rank-three mallet after 88 automatic actions. Bell foundry
raised the cumulative count to 166 for a rank-three mantle. The singing
well brought the total to 294 for a rank-three flask. That is nine
returns and 220.5 seconds of automatic actions, excluding taps, access
prerequisites and time between journeys. Deeper banking can shorten
the sequence. The test also exercises denied unowned and mid-run
equipment changes, serialization and inheritance.

The extended built smoke earned each item through the browser worker,
reloaded with the mantle, verified the mallet's attack and flask's
extra tonic, switched back through all three items, cancelled a retreat,
then confirmed one. The direct switch was visible before scrolling in
French at 350 × 812. The test started at 1366 × 768 with sound off.
The next question was whether manual movement could find supplies.

### 2 · Can I collect the tonic without stepping into the snare?

The graph audit proved a bypass existed. The route picker still chose
the shortest path regardless of a paid reveal. For seeds 0 through
999, planning the two legs after revealing every tile gave 1,000
snare crossings and 336 cache visits. The new picker tried an alternate
visible route under the eight-step and no-extra-enemy constraints. The
same plans now include 110 snares and 1,398 caches. Selecting a known
snare explicitly still works. A hidden bypass grants no advantage.

An additional replay paid three Chorus in both cohorts and replanned
after every event, holding combat and healing constant. All first floors
cleared. Actual taps picked up one more cache than the two-leg prediction.

| Action policy | Snares | Caches | Memories at gate |
| --- | ---: | ---: | ---: |
| Auto movement and combat | 1,000 | 336 | 6,000 |
| Tap current objective, delegate combat | 110 | 1,399 | 7,616 |

These totals describe unbanked packs. Manual selection requires attention.
A detour that introduces another enemy may still be useful, but it takes
an explicit choice. What happens when the Hero reaches a dangerous
fight with an unused tonic?

### 3 · Can the Hero recover before an announced lethal attack?

A rank-three flask left an unused tonic on 141 of 1,000 automatic losses
through floor six. The old one-third threshold missed lethal replies at
12 of 34 HP. Auto now checks the planned attack, block, armour, and
whether a finishing blow cancels retaliation before triggering additional
healing. A tonic grants up to 14 HP without advancing the enemy turn.
The flask replay now had zero unused tonics at those losses. All 1,000
still eventually failed by floor six. This improves recovery without
guaranteeing survival.

The comparative replay applies the same healing rule to scripted combat
and Auto. The script strikes to finish, bursts when charged and otherwise
parries. Both use the same automatic movement. Manual players retain
control of their own tonic timing. Cumulative clears out of 1,000 starts
follow. Only the skill choice differs within a pair.

| Equipped item | Target | Auto before → current | Script before → current |
| --- | --- | ---: | ---: |
| None | Fourth clear | 208 → 218 | 544 → 603 |
| None | Fifth clear | 0 → 0 | 0 → 0 |
| Rank-three mallet | Fifth clear | 269 → 340 | 337 → 452 |
| Rank-three mantle | Fifth clear | 526 → 526 | 919 → 919 |
| Rank-three flask | Fifth clear | 182 → 207 | 428 → 493 |

The unchanged mantle is a useful counterexample. Armour already prevented
many lethal replies, and the flask still trails it here. Check lower
ranks, supply detours and real players' choices of when to bank before
changing equipment strength. The scripts measure survival. They do not measure enjoyment
or the value of rewards actually brought home.
