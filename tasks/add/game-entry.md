# Aedventure · Enter the full game

## Player outcome
Open the full game from the main address. An existing player resumes their Grotto campaign and can recover named saves. Story chapters are presentation only. Classic remains accessible as an explicit compatibility route.

## Authoritative layer
The browser entry owns routing, the storage adapter owns key migration and the Rust save reader remains authoritative for game state. Both clients use the same ADD worker.

## Affected content IDs
No authored IDs change. The Grotto, Studio Echo, the prologue and the persistent Hero are entered through the default game. Earlier local autosaves and history belong to the same campaign. Classic saves and private invitations are independent.

## Acceptance scenarios
1. Open `/app/` directly, begin a game, reload and continue on the same road. No Phaser or Classic title download.
2. Open `/app/?classic=1`, use the Classic menu and return to the game. Check independent startup limits.
3. Load an older local autosave and recover a named copy. A newer slot always wins. The migration keeps originals and preserves a pending receipt.
4. An invitation from the private host opens the shared world without touching local progress.

## Focused verification
Run `npm run design:check` and `npm run docs:check`. With a fresh build run the game entry, menu, interrupted download and shared-world checks and `npm run qa:add-rpg:size:built`.

## Acceptance evidence
The storage test checks identity, preferences and refusal to overwrite. The browser test exercises migration through the actual worker. See the integration report for measured results.

## Likely follow-up
Measure startup and restoration time on real phones with nearly full storage.

## Scope guard
Retain Rust authority, ADD UI components and original budgets. Legacy play remains isolated by explicit choice.
