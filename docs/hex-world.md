# Aedventure’s playable world

## ADD brief

**Outcome.** The player can walk from Bresme to the Studio, grow a Bubble over the same ground, see when the survivors can make it home and plan protected expansion. Zoom and screen rotation must never change distances, protection or access.

**Authority.** The original playable scale governs Chapter I. Studio Echo (0, 3) and Bresme (6, 0) lie six 3 km steps apart. The [lore guide](../lore/locations/README.md) separates the 3 km game grid from the historical 4 km survey. Follow [the capability map](add-capability-map.md), the existing Rust map, travel balance, exposure and objective constants and the [existing scale selector](../packages/add-presentation/src/adapters/map-scale.ts). World state and permissions belong to add-core. The ADD worker projects routes and offers. The ADD app draws them. Keep modern geography and source attribution separate from gameplay distance.

**IDs and references.** Preserve chapter and classic saves, Hero, tile.base_core, tile.survivor_cave, all 127 cell indices, field relays and finds, crossing stops, region sites and the restore, recruit, travel, repeat and return actions. Consult lore/locations, lore/data/survival_rules.json, original ADD scenario tests and the prior chapter build 44f6760. Earlier descriptions of four-kilometre cells, zero-based Studio or a schematic node route do not govern this release.

**Acceptance.** Walk adjacent cells. Verify six hours and 18 km on the short crossing. Spend a turn, save and reload. Reject recruitment at 12 Bassline, at ring two, and with an isolated patch of light. Accept after a connected three-step corridor. Verify contraction, historic saves, coverage-dependent sites, one-turn exposure and offline policy. Inspect the map before and after the first crew, on a small phone, rotated phone and desktop.

**Verification.** Start with `cargo test -p add-core --lib campaign`. Rebuild WASM and the browser. Run the chapter journey, map and campaign checks, docs check and full verify. Follow up with player tests of first contact timing and of the proposed placement of modern settlements. No new services or generic engine dependencies.

## Geography and time

The [original movement test](../crates/add-core/src/lib.rs) and [map scale](../packages/add-presentation/src/adapters/map-scale.ts) govern this game. The map uses pointy-top axial coordinates. One step to any of six neighbours spans 3 km. For a pitch of one, use x = q + r/2 and y = r × √3/2. Keep the same pitch on both axes at every zoom. The world spans six rings with 127 hexes. The Base, caves, costs, cell order, terrain, discoveries and relay references stay on the original map. Interior rooms and village plots retain their own scales.

| From Studio | Cell | Distance walked | Earliest contact with the first crew |
| ---: | --- | ---: | --- |
| 0 | (0, 3) | 0 km | Studio Echo |
| 1 | (1, 2) | 3 km | Protected |
| 2 | (2, 2) | 6 km | Protected |
| 3 | (3, 1) | 9 km | Meet the survivors |
| 4 | (4, 1) | 12 km | Exposed |
| 5 | (5, 0) | 15 km | Exposed |
| 6 | (6, 0) | 18 km | Bresme |

Every 3 km Hero step costs one game hour. [Walking on foot](on-foot.md) is available immediately after the crossing. A local step inside an eligible world hex spans 500 m and costs ten game minutes. The [live exposure rules](../crates/add-core/src/exposure.rs) convert that hour to 60 simulation seconds. The opening and cave trips resolve in turns. Auto-walk traverses each real cell. It reveals terrain and pays exposure at each departure. Ordinary idle searches take a real minute per edge under normal conditions. A covered one-step round trip therefore takes 120 seconds of production. On Watch the unupgraded maximum is 45 seconds per long absence. An exposed search waits for the player.

## What access means

The Studio starts at the same origin as the original playable build. Grow the Bubble by storing Bassline. The simulation computes field strength, terrain impedance, cover, cliffs, shadows, relay upkeep, the ten-second hold and subsequent decay. The current unmodified grid costs 6, 10.05 and 14.95 field units for the first three rings. Together they cost 31. At 0.36 field units per Bassline the gate opens just above 86.11, within the initial capacity of 90. The UI rounds up to 86.2. These are observations, never a second eligibility test.

- **First contact.** The ordinary crew has four hours of endurance. Three uncovered steps leave a margin before the lethal fourth. Count the unbroken stretch from Studio Echo along the actual road. A disconnected bright patch cannot qualify. The call costs 12 Bassline, so a ready Bubble can start shrinking. The existing six-second crew travel timer runs inside the normal ten-second hold. Reloading resumes the countdown. This timer is separate from the Hero’s travel clock.
- **Story and Depths.** The route must still be open. The Hero needs enough endurance to get back even if protection recedes. Entering and leaving move the Hero between the actual coordinates and charge the journey once. Loading a save restores position without adding a trip. Waiting inside the caves cannot expose the Hero to outdoor conditions.
- **Regional strategy.** Survey, settlement, trade and automated actions require actual access all the way to the site. A connected path can route around obstructions. Regional agreements still govern supply and diplomacy. Discoveries survive disconnection. Branches without a valid site wait. See [Touraine](campaign-region.md) for proposed place assignments, including the three approaches. Tours lies beyond the current disk.

## Checking a change

Track the same cell across the first crossing, the local map and the regional view. Compare six neighbour pitches and the scale bar. Reject a jump to a distant landmark, an invitation paid with only 12 Bassline, a disconnected third step and a regional order left over from a formerly protected site. Recheck the invitation after recovery, save en route, verify one arrival, then lower reserves and compare the hold with full contraction. Test both a new journey and a previous-version save at the mill. The earlier journey record must survive without invented steps or duplicate rewards.
