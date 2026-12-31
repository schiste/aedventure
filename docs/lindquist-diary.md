# Lindquist's diary and mouse travel

## Player outcome
Know the walker through the diary. Read a new first-person observation on each 3 km hex and revisit earlier pages without leaving the map. Choose and confirm a destination with a mouse on the map. Keep the hero, story and controls visible together.

## Authoritative layer
The [capability map](add-capability-map.md) assigns actual visits and route permissions to add-core. Only committed movement can supply journal entries. Bilingual text for each coordinate belongs to add-content. The Chapter I browser presents pages and projects the worker's existing route and prices. No runtime text generation.

## Affected content IDs
Chapter I, crossing 0, 1, 8, 3, 9, 10, 6, item.lindquist_map, field, foot.move, foot.local, Touraine world cells. See the [Hero's origin](../lore/characters/the_hero_origin.md) and [grotto](grotto.md). New observations and dialogue are proposed color. They do not overwrite facts, unlock places or grant objects.

## Acceptance scenarios
1. Reject a side path. Select the next stop with the mouse. Neither action can advance the diary or the clock. Confirm on the map. Read the next page, reopen it and resume.
2. Walk six separate steps without keys. In French at 1866 by 900 keep the location, story and action at bottom center, with the map tools clear of the header.
3. At Studio distinguish revealed neighbors from visits. A physical visit earns one new page. Reload or return without duplicating it. Test a local walk and a risky quote separately.
4. On arrival at a world stop with no submap, read the diary first. **Look closer** opens the site description and choices without spending a turn. A deliberately selected local site, an active vault and the route home remain immediately available.

## Focused verification and follow-up
Run the mouse, crossing, input and prologue browser checks, the chapter tests and npm run verify. Observe how a player finds the first confirmation without explanation. Verify the same trip on a physical phone when one is available.

## Acceptance evidence
Run `npm run smoke:mouse:built` for the six mouse confirmations and round trip. In the 1866 × 900 French case the diary contained only Bresme and the ford after one hour, all seven stops at Studio and one additional page after walking north and returning. The first-visit order survived reload. The content package checks both translations for all 127 coordinates. Twelve blocked cells have authored lines reserved for future access. The 500 m sections share the parent entry. The current mobile tests use browser emulation.
