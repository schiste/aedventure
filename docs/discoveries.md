# Following the bells of Pernay

## ADD brief

**Outcome.** Walk directly with a tap, click or arrow and find places that change what the next visit offers. Connect a broken cart, a silent mill, church bells, a traveller and an underground storehouse at Studio Echo. Discover other leads across Touraine inside the same map.

**Authority.** The [capability map](add-capability-map.md) and [playable world](hex-world.md) govern travel. The existing worker validates the destination, field, inventory and current room. Save mutations belong to add-core. Authored scenes and the offline site list live in add-content. Both zoom surfaces read the same projection.

**IDs.** Campaign, tile.base_core, tile.survivor_cave, field, foot, discovery, town supplies, memory and the nine place families. The 127 axial IDs and 46 local indices keep their meanings.

**Acceptance.** On build 84621af, selecting (0, 2) or pressing ↑ inspected the road and required a separate order to spend one hour. Recheck that exact step from a fresh direct arrival. Test a dry step of 500 m and ten minutes, a blocked cliff, a water edge, inspection without travel, a retreat and a saved underground choice. Deny a remote pickup and a disconnected repair. Recover the connection, complete the repair and measure its idle return. Keep the 18 km, six hour Bresme route and the old chapter.

**Verification.** Run `cargo test -p add-core --lib campaign`, browser journeys on keyboard and touch, `npm run docs:check` and `npm run verify`. Follow up with physical phone input and the first player’s unaided route to the mill.

## Finding places inside a hex

Seeing the land does not identify its contents. Zoom, Bubble sight, hovering, route previews and the magnifier can show a dry path, a patch of woodland or a river. A site gets a name, pin, accessible label and shortcut only after exploration or a specific lead. The same rule covers survey names that might otherwise give away a site. Broad geographic labels and the known opening itinerary remain navigational references. Admin reveal is temporary and writes no memories.

A confirmed local walk records the sections actually crossed, including the start. A world step can discover a world-only stop. It never searches the 46 sections of a detailed hex. A lead marks one address without moving the Hero. To act, still go there and meet the equipment, knowledge and Bubble conditions. Knowing a vault exists gives neither its call nor its cache.

The following links are initial content choices, editable in [discovery-leads.json](../packages/add-content/src/content/discovery-leads.json). Each action points to the first matching place in that parent, if one exists. A different mill elsewhere stays hidden.

| Evidence | What it identifies |
| --- | --- |
| Wire salvaged from the cart | Mill |
| Lamp from the repaired mill | Chapel |
| Learning the bell call | Wood |
| Cutting timber | Traveller |
| Sharing with or trading with the traveller | Manor |
| Reading the register | Vault |
| Three charted sections give Tracking | A vault here and on later arrivals in detailed hexes |
| Crew arriving at Studio | Cottage at Studio |
| Scout returning with cargo | Spring at the surveyed destination |

The campaign journal keeps the first source at each address across reloads and Tuning. A later visit or a spent object leaves that source intact. A recalled scout, a preview, a refused command and a lost cargo grant no report. The initial cart needs no tool or prior marker. Look for the ruts heading west.

The [outer districts](expedition.md) keep their own visited addresses. An accepted walk records each searchable section crossed. Searching on site pays separately, once. For the 37 surveyed districts the first pass uses survey order. Investigating identifies the first address, Theory the second, a solved waymark with its object the third and a road encounter the last. The Bel-Air postmark specifically points to the château in section 32. These hints reflect current evidence. They can change as a lead becomes a visit or a search. Offshore features become readable on investigation and remain impassable. Replace general ordering with individual leads as regional stories are written.

## From Studio Echo

Finish the opening crossing or choose direct arrival. Tap an adjacent passable hex or press an arrow to walk. Left and right follow the horizontal neighbours. Up and down follow diagonals and Shift selects the other diagonal. Alt or a long press previews the cost. The I key toggles inspection while the map is open. Rescue and travel over the known limit require a separate decision. A committed scout, the opening crossing and an underground expedition each keep control of the Hero during their own turns.

Zoom in over Studio Echo until the ruler says 500 m. Walk west from the centre to the overturned cart. Salvage its wire and follow the lead to Moulin de Garget. Locate shows a route without spending time. Tap the destination or take the quoted walk. Foot travel still costs ten minutes per local edge, with the old water checks and the old limits. At regional scale one step still costs an hour. A green trail connects covered steps. Ochre brushwork with boot marks warns of exposure.

Repair the mill with one wire to take a lamp. Each covered working mill contributes one supply per 90 seconds of settlement time, including credited offline time. Losing coverage pauses production. Listen at Église Saint-Denis to learn the call. Near Garande, share timber for trust and supplies or accept wire. Either choice yields a key. Take it to Château de la Ronde to read the evacuation register, or chart three unmarked sections to learn Tracking. A spring relieves viral load. Bringing wood to a cottage changes settlement stocks.

The buried vault is a short branching expedition. Learn the bell tones to enter, and carry the lamp if outside cover. The entrance branches change sides with the location and cycle. Under the beam, spend timber or use Tracking to secure extra supplies. The other route tests the call. The final choice banks a memory or transmits the recording for supplies and trust under cover. Retreat discards the cache. There is one payoff per location. [Tuning](crystal-tuning.md) preserves these sites, discoveries, field objects, tracking and bell knowledge. It cannot refill a claimed cache. The separate Bresme dungeon and corridor retain their existing rules.

## Content and limits

The offline compiler reads the same [geographic atlas](living-touraine.md) as the map. The 25 detailed parents have 169 marked sites in dry, connected 500 m sections. The 102 other parents each have a world-scale assignment. Impassable terrain remains impassable even if a place is assigned there. There are 143 named OpenStreetMap anchors, 58 of them on local maps. Markers use their section centres. These are game scenes anchored in the landscape. The people, supplies, interiors, sounds and post-collapse uses are fiction. The same nine place types and one branching vault layout recur. Studio Echo has the authored opening sequence.

OpenStreetMap data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0. See the atlas download in the local view for data and attribution. No map query or text generation runs on a visit.

Run `node scripts/compile-discoveries.cjs --check` to check the address table. The client and Rust both read this table. The worker rechecks the Hero’s position, eligible action, equipment and current coverage before changing the journal. Missing journals in older saves start empty. The room and unclaimed cache persist across reloads. Run `npm run smoke:input:built` and `npm run smoke:discovery:built` against the built game to test physical controls and the first chain. Set `CAMPAIGN_BUILD` to the build directory and append `-- --webkit` to choose WebKit.
