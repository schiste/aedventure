# Across western France

## Player outcome

Recognise the course of the Loire, the Atlantic coast, the approach to Paris and actual towns from a continuous 3 km grid. Old roads, waterways and the modern footprint of a town should survive changes of scale. Keep all existing sight, access and exploration decisions in the home disk. This survey never grants a free move or a discovery.

## Authoritative layer

The build-time compiler in scripts generates a self-contained grid under packages/add-content/src/content and a lazy survey in apps/add-rpg/public/expedition. Rust owns travel and disclosure. Presentation may query place names and line work. Gameplay makes no request to a map provider. See [routing](add-capability-map.md), [home geography](living-touraine.md) and [the road](hex-world.md). The expansion and terrain classifications are proposals.

## Affected content IDs

The expansion uses axial q,r in metres projected from the existing anchor at Studio Echo, q=0 r=3. Preserve the existing 127 home hexes. Reference material includes legacy/add/lore/locations/touraine, the playable grid and the western France setting. Modern addresses do not establish the post-Silence state of any settlement.

## Acceptance scenarios

1. Input outside the survey must never wrap into another row. Preserve all six reciprocal edges and the home registration.
2. Locate towns in the correct hex and verify geometries meet at shared edges. Suppress sea crossings when the game cannot make them.
3. Recompile from cache with networking off. Verify source attribution and deterministic byte equality.

## Focused verification

Run the geography validation from the compiler, then the shared chapter build and browser checks. Follow up with finer local overlays where a new 500 m map is approved.

## Where the survey ends

The grid spans 240 columns by 160 rows in western and north-central France. Its 38,400 addresses include the sea and the original Studio disk. The 127 home cells keep their existing routes, Bubble, cliffs, geographic detail and authored names. The wider survey takes precedence only beyond that disk. The 3 km pitch and Studio Echo (0, 3) to Bresme (6, 0) crossing haven't moved.

The [source register and file formats](../apps/add-rpg/public/expedition/sources.txt) describe the public geographic downloads, attribution, query dates and licences. The survey is an adaptation of OpenStreetMap contributed data under ODbL 1.0, Wikidata under CC0, the French commune registry, Copernicus CORINE Land Cover 2018, Mapzen terrain tiles and Natural Earth land polygons. The game loads the packaged geography on demand. No player position goes to a source provider.

| Layer | Snapshot | Interpretation |
| --- | ---: | --- |
| Atlas | 809,140 bytes gzip | Outer terrain, names, coast, roads, rivers and a copy of the exact four-byte grid |
| Dry land | 26,929 cells | 26,816 geographically connected to Studio before applying gameplay conditions. The other 113 are isolated at this scale |
| Named places | 18,846 | 13,470 populated addresses and 15,508 Wikidata identifiers |
| Exterior ecology | 464,685 bytes gzip | 375 m land cover, 1,500 m relief and 2,095 additional public places, including 83 music venues |
| Atlas with the ecology survey | 20,941 | 13,766 addresses carrying at least one name |
| Main roads | 9,933 cells | 11,406 crossed edges, bidirectional |
| Named rivers and canals | 9,144 cells | 9,746 crossed edges, bidirectional |
| Twelve Loire surveys | 233,062 bytes gzip | 552 local sections with 250 named places, including 107 Wikidata identifiers |
| Twelve Loire surveys at street level | 5,114 lines | 136 landmark footprint rings and 560 water rings |
| 25 additional districts | 482,152 bytes gzip in total | 1,150 sections with 1,854 named places and 706 Wikidata identifiers |
| Additional districts at street level | 22,276 lines | 641 landmark footprint rings and 502 water rings |

Counts of populated addresses include historical sites. Individual grave names and generic labels are excluded. The thirteen cells carrying the tomb class identify collective cemeteries and memorial sites. The contemporary population figures describe the pre-Silence settlement scale. Future factions, human survivors, roads that still work and the state of a ruin all need authored or simulated evidence.

### Registration and approximations

