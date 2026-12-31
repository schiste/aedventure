# The Studio remembers

## Player outcome
Bring evidence home, hear conflicting testimony at the Studio and see what later witnesses and successors do with a decision. A quiet route stays open. No new decision resolves unattended.

## Authoritative layer
Chapter I in add-core owns eligibility, charges, receipts, narrative acts, exposure, field consequences and regional terms. The existing worker supplies the offer to the map. Add-content owns bilingual scenes. The six one-hour, 3 km steps from Bresme (6,0) to Studio Echo (0,3) remain unchanged. See [routing](add-capability-map.md), [geography](hex-world.md) and [the expedition audit](expedition-audit.md).

## Affected content IDs
Hearing IDs in packages/add-content/src/content/hearings.json are append-only. They use the existing Fair register, recorder, inquiry, ticket, wildlife observations, Aiguille, crew, town, equipment, regional and travel IDs. The new stories are proposed adaptations of the [post-prologue hooks](../lore/worldbuilding/hero-story-hooks-after-prologue.md), [Le Carrefour](../lore/factions/paris_underground/factions/le_carrefour.md), [Vinyl Guardian](../lore/factions/the_unplugged/vinyl_guardian.md) and the [original crew design](../legacy/add/documentation/crew-system.md). Testimony and speculation cannot change the underlying chronology.

## Acceptance scenarios
Without evidence, even direct orders fail. At the Studio after council a paid choice spends only the quoted amount and records one act. Replaying a stale choice or loading the save cannot pay twice. In a later Tuning cycle the council can question the previous decision. The witness may still be the same person. A sealed archive stays sealed. A failed route, missing worker or empty reserve cannot buy a benefit. The map, quiet exit and Watch remain available.

## What carries forward
In Town → Yard, open Studio hearings. Each hearing accepts one signature. Funding a delegation buys up to two trust and reduces its direct follow-up cost by one pack. Hearing the other account costs nothing and adds up to one note. A shared mandate also lowers allied exchange and envoy costs. Signatures, earlier testimony and the mandate survive Tuning. A later council can revisit the Bresme rota and review a Fair decision. A household only changes generation on a separate succession. A local Guardian ballot chooses a deputy. It leaves the historical succession open.

On the road, crew experience and traits affect dispatch and return. Exposure can force rest. A recalled party can receive relief once. A qualified returning worker can fill in a visited survey. Field encounters, wildlife pressure and extraction affect what comes back. Equipment records where it was found. Branch households use their existing political and cultural affinities. See [regional terms](campaign-region.md) for the reading room.

These mechanics use specific saved facts and existing calculations. A general modifier language and a universal persistence system remain conditional on a demonstrated need. No hearing declares a disputed account true.

## Focused verification
Run cargo test -p add-core --lib hearings and the focused Chapter tests for changed simulation modules. Type-check the ADD browser. Run `node scripts/campaign-fair.cjs` against generated bindings and `node scripts/campaign-fair-smoke.cjs` against the browser bundle. Check both languages on the existing map and compare live and restored receipts.

## Likely follow-up
Observe how often players discover the first hearing and what the next generation remembers. Keep optional testimonies distinct from approved history.
