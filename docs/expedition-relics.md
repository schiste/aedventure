# Lost property and the six-step order

A completed survey in the outer atlas now leads to a second investigation and a second exploration. A site with an authored question requires the answer first. Open **Lost property** in its place sheet. Trace the object for one note and recover it for two. Once completed, both levels survive Tuning. A repeat visit to the same site never pays twice. Gathering remains a separate renewable action.

Three distinct sites of one type complete an object. The first page opens a book in the bag. The last requires a working piece of equipment or one rank of the indicated skill. Put the book or any completed object in the quick slot after the first crew arrives. The slot is a local reading preference. It does not change ability effects.

| Ground | Object | Final recovery | Local effect |
| --- | --- | --- | --- |
| Farmland crossed by rivers | Paper ferry | Head or Theory | A free rest at a surveyed pump |
| Other farmland | Jean-Claude alarm clock | Ring or Tempo | One extra pack and supply per harvest |
| Woodland | Compass | Shoulders or Sustain | 25% faster active searches and harvest |
| Town | Red turntable | Head or Tempo | One extra note on first exploration |
| Uplands | Quarry hammer | Arms or Sustain | One scrap on first exploration |
| Marsh | Stray boots | Legs or Sustain | An additional ring of sight while present |
| Coast | Bell buoy | Belt or Theory | Stores replenish 90 seconds sooner per use |
| Vines | Wedding cups | Necklace or Theory | Rest heals two wound units |

## Provenance

These eight recovered objects, the municipal lost property desk, the illustrations and all of the Hero’s field notes are proposed fiction. A site in the atlas identifies where the Hero found a copy. It makes no claim that David, Kaylee or Henri went there. The geographical data determine the ground classification. A river line through a field is sufficient for the ferry. A river passing through a town leaves its town identity intact.

- [The Hero’s origin](../lore/characters/the_hero_origin.md) gives the third-week DJ incident, Article 7, Kaylee and Théo’s marriage, the collapse and the deaths of the cousins. The two boots are someone else’s. The game opens on a subsequent journey. It keeps the original eight-hour prior account distinct from the present six-hex crossing.
- [Henri and Georges](../lore/characters/the_unplugged/henri_marchand.md) supply the 1994 memory beneath the woods and the quarry lesson. The compass and primer are interpretations.
- [David Chen](../lore/characters/sleepless_members/david_chen_tiredintoulouse.md) gives Jean-Claude, 04:30 and the Tarn settlement. The portable rooster is the work of imagined admirers.
- [The Unplugged](../lore/the-truth.md) and their [last evacuation](../lore/factions/sleepless_in_decibels/telegram_archives/channels/the_unplugged/2034/10_october.md) frame the river story. The coastal bell juxtaposes long-range loss with vibration felt locally. Neither grants protection from the Filter.

## A road under orders

The [travel encounter brief](../legacy/add/documentation/travel-encounters-v0.md) describes interrupted journeys, seeded outcomes and deferred choices. A flywheel plus a postal atlas and a pin allow an order outside the original survey. Each order spans up to six legal steps and leaves one exposed hour in reserve. The Studio and the first six steps remain unchanged.

On the road, the postwoman, lunchbox and signpost have distinct outcomes. At halfway only thirty game minutes have elapsed. Arrival has its own check. Responding to the same question twice cannot award another item. While the journey is pending, changing gear, taking another route or beginning a dungeon is blocked. Stop on the next hex or set a shorter objective by placing a closer pin. Only a separate confirmation under Patrol lets the Hero finish steps while the game is closed. No offline choice is made for the player.

## Verification

Run `node scripts/campaign-remnants.cjs` after rebuilding the WASM client. The campaign walks 115 crossings through 24 separate finds, checks missing prerequisites, pauses work while offline, reloads every second excavation and verifies the eight objects. `CHAPTER_LOST=true CHAPTER_QUEUE=true node scripts/campaign-expedition-smoke.cjs` also exercises the book, the flywheel and stop control in a browser. Add `--webkit` to repeat on WebKit. Rust coverage lives beside the [outer map](../crates/add-core/src/simulation/campaign/horizon/tests.rs).
