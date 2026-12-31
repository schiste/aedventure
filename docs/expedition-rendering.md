# Measuring the Touraine painting

## Player outcome

The player can pan across the Loire, zoom to a hamlet and inspect a 500 m section while the original rivers, field edges, village roofs, road, animated weather and sight rules stay in place.

## Scope

The [Studio and wider surveys](expedition-geography.md) define the measurement frames. Only presentation changes here. Rust retains the clock, visibility, movement, Bubble costs and the location of every discovery. Geographic IDs come from the compiled Touraine atlas. First arrival must keep Studio Echo behind the directional reveal. The engraved section signs must remain inside their parent and section when zoomed in.

## Drawing budget

The first overview uses a 2,464 × 2,112 painting. A 375 × 667 test window at 2× density can hold approximately 29 MB in live canvas surfaces, rising to 32.1 MB during inspection. These counts describe the dimensions of DOM canvases at four bytes per pixel. They exclude decoded artwork, detached canvases, path structures, the compositor, the worker and any duplicate backing stores the browser keeps.

For fine detail the original painter replayed all nine OSM layers, including hidden fields and distant branches of the Loire, for every crop. The current painter indexes each absolute SVG subpath once. Six integers describe its bounds and offsets in the original path. It keeps whole rings in survey order, even a large ring surrounding the view or one of its holes. A 120 m guard covers the widest brush and antialiasing. A new unsupported path syntax falls back to its entire layer. The mobile device stores the same compressed sources and still makes no geographic request outside the packaged game.

The painter reuses the feather mask and fixed village, field and river textures. Weather remembers indices of nearby grass, leaves and current glints, keeping their original phase as the camera moves. When successive frames take unusually long to composite, it leaves room for user input before the next weather update. Reduced motion, background suspension and the local sheet still stop the underlying animation.

## Comparing the same view

The test draws both versions to separate canvases from the same decoded images. It includes a readback after each paint so deferred work counts. It compares all four channels at all pixels. A frame fails if its average absolute channel difference reaches 0.015 out of 255 or if 0.02% of pixels differ by more than 12 in any channel. Subpixel rounding on antialiased edges can produce a few larger differences.

A paired capture with the original uncached renderer and the indexed renderer gave the following elapsed times in milliseconds. These are isolated software canvas timings on the shared Linux host. The first call includes preparation of the spatial index. The cliffs also include initialization of the rock plate masks.

| Frame | Chromium before | Chromium after | WebKit before | WebKit after |
| --- | ---: | ---: | ---: | ---: |
| Pernay | 337 | 104 | 351 | 189 |
| Western cliffs | 346 | 140 | 342 | 173 |
| Grotto | 216 | 35 | 175 | 51 |
| Loire reach | 169 | 46 | 154 | 53 |
| Fortified gate | 164 | 34 | 155 | 57 |
| Ambillou orchard | 229 | 86 | 240 | 129 |
| Rillé water | 164 | 53 | 164 | 73 |
| Forest | 163 | 34 | 163 | 54 |
| Studio survey | 190 | 58 | 185 | 76 |
| **Median** | **190** | **53** | **175** | **73** |

The highest mean channel error in these 18 comparisons was below 0.00072. At most 0.0008% of pixels in a frame exceeded 12.

## Keeping the opening responsive

A short-lived painting worker receives the planned cells, the six road legs, geographic strokes and transferable bitmap copies. It has no gameplay commands, save data or timer authority. Passing only the measured route and sharing the axial projection reduced its isolated Vite bundle from 103.81 to 19.94 kB, about 9.0 kB gzipped. The game loads this code only when it needs the terrain. The existing simulation continues on its own worker.

The worker returns raw pixel buffers for the final world, the unbuilt Studio patch and the softened impression. Returning two bitmap handles had produced intermittent black approach patches on WebKit. The main thread reinstates the approach patch first so the existing discovery and fog logic can use its unrevealed ground. Unsupported browsers, startup or transfer errors and a ten-second watchdog use the same foreground brushes. The worker terminates on completion or failure.

Both painters produce a 308 × 264 fog impression before either Studio or grotto art is stamped. The same CSS blur and 72% saturation soften that smaller image. A live 375 × 224 CSS-pixel crop at the first road decision differed by 0.009 in Chromium and 0.008 in WebKit. Fewer than 0.002% of pixels in either crop crossed the channel threshold. A comparison with prefiltered fog on the same shaded view in software WebKit gave median gaps of 230 and 229 ms. Precomputing the blur had no consistent benefit and required two more temporary arrays.

