# Kaylee’s map and the Hero’s bag

## Player outcome
Read a fan’s directions across a Studio Echo leaflet. Use a single quick slot from the cave onward. Acquire a second object through play to reveal the bag and inspect belongings without leaving the map.

## Authoritative layer and affected content IDs
Rust add-core owns chapter inventory, the opening investigation and field rewards. The browser reads the snapshot, presents the quick slot and groups possessions. The bilingual catalogue lives in add-content. Keep item.lindquist_map, add item.wire_tag from world_action.investigate_base and reflect real field finds. The [studio](../legacy/add/lore/locations/touraine/studio_echo.md), [Kaylee Jo](../legacy/add/lore/characters/sleepless_members/kaylee_lindquist_the_raver.md) and [Voltage Cathedral](../legacy/add/lore/worldbuilding/music/voltage_cathedral.md) are references only. The sales copy, marginalia and keeping the wire label are new. The booking stays unconfirmed.

## Acceptance scenarios
1. At the cave use the map and return to the same hex. No bag, extra sight, route, time charge or action. Show the real six steps. No Studio reveal before arrival.
2. Starting an investigation or reloading it partway grants nothing. Completing it awards one label and unlocks the bag.
3. Inspect and organise possessions, read the map from the bag, close it and reload. Keep the saved possessions. A new journey starts with only the folded leaflet.

## Focused verification
Run `cargo test -p add-core --lib campaign`, `npm run design:check`, the chapter browser replays and `npm run verify`. Check the paper on narrow and wide screens.

## Quick slot and inventory
The quick slot resolves a held ID. It starts with Old map and can be reassigned in the bag after the first crew arrives. That unlock point is a design choice for this build. Selection is a local interface preference. A new playthrough or an unavailable item falls back to the map. A non-map shortcut opens its entry for inspection. Sorting affects only this view and never spends materials.

The standard opening awards the tag when the five-second investigation commits, including after a mid-job save. In Quick start the first recovered object can be wire from a cart. The chapter discovery ledger owns wire, timber, the lamp and the key. Its counts remain live after a repair and its recorded pickups keep the bag available after resources are spent. Survey notes still belong to that ledger. Chapter keepsakes remain distinct from the dungeon pack and general combat consumables.

## Paper and lettering
Tap the paper once to enlarge the handwriting. Pan with native scrolling and tap again to fit. The home studio sketch still requires arrival. The six red marks follow the same road projection in both languages and the ring identifies the current stop. The membership of Voltage Cathedral, the recording and the offer on the coupon confer no gameplay benefits. The discount and the exact handwriting are fictional. [Caveat](https://github.com/googlefonts/caveat) 600, Latin subset, comes from Google Fonts v23. The game serves the font and [SIL Open Font License](../apps/add-rpg/public/fonts/Caveat-OFL.txt) locally.

## Acceptance evidence
Run `npm run smoke:bag:built` and `node scripts/campaign-bag-smoke.cjs --webkit` with the built app. The replay visits the grotto, checks the loaded typeface and four viewport sizes, enlarges the paper, saves four seconds into the investigation, and folds the map back into the open bag. The Studio replay reassigns the slot after recruitment and reloads. The field replay verifies the quick start, mill and key. Use `CAMPAIGN_SHOTS` for screenshots.

## Likely follow-up
Decide how to handle equipping, consuming or discarding items and whether a loadout should travel with a portable save. Test the zoom gesture on a physical phone.