The chart reuses the [home projection](living-touraine.md). Positive x means east and positive y means south. Axial (q, r) maps to (3000 × (q + r/2), 1500 × √3 × r) metres. The offset column is q + floor(r/2). Store cells in row order from r = −96 through 63 and columns −144 through 95. This tangent approximation gives every crossing its established gameplay distance. Ground distances vary away from Pernay.

The compiler tests 127 interior samples per address. The 2018 IGN map image is decoded against its published legend. Transparent and heavily blended pixels are ignored. Approximate land fraction comes from the Natural Earth shoreline. Broad elevations and relief come from four terrain tiles. The eight gameplay classes are sea, open land, woods, settlement, upland, wetland, coast and vineyard. Coastal inlets, isolated islands and areas of mixed use remain approximate. A city or village on a small island may establish a coast cell even when the overview shoreline misses it.

The place index ties OSM names and locations to active commune records, matching 11,569 population figures. A separate Wikidata join checks the commune code and coordinates for 9,638 records. Other identifiers come from OSM tags. Way and relation labels may use their feature's bounding-box centre. Road coverage includes motorways, trunk and primary roads. The river network includes named rivers and canals. Both are simplified at overview scale and snapped to 25 m. A line crossing a hex edge says where a feature passes. It cannot certify a bridge or a navigable crossing.

### Lossless line storage

The compiler writes the existing 133,747 road, river and shoreline vertices in whole 25 m steps, relative to the preceding point in the same path. Packing leaves coordinates and movement unchanged. The atlas shrank from 1,047,715 to 809,140 bytes gzip. The first pair in each path is absolute in the same units. The [public source register](../apps/add-rpg/public/expedition/sources.txt) includes a standalone Python decoder. The browser also accepts uncompressed metre coordinates when `lineDeltaMetres` is absent.

The compiler tests an exact JSON round trip before writing. The path test verifies that the shipped TypeScript restores the original 3,345,386 bytes, including names and the grid. A deliberate future survey update needs an independently verified digest of its original metre-coordinate JSON in `scripts/expedition-paths.cjs`. Its source is UTF-8 compact JSON in compiler order before delta coding.

### Exterior habitat and music venues

The optional ecology survey loads alongside the wider atlas. The opening road and Studio do not request it. Any missing, unsupported or malformed layer falls back to the original place index and broad paint washes. Its classes never write into the grid used by Rust. Names, roofs, forest bands, vineyard rows, riverbank flashes and hill shadows draw only on known cells. An administrative reveal is temporary. Unknown neighbours retain their neutral fringe.

The 375 m lattice samples the IGN rendering of CORINE Land Cover 2018 against its published 44-colour legend. Fifteen groups describe the observed ground. A match needs at least 180/255 opacity and RGB distance at most 12. Scrub, orchards, exposed ground, lakes, tidal flats and urban green space use a stricter distance of 6. A blended pixel can inherit crops, pasture or woodland from at least five neighbours. The compiler never fills a gap with inferred water or a village. OSM owns river lines and Natural Earth supplies the ocean edge. A smoothed 1,500 m elevation grid gives a deliberately exaggerated northwest light after removing negative bathymetry. This broad shading cannot resolve an individual cliff or an elevation difference within a 500 m section.

Out of 26,765 land cells beyond the original 127 and the 37 street-level districts, 26,694 have an observed cover class and 23,355 have two or more, sampled at the 127 interior points per cell. The remaining 71 retain the painted ground. Contours across a boundary share the same coordinates on both sides. Field edges, clusters of glazed roofs and tree highlights are illustrative. The 375 m observations are independent of section addresses, inventories and travel.

The Ministère de la Culture's *Base des lieux culturels ouverts* supplies a single reference in each of 2,095 cells, giving 296 a first caption. The extraction keeps records listed as open to the public outside domestic settings. It ignores commune-centre substitutes, shared coordinates, generic names and nearby duplicates of the existing atlas within 55 m in the same cell. The place's usual name takes precedence over its formal name. The selected location, category and ministry UUID remain in the public download. Photographs, contact details, postal addresses and descriptions stay out.

