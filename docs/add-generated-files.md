# ADD Generated Files and Write-Capable Checks

Status: implemented Phase 6 contract for the live ADD game.

> Scope note: this document covers `apps/add-rpg`, `crates/add-core`,
> `packages/add-runtime-client`, and the ADD tooling under `scenarios/add` and
> `scripts`. Office/platform outputs and `legacy/add` follow their own
> contracts and are not generated inputs to the ADD runtime.

The machine-readable companion is [`performance/generated-files.json`](../performance/generated-files.json).
The checker is `npm run generated:check`; it is intentionally read-only.

## Where does this change belong?

| Change | Owning layer | First check |
| --- | --- | --- |
| Gameplay rule or persisted state | `crates/add-core/` | `cargo test -p add-core` |
| Authored content ID or balance | `packages/add-content/src/content/` | `npm run content:check` |
| Browser runtime seam or presentation | `apps/add-rpg/src/` | `npm run agent:verify:add-ui` |
| Performance budget or report schema | `performance/` and `scripts/` | `npm run qa:add-rpg:performance` |
| Generated-output contract | `performance/generated-files.json` and this document | `npm run generated:check` |

Generated output is never a new gameplay authority. When an output disagrees
with its source, fix the source or generator, then regenerate and verify the
result.

## Generated outputs

| Output | Source of truth | Producer | No-drift or focused check | Tracked? |
| --- | --- | --- | --- | --- |
| `crates/add-core/src/game_data/catalog/*.rs` | `packages/add-content/src/content/*.ts` | `npm run content:build` | `npm run content:check` | Yes |
| `crates/add-core/src/generated_ink.rs` | `packages/add-content/narrative/story/*.ink` | `npm run content:build` | `npm run content:check` | Yes |
| `scenarios/add/fixtures/content/*.json` | ADD authored content and registry | `npm run content:fixtures` | `npm run content:fixtures:check` | Yes |
| `apps/add-rpg/src/generated/wasm/add-web-bindings/` | `crates/add-web-bindings/` | `npm run wasm:build:add` | `npm run agent:verify:add-ui` | No; ignored build output |
| `apps/add-rpg/dist-app/` | `apps/add-rpg/src/` and generated WASM | `npm --workspace @aedventure/add-rpg run build:browser` | `npm run qa:add-rpg:size:built` | No; ignored build output |
| `packages/*/dist/` | TypeScript package source and project references | `tsc -b` | `npm run agent:verify:types` | No; ignored build output |
| `apps/*/dist/` | TypeScript app source and project references | `tsc -b` | `npm run agent:verify:types` | No; ignored build output |
| `target/` | Rust crates | `cargo build` or `cargo test` | `cargo test -p add-core` | No; ignored build output |
| `artifacts/agent-verification/<run-id>/` | A command invocation | `npm run agent:task` | `npm run agent:report -- --format json` | No; local evidence |

The authoritative content/codegen chain is:

```text
packages/add-content/src/content/*.ts
  -> npm run content:build
  -> crates/add-core/src/game_data/catalog/*.rs
  -> cargo test -p add-core / npm run content:check
```

The browser chain is:

```text
crates/add-web-bindings/
  -> npm run wasm:build:add
  -> apps/add-rpg/src/generated/wasm/add-web-bindings/
  -> npm --workspace @aedventure/add-rpg run build:browser
  -> apps/add-rpg/dist-app/
```

## Write-capable checks

These commands can write generated or local evidence. Run them only with a
worktree that is allowed to receive those outputs:

| Command | Writes | Source changes expected? |
| --- | --- | --- |
| `npm run content:build` | Checked-in Rust catalogs and TypeScript build output | Yes, generated catalogs |
| `npm run content:fixtures` | Checked-in ADD content fixtures and build output | Yes, generated fixtures |
| `npm run wasm:build:add` | Ignored WASM bindings and build output | No source changes |
| `npm run build` | ADD WASM, TypeScript, and the ADD browser bundle | No source changes |
| `npm run office:build` | Archived office browser bundle and required TypeScript | No source changes |
| `npm run qa:add-rpg:phase5` | Browser build output and smoke artifacts | No source changes |
| `npm run qa:add-rpg:size` | Browser build output and a size report | No source changes |
| `npm run qa:add-rpg:trace` | A trace report under `tmp/` or `AGENT_ARTIFACT_DIR` | No source changes |
| `npm run agent:task` | `artifacts/agent-verification/<run-id>/` and child build output | No source changes by policy |
| `npm run lore:render` | Lore render output | Scope-specific; see lore docs |

