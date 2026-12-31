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
   names and records its generation. [Tuning](crystal-tuning.md) preserves
   the same people, jobs and research. A succession changes the generation.

## Rehearsal notebook

Open the study and follow one person's claim. Make a prediction, repeat an
experiment with one change and compare the measurements. The player can
write down the wrong explanation. A neighbour can repeat a family story
without having tried it. Teaching a working technique and explaining why it
works are separate acts.

The [household rules](../crates/add-core/src/simulation/campaign/town/learning.rs)
use one current practitioner and one previous teacher per family. Each
arrival has two aptitudes. A successor inherits one, draws the other from
a deterministic community sample and receives the family's account with
its source. Methods and trial results must be acquired anew. A current or
retired teacher can pass a known method to a resident for one school note.
Retiring another member of that family replaces its stored elder. This
models a teaching link without yet simulating birth, ageing or full
genealogies.

The same notebook includes the named musicians on the Crystal payroll.
Pick a chair or a household in the drummer list. Both can run the four
comparisons, teach and study. A musician on a trip or recovering from
exposure must return and rest first. Each method adds one percentage
point to a musician’s modifier alongside trade, habits and duet work.
A taught method works immediately. A pupil still has to make their own
recordings before they can say which part of the costume caused the effect.

The first eight addresses belong to the household register. Further
addresses use the chair ID with the household capacity as an offset.
Always pair the address with the generation. The Hero never occupies a
chair in this list. Musicians and households keep separate work schedules.
The household register currently owns elder teaching, succession and the
surplus-time experiments. Rehearsal and evacuation share the two registers.

### Author's test cases · spoilers

* Compare the same rested drummer wearing red and blue with the same clasp.
  Then hold colour fixed and change the clasp. The four readings are eight
  plus both aptitudes, with four more for brass. The first comparison can
  cast doubt on the story. The second can teach Floating brass. Repeating
  a reading cannot earn it twice.
* Training teaches Staggered turns. Bring two trained groups together at a
  feast. Different first aptitudes can yield Rest beats if each contributes
  a method and the pair covers both starting methods. Matching aptitudes
  yield Soft return when both know both methods. A feast can instead pass
  a correction or a lesson. The meeting advances one exchange. A worker's
  methods can increase school notes or belfry Harmonics.
* Give everyone food, keep twice the population in food reserves, secure
  ring one, maintain at least 60 trust and avoid a brownout. A rested
  resident without work contributes a point of free time on an eligible
  shift. Eight points trigger practice, a trial or an exchange. Watch pauses
  this activity during absences. A crisis leaves direct lessons and events
  relevant even when there is no surplus time.
* Follow a practice into a [branch settlement](campaign-region.md) or
  Bresme and check whether it comes back. Distinguish the claim, its
  source, the method and its effect on work. See the [scale study](simulation-scale.md)
  for extending this to more than four methods.

## Verification

Run the following against the same checkout.

```sh
cargo test -p add-core --lib town
npm --workspace @aedventure/add-rpg run build:browser
node scripts/campaign-town-smoke.cjs
```

The smoke uses a separate headless browser profile and a temporary loopback
server. It advances the wall clock, plays the story through the first vote
and inspects the ordinary worker save. Set `CAMPAIGN_SHOTS` to an existing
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

## Phone design brief

Revisit the existing village without changing the simulation or content IDs.
At 350 pixels wide a player should reach a working batch, identify the
benefit of placing a forge, and assign the latest household without paging
through biographies. Preserve visible costs, manual control, pairing rules,
offline warnings and the explicit confirmation of rebellion. Use a saved
post-council checkpoint in the actual ADD worker. Recheck in French, at
320 pixels wide and at desktop width. The handoff below records each pass.

## Three phone trials

We used the [settlement playtest reference](../.agents/skills/aedventure-design/references/settlements.md)
to choose a decision, test it, and record a missed case after each change.
These are layout and interaction measurements from local headless Chromium.
No human participants or telemetry were involved.

The comparison starts from a normal worker save immediately after Stay,
with Gather enabled, 14 food, 20 scrap, two gears, four packs and two
households. At 350 × 812 the shared header and navigation occupied 162 CSS
pixels initially and 108 in the updated build. The table measures from the
top of the village itself so the navigation savings do not inflate the result.
Edges are rounded bottom coordinates relative to that origin.

| Decision or measurement | Initial | Trial 1 | Trial 2 | Trial 3 |
| --- | ---: | ---: | ---: | ---: |
| Yard height in CSS pixels | 1,098 | 671 | 671 | 671 |
| Bottom of Lend a hand on B2 | 697 | 483 | 483 | 483 |
| Bottom of Build on A3 with the forge selected | 780 | 676 | 476 | 476 |
| Third job picker under Families | 1,299 | 1,179 | 1,179 | 535 |
| Yard controls with either dimension below 44 CSS pixels | 19 | 0 | 0 | 0 |

1. **Get to a shift.** Opened up the painted map, kept the shift clock
   beside Bubble reach and bed count, and put stock labels, hand packing,
   long explanations and management tools behind disclosures. At 320 × 640
   the 12 lot centres and four offsets of 20 pixels on each lot all reached
   the intended target. A selected vacant building still offered an upgrade
   before solving its staffing problem.