The compiler maps the ministry's Conservatoire and Musique subdomains to `music_venue`, then prioritises these among eligible records per cell. Ties resolve by name, easting, southing and source key. The 83 selected names, cells, coordinates and UUIDs can be exported with `--music-sites` from the cached snapshot. The city follows the INSEE commune code, falling back to the ministry's commune label. Removing discretionary hyphens and zero-width wrap hints in the registry leaves printable names. The fields `id, name, city` in order reproduce [the recorder register](../packages/add-content/src/content/venue-register.json). These are geographic references for the story. Recordings, character memories and activity in the game are fiction.

### Zoom and visibility

Before the postal roll, the map stays local even on a phone zoomed below 27 pixels per neighbour. Only the postal roll or admin reveal can show the miniature chart. It is an illustration of geographic knowledge with its own waymark labels. Closing it restores worker-authorised sight, including faded visits and the fringe of mist. Beyond the home disk, painted fields, vines, trees, water and settlement washes are world-registered. Representative rooftops, church towers and dry-brush marks interpret the survey. A single padded crop is reused across nearby pans and zoom changes. Relocating, toggling admin reveal, changing visibility or loading a different set of known places invalidates it.

The first twelve authored addresses have additional 500 m surveys. These cover Bel-Air, Saint-Cyr-sur-Loire, Tours, Saint-Pierre-des-Corps, Rochecorbon, Vouvray, Amboise, Chenonceau, Villandry, Azay-le-Rideau, Chinon and Saumur. Land-use overlays add 479 field, 653 woodland, 223 vine or orchard, and 1,233 built-area rings. The authorities for section order and polygon clipping are shared with the home survey.

Each parent is six sections across its equator. The 46 clipped pieces also include the partial margins. The compiler measures the unsimplified union of OSM water polygons after removing islands. Sixteen sections have at least 50% water. The browser uses a separate paint simplification with a maximum area difference of 0.338 percentage points in this snapshot before strokes. Rounded percentages preserve the exact 50% threshold. The Rust mask includes 102 reachable dry sections containing one or more points of interest.

Twenty-five walkable sections have a centroid in water. Each dry section has a separate position for the Hero's feet within a safe interior, preferring a nearby street. The keyboard uses the full lattice so the narrower fragments remain selectable. There are 228 pairs of adjoining sections with a short, connected street geometry suitable for animation. A single inset emblem can represent several places. Exact points and names stay in the local database.

### Additional districts

The remaining 24 named addresses plus the zoo west of Saint-Aignan use individual 500 m files. Inspecting Paris retrieves only its own 40,449-byte file, the largest of the 25. Up to four recent districts stay in memory alongside the original Loire package. The 25 additions contain 417 connected places of interest at section scale. Together the 37 sites have 1,702 pieces, 2,104 named locations, 111 water-blocked sections, 519 reachable sections with names, and 1,009 connected road traces. The additional shoreline simplifications have a maximum water-area difference of 0.670 percentage points.

