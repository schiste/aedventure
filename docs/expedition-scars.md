# Echo Scars

## Brief

A forced return, emergency rescue or failed voluntary deep descent already leaves a scar in the survival record. The player should be able to give each of those marks a story. Show three adaptations, each with a genuine benefit and a drawback. Preserve the right to wait. Never turn a passage of offline time into a treatment decision. Keep the screen folded into the existing hero sheet, reserve its place for players with a mark, make the costs unambiguous in French and English and keep the opening and map scales intact.

The historic [Echo Scar design](../legacy/add/documentation/echo-scars-v0.md), [mechanics](../legacy/add/mechanics/specifications.md) lines 51–59 and [EchoScarSystemConfig](../legacy/add/documentation/object-templates.json) lines 1853–2028 describe one stack per forced return, three eligible candidates weighted without replacement, a catalogue of 15, one drawback and one adaptation per scar, and a consumable cure. They leave the acquisition weights, diminishing returns, cure recipe and several stat hooks open for design.

## Playtest goals

- Recover a real scar from each available trigger. Recover none on ordinary first-floor losses or safe travel.
- Compare three distinct entries, reload, defer, return and choose. The persisted candidates should remain unchanged. Reject a choice outside the draw, a stale turn, duplicate choices and a claim while unavailable.
- Check every declared multiplier at zero, one and a high count. Prove real differences on a journey, during production and in a contest.
- Brew a single treatment with finite supplies and a field note. Verify one chosen stack’s effect disappears, the counter agrees, unclaimed choices remain and tuning preserves the remaining condition.
- Check narrow-device labels, a safety warning, cancelling a proposed treatment and the enhanced monitor. No diagnosis, medication or sound processing should appear during the opening.

## What changes in play

The [simulation](../crates/add-core/src/simulation/campaign/scars.rs) compares the persistent survival total with previously chosen stacks. The difference is the number of unclaimed choices. Existing forced-return rules, actual rescue commands, a lost opt-in deep floor, and collapse in a voluntary field skirmish all use that total. The first dungeon floor, a nonviolent bypass, a delay, a retreat and examining a scar are free. The separate classic auto-battler retains its existing 2% aggregate HP and attack penalty per mark, capped at 30%. The 15 Chapter adaptations below wait for acceptance.

| Original scar | Active benefit per stack | Consequence per stack |
| --- | --- | --- |
| Deeper Voice | Hero percussion Bassline ×1.50 | Hero synth Harmonics ×0.80 |
| Tinnitus Bloom | +5 critical rating | −5 accuracy |
| Metronome Heart | Survey, search and harvest time ×0.95 | Technique recovery ×1.05 |
| Filter Sneeze | Out-of-combat supply cooldown ×0.90 | Studio protection recovery time ×1.05 |
| Bone Conduction | +0.01 combat advantage | Head target weight ×1.10 |
| Muffled World | Visible protection waveform, percentage and open-air time | Softer filtered game cues |
| Hairline Fracture | +1 repair per glue | Repair cost ×1.10 |
| Echo Laugh | Vibes ×1.05 at home when everyone has a bed | Vibes ×0.95 at home during bed shortages |
| Glass Teeth | +5 accuracy | Wounds dealt ×0.95 |
| Static Fingers | Consumable find chance ×1.05 | One fewer ring slot |
| Pulse Memory | Forced return time ×0.98 | Forced return threshold ×0.95 |
| Low Battery Miracle | Extra glue in trials and when collecting with space | One fewer supply slot down to the last pocket |
| Rhythm Sickness | +3 critical rating | Ordinary encounter chance ×1.05 |
| Salt and Snow | Open-air endurance ×1.05 | Hero water collection ×0.95 |
| Polite Panic | +6 reply accuracy | −3 accuracy on all attacks |

## Chapter design decisions

- The authored data keeps all 15 IDs and bilingual original diary lines. The three-option draw favours unfamiliar scars. Weight starts at five and falls by one per stack to a minimum of one. Travel and cave experience double weights of three relevant scars each. Muffled World can occur once at a time. A stack count survives retuning and cures. Numerical effects count up to four active stacks per kind, including the global ring, pocket and capacity limits. Integer-turn trials round technique recovery upward and retain at least one wound when a hit lands.
- The [hero sheet](../apps/add-rpg/src/browser/campaign/scars.tsx) opens each entry before a second button accepts the pair. Declining keeps the same three options. The choice lives at Studio Echo with at least one crew member and no active job or encounter. Being home is enough after a forced return clears the hero's assigned role.
- A single dose costs two town supplies and one field note. Only one bottle can be held. The player chooses which stack to treat, and can back out before spending the dose. Treatment removes one survival mark and its pair of effects. A stale turn or mismatched count cannot consume a second mark. All other stacks and outstanding choices remain.
- The three-kilometre crossing and the 500-metre substeps are fixed. Metronome Heart accelerates survey work in Chapter. Muffled World leaves text, timing, volume controls and speech alone. It uses a low-pass filter on the game's synthesized cues. Muted play retains the full monitor.

## Verification

Seven targeted Rust tests exercise a forced return, both emergency rescue commands, active battle rejection, retreat, collapse, save/reload, an entire offline interval, rest, production and a treatment followed by retuning. They also compare every ID to the source catalogue and test 1,024 seeded draws. [The WASM route](../scripts/campaign-scars.cjs) starts at the grotto, banks an observation, descends until defeat, earns Salle Piaf provisions and replays all three actual offers through treatment without altering the save. In an isolated HeroSheet harness, Chromium and WebKit passed the narrow-screen defer, choose, cost, treatment and replay checks. This covers browser engines, not physical devices.
