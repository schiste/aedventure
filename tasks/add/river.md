# The Fifth Bucket · Le Cinquième Seau

## Player outcome

Meet the clerk from the Hero’s [spring entry](../../packages/add-content/src/content/field-diary.ts). Learn the household’s reed filter, follow a disputed vote through two underground routes and decide who may sell the catch. Come back after a shift to see who worked and whether the spring still has a voice.

## Authoritative layer

[The pack](../../packages/add-content/src/content/world/river.pack.json) supplies both languages, people, links, habitats, prices, gates and consequences. The campaign in `crates/add-core` owns travel, residents, time, vault draws, ballots, payments and saves. The ADD map projects those choices through the same worker. The [site account](../../lore/locations/touraine/fifth_bucket.md) distinguishes the modern spring from the proposed settlement.

## Affected content IDs

- Pack `river.commons`, settlement `river.town`, inhabitants `river.odile`, `river.lou`, `river.sacha` and `river.pip`. The household lesson is `method.reed_filter`.
- Habitats `river.reeds` and `river.eels`, evidence `river.bucket`, vaults `river.sluice` and `river.court` including their room actions.
- Local actions under `river.` are `meet`, `filter`, `trade`, `relief`, `trace`, `reserve`, `market`, `mandate`, `recall`, `petition`, `strike`, `basket`, `cart`, `duet`, `tutor` and `release`. Existing reference points remain Studio Echo (0, 3) and La Pisseuse (0, 4).

## Acceptance scenarios

1. At the Studio, inspect the spring. No local purchase or lesson applies from there. After recruiting, walk one edge southeast and meet Odile. With the first ring stable, the outward and return legs each cost one game hour and 3 km under cover.
2. With no available household, deny the lesson without consuming any reeds. With a learner, teach the practice, reload and see a use for it underground. Try an old offer after buying supplies. Neither account should move a second time.
3. Enter the sluice, withdraw and return. The court requires a completed sluice. Recover both pieces of evidence, compare the two rulings on a single save and verify that each locks out its rival and changes bulk trade.
4. Leave the mandate unsigned and let shifts pass. No ballot can force a stoppage. Delegate explicitly and compare the petition, the strike and the cost of reopening. Verify that revocation prevents further votes.
5. Interrupt a vault fork with a save. Recover the same fork. Complete one run without stored materials, then check whether the filter or a local innovation reduces the danger on a second run.

## Focused verification

Run `cargo test -p add-core --test world_packs` and the campaign’s settlement and vault tests. On the built ADD map, compare English and French offers before and after each ruling and reload away from the Studio.

## Acceptance evidence

The baseline [axial map](../../crates/add-core/src/game_data.rs) makes (0, 4) walkable plains, outside the mountain bounds. The [route search](../../crates/add-core/src/simulation/campaign/field.rs) connects it directly to (0, 3). The [walking forecast](../../crates/add-core/src/simulation/campaign/roam.rs) checks protection on departure and reserves the return. The [3 km survey](../../apps/add-rpg/src/browser/campaign/terrain/touraine.geo.gz) assigns OpenStreetMap spring node 8402919583 to this hex. These are source checks. Live cover depends on current reserves.

The five `world_packs` integration tests passed with the pack installed. A separate static check examined all pairs of distinct tiles at every depth, allowing only moves without a resource cost or prerequisite. Picking the cheapest safe move against a living foe includes each counterattack before the finishing hit. With that policy the 216 possible sluice sequences leave at least 1 vigor out of 7. The 1,296 possible court sequences leave at least 2 out of 6. These bounds cover repeated rooms as well as a fresh draw at each fork. They say nothing about how often a particular seed appears.

**Player prediction.** “I can move the bell for 1 Stone. Then a council hamper costs 2 Bassline for 4 supplies and leaves at least 8 portions here. Once the bell moves, I can’t switch to the cart.” / « Je peux déplacer la cloche pour 1 pierre. Le conseil vendra alors 4 provisions pour 2 Basses et gardera au moins 8 parts ici. Une fois la cloche déplacée, je ne pourrai plus choisir la charrette. »

## Likely follow-up

Compare how often players return after a strike against how often they withdraw the mandate in time. Observe whether first-time visitors can explain the two votes before passing judgment.

## Scope guard

This is a data-only consumer of the shared campaign. Preserve the opening route, all map indices, existing spring discovery, regional sovereignty, exposure and offline policy. The underground sites and their inhabitants are story proposals.