The [Ministère de la Culture registry of public cultural venues](https://www.data.gouv.fr/datasets/base-des-lieux-culturels-ouverts) supplied 35 further names after deduplication against OSM. Only explicitly open sites with property-level coordinates are considered. No private addresses, photos, contact fields or descriptions are bundled. These include theatres, museums, archives and gardens. Overlapping sites can have an emblem representing just one of several named locations.

- At Doué-la-Fontaine, address 26526, section 13 contains the Bioparc and the vulture amphitheatre. The Faluns are in section 18 and Troglodytes et Sarcophages in 32.
- Saint-Aignan's castle at 25847, section 4, is the eastern approach. The actual ZooParc de Beauval and its north entrance are west of that cell at 25846, section 37. The additional survey distinguishes the zoo and its enclosures from the town.
- In Paris, Châtelet–Les Halles lies in 9312, section 35. The real station anchors the fictional Le Carrefour.
- Coastal surveys polygonize OSM coastline ways using their orientation, retaining islands. At Mont-Saint-Michel, address 11615, a high-tide shoreline leaves 91% of the parent under water. Its survey portrays low tide using [mapped tidal flats](https://www.openstreetmap.org/relation/9084948). Permanent mapped inland water is retained. The usual 50% threshold applies, giving access to sections 16 and 23. This is a fixed illustration and carries no real-world tide prediction or access information.

### Reading the Studio survey

The [Touraine survey](living-touraine.md) covers the original 127 hexes. A playable settlement belongs to its **story anchor**, which controls travel, Bubble cost, entrances and progression. A modern reference identifies the place that inspired the writing. The two can be far apart. Moving the grotto to the present-day commune would change the entire six-step opening.

The two right-hand columns give projected addresses in the shared grid. Each triple means axial q, r, then zero-based 500 m section. The middle column uses the street or reference position in `REGION_PLACES`. The last column uses the surveyed OSM commune centre. An address alone does not unlock a survey.

| Story site | Story anchor | Geographic reference | Modern commune centre |
| --- | --- | --- | --- |
| Studio Echo | 0, 3 | Pernay · 0, 3, 22 | Pernay · 0, 3, 22 |
| Bresme grotto | 6, 0 | Saint-Étienne-de-Chigny · −1, 6, 5 | Saint-Étienne-de-Chigny · −1, 6, 5 |
| Ambillou | −1, 3 | Place du 8 Mai 1945 · −1, 3, 7 | Ambillou · −1, 3, 8 |
| Cinq-Mars | −2, 6 | Place de la Mairie · −3, 7, 29 | Cinq-Mars-la-Pile · −3, 7, 28 |
| Luynes | 0, 6 | Rue de la Fontaine · 0, 6, 3 | Luynes · 0, 6, 3 |
| Fondettes | 2, 4 | Rue Eugène Goüin · 2, 5, 7 | Fondettes · 1, 5, 12 |
| La Membrolle | 3, 3 | Rue de la Choisille · 4, 3, 33 | La Membrolle-sur-Choisille · 3, 3, 24 |
| Tours | Beyond the home disk | Place Jean Jaurès · 4, 5, 34 | Tours · 4, 5, 34 |
| Savonnières | −1, 6 | Route des Grottes Pétrifiantes · −1, 7, 30 | Savonnières · −1, 7, 31 |
| Saint-Roch | 2, 3 | Rue de la Vallée · 2, 3, 30 | Saint-Roch · 2, 3, 16 |
| Notre-Dame | 5, 1 | Rue du Vieux Bourg · 6, 2, 34 | Notre-Dame-d’Oé · 6, 2, 34 |

Across 25 playable inner surveys, 267 of 271 mapped points lie on dry sections connected to the entry. All 169 existing discoveries are reachable within their parent. Of these, 58 name an exact OSM source. The remaining 111 mark fictional events placed according to the terrain. At Studio the sourced discoveries are Moulin de Garget in 8, La Moisandière in 10, Château de la Ronde in 18, Église Saint-Denis in 23 and Garande in 28.

The ink marks show surveyed node coordinates or the centres of surveyed way bounds. The illustration moves towards each mark while keeping the full hit target inside the relevant section. The walk still ends at its established section centre. Where multiple labels share a section, a discovery takes its name from the designated source. The survey window lists the other nearby places.

Recording tracks in 131 additional named sections or the seven unnamed approaches reveals a short bilingual diary note. These encounters and the family memories are fiction. The existing chart action records the visit and governs tracking skill. A separate diary file loads after the action, with the original tracking message available if the file is unreachable.

### Route checks

The preview searches dry outside-disk cells. It compares routes by elapsed crossings and breaks ties by the number of mapped road edges. Each 3 km step takes one game hour at the standard rate. The user must confirm each step and the worker still evaluates exposure and all gates. A home destination requires a simulation-validated border hex. The route cannot cut through the Studio disk to reach a distant town.

Both Tours and Brest can reach the same 26,689 outside-disk dry cells geometrically, including the 36 authored stops, Beauval and all 83 music venues. Of 2,095 ministry references, 2,083 lie on this connected land. The remaining twelve describe geographically isolated locations. The following reference routes compare equal travel times. The final column counts crossings on which a connected road lies close enough to both quoted cells to follow in the painting. A foot trail covers the remainder.

| Journey | Hours | Game km | Road edges with ordinary breadth first search | Preferred road edges | Continuous drawn road |
| --- | ---: | ---: | ---: | ---: | ---: |
| Tours to Orléans | 41 | 123 | 7 | 37 | 19 |
| Tours to Nantes | 60 | 180 | 12 | 24 | 14 |
| Tours to Paris | 73 | 219 | 23 | 51 | 36 |
| Tours to Reims | 124 | 372 | 16 | 104 | 69 |
| Tours to Brest | 154 | 462 | 24 | 109 | 71 |
| Brest to Reims | 233 | 699 | 34 | 155 | 115 |

### Repeatable checks

From the repository root, after building the ADD runtime dependencies, use these focused tests. The Node script compiles the route module in a temporary directory, tests all authored stops and music sites against independent distance and road-preference fields, and checks reverse orientation and containment of each fitted road. It checks all 38,400 centre addresses and the approaches, edges and corners along the border, including the thin parts of cells on the last row. Non-finite or out-of-domain pointer positions return no address.

```sh
python3 scripts/expedition-compile.py --check
python3 scripts/expedition-sites.py --check
python3 scripts/expedition-districts.py --check
python3 scripts/expedition-ecology.py --check
node scripts/expedition-paths.cjs
node scripts/expedition-home.cjs
node scripts/expedition-panels.cjs
node scripts/expedition-panels.cjs --webkit
node scripts/expedition-panels.cjs --fallback
node scripts/expedition-panels.cjs --webkit --fallback
npm run design:check
```

The home survey check runs on Node 24 and directly exercises the shipped TypeScript. It checks all 825 OSM locations, mixed-label sections, route reachability, 1,352 target corners and the 138 diary addresses.

The panel checks require a built ADD runtime and local Playwright engines. The [painting and mobile measurements](expedition-rendering.md) describe their contact sheets, worker fallback, crop checks and visual tolerances.

The Python checks need the same imports as a rebuild. The surveyed snapshot used Python 3.12.14, NumPy 2.3.5, SciPy 1.17.0, Pillow 13.0.0, Shapely 2.2.0 and GDAL 3.10.3. Install GDAL's ogr2ogr command separately for the coastline conversion. Keep the download cache outside the repository. The network step uses curl sequentially and skips files already cached.

```sh
python3 -m venv /tmp/aed-expedition
. /tmp/aed-expedition/bin/activate
python3 -m pip install numpy==2.3.5 scipy==1.17.0 Pillow==13.0.0 shapely==2.2.0
cache=/tmp/aed-expedition-sources
python3 scripts/expedition-fetch.py "$cache"
python3 scripts/expedition-compile.py "$cache"
python3 scripts/expedition-sites.py "$cache"
python3 scripts/expedition-fetch.py --districts "$cache"
python3 scripts/expedition-districts.py "$cache"
python3 scripts/expedition-ecology.py "$cache" --music-sites /tmp/music-sites.json
python3 scripts/expedition-ecology.py --check "$cache"
```

Recompile all layers from the same cached snapshot to replay a survey offline. A fresh download can change geography. Recheck the provider timestamps, attribution, address contracts, route proofs, chapter tests and package sizes before adopting it. A survey update that affects the four-byte grid or section masks also needs an ADD WASM rebuild.

A separate isolated Playwright pass checked all 2,104 local point locations, 2,095 wider references and 226 directed section neighbours in Chromium and WebKit, plus the 15-pixel sparse map, postal-roll transition, changing visits, admin toggle, failed-load recovery and gzip transport. The local loader accepts the 36 waymark districts and the adjacent Beauval grounds only. It rejects a section outside the playable footprint, including a bad anchor or lane, before caching the survey. An interrupted or damaged survey can be reopened. Brest to Reims took 10.2 ms cold in Chromium and 25 ms cold in WebKit at a 375 × 740 viewport. These measurements cover the search alone on cloud browser engines. Actual iPhone frame cost and battery use still need hardware testing.
