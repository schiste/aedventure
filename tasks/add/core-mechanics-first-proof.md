# G0 · Protect the first journey before changing the simulation

## Player outcome

Follow the planned route with deliberate steps, understand why leaving it is impossible, reach a silent Studio, then see how producing or spending Bassline changes the first opportunity to recruit. Resume safely if interrupted. This is the first implementation brief in the [core plan](../../docs/core-mechanics-plan.md), covering G0a–e in the [backlog](../../docs/core-mechanics-backlog.csv).

## Authoritative layer

- Keep movement, fear, discovery, activation, saved state and recruitment in `crates/add-core/src/simulation/campaign/`. Record the current command order and accepted results before changing simulation code.
- Use current `apps/add-rpg/src/browser/campaign/` projections and the shared design components to check what the player actually sees. Use the existing campaign worker, browser smokes and `scenarios/add/` for test evidence.
- Keep replay capture separate from production data. An expected failure must exercise the real command validator. A disabled button alone cannot establish that the rule holds.

## Affected content IDs

No new gameplay IDs. Cover `tile.survivor_cave`, `tile.base_core`, `structure.base`, `structure.crystal_circle`, the seven road positions, crossing diary, map and quick slot, Studio introduction, first crew, field policies and Tuning phases. Read the [playable map](../../docs/hex-world.md), [activation rules](../../docs/studio-interface.md), [original specification](../../legacy/add/mechanics/specifications.md) and [mechanics audit](../../docs/expedition-audit.md). Treat the current six-edge walk as authoritative.

## Acceptance scenarios

1. Start the normal opening at (6,0). Open the leaflet and try a dry non-route neighbour. Assert a local warning with unchanged position, knowledge, time, balances and next random draw. Closing and reopening the menu and leaflet preserves the pending step.
2. Select then confirm one edge. Save halfway along the route. Resume, attempt an arrow chord and finish deliberately at (0,3). Verify six decisions, 18 km, six game hours, diary progression, arrival-side reveal and exactly one release from fear. Inspect a wet boundary and a 500 m district separately.
3. Before investigation and while cleaning, advance time and reload. Assert no premature production or Bubble. Confirm the first audible and visual beat only after cleaning. Exercise the explicit quick start separately.
4. Attempt recruitment with two contiguous protected road steps and a detached third. Reject it without charge. Restore three contiguous steps. Recruit once, note the person and expense, then load the result. The crew count and receipt must agree.
5. Collect additional current saves immediately before and after a turn, a petition, a vote and each phase of a voluntary Tuning. Reload a dangerous room with a pending action. Observe the same actor, obligations, next outcome and authorization. Record gaps as failing cases for G1 instead of changing expected outcomes.

## Focused verification

- First run `cargo test -p add-core --lib campaign::crossing`, then `cargo test -p add-core --lib campaign`.
- Build the current game using the existing [verification loop](../../docs/add-agent-verification-loop.md). Run `npm run smoke:prologue:built`, `npm run smoke:crossing:built`, `npm run smoke:input:built`, `npm run smoke:menu:built`, `npm run smoke:studio:built`, `npm run smoke:opening-arc:built` and `node scripts/campaign-region-smoke.cjs`. Add missing assertions to existing flows.
- Check EN and FR on 320, 375, 390 and desktop layouts in Chromium and WebKit. Include one interrupted gesture and a landscape rotation. Compare screenshot, worker response and serialized state. Complete integration with `npm run check`.

## Acceptance evidence required before completion

The [working implementation](../../docs/world-implementation.md) records current scope and outstanding device evidence. The Chapter resume smoke reproduces the interrupted worker interval, pauses the resulting report across reload and checks that another writer cannot replace it. The download smoke exercises the Grotto before and after the first checkpoint. The long-campaign branch repeats missing-pack recovery with the funded regional fixture. These are replayable generated cases. The full set of fixtures below is still open.

- Retain the seed, save and content versions, ordered commands, granted time, expected state and the denied command's reason for each fixture. Use generated test worlds only.
- Record command results against the implementation revision, including any pre-existing failures. Attach phone and desktop captures of refusal, first reveal, quiet Studio and the first connected route.
- Record physical-device gaps, unsupported interruptions and any nondeterministic ordering. Keep G0 open if an accepted order is duplicated or the opening spends time without consent.

## Likely follow-up

G1a compares a single credited interval with split and interrupted advancement. G1b maps existing roster and household slots to stable people. Use the same fixtures for both changes.

## Scope guard

Extend the existing ADD game and test flows. Preserve the current Rust and content ownership. Keep legacy evidence outside the live dependencies. Exclude new campaign features, production save migrations, timing changes and budget changes from this first brief.
