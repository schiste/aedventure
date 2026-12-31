# The roads of Touraine

## Player outcome

Read Bubble coverage on the same 127 playable hexes used for exploration. After the council, bring the Studio's music to a network of relays, decide who can govern them and set orders for the next return. A peaceful network stays viable indefinitely.

## Authoritative layer

`crates/add-core/src/simulation/campaign/region.rs` uses the safe path search in `field.rs` to decide physical access. It owns trading agreements, inventories, diplomacy, conflict, timing and command eligibility. The chapter snapshot carries projections through add-protocol. The Solid panel in add-rpg paints the map and issues commands. Bilingual descriptions and modern village anchors live in add-content.

## Affected content IDs

Chapter I, Studio Echo, Bresme and the proposed regional routes through Ambillou, Cinq-Mars, Luynes, Fondettes, La Membrolle, Tours, Savonnières, Saint-Roch and Notre-Dame-d’Oé. See [the Studio](../lore/locations/touraine/studio_echo.md), [the caves](../lore/locations/touraine/les_grottes_de_la_bresme.md) and [the chapter](first-resonance.md). The routes, relay sites, trade goods and episodes on this page are design proposals.

## Acceptance scenarios

1. Attempt a remote survey. Confirm no charge while a single hex on the only protected corridor is missing. Cover the route and survey a site. Let the Bubble contract and check that all affected production, surveys and settlement stop. Before the council no regional order can start a war.
2. Issue a charter or seize the keys. Two Studio voices found a friendly or rebellious branch. Settle the dispute peacefully or opt into a campaign with explicit losses.
3. Set a target and supply reserve. Online and offline orders obey the same route, resource and turn rules. Watch prevents offline attacks. March can strike on the first active turn after return.
4. Save, reload and retune. Geography remains known and active orders stand down.

## Focused verification

Run `cargo test -p add-core --lib campaign::region` for transactions, graph, vote, conflict and offline behavior. After a browser build, run `node scripts/campaign-region-smoke.cjs` to exercise exploration, the charter, a relay, automated offline convoys, reserves, campaign warnings and a French phone layout. Set `CAMPAIGN_SHOTS` to a directory to record the desktop and phone states.

## Likely follow-up

Tune the pressure curve against longer saves with several branches. A later chapter can connect this local network to another river basin.

## Playing the region

Tap a marked settlement on the [shared hex map](hex-world.md) to inspect its access, history and available actions. At Studio Echo and Bresme choose **Supply lines**. A survey costs 4 Bassline. The whole path from Studio Echo must be stabilized. An isolated lit hex, a distant ring, a trade agreement or a past visit cannot supply a route. Coverage applies again on each command and production turn. When the field contracts, surveys and ownership persist. Production, trade and spending along broken routes stop until coverage returns. [Tuning](crystal-tuning.md) keeps surveys, politics, outposts and history. It orders Hold and restricts a widened mandate.

Finish the hayloft vote to receive four packs. Keeping the crew at home leaves the roads open. A charter founds an ally at an accessible site. A seizure starts a rebellion there. Branches first seek an uncharted place with a friendly trading partner. If no site has shelter, the branch waits in the village. The settlement's later independence petition can create another branch. The town depot and the three supply relays make more packs.

Each branch's three requests are its own local objective. The originating
household and delivery history choose bread, a roof, or a letter. Completing
the objective opens a local choice to archive the relationship, reinforce a
neighbour, or sponsor a daughter settlement. These requests continue
independently of the Studio's regional policy and must still satisfy the
physical route, stores, and reserve checks. A compatible founding household
can earn an extra rank of peaceful progress from a paid delivery. Compatibility
uses the existing creed and politics tables. When residents approve sharing
evidence in the historical hearings, the household mandate reduces ally
exchanges from three packs to two and envoy costs from two packs to one. It
does not open a route or change household compatibility.

