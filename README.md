# Aedventure

Aedventure is the canonical repository for the live ADD idle/RPG game.
A persistent Hero rebuilds a settlement in post-apocalyptic Touraine, where
sound keeps people alive. The game is primarily idle, with active play,
optional danger and repeatable journeys. After the first council,
settlement branches compete and trade across a continuous regional campaign.

For the simulation rules and remaining work, see [campaign foundations](docs/campaign-foundations.md) and the [primitive register](docs/primitive-register.csv).

To create content, see the [shared authoring guide](docs/world-authoring.md).

Start with [the living world playtest](docs/world-implementation.md) for a walkthrough, private host setup and what still needs work.

Read [the living world design](docs/living-world.md) for what players can
do today and what leads toward continuous 4X, real-time strategy and
multiplayer guilds. [Crystal Tuning](docs/crystal-tuning.md) explains the
choice between investing in the current camp and interrupting protection.
[Simulation scale](docs/simulation-scale.md) distinguishes the working
household model from experiments with much larger populations.

## Start the game

Open `/app/` on the ADD server. **The First Resonance** is the opening story.
The same Hero, world, settings and saves continue across story arcs.
Use `/app/?classic=1` for the older interface and its separate saves.

Leave the Grotto at Bresme. Consult the fan's map and walk the six road
segments to Studio Echo on the same map used throughout the campaign.
Follow the wire and clear the moss. The Crystal then sustains the Bubble.
Beat the drum for up to four extra Bassline every twelve seconds. Restore
Studio Echo, recruit a crew and invest in automation. The safe route to the
archive can finish the story. The lower tunnels put the Hero and cargo at
risk. After council, investigate how neighbours learn, delegate a relay
or negotiate its independence. Before a voluntary Tuning, reserve safe
places for your people. The camp's knowledge and politics survive.

Open the place heading for local actions, the caves for dungeon runs,
and the reel icon for recordings. To move your game between
browsers, open **Reels → Move a save**. The download includes the current
campaign slot. It works with the offline build.

See [Studio unlocks and shared design](docs/studio-interface.md), [The First Resonance](docs/first-resonance.md) and the [campaign guide](docs/campaign-overview.md).
Run `npm run smoke:campaign:built` after the browser build for all four paths.
Both views use the same Rust simulation, Web Worker, WASM and content packages.

The former standalone `ADD` repository is legacy/reference material. Its
imported history remains under `legacy/add/`; new ADD work belongs in this
repository.

## Current Product Reality

| Area | Current role | Source of truth |
| --- | --- | --- |
| `apps/add-rpg/` | Live ADD browser game: Solid UI, Phaser world, runtime client, saves, telemetry, and development tools | Player-facing application and app-level presentation behavior |
| `crates/add-core/` | Live ADD gameplay runtime | Rust simulation, commands, progression, offline catch-up, saves, migrations, and deterministic rules |
| `crates/add-web-bindings/` | Live browser boundary | WASM bindings consumed by the ADD worker |
| `packages/add-runtime-client/` | Live ADD content and translation layer | Authored content, validation, selectors, command mapping, and world/presentation adapters |
| `packages/game-*` | Shared engine primitives | Neutral topology, world, animation, and renderer contracts used when an app consumes them |
| `legacy/add/` | Historical ADD reference | Imported source and design material only; never the live app |

The current game is deliberately incomplete: combat, richer exploration,
full dungeon gameplay, deeper save-slot metadata, and broader strategy/RPG
systems remain future work. “Incomplete” means the existing game needs more
features; it does not mean the app or its engine foundations are merely
scaffolding.

## Start With The Existing Game

For gameplay work, begin with the live ADD path:

1. Put authoritative rules and state transitions in `crates/add-core/`.
2. Author content in `packages/add-content/src/content/` and run the content
   validation/code-generation path documented in
   [ADD Content Authoring and Codegen](docs/add-content-authoring.md).
3. Put player-facing presentation and command dispatch in `apps/add-rpg/`.
4. Add or generalize `packages/game-*` only when the current ADD app or another
   active consumer has a concrete need.
5. Treat `legacy/add/` as reference material, not an implementation target.

The protected first gameplay loop is
`travel -> reach Studio -> unlock Base -> assign crew -> earn resources ->
construct -> leave offline -> return`. Its headless contract is
[`scenarios/add/idle-base-first-cycle.json`](scenarios/add/idle-base-first-cycle.json):
the Rust runner checks ten ordered snapshot checkpoints and a save round-trip.
The built browser smoke reads the same scenario for the Studio endpoint and
offline command, and captures `add.canonical-idle-loop` evidence. Gameplay
changes are not complete until the Rust scenario and the relevant browser
smoke both pass.

## Where Does This Change Belong?

Use the [ADD Repository Capability Map](docs/add-capability-map.md) when a task
crosses a boundary. The short routing rule is:

| If the change affects... | Put it in... | First check |
| --- | --- | --- |
| Gameplay rules, state, progression, combat, or saves | `crates/add-core/` | `cargo test -p add-core` |
| Authored IDs, story, objectives, recipes, creatures, items, perks, or balance | `packages/add-content/src/content/` | `npm run content:check` |
| Snapshot projections, available actions, or command mapping | `packages/add-presentation/src/adapters/` | `npm run agent:verify:add-ui` |
| Agent-readable runtime state, action availability, blockers, or stable report IDs | `packages/add-runtime-client/src/runtime/` plus `crates/add-scenario/src/inspection.rs` | `npm --workspace @aedventure/add-runtime-client test` and `cargo test -p add-scenario` |
| Player-facing ADD UI, input, map presentation, or browser lifecycle | `apps/add-rpg/` | `npm run agent:verify:add-ui` |
| Neutral topology/renderer behavior with a real consumer | `packages/game-*` | `npm run agent:verify:types` plus the relevant smoke |

The standard brief is [ADD Task Brief](docs/templates/add-task-brief.md). It
records the player outcome, authority, affected content IDs, acceptance
scenarios, focused verification, and likely follow-up before implementation.

Useful focused checks:

```sh
npm run agent:verify
npm run agent:report -- --format json
npm run agent:scenario -- scenarios/add/idle-base-first-cycle.json
npm run agent:state -- --save scenarios/add/fixtures/saves/base-onboarding.json
npm run scenario:add -- scenarios/add/idle-base-first-cycle.json
npm run scenario:add -- scenarios/offline-return.json
npm run verify
npm run check
npm run content:check
npm run content:graph -- --reverse resource.stone
npm run content:explain -- objective.restore_studio
npm run content:fixtures:check
npm --workspace @aedventure/add-runtime-client test
npm run agent:verify:add-ui
AGENT_VERIFY_SMOKE=1 npm run agent:verify:add-ui
npm run qa:add-rpg:phase5
npm run qa:add-rpg:visual -- --artifact-dir tmp
npm run qa:add-rpg:trace:fixture
npm run qa:add-rpg:size:built
npm run qa:add-rpg:performance
npm run generated:check
npm --workspace @aedventure/add-rpg run dev:browser
```

The focused loop writes machine-readable evidence under
`artifacts/agent-verification/<run-id>/` and does not launch the browser or
renderer gate by default. Use `AGENT_VERIFY_SMOKE=1 npm run
agent:verify:add-ui` when the player-facing ADD surface needs explicit browser
verification. The gameplay ladder is `npm run verify`; the full gate is
`npm run check`, which runs gameplay verification first. See
[AGENTS.md](AGENTS.md).

## Canonical Documentation

- [ADD Canonical Architecture and Code Audit](docs/add-canonical-architecture.md)
- [ADD Repository Capability Map](docs/add-capability-map.md)
- [ADD Task Brief Template](docs/templates/add-task-brief.md)
- [ADD Migration and Runtime Boundary](docs/add-migration-plan.md)
- [ADD Systems Parity Audit](docs/add-systems-parity-audit.md)
- [ADD Game Development Tooling Plan](docs/add-game-development-tooling-plan.md)
- [ADD Deterministic Scenario and Replay Harness](docs/add-scenario-harness.md)
- [ADD Agent-Readable Runtime Inspection](docs/add-runtime-inspection.md)
- [ADD One-Command Agent Verification Loop](docs/add-agent-verification-loop.md)
- [ADD Player-Facing Visual and Interaction QA](docs/add-player-facing-qa.md)
- [ADD Browser Runtime Seams](docs/add-browser-runtime-seams.md)
- [ADD Generated Files and Write-Capable Checks](docs/add-generated-files.md)
- [ADD Content Authoring and Codegen](docs/add-content-authoring.md)
- [Lore, Engine, and Content: The Three Bricks](docs/lore-engine-content-bricks.md)
- [Narrative System Specification](docs/narrative-system-specification.md)
- [ADD Narrative System Implementation Plan](docs/add-narrative-system-plan.md)
- [N0 bladeink Feasibility Spike](docs/add-narrative-bladeink-spike.md)
- [ADD Narrative Runtime: the ink boundary](docs/add-narrative-runtime.md)
- [Story and Content Engine Contract](docs/story-content-engine.md)
- [Domain-Neutral Engine Boundary](docs/engine-boundary.md)

## Run locally

Use Node 22, stable Rust with the `wasm32-unknown-unknown` target, wasm-pack and
Binaryen’s `wasm-opt` on PATH (version 123 in CI).
Run `npm ci`, then `npm run dev:http`. Open http://127.0.0.1:8787/app/.
Use `npm run build` for the static game in `apps/add-rpg/dist-app/`.
The browser runs the simulation locally and keeps saves on the current origin.
The [Studio hearings](docs/living-memory.md) open after council in Town → Yard.
