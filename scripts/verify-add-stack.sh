#!/usr/bin/env bash
set -euo pipefail
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

node scripts/check-workspace-graph.cjs
npm run docs:check
npm run qa:contracts
npm run agent:verification:test
npm run verify:game

echo "Running ADD Rust tests..."
# `--workspace` rather than `-p add-core`: the scenario, replay, and
# runtime-inspection crates are part of the ADD lane and must stay executable.
cargo test --workspace --manifest-path "$ROOT_DIR/Cargo.toml"

echo "Building ADD RPG bundle..."
npm --workspace @aedventure/add-rpg run bundle

echo "Testing the ADD RPG pure helpers..."
# These live in `main.ts` until recently, which meant a unit test of
# `hexRouteDistance` required booting the whole app. Now that they are modules,
# the test is plain node against the build output the step above just produced.
node "$ROOT_DIR/apps/add-rpg/test/add-cells.test.js"
node --test "$ROOT_DIR/scripts/campaign-map.test.mjs"

echo "Running ADD RPG smoke..."
npm run smoke:add-rpg:built
npm run qa:renderer:built

echo "Checking ADD RPG frame budgets against a real browser..."
# The `phaser.*` budgets in performance/add-budgets.json were previously only
# ever compared against literal numbers in a hand-written trace fixture, so they
# could not fail on a regression and no gate ran them. This measures real frame
# cadence in the built app in Chromium and exits non-zero on a breach. It reuses
# the bundle the smoke just exercised, so it costs no extra build.
npm run qa:add-rpg:perf

echo "Checking ADD RPG asset budgets..."
# Both cold starts and every pack have the same limits. Include the
# combined size as a separate measurement and exercise interrupted loads.
npm run qa:add-rpg:size:test
npm run qa:add-rpg:size:built
node scripts/campaign-download-smoke.cjs

echo "Verifying private multiplayer, resumable saves and living-world campaigns..."
npm run check:living

echo "ADD lane verification passed."
