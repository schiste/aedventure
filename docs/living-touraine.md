# Living Touraine

## ADD brief

**Outcome.** The player sees wind, light, smoke and water move on the painted map, then inspects selected places at six local hex widths per world hex. The amounts of open water, woodland and settlement should have physical meaning across both scales.

**Authority.** The browser owns this rendering and inspection layer. The Rust simulation retains the saved world cells, Hero, times, locations, Bubble and path access in [the playable world](hex-world.md). Keep all seven tile IDs and the existing regional IDs, including the absent Tours tile. No new travel, loot, unlock or gameplay clock. The original 300 m Studio Grounds and 1 m interiors remain distinct. The ADD capability map routes the new data through a build-time importer and the existing campaign view.

**Acceptance.** A disconnected protected corridor stays closed. At 3 km pitch Studio Echo (0, 3) to Bresme (6, 0) costs six steps and six Hero hours. In a six-wide detail view check one dry location and one waterside location, verify whole and partial child areas and return to the exact selection. Inspect with reduced motion, pan and rotate, resume after a hidden tab and check the same save in both browser engines. All geographic layers work from the local distribution.

**Verification.** Run the geography compiler’s area checks, `npm run smoke:living:built`, `npm run smoke:landscape:built` and `npm run verify`. Recheck motion on a physical phone as a follow-up.

## Exploring the survey

Select a site, a ford, or a hex with substantial surface water. The magnifier marked **500 m** opens a survey of the same footprint. Tap a section to see measured cover. Names and links for local features appear after a [visit or a lead](discoveries.md). Tap the selected section again to see the parent totals. On a keyboard use Tab, arrows, Shift with a vertical arrow for the other diagonal, Enter or Space, and Escape. The world camera stays mounted. Inspecting a section leaves the Hero in place. The separate [Walk action](on-foot.md) requests a turn inside the current parent. Ordinary idle simulation continues.

The availability rule for this chapter is a design choice. Every game site with a cell and every authored ford qualifies. Elsewhere the threshold is at least 3% mapped water in the parent or at least one local section with half or more of its area under water. The survey grants no expedition, settlement or trade access. Its mapped housing is a modern land-use footprint. Smoke follows the state of the game's restored Studio and occupied settlements.

The survey is distinct from the original Studio Grounds layout. Its centre row is six 500 m hexes, with alternate rows shifted by half a pitch. A regular hexagon cannot be tiled exactly by smaller, parallel regular hexagons. Keep the 46 intersections of positive area including edge pieces. Combined they cover the area of 36 whole local hexes. Each edge percentage uses the area actually inside the parent. For example, Luynes (0, 6) has 838,759 m² of water in about 7.794 km². The western half-cell just south of its central row has 59.3% water. The Loire's islands remain land.

## Coordinates and interpretation

The local tangent approximation uses 75,300 metres per degree east and 111,300 metres per degree north. Pernay's OSM administrative centre at 47.4436697° N, 0.4991485° E is the anchor for Studio Echo (0, 3). Projection into metres follows the same axial centres, vertices and orientation as world-hex.ts. Distances are approximate on the Earth. Symbol sizes, painted brushwork, cliffs, the survivor trail and game markers are illustrative. No path is measured from pixels.

The six-step route northeast to (6, 0) stays authored. The nearest modern administrative centre to that hex is Cerelles. Saint-Étienne-de-Chigny, the modern reference for the story of Bresme, is southeast of Pernay. The two names have separate links. Nearest-centre labels do not imply municipal boundaries. A modern farm or village never supplies the fictional settlement or moves the Hero. Tours retains its source entry without gaining a playable cell.

## Rebuilding the geographic layer

Python 3.11 or later with Shapely 2.x and curl is sufficient. The game ships the compiled data. No player query goes to Overpass or Wikidata. Source links open only on request.

```sh
python3 -m venv /tmp/aed-geo
/tmp/aed-geo/bin/pip install 'shapely>=2.1,<3'
cache=/tmp/touraine
python3 scripts/fetch-touraine.py "$cache/osm"
python3 scripts/fetch-places.py "$cache/places"
/tmp/aed-geo/bin/python -W error scripts/compile-touraine.py "$cache"
/tmp/aed-geo/bin/python scripts/compile-roads.py
```

The first two scripts fetch current public data. Use a fresh cache when updating. For offline replay keep the full cache and use the places script with `--replay`. The landscape fetcher validates and reuses cached files. The compiler checks the sources, assigns point features and writes `apps/add-rpg/src/browser/campaign/terrain/touraine.geo.gz`. The same compiler writes the section layout and water mask in `crates/add-core/src/simulation/campaign/shore.rs`. Rebuild WASM and the app together after each import. Recheck the Luynes fixture if the underlying survey changes. No credentials or raw query responses enter the distribution.

The final script reads the local survey and produces Rust road weights and matching browser tracks. It found continuous stretches of road or lane for 274 of 342 neighbouring pairs, including pairs on impassable terrain. The remaining links use painted footpaths. A mapped road cannot open a blocked hex, grant shelter or change a travel charge. Among equally short, equally sheltered routes, walkers prefer the marked Bresme road and stretches of mapped road. The Hero follows the same line as the preview, with one hour per step regardless of the bends. The map uses simplified modern geometry and fictional approaches to cell centres.

- [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) via the public Overpass API. The derived geographic database is available as gzip-compressed JSON under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/), linked from each local map. It includes the source timestamps and attribution. Coordinates in the SVG paths are east and south metres from the world origin.
- [Wikidata](https://www.wikidata.org/wiki/Wikidata:Licensing) under CC0. The snapshot links 76 commune relations and administrative centres to QIDs, entity revisions, French names and INSEE codes. The first 11 entries retain the story site order. The other places support nearest-centre labels.
- The bounding box is 47.30–47.685° N and 0.16–0.765° E. This snapshot contains 825 named points, including hamlets, mills, castles and springs. Their positions come from OSM nodes or way bounding-box centres. Data coverage varies. Empty space does not establish that a feature is absent.

The importer assembles relation members, cuts inner rings, unions overlaps and clips shapes to the world. It measures the unsimplified geometry in square metres. Water takes precedence, followed by woodland, housing, vineyard and field polygons. Fields include meadows and orchards. Remaining cover is unclassified. Centreline-only streams and road widths are symbolic. The compiler tests a synthetic 60% case with overlap and an island, checks child totals against each parent, and checks simplified display water before strokes and rasterization. In this snapshot the worst water error is 0.091 percentage points for a parent and 0.50 for a section.

## Motion and mobile testing

The world painting stays fixed. The animation uses a low-resolution mask once to place field tips, leaves and water reflections. Glints run along mapped waterways. Direction follows source line order and may be uncertain on canals. Cloud shadows pass over the land. The opening route uses its own hand-placed wind and water bands. The effects canvas is capped at 640,000 pixels, targets up to 24 draws per second and backs off on costly frames. Background tabs, invisible maps and the world behind the survey stop drawing. The operating system's reduced-motion preference clears the effects, including when changed during play.

Run both browser engines with `npm run smoke:living:built` and `npm run smoke:living:built -- --webkit`. The checks hold the save clock fixed, compare actual painting and weather pixels, navigate wet and dry hexes, open a real river section, verify localization and confirm inspection leaves the save untouched. Timing and battery life on an actual iPhone still need physical testing.
