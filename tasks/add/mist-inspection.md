# Inspecting the edge of sight

## Player outcome
Choose a destination one hex into the mist, see the price and risk, and discover its name on arrival. Closing the survey or opening another panel should not identify a settlement.

## Authoritative layer
Rust owns positions, discoveries, access and the diary in `campaign/roam.rs` and `campaign/vision.rs`. The ADD map projects confirmed sight, including memory and earned clues. Its survey, place labels and accessible names share that projection. A worker acknowledgement releases movement controls even if a quote expired. Only a matching position can select the destination on arrival.

## Affected content IDs
Existing `foot.move`, `foot.local`, regional site 9 at Saint-Roch (2, 3), and `HEX_CLUES`. See [the capability map](../../docs/add-capability-map.md), [walking](../../docs/journey-timing.md) and [legacy TE-0009](../../legacy/add/mechanics/specifications.md) on entering unrevealed ground.

## Acceptance scenarios
1. Walk east from Studio Echo. Preview Saint-Roch while it is adjacent and misty. The survey offers a walk. Neither the map nor the accessible label gives the name. Escape does not open regional politics.
2. Reopen the preview without spending time or writing a diary page. Confirm the walk. The worker charges one hour and the place name becomes readable.
3. If a local or world order is refused, retain the previous selection and release input. Known, charted and previously visited cells retain their names.

## Focused verification
Run `node --check scripts/campaign-input-smoke.cjs` and `npm run smoke:input:built` against the ADD browser build. The latter covers English phone touch input and French desktop clicks.

## Acceptance evidence
The input smoke compares the saved state before and after the preview, checks both accessible names and verifies the committed position and clock. See the PR verification record for run results. The stale-order path still needs a controlled worker refusal in a browser test.

## Likely follow-up
Exercise a stale order during a remote session, including disconnection before the snapshot arrives.

## Scope guard
No new gameplay state, save keys, content or dependencies. The change is limited to the existing ADD map and sheet.
