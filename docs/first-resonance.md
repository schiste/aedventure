# The First Resonance · Chapter I

## Player outcome
Keep Studio Echo audible while away. Trade immediate Bassline for better
production, send the same Hero into the Bresme caves, choose the settlement's
first promise, and bring knowledge into another cycle. The chapter is a
repeatable beginning to an endless campaign.

## Authoritative layer
The existing add-core GameState, simulation, save, Bubble, combat, and worker
own the campaign. The chapter projection supplies prices and legal actions.
The ADD browser has a dedicated chapter view and save slot so continuing
an existing world stays safe. Structured scenes and links belong to add-content.
The renderer and sound graph read snapshots. No runtime generation service.

## Affected content IDs
Chapter actions and scenes in packages/add-content/src/content/chapter.ts,
structure.base, structure.crystal_circle, tile.survivor_cave, rat, giant_rat,
and the three Crystal bands. Reference material includes legacy/add/mechanics/
specifications.md sections 1.2–1.3 and legacy/add/documentation/general.md.

## Acceptance scenarios
1. A new survivor generates Bassline unattended. Playing a phrase accelerates it.
   Spending reserves lowers the target and the existing hold/decay governs loss.
2. Leaving mid-fight in Watch keeps the Hero safe. Unlocking automation opens
   alternative orders and names the limits and consequences before commitment.
3. Save during a descent. The same seed, room and next combat roll survive reload.
   A player can finish the chapter safely or accept deeper hazards by choice.
4. Tune again. Hero experience and founding promises persist, new routes vary.

## Focused verification
Run cargo test -p add-core --lib chapter, npm run agent:verify:add-ui,
npm run verify and the chapter browser smoke on desktop and phone.

## Scope guard and likely follow-up
Extend apps/add-rpg without moving rules into presentation. Keep legacy
material as reference. Longer-term milestones and acceptance evidence below.

## Running the chapter

Use the repository's Node, Rust, wasm-pack and wasm32 setup. After npm ci,
run `npm --workspace @aedventure/add-rpg run build:browser`, then
`npm --workspace @aedventure/add-rpg run preview`. Open the printed address
with `/app/?chapter=1`. Switch English and French in the top bar. Sound is
opt-in. Select the Aedventure wordmark to go back to the original menu.

The slot `aedventure.chapter1.v1` is local to the browser and origin. Actions
and periodic checkpoints export the normal ADD save. The chapter state is
optional, so pre-chapter saves need no conversion. A hidden tab suspends its
foreground timer. Visibility restoration and loading a stored save each use
the same Rust offline command. There is no account, cloud sync or live AI.

## Decisions for this build

The guidelines below distinguish implemented mechanics from production goals.
Specific timings and prices are provisional playtest values.

| System | Current implementation |
| --- | --- |
| Idle economy | Hero produces Bassline. A phrase earns up to four more every twelve seconds. Assign a musician to drum or synth. Invest in storage, field polish and a flywheel. |
| Bubble | The existing Rust field budget, terrain impedance, hard blockers, Harmonics, power and delayed decay determine safe hexes. The panel paints the authoritative grid. The first stable ring gates departure. |
| Watch | Default defensive offline production at 25% for three minutes. A distant or sleeping player never commits story choices or loses combat rounds. |
| Gather | Flywheel upgrade, 65% for an hour. |
| Patrol | Flywheel and one recovered memory. 85% for eight hours. Spend eight Bassline per successful 90 production seconds, respecting the chosen reserve. Orders continue while active. |
| Expedition | The lit cistern is authored. The lower route shuffles two salvage rooms and a fight deterministically. Keep the roster producing while the Hero is away. Wounds and unbanked cargo are at risk only on the dangerous path. |
| Settlement | The loft seats two new residents. Keep them together, charter an ally or provoke a rebellion. The outcome changes production, inherited storage or the next deep fight. |
| Civilization | Tuning is voluntary. Keep the same Hero's XP, Echo Scars, decisions, memories, allied and rebel counts, and the random stream. Restart staffing, buildings, orders and resources. Each pair of memories increases starting output, capped at ten levels. |
| Sound | The score in `sound.ts` schedules original synthesized voices on one clock. Bass, singing, overtone, machinery and location each contribute. Combat changes tempo. The archive and council decisions change the arrangement. No soundtrack samples or runtime requests are required. |

