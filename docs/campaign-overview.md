# The voices of Touraine

## Player outcome
Lead one returning Hero through branching expeditions. Hear the Studio grow
from a single drum to a working town, follow its descendants across Touraine
and set limits on what they may do during an absence.

## Authoritative layer
The campaign in crates/add-core owns all changes, random streams, time and
save migration. The existing Solid game, WASM and protocol consume that
state. Authored content lives in packages/add-content/src/content, including
the campaign's bilingual, conditional story graph.

## Affected content IDs
Chapter I, Studio Echo, the Bresme caves, the town, depths, region and
chronicle families. Reference the wiki, its tone guide and the field and
travel rules in legacy/add/mechanics/specifications.md.

## Acceptance scenarios
1. A council vote opens the yard and its branches in the atlas. Tuning
   preserves the Hero, residents, political branches and discoveries.
2. A Hero below ground cannot start an overlapping expedition. Offline time
   pauses tactical decisions. Paid automation observes its reserves.
3. Choices change which recordings are heard, even across a save/load.
4. Regional orders continue during absence within stated limits. Watch
   cannot declare war.

## Focused verification and acceptance evidence
Start with cargo test -p add-core --lib campaign. Check the real worker and
responsive English and French views using npm run smoke:opening-arc:built.
Run the ADD UI profile and npm run verify before handoff.

## Scope guard and likely follow-up
Keep the existing game and saves, no runtime dependency on legacy material,
network generation or external services. Measure late-cycle balance in play.

## Playing the campaign

Run the browser build and open `/app/`. Playback uses the browser
clock. The game keeps progressing behind an open panel. When hidden or closed,
it settles elapsed time under the last orders on return. No server runs your
world while you are away.

The [full-screen map](continuous-world.md) stays under your hand. Tap the Studio for its people and work, Bresme for its caves or any other marked hex for the people and supply routes there. Unmarked hexes offer field inspection. A tap costs nothing. Confirm a trip or a purchase to commit it. The selected location contains both the scene and the actions that can change it.

The location title expands or shrinks the details. Close them to see more ground. Drag to pan, pinch or use the wheel to zoom. The frame button shows all 127 hexes. The target follows the Hero. On a keyboard focus the map, use Home for Studio Echo and End for Bresme. The flag sets offline orders. The book opens the journal, recordings and portable saves. Tap Bassline for reserves and rates.

1. **Wake the Crystal.** Lift the loose board, follow the wire and remove the moss. Let Bassline accumulate or beat the drum. Restore the
   Studio and grow the Bubble along the [Bresme road](hex-world.md). Protect the first three hexes and call the two musicians. The trip takes six seconds. Studio offers a flywheel and a choice
   of instruments. A full store stops accumulating that band.
2. **Choose a journey.** Follow the signal from the Studio to the archive. The
   lit path is safe. The lower path puts cargo and health at risk. For a
   full [dungeon run](campaign-depths.md), inspect Bresme and choose **Explore the depths** while at home.
   The shifting drift is procedural. Two other interiors have fixed plans.
   Send the Hero in alone, issue turns or delegate the floor. Every descent
   beyond a cleared gate requires a new decision.
3. **Meet the neighbours.** Bring the recording home, repair the loft
   and hold the vote. The [village](campaign-town.md) has twelve lots, eight
   family lines and four technologies. Link a forge to salvage, feed a
   depot and supply the roads. Train people, test a claim at rehearsal or automate workplaces.
4. **Take a position.** At [marked sites](campaign-region.md) chart roads,
   build outposts, fortify, grant autonomy, trade and settle disputes.
   The council and later petitions can send real branches of the founding
   settlement out into Touraine. A peaceful network can keep earning.
   A governor can earn a following. The player can endorse independence,
   restrict the mandate or authorize a vote. March opens conquest at the
   risk of losing walls and entire relays.
