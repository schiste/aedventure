# A tour without a headliner

## Player outcome

Walk with a recorder or leave it at home. Compare an overheard line with the old archive, look for a venue on the map, then decide what the Studio gets to hear.

## Authority and IDs

After the first crew arrives, open the Hero sheet in the bag at Studio Echo. Turning on the [recorder](../crates/add-core/src/simulation/campaign/recorder.rs) adds `item.field_recorder` to the inventory. It can occupy the same quick slot that began with the flyer. Turning listening off at the Studio keeps the recordings. A map pin still requires a deliberate order. No recording teleports the player or changes which hexes they can see.

The [12 clips](../packages/add-content/src/content/recorder.json) have stable keys. Six belong to protected ground and six to exposed ground. An eligible landing on foot can interrupt with a short, terrain-weighted excerpt. The pending location and episode persist across a reload. One take adds a field note. When protection allows, the Hero can spend another 20 game minutes at the same place for extra material. The longer take must leave an hour in reserve. The immediate take remains available. An empty pool cannot award duplicates.

The [English and French text](../packages/add-content/src/content/field-recorder.ts) condenses evidence in the fictional [Sleepless in Decibels archive](../lore/factions/sleepless_in_decibels/telegram_archives/channels/). Try `npm run content:explain -- recorder.grit` for the precise source and the limits of the inference. The three comparisons in [Protocol Alpha](../apps/add-rpg/src/browser/campaign/alpha.tsx) open after three different accounts, including one from each side of the Bubble. A wrong comparison offers a correction. The last correct comparison awards three notes. Distinguish the dated [evacuation](../lore/data/events.json) from [reported outcomes](../lore/data/claims.json). A remark about Henri or a mine does not establish a universal survival threshold.

## Acceptance

1. Switch on listening, leave by a local foot route and reload while the decision is open. Repeating the previous walk, handing in another location's ticket or trying to keep the same take twice must fail. Recover at the Studio if a longer recording would cost the last hour.
2. Locate a marked music venue, walk to it and survey it before recording a part. The [real register](../packages/add-content/src/content/venue-register.json) contains 83 locations from the [geography survey](expedition-geography.md). Each [vignette](../packages/add-content/src/content/room-stories.ts) is original fiction. There is no claim of an actual booking or performance there.
3. [Soundcheck](../crates/add-core/src/simulation/campaign/recorder/tour.rs) offers a rhythm part for two packs, a vocal for two field notes, or keys for two pieces of metal. One take per venue. Some copies also recover exposed accounts if Bubble expansion has closed off their usual discovery. The first complete trio earns a memory once.
4. Return to the Studio. A shared premiere adds four village supplies. A private mix gives three field notes. Either choice permits turning playback on and off later. The parts drive layers of the existing [procedural score](../apps/add-rpg/src/browser/campaign/sound.ts). Sound settings, the quiet option and a hearing scar still apply. The performers and their choices are authored locally. No archive audio or remote generation is required.

## Verification and follow-up

After rebuilding the WASM client, run `cargo test -p add-core --lib campaign::recorder` and `node scripts/campaign-soundcheck.cjs`. Set `CHAPTER_ALL_ROOMS=1` for the long walk. The integrated pass reached all 83 by 3,795 real 3 km steps. The nearest trio test returns to the Studio and checks both premieres from one save. The interactive [soundcheck](../scripts/campaign-soundcheck-smoke.cjs) and [expedition](../scripts/campaign-expedition-smoke.cjs) scripts accept `--webkit`. Set `CHAPTER_QUEUE=1 CHAPTER_TAPE=1` for the latter. The next listening test needs actual phone speakers, a silent device and an interrupted audio session.