## Canon and proposed stories

Studio Echo, Les Grottes de la Bresme, the year 311 AS and the acoustic
survival premise come from [the wiki](../lore/README.md). Tone follows the
[writing guide](../lore/tone_guide.md). The chapter's particular recording,
shift rota, survivors, flywheel, hayloft vote and political consequences are
**proposals**. They have no effect on the canonical wiki.

The chapter has typed, bilingual scenes, choices and sound cues in
`packages/add-content/src/content/chapter.ts`. Adding a scene requires a
protocol key and a Rust transition. The existing Ink runtime remains available
to the original story. Converting the new chapter to Ink and connecting votes
to the broader standing and rumor graph remain opportunities.

Modern Pernay and Saint-Étienne-de-Chigny anchors come from OpenStreetMap
relations [77131](https://www.openstreetmap.org/relation/77131) and
[76313](https://www.openstreetmap.org/relation/76313), via Nominatim.
© OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright).
The linked Wikidata identifiers [Q1170939](https://www.wikidata.org/wiki/Q1170939)
and [Q1157580](https://www.wikidata.org/wiki/Q1157580) come from the French
Wikipedia articles [Pernay](https://fr.wikipedia.org/wiki/Pernay) and
[Saint-Étienne-de-Chigny](https://fr.wikipedia.org/wiki/Saint-%C3%89tienne-de-Chigny).
These are modern commune coordinates. The fictional settlements remain six
hexes apart on the game's eastward axis. A regional import must distinguish
surveyed geography from fictional travel distances and preserve attribution.

## Production roadmap

1. **First hour.** Playtest the short opening, the income cap, active bonus,
   loss warnings and patrol economy. Add returning-player explanations and
   more specialized workstations. Measure active and idle sessions separately.
2. **Settlement depth.** Named inhabitants, needs, training, production chains,
   building placement and upgrades. Compare each Bubble change with the
   original ripple, occlusion, relays, forward shelters and forced-return rules.
3. **Exploration.** Import regional terrain and relief offline, generate seeded
   room graphs with tactical choices by default, preserve authored dungeons
   and let the Hero spend exposure on traversable routes. The current chamber
   order is only the first test of generation.
4. **Long play.** Give the Studio's descendants territorial claims, diplomacy,
   supply networks and rebellions. Unlock continuous 4X play gradually.
   Support conditional orders with forecasts, reserves and explicit maximum
   losses. Keep defensive play viable and name every reward it forgoes.
5. **Production content.** Aim for an authored spine, contextual scenes and
   emergent outcomes in roughly a 30/40/30 mix. Extend the painterly assets
   with moving workers, equipment and building states. Maintain visual
   equivalents for acoustic feedback, accessible motion and both languages.

Chapter I is a short playable iteration. Multi-hour balance, animated actors,
full procedural interiors and continuous multi-settlement simulation have yet
to be built.

## Acceptance evidence

- `cargo test -p add-core --lib chapter` covers the offline cap, choir income,
  seeded fight replay, all three votes, patrol reserves and voluntary Tuning.
- `npm run smoke:chapter:built` uses headless Chromium and the real WASM
  worker. It advances the browser clock, takes the safe and lower routes,
  reloads a manual fight, enables auto combat, grants a charter and confirms
  the next cycle in French on a 375-pixel viewport. Set `CHAPTER_SHOTS` to an
  existing directory to retain captures.
- The three original AI-generated paintings are indexed in
  `apps/add-rpg/src/browser/chapter/art.ts`. Studio Echo, the cave bridge and
  the hayloft use compressed WebP. The sound toggle starts silent and requires
  a player gesture. Browser tests exercise the toggle and visual feedback.
  Speaker and headphone balance still need listening tests.
