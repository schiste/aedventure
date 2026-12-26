# The Common Yard · Chapter I

## ADD task brief

**Player outcome.** After the first council, turn the Studio yard into a working
village. Place buildings inside the Bubble, organise shifts, feed neighbours,
teach successors, and choose what the next generation inherits.

**Authority.** The Rust chapter simulation owns the settlement, commands,
quotes, rates, saves and elapsed time. The ADD protocol carries those facts to
the Solid browser. The browser reads bilingual stories from add-content and
draws the workers. The Crystal Circle and council seats keep their own roster.

**Affected IDs.** Chapter I town commands, garden, yard, forge, depot, school,
loft, belfry, irrigation, clockwork, apprenticeship, reflectors, and three
petitions in packages/add-content/src/content/town.ts. References include
the wiki's naming conventions and tone guide. The yard, its residents, their
customs and all timings are proposed additions.

**Acceptance scenarios.** A council vote opens the yard once. An invalid plot
or unaffordable purchase changes nothing. A blacksmith needs salvage, the
depot needs gears and food, and the Bubble gates their work. Watch protects
food, parts and wellbeing. A chosen successor and learned techniques carry
forward through a retune.

**Focused verification.** Run `cargo test -p add-core --lib town`, check the
ADD TypeScript project, and inspect the chapter on desktop and phone.

**Scope and follow-up.** Extend the existing game in its chapter slot.
Playtest successive generations and the balance of production against the
regional campaign. Retain the old world and its save independently.

## Playing the yard

1. Open Village in either language. Before the council it describes how to
   unlock the yard. Recover a recording, build the loft, then choose any of the
   three council outcomes. The first two households settle on B2 and B3.
   The vote establishes their initial trust.
2. Select an open + on A3 and build a forge next to the salvage yard. The
   lines connect neighbouring lots, including the vertical pair A3 and B3.
   Invite Rivet under Families and give them the forge job. If another worker
   holds a chosen job, the two switch places. Select Rest to leave a vacancy.
3. Build a bunkhouse on B1 beside the garden, add a depot on A2 beside the
   forge and welcome Ada. A garden and salvage yard supply the forge and
   depot. A school provides notes. A bell tower feeds the Crystal. You can
   upgrade a building twice, move it with its worker, pause its production,
   or reclaim two scrap by dismantling it. The last garden and salvage yard
   are protected. Outer lots need Bubble ring two until reflectors carry the
   first ring farther. Coverage loss pauses work without evictions.
4. Every 24 eligible seconds, gardens and yards produce before the forge.
   Each forge spends two scrap and a depot spends one gear plus two food.
   A building stops before spending if its output bin is full. Bins hold
   240 units each, packs cap at 999 and the Crystal has its own Harmonics
   limit. When home, the Hero can work a bonus batch every 12 seconds.
   Pack by hand for an advance on regional stock or archive supplies and
   notes for another memory. Watch produces only free outputs while away.
   The other offline orders also run paid shifts, meals and skill training.
5. Every third working shift, each household consumes one food. The first
   serving rotates. Two missed meals halve that worker's yield, floored at
   one. A meal clears hunger. Five shifts trigger a break. A feast grants
   everyone rest and food. At 80 trust, each workplace produces one more.
6. Petitions become available after 3, 12 and 30 shifts. The final choice
   creates a charter or a rebellion on the regional map when a suitable
   site remains. Rebellion needs a second click. No offline order votes.
7. Earn a bonus for a matching occupation and for every 25 points of
   skill. Research clockwork and fit machinery per building to keep working
   at half yield during absences. Guild school lets a master at 75 retire
   and train a successor. Each house rotates through three traditional
   names and records its generation. Retuning carries research and family
   lineages into the next cycle, resets production and starts the next
   generation after the next council.

## Verification

Run the following against the same checkout.

```sh
cargo test -p add-core --lib town
npm --workspace @aedventure/add-rpg run build:browser
node scripts/chapter-town-smoke.cjs
```

The smoke uses a separate headless browser profile and a temporary loopback
server. It advances the wall clock, plays the story through the first vote
and inspects the ordinary worker save. Set `CHAPTER_SHOTS` to an existing
scratch directory to keep the visual evidence.

## Acceptance evidence

Five focused Rust tests pass, covering spending, assignment, adjacency,
safe catch-up, hunger, petitions, automated work, inheritances, JSON
round-trips and command rejection. The browser smoke passed at 1366 × 800
in English and 350 × 812 in French. It played from the first tap through
council, built the forge, bunkhouse, depot and school, filled five jobs,
observed production during absences, resolved a petition, researched
clockwork, automated the school and reloaded the save. The checks use a
compressed clock. Pacing over weeks of natural play still needs testing.
