# ADD Repository Capability Map

Status: checked-in operational map for the live ADD game.

This is the shortest route from a player outcome to the owning layer, content
family, runtime state, and first verification command. Update it when a new
command, content family, runtime boundary, smoke flow, or known gap appears.
Run `npm run docs:check` after changing this map or the routing documents.

For dated offline events, regional mandates, population limits and sparse teaching records, see [a night in Touraine](absence-and-population.md) and its [acceptance brief](../tasks/add/world-clock-and-population.md).

For communities with their own residents, culture, seasons and underground expeditions, start with [settlement authoring](settlement-authoring.md), [vaults](vault-authoring.md) and [the acceptance brief](../tasks/add/river-engine.md). Check with `node scripts/settlement-smoke.cjs`.

For data-only stories, household methods, equipment and ecology, start with the [shared authoring guide](world-authoring.md) and [brief](../tasks/add/shared-mechanics.md).

For cross-system work, use the [core mechanics plan](core-mechanics-plan.md), [ordered backlog](core-mechanics-backlog.csv) and [first proof](../tasks/add/core-mechanics-first-proof.md). The [audit](expedition-audit.md) records current coverage.

For the two-settlement musician journey, start with [A musician returns from Bresme](musician-passage.md).

For elapsed time, resume, shared assignments, authority, settlement and gear custody, use [campaign foundations](campaign-foundations.md) and the [stage brief](../tasks/add/campaign-foundations.md).

For the current implementation and its limits, see the [living world playtest](world-implementation.md).

## First route: where does this change belong?

