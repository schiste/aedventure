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
- Strike gains one focus. Parry blocks eight damage and builds two focus.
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
The seven Rust tests cover a thousand procedural seeds, both fixed layouts,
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
all seven focused Rust tests passed. Longer-run balance still needs
playtesting, particularly the relative value of a cloak and a flask.
