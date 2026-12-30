# ADD Migration Plan

> Status: the initial migration bootstrap is complete enough for the live ADD
> app to run in `apps/add-rpg`. This document records the boundary and the
> remaining evolution work; it does not describe a future demo that still
> needs to be created.

This document defines the target structure and migration rules for moving ADD
into `aedventure` as a first-class RPG/idle app while upgrading the shared Phaser
engine to support both square and hex maps.

## Where does this change belong?

Migration work must preserve the current product boundary: ADD gameplay stays
in `crates/add-core/`, authored ADD data stays in `packages/add-content/`, and
the player-facing application stays in `apps/add-rpg/`. Shared `packages/game-*`
work is allowed only when the live ADD app or an exercised neutral fixture has
a concrete consumer. `legacy/` remains reference-only. Use the [ADD Repository Capability
Map](add-capability-map.md) for the first verification command.

## Phase 0 Baseline

Phase 0 was established before code movement.

`aedventure` baseline:

- Repository: `/Users/christophehenner/Downloads/Repositories/aedventure`
- Branch: `main`
- Remote tracking branch: `aedventure/main`
- Baseline commit: `c25f7d2afb9035d086af488cc62426f9ac54daac`
- Local status: committed work is clean and pushed; `.chau7/` is untracked
  local tool state and must stay out of git.

`ADD` baseline:

- Repository: `/Users/christophehenner/Downloads/Repositories/ADD`
- Branch: `main`
- Remote tracking branch: `origin/main`
- Local status: clean after verification.

Baseline verification commands:

```sh
# ADD
npm run build
npm run agent:verify:add-ui
```

The build produces the current ADD browser bundle. Use the ADD-focused
verification profile after changing gameplay or its player-facing app.

## Engine Model

The shared engine must model maps by topology rather than assuming rectangular
tile coordinates everywhere.

```ts
export type SquareCoord = {
  readonly kind: "square"
  readonly x: number
  readonly y: number
}

export type HexCoord = {
  readonly kind: "hex"
  readonly q: number
  readonly r: number
}

export type CellCoord = SquareCoord | HexCoord

export interface GridTopology<TCoord extends CellCoord> {
  readonly kind: TCoord["kind"]
  cellToWorld(coord: TCoord): { readonly x: number; readonly y: number }
  worldToCell(point: { readonly x: number; readonly y: number }): TCoord | null
  neighbors(coord: TCoord): readonly TCoord[]
  distance(a: TCoord, b: TCoord): number
}
```

Square-grid maps should continue to use Phaser tilemaps and GPU tile layers
where they fit. Hex-grid maps should use a dedicated Phaser render path rather
than pretending hex cells are square tiles.

## ADD Runtime Boundary

ADD game rules stay in Rust.

The runtime flow is:

```text
ADD DOM/Solid UI
  -> typed worker command
  -> Web Worker
  -> Rust/WASM WebRuntime
  -> ADD SimulationSnapshot
  -> add-presentation adapters
  -> neutral GameWorld
  -> Phaser renderer
```

Phaser renders ADD state and collects presentation-level input. It must not own
ADD gameplay rules, resource progression, save migration, offline progression,
or command validity.

## Migration Rules

1. Preserve ADD Rust simulation authority.
2. Do not port ADD game rules to TypeScript unless there is a separate explicit
   architecture decision.
3. Add topology-neutral abstractions before wiring ADD-specific rendering.
4. Keep square and hex rendering paths separate internally, with shared camera,
   entity, label, interaction, effects, and telemetry modules.
5. Keep generated WASM artifacts reproducible and document any generated files
   that remain checked in.
6. Treat `legacy/add/` as source material, not a live app.
7. Migrate one boundary at a time: runtime, domain adapters, renderer, UI, QA.
8. Every migration phase must end with a clear verification command list.
9. Every platform investment must support the current ADD idle slice or be
    demonstrated by a small, exercised future-facing example. Defer speculative
    infrastructure with neither a current consumer nor a proven near-future
    seam.

## Generated WASM Runtime

The ADD browser runtime is generated from `crates/add-web-bindings` with:

```sh
node scripts/build-add-rpg-wasm.cjs
```

The script writes `apps/add-rpg/src/generated/wasm/add-web-bindings/` before
TypeScript or Vite build steps need the runtime module. The generated JS, type
declarations, and `.wasm` binary are reproducible build output and are not kept
as source-controlled product code.

## QA Contract

Run `npm run check` for game verification. The browser smoke should prove the following sequence.

```text
load app
-> initialize worker
-> initialize Rust/WASM runtime
-> receive catalog and snapshot
-> tick runtime
-> apply one command
-> save
-> reload/import
-> render Phaser hex map
```

## First Migration Target

The first functional ADD target inside `aedventure` was intentionally narrow.
It is now historical context; the active ADD app has progressed beyond this
bootstrap target while preserving its boundaries:

- ADD Rust core builds in the `aedventure` workspace.
- ADD WASM bindings build.
- `apps/add-rpg` initializes the worker runtime.
- The app receives a live ADD snapshot.
- A minimal UI displays resources, notes, and current objective.
- A minimal command path can apply one gameplay command.
- Phaser renders the existing ADD hex overworld.
- Save/load/offline behavior remains owned by ADD runtime code.

This target proves the architecture before larger UI or content work.

## Non-Goals For The First Migration

- Full ADD UI redesign.
- Final ADD art direction.
- Expeditions.
- Combat.
- Full dungeon gameplay.
- TypeScript rewrite of ADD simulation.
- SaaS/account/admin integration.
- Replacing ADD's product mechanics with retired placeholder RPG demo mechanics.

## Open Architecture Decisions

- Whether `apps/add-rpg` keeps SolidJS long term or uses a smaller vanilla app
  shell around Phaser and DOM panels.
- Whether `game-world` should be introduced before or during the renderer
  topology split.
- Whether `legacy/add/` is imported by subtree, unrelated-history merge, or
  source copy plus remote reference tags.
- Whether ADD checked-in WASM artifacts remain checked in after migration or are
  generated exclusively during build.
