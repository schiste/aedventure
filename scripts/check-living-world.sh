#!/usr/bin/env bash
# Requires the same fresh app bundle as verify-add-stack.sh.
set -euo pipefail
cd "$(dirname "$0")/.."
npm run world:test
node scripts/shared-world-smoke.cjs "$@"
node scripts/game-storage.test.mjs
node scripts/game-entry-smoke.cjs "$@"
node scripts/campaign-resume-smoke.cjs "$@"
node scripts/campaign-frontier-smoke.cjs "$@"
node scripts/campaign-town-smoke.cjs --musician "$@"
fixture_dir="$(mktemp -d)"
trap 'rm -f "$fixture_dir/census.json" "$fixture_dir/large.json"; rmdir "$fixture_dir"' EXIT
CENSUS_FIXTURE="$fixture_dir/census.json" node scripts/campaign-region-smoke.cjs "$@"
WORLD_FIXTURE="$fixture_dir/census.json" node scripts/world-content-smoke.cjs "$@"
WORLD_FIXTURE="$fixture_dir/census.json" node scripts/settlement-smoke.cjs "$@"
node scripts/campaign-census-bench.cjs "$fixture_dir/census.json" "$fixture_dir/large.json"
node scripts/shared-world-economy.test.cjs "$fixture_dir/census.json"
LARGE_CAMPAIGN="$fixture_dir/large.json" node scripts/campaign-resume-smoke.cjs "$@"