5. **Leave orders.** Use the flag to set the time allowance. Convoy orders at a marked site set a policy, target, reserve and attack limit. Watch
   defaults to a short, defensive absence. Gather runs peaceful orders and
   village recipes. Patrol pays for memories from surplus Bassline. Patrol
   and March together permit attacks during an absence. The return ledger
   separates the actual change in stores from total elapsed time.
6. **Plan a [Tuning](crystal-tuning.md) at home.** Compare the cost of
   another ring against the offer after calibration. Recall crews, prepare
   local beds or arrange passage to Bresme. During the interruption the field
   disappears. People carry their practices with them. Regional orders stand
   down and Watch protects the returning settlement.

## The local field

The map shows the actual simulation cells. Every expansion layer costs the sum
of its terrain impedances. Stored Bassline, permanent Resonance, phase, polish and power
determine the affordable layers. Spending can start the hold and decay sequence. A blocked
mountain also hides cells along the hex line through it. A loudspeaker can
project around an obstacle from another direction. Each placed relay costs
six Chorus, draws 0.012 Chorus per second when connected and needs one
Chorus in storage to power up. It shares the field budget. Adding a source
can reduce coverage in a different direction. The one initial slot and three
possible upgrades are separate from political outposts on the regional map.

Select an open hex in Map or preview the nearest safe or exposed route.
Each of the 127 hexes shares the original scale of 3 km from center to center. Each move consumes a game hour. Idle field searches take a minute per normal step. Rust provides the preferred path, estimated out-and-back time and potential
cargo. Protection depends on every step, even for a lit destination.
A sheltered search follows a connected path,
returns automatically if the path closes and banks a find once per cell
per cycle. A risky trip can earn two extra memories. It spends the Hero's
exposure allowance according to local shelter and pauses offline. A projected
overrun forces a return. A collapse during the walk back can forfeit cargo
and leave a scar. The classic game retains its own original travel rules.

## Story as code

The proposed arc *The other bank* adds thirteen reels in
`packages/add-content/src/content/recordings.json`. IDs are permanent.
The game reads each bilingual title, story, two takes, reward and aftermath
from that file. Rust compiles the book into the game, evaluates `needs` and
projects missing conditions for the interface. New content using existing
conditions and rewards takes one JSON entry. The runtime never asks a model
for a story, image or sound.

Reel 04 demonstrates the split. Offering a seat opens the supper story at
three village residents. Sending the cart opens the return journey after
establishing a relay instead. Each take is recorded once per cycle. The
hero can try the other path after retuning. Reels 07, 09 and 10 respond to
dungeon clears, rebellion or alliance. Reel 12 closes the river story.
Reel 13 remembers a previous cycle. The last take of each recording stays
in the archive, keeping save size bounded. These additions, the named
families, road factions and balance values are design proposals, separate
from the repository's canon.

## Sound, art and saves

The six hand-painted style WebP illustrations were generated for this
chapter at build time. The local SVGs, placement pins, workers, followers
and effects are live views of game state. The original Web Audio score in
`sound.ts` schedules voices on a single clock. Powered relays answer the
drum, crews add sounds while working, allied roads sing, and dungeon danger
accelerates the pulse. Recorded decisions select the harmony of the archive.
The speaker starts and stops synthesis. The visual pulse honours reduced motion.

The chapter has a separate local save slot. **Reels → Move a save** downloads
the most recent autosave. Choose **Open a file** on another browser to inspect
the cycle and date. The game runs its save loader in an isolated worker before
offering **Restore save**. Restoring preserves the current slot under
**Previous slot**. As with other local saves, use files you trust.

## Reproducing the checks

After a browser build, run `npm run smoke:campaign:built`. The four Chromium
scripts drive the actual WASM client, moving the clock to simulate absences.
They test the local field, branching recordings, both story routes, a village
production chain, automatic and manual dungeon actions, offline diplomacy,
rebellion, reload and retuning. Set `CAMPAIGN_SHOTS` to an existing directory
to capture the desktop and phone layouts. The Rust suite includes a thousand
seeded maze checks and tests shadowed cells, the single-Hero travel guard,
paid reserves and a branching take across save and retune.