- Each trade turn takes 60 production seconds. Production requires both a protected hex path and a continuous chain of trading partners. Diplomatic links are contracts only. They never shorten a route or give new Bubble coverage. Ambillou, La Membrolle and Savonnières send packs. Cinq-Mars, Fondettes and Saint-Roch send Bassline. The other relays send Chorus.
- Fortify a relay twice to triple its goods and absorb two attacks. Granting autonomy exchanges its output and control for an allied trading partner. Each trade raises trust and returns a memory, or two at full trust. A connected allied branch with at least one recording and two deals opens a reading room. Its exchanges return three memories.
- Each envoy reduces resistance by one. The final negotiation creates an ally. In a campaign, assaults can reclaim the relay and bring back memories instead. Maintaining two friendly approaches improves the reward.
- The flywheel unlocks automatic orders. Expansion spends packs on surveyed sites bordering the network, then fortifications. Trade sends a convoy to a partner. A target restricts these purchases to one site. The reserve protects a minimum stock against automated purchases. Manual actions can still spend it.
- March also requires a memory. It besieges the rebels or sends out a patrol. Every third March turn targets a connected relay and removes a wall or costs an undefended outpost, even with no packs left. Standing down stops attacks and preserves the pressure counter. One attack is the default limit while away. Options allow three, ten or unlimited attacks before automatic stand-down. The Studio always stays safe.
- **Watch** permits passive collection only while away. **Gather** additionally allows trade and expansion. **Patrol** allows campaigns if explicitly selected. Production seconds follow the chapter’s usual catch-up multipliers and duration limits. The five latest dispatches link to their sites.

## Delegating one relay

After council and the flywheel, appoint one available Studio household
representative to a connected relay. They keep their job and govern by
correspondence. Personal ambition persists across reappointment. Initial
loyalty equals Studio trust with a ten-point bonus for local affinity,
capped at 100. The [governor simulation](../crates/add-core/src/simulation/campaign/region/governor.rs)
checks the holder, generation and current authorization before acting.

| Connected regional turns | What changes | The player's choice |
| --- | --- | --- |
| First two under supervision | Gain one extra unit plus one per 25 skill | Keep supervision indefinitely or widen authority |
| Two with more freedom | An extra unit above supervision, four loyalty lost per turn, then a party celebrating the governor | A celebration is a useful warning. Hear them, restrict them or let the arrangement continue |
| Two after the party | The same benefit and loyalty cost, then a petition | The petition can wait indefinitely. It pauses the governor bonus. Back a peaceful charter, limit authority, recall them or authorize a ballot |
| Three after authorizing a ballot | Enhanced output until resolution. Loyalty below ambition produces secession. Otherwise supervision returns and trust rises by three | A paid hearing can change the outcome. A separate permission and Patrol are both required to resolve the ballot offline |

Holding a hearing costs one pack and restores up to 20 loyalty once per
turn. Loss of connection and March suspend service. Watch suspends it
during absences. Gather cannot complete a ballot offline. A change of
office holder cannot silently transfer authority to a successor.

A new branch carries its founders' practices. An allied exchange can
transfer a method in each direction and a reading room can contribute a
variation. Trace it back to the [rehearsal notebook](campaign-town.md).
Independence, trade, diplomacy and reconquest remain part of the [regional
campaign](expedition-region.md). See the [governor brief](../tasks/add/relay-governor.md)
for test cases.

### A relay can amend its law

A petition now brings a resident proposal. A specialist workshop asks for regular meals. Experimenters want a school to keep their work. Where neither custom has gained ground, the governor's affinity with the local household breaks the tie. A hearing before the petition favours the kitchens. Once a relay has enacted its own law, a fresh hearing during the mandate after adoption supports the kitchens and its absence supports written testimony at school. A late hearing changes loyalty and leaves the text already submitted intact.

A regular vote leaves the law unchanged. Choose **Add amendment to ballot** to let the local assembly ratify its own proposal if the oath survives. Check the current rule, proposed allocation and risk, then decide separately whether to let the vote finish under Patrol while away. A proposal matching the current rule needs no amendment. Restore supervision or recall the governor to stop a pending vote. A secession cannot enact a Studio allocation.