`npm run content:check`, `npm run content:fixtures:check`,
`npm run generated:check`, and `npm run qa:add-rpg:size:built` are the preferred
read-only/no-source-drift checks. TypeScript and content checks may still
refresh ignored `dist/` or `*.tsbuildinfo` files because the compiler is part
of the check.

## Performance evidence policy

`performance/add-budgets.json` and the committed fixture
`scenarios/add/fixtures/performance/trace-v1.ndjson` are source-controlled
contracts. Captured traces, normalized reports, screenshots, and size reports
are evidence, not source; write them to `tmp/`, `logs/`, or
`artifacts/agent-verification/<run-id>/`.

Trace records use `add-trace-v1`. Reports use stable report IDs and include the
budget ID, measured samples, status, failure hints, and the input trace or
build paths. Missing live samples are `review-required` by default and become
failures under `--strict`.

To capture a live dev trace, run `npm --workspace @aedventure/add-rpg run
dev:browser`, exercise the target flow at `http://127.0.0.1:5176/app/`, then
pass the emitted `logs/session-<id>.jsonl` to
`npm run qa:add-rpg:trace -- --trace logs/session-<id>.jsonl`. The Vite trace
sink is dev-only and retains local traces for a bounded period.

## Focused verification

```sh
npm run generated:check
npm run qa:add-rpg:trace:test
npm run qa:add-rpg:trace:fixture
npm run qa:add-rpg:size:test
npm run qa:add-rpg:performance
```

Use `npm run qa:add-rpg:size:built` when the browser has already been built.
Use `npm run qa:add-rpg:trace -- --trace <path>` to inspect a captured NDJSON
trace without booting the browser.

## Delivery packs

**Player outcome.** Opening the title on a phone does not require the other
edition, the map renderer, the expedition maps or a complete campaign runtime.
A failed play download can be retried without replacing a local save.

**Ownership.** Rust owns state and the save format. No content IDs change.
The existing worker serializes commands. The browser requests the second
module before a save, restore or gameplay operation. A new Chapter opening
can prepare either recap setting from the first module. The classic renderer
loads on New Game or Load Game. Blocked autoplay defers the audio request
until the player interacts.

**How the build works.** `scripts/split-add-runtime.mjs` profiles a fixed local
sequence against the newly compiled wasm-pack module using WABT. No player
data is involved. It generates `opening.wasm` and `play.wasm` in the ignored
bindings directory. The latter imports the first module's memory, tables,
globals and helpers. It fills typed function slots without copying state
or initializing the data section twice. The single-module build remains
available to Node tools. Every build compares both opening variants with
that reference through six road legs, a save, a reload and a tick. The
build fails on unsupported layouts or a differing snapshot or save.

**Acceptance.** Run `npm run qa:add-rpg:size:test`, then build and use
`npm run qa:add-rpg:size:built`. Each of the 14 file groups and the measured
cold start of each edition must fit every applicable limit in
`performance/add-budgets.json`. The budget numbers are unchanged. The two
startup samples include shared requests. They use clean browser contexts and
wait for an enabled New Game button and network idle. Unclassified files,
empty packs, unexpected early requests or absent simulation binaries fail
the check. The music pack retains the separate encoded audio limit.

The Markdown and JSON reports in `tmp/add-rpg-size-report.*` also count all
files once, including optional content. The combined size is informational
under this delivery model. `npm run qa:add-rpg:size:combined` still performs
the previous single-bundle comparison and will exit nonzero above its limits.
A pack is a delivery unit, not a cumulative allowance for the entire walk.
Use `node scripts/chapter-payload.cjs` for the total requested up to the
Studio. A player who visits everything can download more than one pack.

Use `npm run qa:add-rpg:size:built -- --stage` for separate directories under
`tmp/delivery-*/`. Deploy their `app/` trees together at the same origin.
The stable routes and Vite hashes are preserved. Assets are requested
individually by the game. A folder is not fetched in bulk. Deploy the new
files before switching the entry point, keeping prior hashes available to
active sessions. Keep `dist-app/` as the equivalent combined hosting tree.

**Recovery and follow-up.** `node scripts/chapter-download-smoke.cjs` tests
a failed first download and a failed restore on an existing save. Both
delivery scripts accept `--webkit`. Repeat on a physical phone to measure
network latency and memory use, which file sizes cannot establish.