| Change or player outcome | Authoritative layer | Start here | First focused verification |
| --- | --- | --- | --- |
| World scale, movement, exposure, crew access and regional coverage | Original ADD map, Rust simulation and shared browser projection | [Continuous play](continuous-world.md), [playable world](hex-world.md), [road](../crates/add-core/src/simulation/campaign/road.rs), [geometry](../apps/add-rpg/src/browser/campaign/world-hex.ts) | `cargo test -p add-core --lib campaign`, `npm run smoke:interface:built` |
| Game components, spacing, map controls and the dormant Studio | Shared design in apps/add-rpg/src/browser/campaign/design and Rust opening | [The quiet Studio](studio-interface.md), [checks](../scripts/campaign-design-check.cjs) | `npm run design:check`, `npm run smoke:layout:built`, `npm run smoke:studio:built` |
| Directional fog and travel feedback | Campaign browser rendering from existing motion and sight | [Entering a hex](arrival-light.md), `campaign/terrain/arrival.tsx` | `npm run smoke:arrival:built` |
| Fan leaflet, quick slot and bag | Rust campaign inventory and discoveries, add-content, game menu | [Kaylee’s map](fan-map.md), `campaign/kit.tsx` | `node scripts/campaign-bag-smoke.cjs` |
| Opening recap, local saves, sight and the first crew | ADD campaign worker and browser | [Grotto](grotto.md), [One world](one-world.md), [The old map](old-map.md), `campaign/vision.rs`, `campaign/opening.rs`, `menu.tsx`, `vision.ts` | `npm run smoke:prologue:built`, `npm run smoke:studio:built`, `npm run smoke:menu:built` |
| First crossing, return to Bresme, Hero’s journal and map scale | Rust chapter state and path validation, bilingual add-content, browser projection | [Lindquist’s diary and mouse travel](lindquist-diary.md), [First crossing](first-crossing.md), [simulation](../crates/add-core/src/simulation/campaign/crossing.rs), [map](../apps/add-rpg/src/browser/campaign/crossing.tsx), [survey](../apps/add-rpg/src/browser/campaign/map.tsx) | `cargo test -p add-core --lib campaign::crossing`, `npm run smoke:crossing:built` |
| Phone navigation, accessibility and offline reports | ADD chapter browser and existing worker snapshots | [Interface audit](interface-audit.md), [task checks](../scripts/campaign-interface-smoke.cjs) | `npm run smoke:interface:built`, `npm run smoke:interface:built -- --webkit` |
| Mobile game design, pacing, encounters and spatial review | ADD chapter simulation, content and browser | [Game and level design](../.agents/skills/aedventure-design/SKILL.md), [integrated audits](design-audits.md), [design playtests](design-playtests.md) | `npm run smoke:design:built`, `npm run smoke:recovery:built` and `cargo test -p add-core --lib depths::pacing -- --nocapture` |
| Player movement timing, arrow chords and map controls | Existing Rust path quote and Campaign browser | [A walk you can follow](journey-timing.md), `apps/add-rpg/src/browser/campaign/travel.ts` | `npm run smoke:pace:built`, `npm run smoke:input:built` |
| Walking, 500 m discoveries and sound vaults | add-core campaign, add-content and browser field | [Following the bells](discoveries.md), `crates/add-core/src/simulation/campaign/discovery.rs`, `packages/add-content/src/content/discovery.ts`, [lead targets](../packages/add-content/src/content/discovery-leads.json) | `node scripts/compile-discoveries.cjs --check`, `node scripts/campaign-expedition-smoke.cjs`, `npm run smoke:input:built`, `npm run smoke:discovery:built` |
| Tuning, shared learning, migration and regional autonomy | ADD chapter simulation, protocol and bilingual controls | [Living world](living-world.md), [Practice and inheritance](living-traditions.md), [Individual rules](individuals.md), [Workshop orders](workshop-orders.md), [Crystal](crystal-tuning.md), [scale](simulation-scale.md), [task](../tasks/add/living-world.md), [governor](../tasks/add/relay-governor.md) | `cargo test -p add-core --lib campaign`, `npm run smoke:opening-arc:built` |
| Chapter I actions, offline orders, expedition turns and council | Rust simulation + chapter content and browser | [Chapter I](first-resonance.md), `crates/add-core/src/simulation/campaign.rs`, `packages/add-content/src/content/campaign.ts`, `apps/add-rpg/src/browser/campaign/` | `cargo test -p add-core --lib campaign` and `npm run smoke:opening-arc:built` |
| Beyond the Studio disk, 3 km cells, real districts, movement and time | Rust chapter horizon, offline atlas and terrain | [Expedition](expedition.md), [geography](expedition-geography.md), [renderer](expedition-rendering.md), [walking orders](expedition-relics.md) | `node scripts/campaign-expedition-smoke.cjs` |
| Named households, crew, crisis, campaigns and regional plans | Town and region commands, protocol and shared sheets | [Crew](expedition-town.md), [branches](expedition-region.md), [recordings](expedition-recorder.md) | `node scripts/campaign-town-smoke.cjs --full-party --another-council` |
| Location evidence, dungeons, scars and survivable recovery | Rust chapter, sourced authoring tables and map inspector | [Cases](expedition-investigations.md), [depths](expedition-depths.md), [scars](expedition-scars.md), [audit](expedition-audit.md) | `node scripts/campaign-lore-audit.cjs` |
| Local field, recordings, village, dungeon runs and regional orders | Rust chapter submodules, protocol, authored content and browser | [Campaign](campaign-overview.md), [Village](campaign-town.md), [Depths](campaign-depths.md), [Touraine](campaign-region.md) | `cargo test -p add-core --lib campaign` and `npm run smoke:campaign:built` |
| A gameplay rule, resource transition, timer, combat result, or save field | Rust simulation | `crates/add-core/src/` | `cargo test -p add-core` |
| A new story beat, objective, role, recipe, station, item, creature, perk, or balance value | Authored ADD content (`@aedventure/add-content`) | `packages/add-content/src/content/` and [content authoring map](add-content-authoring.md) | `npm run content:check` |
| A content graph, reverse lookup, explainer, fixture, or content-ID investigation | Content inspection tools | `scripts/add-content-registry.cjs`, `scripts/add-content-tools.cjs`, `scripts/add-content-fixtures.cjs` | `npm run content:validate` |
| The typed shape of anything crossing the Rust/WASM boundary: snapshot, catalog, worker request or event | ADD protocol contract | `packages/add-protocol/src/index.ts` | `npm --workspace @aedventure/add-runtime-client test` |
| Snapshot explanation, available-action projection, command mapping, or UI copy | ADD derived presentation (`@aedventure/add-presentation`) | `packages/add-presentation/src/adapters/` | `npm run agent:verify:add-ui` |
| Agent-readable state, available commands, blocker reasons, or stable report IDs | ADD runtime inspection contract | `packages/add-runtime-client/src/runtime/inspection.ts` and `crates/add-scenario/src/inspection.rs` | `npm --workspace @aedventure/add-runtime-client test` and `cargo test -p add-scenario` |
| Player-facing panels, input dispatch, map presentation, save plumbing, or browser lifecycle | Live ADD app | `apps/add-rpg/src/` | `npm run agent:verify:add-ui` |
| Browser fixture, semantic selector/action ID, screenshot evidence, or renderer-affordance check | ADD player-facing QA contract | `scenarios/add/browser-fixtures.json`, `scripts/add-rpg-phase5.cjs`, and `apps/add-rpg/src/browser/qa-contract.ts` | `npm run qa:add-rpg:phase5:built` |
| A beat's prose, choice wording, or scene flow | Authored ink | `packages/add-content/narrative/story/*.ink` and the [narrative runtime contract](add-narrative-runtime.md) | `npm run content:check` |
| A world fact, character history, place, faction, name, or canon status | Lore brick | `lore/` and the [three-brick contract](lore-engine-content-bricks.md) | `npm run lore:check` |
| The lore link tying a content ID to the canon subject it implements | Content brick | `packages/add-content/src/content/lore-refs.ts` | `npm run lore:refs:check` |
| Narrative standing, acts, knowledge, rumor, sifting, or storylet casting | Rust simulation | `crates/add-core/src/narrative/` and the [narrative plan](add-narrative-system-plan.md) | `cargo test -p add-core` |
| A narrative entity, act, relationship state, sifting pattern, storylet sidecar, or `.ink` scene | Authored ADD content | `packages/add-content/src/content/narrative-*.ts` and `packages/add-content/narrative/story/main.ink` | `npm run content:check` |
| Neutral square/hex topology, world, input, protocol, or renderer behavior | Shared engine | `packages/game-*` | `npm run agent:verify:types` then the relevant engine smoke |
| Historical ADD comparison | Game reference | `legacy/add/` | `node scripts/campaign-lore-audit.cjs` |