The two-engine worker check blocks only the painter in one clean context, then runs normally in a second. It samples the entire overview, the unrevealed Studio, its final buildings and a live view of the blurred fringe at the grotto. Each pair must stay below 1.0 mean absolute channel error out of 255 and below 2.5% of pixels exceeding 12 in any channel. The check also requires the approach to differ from the final buildings. These tolerances allow browser-specific image resampling. The crop comparison above uses identical decoded images on one thread and a much tighter tolerance.

On the reference build, the worst worker error was 0.446 in Chromium and 0.181 in WebKit. Their worst changed-pixel shares were 1.017% and 0.009%. A full opening in clean browser contexts at native scheduler speed resulted in these timings.

| Engine | Foreground ready | Worker ready | Longest foreground frame gap | Longest worker frame gap |
| --- | ---: | ---: | ---: | ---: |
| Chromium 148 | 1,625 ms | 1,886 ms | 1,289 ms | 116 ms |
| WebKit 26.4 | 2,892 ms | 3,084 ms | 2,005 ms | 349 ms |

During another run under competing load, Chromium took 3,661 ms to reach the worker image versus 2,162 ms for the foreground. Its longest animation-frame gap still fell from 1,673 to 281 ms. The reliable advantage is that the page can handle input and paint intermediate frames while producing the map. Cold elapsed time depends on CPU contention and worker startup.

The map adds no persistent raster cache and never writes to the save store. In a separate warm-visit experiment PNG encoding alone took about 664 ms for 9.29 MB in Chromium and 1,352 ms for 8.16 MB in WebKit. Lossless compression of the raw overview took about 10.5 MB. A 1.64 MB lossy WebP had mean error 1.62 and 6.2% of pixels above the channel threshold. It failed the quality gate. The open page retains the single painting for movement and zoom.

## Reading the wider survey

The outer map reuses the Studio field texture, ties the grain to north and keeps separate treatment for the tide line, rivers, vineyards, trees and roofs. Surveyed roads stay at their compiled vertices. A water stroke eases around bends within its 65 m simplification tolerance. Confluence endpoints remain fixed. A current fleck is only a brush mark. Nothing drawn here changes a crossing or makes an inland patch count as sea.

