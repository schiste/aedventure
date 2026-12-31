# Living settlements

## Player outcome
Meet a new community on a real spring at (0,4). Return to find different work, teachers, habitat stocks and local decisions. Discover two underground routes from the same map. Travel from Studio Echo at (0,3) costs one 3 km step in the existing game. The six-step Grotto opening stays intact.

## Authoritative layer
The ADD core owns settlement clocks, heredity, decisions, ecology, combat and consequences. The content package describes inhabitants, the influences on them, policies, vaults, risks and routes. The existing worker and host accept the same choice. The location sheet and map read projections only.

## Affected content IDs
World packs, river.*, seed.*, pleats.*, method.reed_filter, method.wicking_bed, shared practices, governance, habitats and vaults. Read the Grotto, Bresme and Touraine lore alongside the previous shared mechanics brief.

## Acceptance scenarios
1. Inspect from afar without remote interaction. Arrive in person and choose first contact.
2. Split the same elapsed time across visits and one absence. The same people should have the same records. Autonomous decisions respect personal tendencies, teaching, ecology, local custom and previous consent.
3. Learn the settlement practice and pass it on. Test refusal, replay, different seeds and an exhausted delve.
4. Save during the expedition and continue. Move away and return. Ensure that visiting a spring never changes the original six-step road.

## Focused verification
Run cargo test -p add-core --test world_packs and the campaign worker and browser tests. Retain the original release budgets.

## Likely follow-up
Observe how often players recognise a change of government or a different practice without reading the whole journal.

## Scope guard
Retain classic access, map scales, offline limits, save isolation and live combat checks. The new settlement must have no engine-specific ID checks.

## Verification record

### A settlement made from data

The settlement author worked in the bilingual river pack and its lore. The shared engine gained reusable rules for autonomous communities, policy settings, practices and vaults. To check the boundary, the compiler also accepted the guide's independent Half Loaf cooperative. Invalid parentage, a broken nursery reference and a mandate granted without player consent failed validation.

### What happened in play

- The hero walked the six road steps, restored Studio Echo and reached the spring in one further step. Walking away removed access. Stale choices and a repeated purchase were refused.
- Twenty work periods and one 1,200-second interval produced the same settlement records. A separate eight-hour absence with Gather credited 2,340 seconds under the existing rules. Replaying that credited time actively led to the same community state.
- Residents taught each other. A mandate led through celebration and petition to a strike. Both underground routes, alternate room seeds, exhaustion, retreat from an expedition, recovery after reload and the exclusive trade rulings were checked.
- Lou taught a Studio household. Reed filtration and the nursery's mulching practice led to a wicking bed at a feast. A separate private host test carried the filter to a second player. The recipient could study the method after the 60-second delivery and retained its origin.
- Chromium and WebKit exercised the map, the people panel and a mid-room reload at 375 pixels in English and 320 pixels in French. These were browser viewports. Physical phones remain untested.

### Build and delivery

The core suite passed 560 tests. The longer atlas check ran separately. Both 20-scenario suites, eight server tests and seven world pack tests passed. The regional test tracked a census of 524,288 with 14 people promoted to individual records. This measures the aggregate model. Only promoted individuals carry full records.

Campaign startup used 1,116,378 compressed bytes and Classic used 1,068,548. Both starts and every pack passed the unchanged budgets, including the 1,470,000-byte compressed non-audio limit. The complete catalogue measured 18,675,258 bytes, or 14,233,355 with non-audio files gzipped.

The full check stopped when Classic map update work reached 12.4 ms at the 95th percentile against a 12 ms target. The unchanged standalone check passed at 6.3 ms with a 7.3 ms maximum. The remaining checks ran separately. Software rendering still measured 65.9 ms between frames at the 95th percentile. A device test is needed before drawing conclusions about smoothness on mobile.