The next eligible turn sends the first unit of the governor bonus to the Studio as one food or one note, replacing that unit of the site's usual goods. Full stores restore the ordinary shipment. A suspended governor cannot divert anything. Site yield, research bonuses and existing stock are protected. **Local law** shows the argument, adoption turn and number of actual deliveries. The relay remembers its law across retirement, reappointment and a change of allegiance. It lies dormant without a serving governor. The journal links the decision to its ballot and signer.

This is the first constitutional power in the relay game. It covers the assignment of a specific recurring share. A law gives no independent right to spend, move a household or change the Studio government. See [the acceptance cases](../tasks/add/relay-constitutions.md).

## Geography and source data

The world uses the original playable rule, with Studio Echo at (0, 3) and Bresme at (6, 0). The short road takes **six 3 km steps**. The world map draws a highlighted corridor from the safe field path while you inspect a site. Zoom never moves a site relative to the terrain.

| Existing site ID | Site | Axial hex | Status |
| --- | --- | --- | --- |
| 0 | Studio Echo | (0, 3) | Engine anchor |
| 1 | Bresme | (6, 0) | Engine anchor |
| 2 | Ambillou | (-1, 3) | Proposed |
| 3 | Cinq-Mars | (-2, 6) | Proposed frontier approach |
| 4 | Luynes | (0, 6) | Proposed |
| 5 | Fondettes | (2, 4) | Proposed |
| 6 | La Membrolle | (3, 3) | Proposed |
| 7 | Tours | Beyond the disk | Historical entry only. Existing records keep ID 7, with no tile, income or orders here. |
| 8 | Savonnières | (-1, 6) | Proposed frontier approach |
| 9 | Saint-Roch | (2, 3) | Proposed |
| 10 | Notre-Dame | (5, 1) | Proposed frontier approach |