Gameplay authority does not move into the browser because a UI change is
easier to make there. The browser sends typed commands and renders snapshots;
the Rust runtime owns mutation and deterministic outcomes.

## Commands and first evidence

| Capability | Command | What it proves |
| --- | --- | --- |
| Whether an arc the player built is recognised | `npm run scenario:add -- scenarios/add/narrative/arc-mercy-repaid.json` | The sifter detects the arc, names who filled it, and dialogue can reference it |
| Whether a secret stayed secret | `npm run scenario:add -- scenarios/add/narrative/broken-promise-secret.json` | An unwitnessed act changes no standing and reaches nobody |
| Why an entity regards the Hero as it does | `npm run narr:explain -- <entity> <axis> --save <path>` | Every contributing event with each factor's input and the running score |
| Narrative fuzz and coverage | `npm run narr:fuzz` or `npm run narr:fuzz:gate` | Policy-driven playthroughs find refused choices and dead ends, and name content nothing reaches |
| Narrative vocabulary for agents | `npm run narr:schema` | Beats, choices, ink knots and commands as one JSON contract |
| Ink beat runs headlessly | `npm run scenario:add -- scenarios/add/narrative/ink-first-glimpse.json` | The ink scene renders and its choice applies the authored effects without a browser |
| Lore/content link integrity | `npm run lore:refs:check` | Every lore link resolves to a page and anchor; unlinked content and unimplemented lore subjects are reported |
| Lore/content link report | `npm run lore:refs` or `node scripts/lore-refs.cjs --json` | The `lore_refs_v1` report: linked IDs, coverage gaps, and the unimplemented-lore backlog |
| Protocol contract isolation | `npm --workspace @aedventure/add-runtime-client test` | `@aedventure/add-protocol` stays dependency-free and imports no workspace package |
| Brick dependency direction | `npm --workspace @aedventure/add-runtime-client test` | The engine cites no lore, and content cites lore only from `content/lore-refs.ts` |
| Documentation contract | `npm run docs:check` | Required maps, task brief fields, routing sections, and commands exist |
| Changed-path agent loop | `npm run agent:verify` | Chooses the cheapest focused checks from changed paths and writes an actionable result artifact |
| Machine-readable verification report | `npm run agent:report -- --format json` | Writes/emits the focused result contract with commit, duration, checks, artifacts, and failure hints |
| Task brief readiness | `npm run agent:task -- --describe <task-id>` | Resolves a brief and rejects missing acceptance scenarios or completion evidence |
| ADD content/code generation | `npm run content:check` | Authored content builds, validates, and matches generated Rust catalog output |
| Content graph and IDs | `npm run content:graph` or `npm run content:graph -- --reverse <id>` | All content dependencies and reverse users are inspectable as stable text/JSON |
| Story timeline | `npm run content:timeline` | Story arcs and sequence gates are inspectable |
| One content ID | `npm run content:explain -- <id>` | Resources, objectives, actions, structures, encounters, tiles, story beats, and every other registered ID expose their definition, source, references, and users |
| Content fixtures | `npm run content:fixtures:check` | Small-base, crew-roster, map, and story-state authoring fixtures match current IDs |
| Content/save versions | `npm run content:version:check` | Authored content/save versions agree with generated Rust and save migrations |
| Rust rules/state | `cargo test -p add-core` | Simulation rules, save behavior, and deterministic calculations pass core tests |
| Gameplay verification | `npm run verify` | WASM, TypeScript, content/code generation, ADD core Rust tests, and package tests pass |
| Headless ADD scenario/replay | `npm run scenario:add -- scenarios/add/<id>.json` | A committed seed/save/command log runs without the browser and checks canonical state checkpoints |
| Agent scenario artifact | `npm run agent:scenario -- scenarios/add/<id>.json` | Runs the same Rust scenario and records the report, normalized snapshot, replay log, and command output |
| Agent save inspection | `npm run agent:state -- --save <path>` | Reads a save through Rust and returns the versioned `agent_runtime_v1` report |
| Agent-readable runtime report | `npm --workspace @aedventure/add-runtime-client test` and `cargo test -p add-scenario` | The versioned authoritative/derived/diagnostic report, stable IDs, blocker reasons, and headless/browser parity checks |
| ADD type/content/WASM boundary | `npm run agent:verify:add-ui` | Diff checks, content generation, WASM build, ADD types, and smoke syntax pass |
| Built ADD browser flow | `npm run smoke:add-rpg:built` | The already-built ADD app passes browser/player-flow assertions |
| Build-and-smoke ADD flow | `npm run smoke:add-rpg` | ADD browser build and Playwright flow both run |
| Player-facing Phase 5 fixtures | `npm run qa:add-rpg:phase5` or `npm run qa:add-rpg:phase5:built` | Boot, idle, map, story choice, save/load, and offline-return state, DOM, action-ID, renderer, and screenshot evidence pass together |
| Controlled ADD visual diff | `npm run qa:add-rpg:visual -- --artifact-dir tmp` | Screenshot baselines are compared with scenario/state evidence; missing baselines require deliberate review |
| ADD trace budget/regression report | `npm run qa:add-rpg:trace -- --trace <path>` or `npm run qa:add-rpg:trace:fixture` | Versioned `add-trace-v1` NDJSON is normalized against Rust, worker, snapshot, map, Phaser, and startup budgets |
| ADD bundle/WASM size report | `npm run qa:add-rpg:size:built` or `npm run qa:add-rpg:size` | [Each pack and both cold starts](add-generated-files.md#delivery-packs) use `performance/add-budgets.json`. The report also shows combined size. Run `node scripts/campaign-download-smoke.cjs` to interrupt and resume a download. |
| ADD browser runtime seams | [`ADD Browser Runtime Seams`](add-browser-runtime-seams.md) | Worker lifecycle/dispatch and Phaser lifecycle have explicit owners and extraction rules |
| Generated-file/write-capability contract | `npm run generated:check` | Generated sources, producers, ignored outputs, and write-capable checks stay documented and machine-readable |
| Shared package types | `npm run agent:verify:types` | Root TypeScript project references compile after neutral-package changes |
| Full target gate | `npm run check` | Gameplay verification plus the browser, performance and scenario gate passes |

Use the cheapest command that exercises the changed authority first. Run the
full gate at phase boundaries, before publication, or after broad shared-engine
changes.

## Agent verification loop

The focused runner classifies staged, unstaged, untracked, and
integration-relative paths. It does not launch browser or renderer QA unless
explicitly requested:

| Mode | Command | Scope |
| --- | --- | --- |
| Focused | `npm run agent:verify` | Cheapest relevant checks for the current diff |
| Gameplay | `npm run verify` | Complete non-browser gameplay/build verification |
| Gate | `npm run check` | Gameplay verification plus the scenario, browser and performance gate |

Use `AGENT_VERIFY_SMOKE=1 npm run agent:verify:add-ui` when browser evidence is
needed for a player-facing ADD change. Results and child logs live under the ignored
`artifacts/agent-verification/<run-id>/` directory. The detailed result
schema, artifact naming, task evidence rules, and failure workflow are in
[ADD One-Command Agent Verification Loop](add-agent-verification-loop.md).

## Content families

| Family | Authored source | Runtime authority or consumer | Current status |
| --- | --- | --- | --- |
| Resources, roles, stations, construction, processing, balance | `packages/add-content/src/content/{resources,roles,stations,construction,processing,balance}.ts` | [Authoring/codegen path](add-content-authoring.md#authoring-to-runtime-path); generated catalog plus `crates/add-core` simulation | Implemented for the current idle/base slice |
| Story arcs, choices, flags, objectives, world actions | `packages/add-content/src/content/{story,flags,objectives,world-actions}.ts` | [Authoring/codegen path](add-content-authoring.md#authoring-to-runtime-path); generated catalog plus Rust narrative/objective state | Implemented for the current onboarding and base arc |
| Terrain, tiles, flora, structures, entity schemas, UI elements | `packages/add-content/src/content/{tiles,flora,structures,entity-schemas,ui-elements}.ts` | [Authoring/codegen path](add-content-authoring.md#authoring-to-runtime-path); generated catalog plus map/domain projections | Implemented for current overworld and presentation contracts |
| Expedition targets and resonance recipes | `crates/add-core/src/game_data/catalog/{expeditions,resonance}.rs` | `crates/add-core` expedition/resonance state and progression | Implemented for the current expedition/resonance slice; these are currently Rust-authored catalog entries |
| Creatures, items, and perks | `packages/add-content/src/content/{creatures,items,perks}.ts` | [Authoring/codegen path](add-content-authoring.md#authoring-to-runtime-path); Rust combat, inventory, and perk state; domain selectors explain it | Implemented for the current combat/inventory slice |
| Encounter and loot tables | `packages/add-content/src/content/{encounter-tables,loot-tables}.ts` | [Authoring/codegen path](add-content-authoring.md#authoring-to-runtime-path); domain selectors resolve a deterministic location result; Rust receives the typed result and applies mutation | Intentionally split; selection is not a second Rust rules engine |
| Dungeon and area definitions | `packages/add-runtime-client/src/{dungeons,areas}/` | ADD map modes, dungeon objectives, and Phaser presentation | Current entry/objective foundation implemented; broader dungeon breadth remains |

When adding a content ID, follow [ADD Content Authoring and Codegen](add-content-authoring.md),
keep the authored ID stable, run `npm run content:check`, inspect its reverse
lookup, and update the parity audit if its runtime status changes.

## Runtime state

The authoritative serialized model is `GameState` in
`crates/add-core/src/state.rs`. The browser-facing counterpart is
`SimulationSnapshot` in `packages/add-runtime-client/src/runtime/protocol.ts`.

| State family | Main fields | Authority |
| --- | --- | --- |
| Time and economy | `clockSeconds`, `resources`, caps, generated/spent totals | Rust simulation |
| People and progression | `roster`, `heroProgress`, `heroSurvival`, `recruitment` | Rust simulation |
| Narrative and objectives | `narrative`, `objectives`, `notes`, transient `events` | Rust simulation; authored definitions come from content |
| Base and production | `base`, `crystalCircle`, `processing`, `stations`, `power` | Rust simulation |
| World reach | `bubble`, `hexes`, `heroMap`, `discoveredCells` | Rust simulation plus neutral map adapters for presentation |
| Expeditions and resonance | `expeditions`, `resonance` | Rust simulation |
| Dungeon/combat progress | `activeCombat`, `openDoors`, `clearedLocations`, `droppedItems` | Rust simulation; domain resolves map-facing context |
| Hero inventory and perks | `inventory`, `acquiredPerks`, persisted RNG stream | Rust simulation |
| Save compatibility | `schemaVersion`, `catalogVersion`, save import/export and migrations | Rust save layer |
| Agent-readable runtime inspection | `agent_runtime_v1`: authoritative state, derived actions/blockers, runtime readiness, diagnostics | Rust headless report plus ADD domain/browser adapter |

The worker boundary is `apps/add-rpg/src/workers/` plus
`crates/add-web-bindings/`. Domain adapters may derive labels, projections,
and available commands, but must not mutate authoritative gameplay values.

## Smoke flows

`npm run smoke:add-rpg` and `npm run smoke:add-rpg:built` cover the live ADD
player path, including:

- boot/readiness and the `render_game_to_text` contract;
- discovery, map visibility, hero placement, movement, and map-mode changes;
- the first playable path from world discovery to Studio/Base and the Survivor
  Cave dungeon entry surface;
- idle clock progression, base management, production, expeditions, and
  resonance conversion;
- save reload, offline catch-up, reset, return review, mobile layout, stable
  screenshots, and console cleanliness.

The headless gameplay path lives in `crates/add-core/src/bin/scenario.rs`,
backed by `crates/add-scenario/`. Run the committed idle and offline-return
scenarios with the commands in the [scenario/replay harness guide](add-scenario-harness.md).
The live browser exposes the same inspection contract through
`window.render_add_runtime_json()` and
`window.render_add_runtime_text()`; the full browser telemetry object also
contains `state.agentRuntime`.
The browser smoke reuses the offline scenario's `RunOfflineCatchup` command;
`SaveRoundTrip` remains a harness operation because the browser already
exercises its equivalent through export/import.

## Known gaps

These are gaps, not reasons to create a second ADD app:

- full save-slot metadata, content hashes, backup management, and a broader
  migration/slot UX are not complete;
- offline catch-up is still an aggregate model rather than a complete
  event-scheduled replay model for future encounters and complex RNG chains;
- encounter/loot selection is domain-side and supplied to Rust as a typed
  result, so the end-to-end content authority contract needs a deliberate
  future decision before richer procedural encounters;
- the current dungeon layer proves entry, objectives, doors, locations, combat,
  inventory, and return flow, but not the full future dungeon/exploration game;
- the Phase 5 browser contract covers the critical player-facing flows, while
  broader scenario breadth, richer browser command coverage, and reviewed
  image baselines remain follow-up work;
- Phase 6 reports have a committed format, budget contract, and fixture, but
  long-lived device/browser baselines still need to be captured and reviewed
  as the live app grows;
- larger strategy/RPG systems and neutral engine extraction remain demand-led
  future work, with `apps/add-rpg` staying the first consumer;
- content cites lore through `npm run lore:refs:check`. The current registry
  links all 98 covered IDs to 30 source pages. Some mappings identify
  adaptations or draft accounts. The [audit](expedition-audit.md) separates
  source coverage from playable mechanics. A generated lore-side back-index
  remains open.
- the narrative system is implemented through N6: a persistent event log, a
  named-NPC entity graph, standing across 11 axes, values, knowledge and rumour,
  causal sifting, authored reactions, ink-backed scenes, and parameterised
  storylets with role casting. What remains is N7 (scale and hardening) plus two
  recorded tool gaps, `narr graph` and `narr reach`. See the
  [narrative plan](add-narrative-system-plan.md) for milestone status.

Use the [Chapter I expedition audit](expedition-audit.md) to check playable
features against the imported designs. The [earlier engine comparison](add-systems-parity-audit.md)
covers the classic engine. Access there does not establish access from the map.
