# The First Resonance · Chapter I

## Player outcome
Keep Studio Echo audible while away. Trade immediate Bassline for better
production, send the same Hero into the Bresme caves, choose the settlement's
first promise, and bring knowledge into another cycle. The chapter is a
repeatable beginning to an endless campaign.

## Authoritative layer
The existing add-core GameState, simulation, save, Bubble, combat, and worker
own the campaign. The shared campaign projection supplies prices and legal actions.
The opening story uses the same map, runtime, commands and save as later arcs. Structured scenes and links belong to add-content.
The renderer and sound graph read snapshots. No runtime generation service.

## Affected content IDs
Campaign actions and opening scenes in packages/add-content/src/content/campaign.ts,
structure.base, structure.crystal_circle, tile.survivor_cave, rat, giant_rat,
and the three Crystal bands. Reference material includes legacy/add/mechanics/
specifications.md sections 1.2–1.3 and legacy/add/documentation/general.md.

## Acceptance scenarios
1. A first visit generates no Bassline until the moss is cleared. Drumming accelerates it from then on.
   Spending reserves lowers the target and the existing hold/decay governs loss.
2. Leaving mid-fight in Watch keeps the Hero safe. Unlocking automation opens
   alternative orders and names the limits and consequences before commitment.
3. Save during a descent. The same seed, room and next combat roll survive reload.
   A player can finish the chapter safely or accept deeper hazards by choice.
4. Tune again. Hero experience and founding promises persist, new routes vary.

## Focused verification
Run cargo test -p add-core --lib campaign, npm run agent:verify:add-ui,
npm run verify and the chapter browser smoke on desktop and phone.

## Scope guard and likely follow-up
Extend apps/add-rpg without moving rules into presentation. Keep legacy
material as reference. Longer-term milestones and acceptance evidence below.

## Where to go next

Read [the living world](living-world.md) for the progression beyond this opening and [the population study](simulation-scale.md) for the simulation boundaries.

The [campaign guide](campaign-overview.md) covers the four new destinations,
portable saves and the revised field. The short story opens the wider game.
The table below describes the starting economy and council vote.

## Running the game

Use the repository's Node, Rust, wasm-pack and wasm32 setup. After npm ci,
run `npm --workspace @aedventure/add-rpg run build:browser`, then
`npm --workspace @aedventure/add-rpg run preview`. Open the printed address
with `/app/`. Switch English and French in the top bar. Sound is
opt-in. The Classic interface remains available at `/app/?classic=1`.

The slot `aedventure.game.save` is local to the browser and origin. Actions
and periodic checkpoints export the normal ADD save. The browser copies earlier
Grotto saves and manual revisions on first use. Current saves take precedence. A hidden tab suspends its
foreground timer. Visibility restoration and loading a stored save each use
the same Rust offline command. There is no account, cloud sync or live AI.

## Decisions for this build

The guidelines below distinguish implemented mechanics from production goals.
Specific timings and prices are provisional playtest values.

| System | Current implementation |
| --- | --- |
| Idle economy | A cleared Crystal produces Bassline. A drumbeat earns up to four more every twelve seconds. Assign a musician to drum or synth. Invest in storage, field polish and a flywheel. |
| Bubble | The existing Rust field budget, terrain impedance, hard blockers, field Resonance, phase, polish, power and delayed decay determine safe hexes. The panel paints the authoritative grid. The [Bresme road](hex-world.md) must be protected through the third step before recruitment and subsequent cave departures. |
| Watch | Default defensive offline production at 25% for three minutes, up to six with recorded springs. A distant or sleeping player never commits story choices or loses combat rounds. |
| Gather | Flywheel upgrade, 65% for an hour. Peaceful regional orders and village production can consume inputs. |
| Patrol | Flywheel and one recovered memory. 85% for eight hours. Spend eight Bassline per successful 90 production seconds, respecting the chosen reserve. Orders continue while active. Patrol permits March to continue offline up to the attack limit. |
| Expedition | The lit cistern is authored. The lower route shuffles two salvage rooms and a fight deterministically. Keep the roster producing while the Hero is away. Wounds and unbanked cargo are at risk only on the dangerous path. |
| Settlement | The loft seats two new residents. Keep them together, charter an ally or provoke a rebellion. The outcome changes production, inherited storage or the next deep fight. |
| Civilization | [Tuning](crystal-tuning.md) is voluntary. Reserve a place for everyone. The field falls to zero, then restarts. Keep the same people, Hero, discoveries, branch histories and knowledge. New mastery improves field efficiency. Succession is a separate choice. |
| Sound | The score in `sound.ts` schedules original synthesized voices on one clock. Bass, singing, overtone, machinery and location each contribute. Combat changes tempo. The archive and council decisions change the arrangement. No soundtrack samples or runtime requests are required. |

## Canon and proposed stories

[The Studio remembers](living-memory.md) follows the council. Its witnesses offer conflicting accounts and local decisions. Their claims remain proposed stories.

Studio Echo, Les Grottes de la Bresme, the year 311 AS and the acoustic
survival premise come from [the wiki](../lore/README.md). Tone follows the
[writing guide](../lore/tone_guide.md). The chapter's particular recording,
shift rota, survivors, flywheel, hayloft vote and political consequences are
**proposals**. They have no effect on the canonical wiki.

The chapter has typed, bilingual scenes, choices and sound cues in
`packages/add-content/src/content/campaign.ts`. Adding a scene requires a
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
steps apart from (0, 3) to (6, 0), a walk of 18 km. See [Touraine](campaign-region.md) for the survey, source attribution and import instructions.

## Further playtesting

The hand-painted views, carried discoveries, conditional stories, exposure,
regional strategy and specialist workplaces are playable. Measure how an
unattended eight-hour patrol compares with an evening of manual play. Check
how often the same equipment dominates deep runs and whether early players
discover the council without prompting. Longer campaigns can introduce new
river basins and additional folklore without rewriting the opening.

## Acceptance evidence

- `cargo test -p add-core --lib campaign` covers the offline cap, choir income,
  seeded fight replay, all three votes, patrol reserves and voluntary Tuning.
- `npm run smoke:opening-arc:built` uses headless Chromium and the real WASM
  worker. It advances the browser clock, takes the safe and lower routes,
  reloads a manual fight, enables auto combat, grants a charter and confirms
  the next cycle in French on a 375-pixel viewport. Set `CAMPAIGN_SHOTS` to an
  existing directory to retain captures.
- The three original AI-generated paintings are indexed in
  `apps/add-rpg/src/browser/campaign/art.ts`. Studio Echo, the cave bridge and
  the hayloft use compressed WebP. The sound toggle starts silent and requires
  a player gesture. Browser tests exercise the toggle and visual feedback.
  Speaker and headphone balance still need listening tests.