The [optional ecology survey](expedition-geography.md#exterior-habitat-and-music-venues) adds a packed 375 m cover grid and a 484 × 280 shading surface to the outer atlas. The decoded file buffer and shading surface together occupy approximately 1.90 MB, excluding decoded text, lookup structures and browser overhead. The 2,095 ministry landmarks share the existing place index. Detailed parcels are limited to the visible crop and its narrow guard. Below 33 pixels per neighbour or across a crop over 430 square pitches, the painter retains only the broad classes and relief. A missing ecology file restores the original classes and captions. Shared corners soften the raster's stair steps. The music sign, roofs, streets and labels use the same metre projection at all scales. At the Studio boundary, a label that cannot fit beyond the upper painting stays in the place inspector.

The 37 local plates use actual water, buildings and lanes. A lighter slate or limestone wash allows city landmarks and paths to remain legible at 285 px. Dry cells share one ruled edge. A broken blue rule follows blocked water. The nearest few signs have the strongest contrast. Intermediate signs yield to a route preview and return when it clears. At the Studio a label may sit directly beside its surveyed mill or castle, so the lettering does not cover the illustration with a duplicate dot.

When zooming back from a district, the most recent 768 px underpainting blends into its own current 3 km cell between 199 and 92 px. This uses the existing plate without a network request or another backing store. It adds no signs to remembered cells and cannot disclose another location. Only the broad land-cover survey is available before first inspection. Its village roofs and wood edges are illustrative. The exterior road and river extracts are less detailed than the local streets and banks.

The panel check covers 37 local maps, 2,104 real local places, 2,095 regional references, 226 directed section edges and 814,696 hit samples in each engine. It also checks the 15 px sparse map, postal-roll transition, changes to remembered cells, admin visibility, Bel-Air caption bounds, failed downloads, retries, invalid 500 m sections and compression. A fixed Tours sample taken as the camera returns to the 3 km survey differs from a reference of the same underpainting by 0.010 and 0.130 out of 255 in Chromium and WebKit respectively. The check fails at 0.6.

Rotation used to stretch the old atlas in one axis until the next animation frame. Now its backing store keeps its proportions during reflow and the new crop follows the camera in the resize frame. With the admin survey active, the decorative field beyond Studio no longer covers the mapped land. Immediate captures after the two-frame rotation check matched settled captures 560 ms later byte for byte at widths 375, 390, 667 and 844 in Chromium and WebKit.

Opening a departure quote or arrival card can move the camera by 30–100 CSS pixels without changing the viewport. The outer sheet now updates with the origin of the upper sheet in that same frame. Ordinary panning still coalesces updates to a single draw per frame. A mobile check probes the shared Fondettes–Bel-Air edge at departure, quote and arrival. Four pixels inside the home disk, the atlas must remain transparent. Four pixels outside, it must be opaque. Chromium and WebKit returned alpha 0 and 255 respectively for those two points immediately, after two frames and again after 600 ms. The smoke test repeats the first two samples. Local touch input and the painted 500 m plate use the same rounded CSS-pixel size.

### Tapping after a swipe

On the exterior map a fast swipe could suppress the next browser-generated click even when both pointer events reached the desired hex. A Chromium run dropped two of eight taps 140 ms after a 48 px swipe. The exterior map now previews the destination on release of a single stationary touch. It consumes any subsequent synthetic click for that press. A new press resets this guard. A pan of at least six CSS pixels, a second finger, cancellation or an active move excludes the touch from this path. Mouse and keyboard input keep their existing controls. The movement quote still needs a separate confirmation.

The mobile expedition test pans at Bel-Air and blocks the next click on the grid while retaining the browser's real touch events. It opens the Saint-Cyr quote, repeats the tap and clears the quote by tapping the hero. Time and hero position must stay fixed. A cancellation and a two-finger contact in Chromium must also leave no quote open. This test failed at the missing quote on the earlier build. Chromium and WebKit both passed the change. Eight further Chromium swipes and taps at the same interval all selected the intended neighbour on the first attempt.

At 500 m the same test taps the surveyed dry point of section 32, a partial cell along the eastern edge of Bel-Air, then the traveller in section 22. The first tap offers the local walk. The second clears it without changing clock or records. A separate address-list selection and confirmation completes the walk.

### Measuring an exterior pan

The isolated atlas profile opens a 375 × 740 viewport at 2× density with no local district requests. Five passes alternate among six scenes. A change of centre forces a new crop. Each such sample is followed by four small camera shifts, with a centre pixel readback for every draw. Values below are medians in milliseconds. “Broad” disables the optional ecological layer. “Detailed” includes that layer. Pan columns show cached draws with the extra detail. Tours and the overview use admin reveal. The others have two rings of known ground. Browser compositing, UI overlays and network transfer are outside these draw measurements.

| Scene | Chromium broad | Chromium detailed | Chromium pan | WebKit broad | WebKit detailed | WebKit pan |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Bel-Air | 27.8 | 33.6 | 3.5 | 58 | 84 | 7.0 |
| Paris | 50.4 | 81.8 | 3.7 | 92 | 121 | 5.5 |
| Vouvray | 42.2 | 42.6 | 3.5 | 70 | 121 | 6.0 |
| Brest | 45.7 | 52.2 | 3.3 | 86 | 105 | 5.8 |
| Tours | 39.5 | 56.1 | 3.5 | 107 | 146 | 8.3 |
| Overview | 55.4 | 63.5 | 3.3 | 102 | 110 | 6.3 |

These are separate software-browser runs under shared load. Dense streets and new terrain crops can still stall a frame. A test with smaller line-index regions altered the visible curves around Vouvray and produced inconsistent timings, so the original region size remains.

## Live camera and weather

These are paired 375 × 667 browser traces from before the viewport and worker changes and after the district pass. Chromium used the 3× CPU scheduler multiplier. WebKit ran without throttling. The zoom sequence includes browser event delivery and a 420 ms settling period. The boot interval ends 300 ms after the ready signal. Longest gaps include compositor and browser scheduling delays.

| Observation in milliseconds | Chromium before | Chromium after | WebKit before | WebKit after |
| --- | ---: | ---: | ---: | ---: |
| Opening, longest gap | 3,183 | 833 | 1,214 | 470 |
| Six-step walk, longest gap | 1,500 | 367 | 637 | 465 |
| Idle Studio, median gap | 17 | 17 | 172 | 16 |
| Zoom in, elapsed | 6,417 | 4,006 | 1,066 | 724 |
| Zoom in, longest gap | 1,283 | 1,500 | 177 | 162 |
| Pan twice, longest gap | 900 | 433 | 576 | 464 |
| Enter the survey, longest gap | 800 | 383 | 615 | 487 |

The long zoom stall in Chromium still needs attention. The same browser had a 933 ms peak in an earlier run with the viewport filter alone. WebKit's median panning gap rose from 203 to 277 ms even though its worst gap fell. Its close-up view still composites slowly. Neither trace supports a sustained 60 fps claim. While idle at Studio, the simulation worker's median computation time stayed near 4 ms and its round trip near 5 ms in both engines.

## Reproducing the checks

Use Node 24, the project dependencies and Playwright engines. The local renderer comparison needs no packaged application. By default it exercises the current painter with the viewport filter bypassed, then with the filter enabled. To include previous caching behavior, set `EXPEDITION_REFERENCE` to a directory containing a compatible earlier copy of the terrain TypeScript files. The deterministic checks also include a surrounding ring, its hole, an edge-touching road, an unknown curve, all 825 named positions and every existing discovery.

```sh
node scripts/expedition-home.cjs
CAMPAIGN_SHOTS=/tmp/touraine-render node scripts/expedition-render.cjs
CAMPAIGN_SHOTS=/tmp/touraine-render node scripts/expedition-render.cjs --webkit
```

The live pass uses the built game, a clean profile and a temporary loopback HTTP server. It takes the six-step route, waits at the Studio, zooms in, pans twice and enters and exits the local survey. Its worker trace stores message timing only. Each phase records animation-frame intervals, visible and hidden canvas sizes and, when available, browser task timings. Preserve each run under a separate output directory. Set `CAMPAIGN_BUILD` to test an isolated build. The default is `apps/add-rpg/dist-app`.

```sh
npm --workspace @aedventure/add-rpg run build:browser
CAMPAIGN_SHOTS=/tmp/touraine-render node scripts/expedition-worker.cjs
CAMPAIGN_SHOTS=/tmp/touraine-render node scripts/expedition-worker.cjs --webkit
CAMPAIGN_SHOTS=/tmp/touraine-render node scripts/expedition-panels.cjs
CAMPAIGN_SHOTS=/tmp/touraine-render node scripts/expedition-panels.cjs --webkit
CAMPAIGN_SHOTS=/tmp/touraine-render node scripts/expedition-panels.cjs --fallback
CAMPAIGN_SHOTS=/tmp/touraine-render node scripts/expedition-panels.cjs --webkit --fallback
node scripts/expedition-panels.cjs --profile
node scripts/expedition-panels.cjs --profile --webkit
node scripts/expedition-panels.cjs --profile --fallback
node scripts/expedition-panels.cjs --profile --webkit --fallback
CAMPAIGN_SHOTS=/tmp/touraine-render node scripts/campaign-expedition-smoke.cjs
CAMPAIGN_SHOTS=/tmp/touraine-render node scripts/campaign-expedition-smoke.cjs --webkit
CHAPTER_TAPE=1 CHAPTER_QUEUE=1 CHAPTER_LOST=1 node scripts/campaign-expedition-smoke.cjs --webkit
CAMPAIGN_SHOTS=/tmp/touraine-render node scripts/campaign-design-smoke.cjs --webkit
CAMPAIGN_SHOTS=/tmp/touraine-live PROFILE_CPU=3 node scripts/expedition-mobile.cjs
CAMPAIGN_SHOTS=/tmp/touraine-live node scripts/expedition-mobile.cjs --webkit
CAMPAIGN_SHOTS=/tmp/touraine-live node scripts/expedition-mobile.cjs --webkit --still
```

The software WebKit port cannot represent GPU compositing or battery use on an actual iPhone. The Chromium multiplier affects its CPU scheduler. Re-run on the target hardware before setting a shipping frame budget.

## Reading the waybill

The overview uses the same west edge and projection as the walking grid. Printing the four panels, torn paper, north rose and 30 km divisions happens once on the cached plate. The labels stay at screen resolution. At 390 px the normal position of Le Havre would print across the top edge of the paper. It now drops beneath its pin. The English desktop and French phone checks reopened the same 500 m survey and returned to the grid after consulting the waybill. Compare the chart, terrain and actions with `npm run qa:expedition -- --chromium --full --only expedition,orders`.

Packing the Touraine vector paths reduced their transfer from 864,191 to 572,696 bytes. The survey replay compared all 158,624 points and every label. Six illustrated scenes use AVIF in the browser. The terrain plates retain their original WebP files. In two further compression trials a high quality transcode made all five larger. Reducing the quality saved about 75 KB across the five, with the largest visual difference in the fields that repeat across the map. Retaining those textures avoids adding another lossy generation.