Proposed sites use present-day junction offsets from [Pernay](https://www.wikidata.org/wiki/Q1170939). Estimate one longitude degree at 75.3 km and latitude at 111.3 km. Choose the closest open, unoccupied hex center at 3 km spacing. A frontier approach represents a post on the road to an outlying town. The commune itself can be beyond the playable area. The village reference for [Saint-Étienne-de-Chigny](https://www.wikidata.org/wiki/Q1157580) does not override the authored cave hex. These choices preserve all stable numeric save IDs.

### Source references

Modern place data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The original geographic SVG is retained as a historical reference. Active play projects the Rust terrain directly. The client makes no tile requests. Each record links to the modern location and its sources.

The reference extract contained 16,232 ways from overpass-api.de, with a database timestamp of 2026-12-26 20:04:05 UTC. The rectangular extent is 0.40° to 0.75° E, 47.32° to 47.50° N. Obtain an Overpass JSON response with this query when refreshing the terrain.

```overpass
[out:json][timeout:60];
(
  way["highway"~"^(motorway|trunk|primary|secondary|tertiary)$"](47.32,0.40,47.50,0.75);
  way["waterway"~"^(river|canal|stream)$"](47.32,0.40,47.50,0.75);
  way["natural"="wood"](47.32,0.40,47.50,0.75);
  way["landuse"="forest"](47.32,0.40,47.50,0.75);
  way["natural"="water"](47.32,0.40,47.50,0.75);
);
out geom;
```

From the repository root, run `node scripts/region-import.mjs /path/to/overpass.json`. The importer also accepts equivalent GeoJSON LineString and Polygon features with OSM tags in properties. Both inputs produce identical artwork for the reference data. The importer scales the local rectangle to an 800 × 600 view box and simplifies the lines at map resolution.

## Acceptance evidence

Twelve focused Rust tests pass for the active revision. They include a stale survey restored over a broken corridor, a protected endpoint with no safe route, disconnected offline expansion, and a branch waiting for shelter. The browser check measures the axial displacement from Studio to Bresme before zoom and checks that survey access follows the live field.

## Earlier atlas evidence

The following measurements and playtests describe the retired pin map. Its road counts, access examples and former tap targets are historical. The hex rules above supersede them.

- Nine focused Rust tests passed in that revision. They cover inaccessible sites and overdrawn costs, council branches, save round-tripping, targeted trade and expansion, disconnected production, protection while offline, siege and retuning.
- The built browser scenario in `scripts/campaign-region-smoke.cjs` passed at 1366 × 768 and 350 × 812. It surveyed Ambillou, founded an ally at Bresme, built a supply relay and ran targeted trade while away. The convoy reached maximum trust and preserved four packs. After reloading in French, March stayed peaceful under Gather. Patrol allowed a revolt, then two envoys restored the alliance.
- The reference GeoJSON and original Overpass JSON generated byte-identical SVG files. The browser loaded the terrain without requesting an external map service.

### Offline exposure and historical references

March defaults to standing down after one offline attack. The player can set
three, ten or unlimited attacks instead. The count resets on a new absence.
Reaching the chosen limit switches the policy to Hold. The Studio remains
safe. Any new campaign requires an explicit order.

All eleven atlas entries show the modern commune's elevation range. The
source links point to the respective French Wikipedia article and Wikidata
item. These ranges are facts from the municipality infoboxes, consulted on
2026-12-26. See `REGION_SOURCES` in `packages/add-content/src/content/region.ts`.
The terrain drawing and relay routes are schematic. Local elevations and
walking times cannot be inferred from those commune-wide ranges.

## Historical review of the retired atlas

The player should be able to survey a stop, find the next legal connection and evaluate unattended risk with one hand. This pass concerns Chapter I Touraine and its eleven existing anchors. The browser presents the same projected offers, prices, ownership and timers. The Rust graph and content IDs stay unchanged. Compare first arrival, an allied branch, a rebellion and a March preview at 375 × 667, plus a narrower phone and a desktop. The focused browser replay above tests the real command path. A later player study should ask which route a newcomer would take and what they think they could lose.

### Three design passes

In the table, values are the bottom edge of each element in CSS pixels from the top of a 375 × 667 Chromium viewport before scrolling. The panel height is measured independently. The shared header moved the panel top from 162 to 108 px during pass one, accounting for 54 px of the first improvement.

| Decision or measure | Original | Pass 1 | Pass 2 | Pass 3 |
| --- | ---: | ---: | ---: | ---: |
| Survey in English | 748 | 560 | 564 | 564 |
| Trade in French | 877 | 587 | 591 | 591 |
| Negotiate in French | 859 | 587 | 591 | 591 |
| March warning in French | 815 | 698 | 381 | 330 |
| Offline attack limit in French | 874 | 751 | 439 | 388 |
| March confirmation in French | 1030 | 903 | 583 | 529 |
| Inspect next stop toward Tours in English | — | — | — | 577 |
| English survey panel height | 823 | 597 | 601 | 557 |

1. Moving the quote and action ahead of optional field notes brought common decisions into view. Terrain credit remained visible. The campaign warning still fell below the fold.
2. A stable tab strip gave orders and the journal the full pane on phones. The March warning, attack limit and authorization now appeared together. Tapping Tours early still left a series of blocked stops.
3. The atlas now traces a shortest path to an available offer. Inspection costs nothing. New scouts see Saint-Roch on the way to Fondettes and Tours. The tested charter at Bresme opened an approach through Luynes instead. A narrower French retest caught the March confirmation at 645 px on a 320 × 568 phone. Shortening labels and grouping policy and loss information brought it to 549 px.

Repeat the browser journey in `scripts/campaign-region-smoke.cjs`. Capture the selected offer (`.rg-act`), route inspection (`.rg-waypoint`), warning (`.rg-warning`) and cap (`.rg-budget`) with `getBoundingClientRect().bottom` at each stop. The browser replay with the updated phone menu passed exploration, trade, offline reserve, reload, rebellion and diplomacy. The 320 × 568 survey ended at 523 px and the 1366 × 768 survey at 322 px. Tested maps had no horizontal overflow or overlapping label boxes. All eleven pin centers accepted pointer hits. Phone pins grew from 24 to 30 px with 44 px stepping controls as an alternative. Optional notes can still require scrolling. These measurements leave finger accuracy, larger text, low vision and understanding of offline losses for human playtesting.

## Integrated review of commitments

The prediction was “I can try another strategy without redirecting my convoy, then stop a campaign before I risk a relay.” In French, « Je peux comparer deux stratégies sans détourner le convoi, puis arrêter la Marche avant de risquer un relais. » This connects the village's pack reserve, the allied road at Bresme, the Ambillou supply relay and the absence report. The campaign uses the same chapter, geography and save fields.

| Check | Counterexample | Change and test |
| --- | --- | --- |
| 1. Who can order a siege? | After the first offline attack the regional projection still listed Strike until the outer chapter sync. An inconsistent serialized March missing a flywheel or memory could still spend four packs on a manual siege. | Recheck prerequisites on sync and tick. Reproject on automatic Hold. Both regression tests failed before the change and passed afterwards. The defecting branch now offers only Envoy. Restoring a missing requirement cannot restart war. |
| 2. Can I compare orders? | On a 375 × 667 screen, editing a March preview changed a running Trade target from Bresme to Luynes and reserve from four to zero without issuing March. | Lock all three shared controls during a change of plan or a live March. Stand down to edit. Passive collection and direct exchange stay available. The same browser case retained target 1, reserve 4, limit 1 and restored three editable controls under Hold. |
| 3. What is the next dangerous turn? | Two active turns and 59 credited seconds under either Watch or Gather left just one second to lose an unfortified relay when play resumed. The offline cap does not cover that attack. | Display the online countdown, active absence rule and pressure. Offer an immediate exit on the map and in dispatches. The matched Rust replay kept one relay under Hold and lost one under March in both cases. Standing down preserves pressure at 2/3. |

The first case deliberately tests two lower-level boundaries. The full chapter sync already corrected the transient quote. The mismatched save is defensive coverage because Chapter I normally retains the flywheel and memories. The third case counts credited seconds. Wall-clock time away depends on the active order and its cap. The countdown assumes play stays online and the displayed plan runs. A player study still needs to check whether newcomers understand the distinction between the Studio's offline policy and Touraine's standing order.

The French phone replay entered March with Gather active, advanced one hour, then left the report open for sixteen 3.75-second clock increments spaced 500 ms apart. Before pausing play in the report, the visible countdown ran from 175 to 107 seconds and pressure climbed from 0/3 to 1/3 while the player was reading. After the fix, the timer and saved turn stayed unchanged. Hold from the report kept the relay. The replay then used Enter to stand down on the map, resumed March, continued through a Gather return and chose Patrol. One offline attack cost one relay, triggered Hold and left a route to peace through two envoys.

With the new warning, the French confirmation from Hold initially ended at 568 px on a 320 × 568 phone. A shorter fixed-target label restored the 549 px bottom edge. At 375 × 667 it ended at 549 px in French from Hold and at 617 px in English while comparing with a live trade. None of the three runs had horizontal overflow. These numbers supersede the earlier compact atlas measurements only for this decision.

## When a teacher settles elsewhere

Train a household member to 75, study Apprenticeship and give the seat to the next generation. The elder can still teach in the Common Yard. The branch letter at a protected allied or dissident site can now include a request for a permanent move. Set regional policy to Hold, finish any delivery order, lift any embargo and keep one pack above the reserve. The latest eligible retiree gets the first chance. One branch has one teaching post.

Review the destination and methods before paying. Supporting a dissident teacher leaves their new home independent. It does not negotiate a truce or transfer land. The pack, retired record and Studio teaching rights move in the same decision. The successor remains at the Studio. A pupil remembers their teacher even after the teacher leaves. The branch keeps the full personal record through a change of government.

After at least one regional turn, an allied branch with an open reading room can send an improved edition through its normal paid exchange. The elder works on the first method in catalogue order that they know. The exchange carries a single lesson. A pupil away on escort cannot give or receive a lesson. A full catalogue permits ordinary exchanges but cannot grant another edition. The letter names the recipient when the revision arrives. Later trade keeps sharing existing knowledge without reissuing that reward.

The [acceptance brief](../tasks/add/elder-passage.md) distinguishes these tuning choices from population canon. The [phone check](../scripts/campaign-teacher-pass.cjs) forks the earned regional save, adds study notes to the private copy and tests review, cancellation, confirmation, reload and a revised lesson.