2. **Locate the forge.** Preview the forge on A1. The starred alternative
   switches to A3 beside the salvage yard on B3. The simulation still held
   all 20 scrap after preview. Building it, inviting Rivet and assigning
   the new household now work on the same screen. The first manual batch
   took scrap from 14 to 12 and gears from two to five. During cooldown the
   upgrade moved into the area that had just been tapped.
3. **Check the second tap and the longer route.** The help control now
   stays in place during cooldown. Its measured vertical displacement was
   zero. A second tap at the same coordinate left the forge at level one.
   Family names open biographies and training while the assignment selectors
   remain visible. In English and French the three-person roster occupied
   689 CSS pixels. The school link opened a plan without constructing it.
   In French, arming the third petition twice and cancelling left two votes.
   Explicit confirmation created a rebel at regional site one.

The existing chapter-town smoke also passed against the final private build.
It exercised the ordinary Families path, offline shifts, Clockwork, automated
production, save restoration and desktop-to-phone language switching. The
targeted phone trial additionally checked keyboard access to the eighth
resident, reduced motion and cancellation of dismantling. A separate French
320 × 640 run started with Chromium mobile touch emulation and opened the
village through the mobile menu. All twelve tapped lots selected the intended
site. The paired forge purchase, invitation, assignment and first batch worked.
A first run put the third selector’s lower border three pixels below that
short viewport. Tightening spacing on the narrowest screens moved the bottom
from 643 to 633 pixels in a repeat test, retaining a 44-pixel control. The complete
eight-family roster still needs vertical scrolling at 350 pixels wide
(1,198 CSS pixels). Test the recognisability of the stock icons and the
placement stars with players. Real touch accuracy, screen readers and
long-session balance remain open questions.

### Repeating the measurements

On the post-vote checkpoint, set the viewport before selecting the forge.
Run this short probe in the local test page after each selection.
The selectors correspond to the existing smoke script.

```js
const village = document.querySelector(".tw-root")
const edge = (selector, index = 0) => {
  const box = village.querySelectorAll(selector)[index]?.getBoundingClientRect()
  return box ? Math.round(box.bottom - village.getBoundingClientRect().top) : null
}
console.table({
  height: village.scrollHeight,
  help: edge('[data-town-action="help"]'),
  build: edge('[data-town-action="build"]'),
  thirdJob: edge(".tw-pick select", 2),
  overflow: document.documentElement.scrollWidth > innerWidth,
})
```

Open the stock strip to inspect limits or pack supplies by hand. Tap a lot
to see its current status, then expand Recipe & tools for placement bonuses,
pause, movement and dismantling. The star on an open lot marks a covered
partner for the selected plan. In Families a star identifies a favourite
occupation. The alternative-site and Research links only open a preview.

## Integrated review of one return to the Yard

**Brief.** Predict which neighbour helps, what a vote changes and how to
withdraw a proposed move. No new mechanics, commands or save fields. Follow
the [settlement checks](../.agents/skills/aedventure-design/references/settlements.md)
with the field and overworld guides. Use the same post-Stay save, seed
11945896648742, Gather, two residents and no votes. Run Chromium with French
touch input at 320 × 640 CSS pixels, reduced motion and muted sound. Advance
one hour through the normal away report after the two construction tests.
The browser reads current state for previews. Rust applies the action using
state at receipt, so recheck quotes around a shift or a Bubble change.

1. Choose A1, follow the suggested A3 forge, invite Rivet and staff the job.
   A bare B3 became a labelled B3 Recyclerie on the plan and in Recipe &
   tools. The painting identifies that same B3. Help showed a generic extra
   batch before. Now it promises three gears for two scrap and the saved bins
   moved 2 → 5 and 14 → 12 at shift zero. Build and Help still ended at 569
   and 572 px. A second B1 dormitory showed B2 Potager, one extra bed and
   three beds in operation. Can players distinguish a base bonus from a
   clipped yield when stores are nearly full?
2. Check that same promise after returning at shift 97. The first petition
   offered 12 food and 15 trust while at 240 and 100. Its preview now shows
   full food and 100% → 100%. The vote left both unchanged. Cancel a
   rebellion and then deliberately confirm it. The preview showed 100% →
   85%, and trust reached 85. The regional result named Bresme as rebel in
   agreement with the saved map. Current holdings are separate from vote
   history. A full-page screenshot caught a hidden problem with the armed
   confirmation. The browser had scrolled and reported a false fit. Removing
   the redundant heading put its lower edge at 624 px with zero scroll.
   How will a player interpret a split when every site is taken?
3. Try exchanging A3 and B1. Previously a target tap committed instantly
   and Escape during selection closed the village. The preview now lists
   all four lost bonuses by original lot, including B2 and B3. Escape
   leaves all 12 lots visible and Rivet in post 2. The confirmation now
   ends at 549 px. Confirming and reversing
   produced posts 2 → 4 → 2. Escape also cancelled an armed revolt. With
   nothing pending it left the Yard. Returning showed no horizontal overflow
   and all 25 visible-layout controls measured at least 44 × 44 px. Can a
   player explain a forced pause when a swap sends a second workshop
   outside the Bubble?

The expanded `scripts/campaign-town-smoke.cjs` replays from a fresh start in
English on desktop and switches to French at 350 and 320 px. The 320 px
trace used the same saved starting state across successive private Vite
builds. These are reachability and state checks. Human comprehension,
screen reader behavior, physical phones, mid-move exposure and a completely
occupied region still need separate testing.
