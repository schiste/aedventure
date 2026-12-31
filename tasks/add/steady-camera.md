# Stable Chapter I map

## Player outcome
Keep the same landscape under the pointer while walking and reading.

## Authoritative layer
The Chapter I map and expedition panels own the camera. Rust still owns destinations, route legality, costs and saves.

## Affected content IDs
No content changes. Exercise the six Bresme stops and the transition from Fondettes to Bel-Air (24388).

## Acceptance scenarios
Story length cannot move the opening route. Ordinary expedition steps retain zoom and follow the walker only at the edge. Height changes leave the 500 m address list usable. An explicit Hero command can recenter.

## Focused verification
Run `npm run smoke:crossing:built` and `node scripts/campaign-expedition-smoke.cjs`. Compare screen transforms, quoted travel time and restored location.

## Likely follow-up
Check browser toolbar changes on a physical phone.
