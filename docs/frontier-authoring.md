# Habitat, accounts and wilderness authoring

## Player outcome
Encounters, investigations, and interior rules follow the authored landscape. Following the same trail with the same seed retains the existing outcomes.

## Authoritative layer
The content package owns the graph, reward amounts, habitats and wilderness. Rust compiles them to immutable tables and resolves conditions, costs, equipment and resulting mutations. Browser surfaces use the same content for addresses and incident actions.

## Affected content IDs
All 17 pages from frontier.tracks to frontier.pantry, the three outpost routes and ten wilderness families. Existing slots and item IDs stay stable.

## Acceptance scenarios
Check the original tracks, keeper and bridge. Change a habitat's carrying capacity and compare fast-forward with stepped time. Compose an alternate site selector and room transformations. Repeat the atlas and load checks against existing data.

## Focused verification
Run `cargo test -p add-core --lib horizon`, then repeat with `depths` and `equipment`.

## Likely follow-up
Introduce additional habitat pairs with separate persistent state, regional ecology and new tile behaviours.

## Authoring one more decision

The source folder is `packages/add-content/src/content/`. Follow the last two entries in `frontier-accounts.json`. Both outcomes of the keeper's timetable are authored in that file. They are original comic side stories, using the habitat lore as context. They carry no assertion about the actual present-day zoo.

1. Append an entry with a unique ID and the next free slot. Save bits use these slots permanently, with room for 32 accounts in one book. Keep earlier IDs, order and slots stable.
2. Set `source` to an existing lore document. Supply English and French strings in that order for `title`, `action` and `account`. Name the cost or consequence in the action. Keep those numbers consistent with the numeric fields.
3. Put earlier account IDs in `requires`. Every prerequisite must be known. Giving two entries the same optional `group` makes them mutually exclusive.
4. Compose `when` as a list of alternatives. Each alternative requires all its terms. For example, `[["home","scout"],["local:approach"]]` allows a scout at the Studio or physical evidence at the approach. A site reference names an address in `frontier-world.json`. A clause can inspect a single address using `survey:name` for a surveyed tile or `local:name` for a local find.
5. Set `cost` to the required supplies. The offer reports availability and affordability separately. A stale page, wrong cell or unaffordable order leaves the book and its rewards unchanged.
6. Compose `grant` with `notes`, `supplies` and `memory` in amounts from 1 to 255. Omit unused amounts. The special `record` and `gift` flags create or surrender the unique physical record. A gift requires current possession. An empty grant can still unlock later accounts and a different archive price.

The supported facts are `home`, `cave`, `scout`, `returned`, `threshold`, `archive`, `alpha`, `tour`, `disc`, `needle`, `premiere`, `guardian` and `rehearsed`. They read present location, field reports, banked records, interior evidence, performance history and custody. These queries are pure. The ordinary crew requirements and restrictions on simultaneous activities apply before the book checks its pages.

### Test the timetable

Return the keeper's chart, obtain both initial accounts, and take a scout report or archive evidence back to Studio Echo. Open the field book and choose one of the following options.

| Choice | Immediate effects | Persistent effect |
|---|---|---|
| Keep the timetable | One memory and one field note | The cook's exchange closes. |
| Trade the timetable | Two supplies and one field note | The archival copy closes. |

Save and load after either choice. The report remains a readable account. Both choices are now unavailable. The test `new_authored_timetable_offers_alternate_grants_and_one_irreversible_choice` checks both forks, exclusive grants and repeat refusal. Adding the two entries required no special simulation action, scene component or save field.

## Habitat and combat

The `frontier-world.json` profile defines one pair of adjacent dry habitat cells. Its approach and keeper locations drive discovery, animal movement, the bridge, the equipment encounter, point-of-interest links and the keeper's descent. The other addresses supply investigation conditions. The compiler checks that the three outpost routes use real cells and their assigned surface keys. It checks each habitat's two starting animal counts against its maximum fed capacity.

One feeding decision changes the next period. Later periods converge on the sustainable carrying capacity. A long absence settles in bounded work. The test `alternate_habitats_settle_to_their_own_capacity_in_one_or_many_visits` varies the capacity from one through eight and compares 500 separate visits with one return. A pair still owns a single persistent colony in the field book. Adding independently saved colonies would require extending that state.

Incident order determines priority and saved identifiers. A response can feed, displace, observe, repair or leave wildlife alone. A repaired bridge needs no second payment. The existing bilingual incident labels and pack prices are taken from the same table as the choices. Keep incident order stable for existing saves.

The same authored combat profile in `wild-rules.json` controls surface encounter frequency, terrain eligibility, opponent ratings and timing, nest size, player attack and cooldown. A visited habitat overrides ordinary nest estimates with observations. Surface skirmishes and tracking contests already share armour contact. The dungeon health system still uses its own combat loop.

## Wilderness templates

`wild-rules.json` describes ten families. A family refers to a key from the expedition sites, a skill and threshold, risk, creature selection, the warden's three-beat pattern, a deeper-floor behaviour and tile transformations. The selector scores terrain, transport links and water, excludes existing story addresses, and elects a single winner among neighbours. Map, quote and dungeon entry share that choice.

Transform keys may name a Trap, Bat, Spring or Rat. Add the suffix `.deep` for lower floors. Keep one rule per source tile. A transformation performs only a single substitution. Critical fork, gate and hidden discovery tiles stay protected. An alternate profile in `an_alternate_room_template_remaps_only_the_selected_floor_and_tiles` checks both floors and an unaffected gate. When changing a template, review the paired text in `depths-wilderness.ts`. Adding a new family name or a new kind of tile still requires extending the typed vocabulary.

The immutable tables are compiled by `crates/add-core/build_frontier.rs`. Build the Rust target and regenerate the browser bundle together whenever you change these files. Existing profiles, travel costs and combat timing remain the reference behaviour. The focused run of horizon, depths and equipment passed 93 tests, with the separate long atlas walk excluded.
