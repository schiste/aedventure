# The roads of Touraine

## Player outcome

Read the land before the expedition. After the council, bring the Studio's music to a network of relays, decide who can govern them and set orders for the next return. A peaceful network stays viable indefinitely.

## Authoritative layer

`crates/add-core/src/simulation/chapter/region.rs` owns the territory graph, inventories, diplomacy, conflict, timing and command eligibility. The chapter snapshot carries projections through add-protocol. The Solid panel in add-rpg paints the map and issues commands. Bilingual descriptions and modern village anchors live in add-content.

## Affected content IDs

Chapter I, Studio Echo, Bresme and the proposed regional routes through Ambillou, Cinq-Mars, Luynes, Fondettes, La Membrolle, Tours, Savonnières, Saint-Roch and Notre-Dame-d’Oé. See [the Studio](../lore/locations/touraine/studio_echo.md), [the caves](../lore/locations/touraine/les_grottes_de_la_bresme.md) and [the chapter](first-resonance.md). The routes, relay sites, trade goods and episodes on this page are design proposals.

## Acceptance scenarios

1. Chart an adjacent site during the first cycle. Remote sites require a path. Before the council no regional order can start a war.
2. Issue a charter or seize the keys. Two Studio voices found a friendly or rebellious branch. Settle the dispute peacefully or opt into a campaign with explicit losses.
3. Set a target and supply reserve. Online and offline orders obey the same route, resource and turn rules. Watch prevents offline attacks. March can strike on the first active turn after return.
4. Save, reload and retune. Geography remains known and active orders stand down.

## Focused verification

Run `cargo test -p add-core --lib chapter::region` for transactions, graph, vote, conflict and offline behavior. After a browser build, run `node scripts/chapter-region-smoke.cjs` to exercise exploration, the charter, a relay, automated offline convoys, reserves, campaign warnings and a French phone layout. Set `CHAPTER_SHOTS` to a directory to record the desktop and phone states.

## Likely follow-up

Tune the pressure curve against longer saves with several branches. A later chapter can connect this local network to another river basin.

## Playing the region

Open **Touraine** and survey a question mark next to a known site for 4 Bassline. Ambillou is a useful first choice. The survey survives retuning along with the other explored sites. Each retuning resets the outposts, politics, reserves and orders.

Finish the hayloft vote to receive four packs. Keeping the crew at home leaves the roads open. A charter founds an ally at the caves. A seizure starts a rebellion there. The settlement's later independence petition can create another branch. The town depot and the three supply relays make more packs.

- Each turn takes 60 production seconds. A friendly path home lets relays send income. Ambillou, La Membrolle and Savonnières send packs. Cinq-Mars, Fondettes and Saint-Roch send Bassline. The other relays send Chorus.
- Fortify a relay twice to triple its goods and absorb two attacks. Granting autonomy exchanges its output and control for an allied trading partner. Each trade raises trust and returns a memory, or two at full trust.
- Each envoy reduces resistance by one. The final negotiation creates an ally. In a campaign, assaults can reclaim the relay and bring back memories instead. Maintaining two friendly approaches improves the reward.
- The flywheel unlocks automatic orders. Expansion spends packs on surveyed sites bordering the network, then fortifications. Trade sends a convoy to a partner. A target restricts these purchases to one site. The reserve protects a minimum stock against automated purchases. Manual actions can still spend it.
- March also requires a memory. It besieges the rebels or sends out a patrol. Every third March turn removes a wall or costs an undefended relay, even with no packs left. Standing down stops attacks and preserves the pressure counter. One attack is the default limit while away. Options allow three, ten or unlimited attacks before automatic stand-down. The Studio always stays safe.
- **Watch** permits passive collection only while away. **Gather** additionally allows trade and expansion. **Patrol** allows campaigns if explicitly selected. Production seconds follow the chapter’s usual catch-up multipliers and duration limits. The five latest dispatches link to their sites.

## Geography and source data

The two existing commune anchors use the chapter's OSM and Wikidata references for [Pernay](https://www.wikidata.org/wiki/Q1170939) and [Saint-Étienne-de-Chigny](https://www.wikidata.org/wiki/Q1157580). They stand in for the fictional Studio and caves. The other nine proposed stations use junctions on present-day roads. The six-hex journey is the story's scale. Straight dotted links show relay connections and do not give walking directions.

Map geometry © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The checked-in SVG includes simplified vector geometry for offline play. The game makes no requests for tiles. A player can follow explicit source links.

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

- Nine focused Rust tests pass. They cover inaccessible sites and overdrawn costs, council branches, save round-tripping, targeted trade and expansion, disconnected production, protection while offline, siege and retuning.
- The built browser scenario in `scripts/chapter-region-smoke.cjs` passed at 1366 × 768 and 350 × 812. It surveyed Ambillou, founded an ally at Bresme, built a supply relay and ran targeted trade while away. The convoy reached maximum trust and preserved four packs. After reloading in French, March stayed peaceful under Gather. Patrol allowed a revolt, then two envoys restored the alliance.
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

## Compact atlas review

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

Repeat the browser journey in `scripts/chapter-region-smoke.cjs`. Capture the selected offer (`.rg-act`), route inspection (`.rg-waypoint`), warning (`.rg-warning`) and cap (`.rg-budget`) with `getBoundingClientRect().bottom` at each stop. The browser replay with the updated phone menu passed exploration, trade, offline reserve, reload, rebellion and diplomacy. The 320 × 568 survey ended at 523 px and the 1366 × 768 survey at 322 px. Tested maps had no horizontal overflow or overlapping label boxes. All eleven pin centers accepted pointer hits. Phone pins grew from 24 to 30 px with 44 px stepping controls as an alternative. Optional notes can still require scrolling. These measurements leave finger accuracy, larger text, low vision and understanding of offline losses for human playtesting.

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
