# Game engine boundaries

## Where does this change belong?

| Concern | Owner | Verification |
| --- | --- | --- |
| Rules, save data and simulation | `crates/add-core` | Focused Rust tests and scenarios |
| Authored data, assets and translations | `packages/add-content` and `apps/add-rpg/public` | `npm run content:check` and browser smoke |
| Commands, snapshots and selectors | `packages/add-protocol`, `packages/add-runtime-client` and `packages/add-presentation` | TypeScript and adapter checks |
| Browser input, worker and presentation | `apps/add-rpg` and `packages/add-ui` | `npm run design:check` and `npm run smoke:add-rpg:built` |
| Geometry, world, animation, visibility and rendering | `packages/game-*` | Package tests and the consuming game scene |

The browser worker runs the Rust simulation locally through WebAssembly.
Keep simulation mutations in Rust. Renderer projections must preserve the same
coordinates, costs and legal actions as the simulation. Add a shared package
only when the game consumes it. Run `node scripts/check-workspace-graph.cjs`
to verify workspace reachability and aliases.

See the [capability map](add-capability-map.md) and [world contract](hex-world.md).
