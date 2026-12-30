# Verify one journey end to end

Use this page for changes to a place, activity, travel price, item or authority over a settlement in Chapter I. Read the [expedition contract](../../../../docs/expedition.md) and [audit](../../../../docs/expedition-audit.md). Treat an implemented system, a fictional proposal and a missing source as different statements.

## Put one place on the map

* Name the physical place, who lives there now, what leads the Hero there, how a player recognises the site and what changes when they leave. Check the [data register](../../../../apps/add-rpg/public/expedition/sources.txt). A Wikidata QID supports a historical name. Record the separate story source for a scene there. Try `npm run content:explain -- item.manifest` and `npm run content:explain -- recorder.grit`. If a page only inspires an object, say what was invented.
* Keep the agreed centre, boundary and 3 km pitch. The Studio has 127 cells in its starting disk. Outer save addresses are offset indices. Convert using the grid helpers before deciding whether two coordinates are neighbours. Test an inner edge, a negative column outside i8, a wet neighbour and an isolated land cell. A name or an old road grants neither access nor discovery.
* Where a 500 m survey exists, pick an actual dry entrance reachable from that district's anchor. Check six directions, a pan followed by an immediate touch, a pinch cancelled between fingers and a tap on the already selected location. Read the save after each. A map movement needs confirmation. One intended order must never arrive twice.
* Compare hidden, blurred, observed and remembered versions of the same view. Cover the approach, the edge opposite the Hero, the Studio before first arrival, an expanded Bubble, a collapsed Bubble and camera movement during reload. Measure the scale bar in the same projection as the terrain. Separately time movement in both browser engines without a competing build.

## Price the action twice

1. Ask the worker for the quote. Determine which tile pays each step. A 3 km edge costs one world hour, 60 travel units and about one real second at the selected playback speed. A 500 m edge is one sixth of that. At ordinary power, moving under cover for one hour recovers the same amount as waiting one real second. Check the six-hour initial reserve, the one reprieve and the revealed budget separately.
2. Commit from the original position. Compare the save with every promised amount, including caps, rounding, credit paid to a full store, and the safest way back. Repeat the old command, change the worker or price and try an interrupted route. Verify no second reward. A negative decision needs to leave the player with a legal next step.
3. Split the same elapsed time across a save, an absence and live shifts. Defensive Watch cannot spend a delegated budget or decide a quarrel. Verify paid work, an active cue, an unstaffed fire, a grant with one unit of headroom and an interrupted shortfall. After retuning, check the signatory's previous name and portrait, current successor and the terms that really survived.

4. Split a return exactly at arrival, then one second beyond it. Charge travel to the departing crew before settling the return. Only the time after arrival can reduce a new recovery timer. Compare one long tick, split ticks and a restored return leg. Once recall starts, read the committed job’s remaining time because the preview can clear.

5. For a timed benefit, compare the quote with the reward just before expiry and exactly at expiry. Fill the recent event history with unrelated events and reload. The same benefit should survive until its deadline, even when its original receipt has disappeared. Check a different recipient or location for accidental sharing. Verify ordinary travel and rescue both advance the deadline by the quoted travel cost.

## Break the supporting systems

* Start from the isolated route. For example, reload a letter before opening the town. Each shared component must import its own essential styles. At 320 px in French, test overflow, hit targets, centre point obstruction, long names and the next row in a sprite sheet. Block the art request. A readable choice and exit must remain.
* Restore a good save over a damaged autosave, then open a second tab while the confirmation is pending. A superseded confirmation cannot overwrite a newer slot. Repeat without IndexedDB. A verified history entry means the independent runtime accepted its payload.
* Run `npm run qa:expedition` after rebuilding. Add `-- --chromium` or `-- --webkit` for one browser. Add `--full` for extended cases. Use `--only expedition,orders` for side-by-side movement and automated plans in the selected browser. Record the exact build, settings, per-case process status and the first violated invariant. Shell logging must capture the child's exit code before invoking a clock or formatter. Reproduce timeouts alone and retain evidence of both outcomes.
* Report map addresses, reachable land, surveys, hand-authored finds and procedural sites separately. A fast title is one metric. Publish transfer figures for entering the map and all packaged assets too. Keep failing budget thresholds visible.
* When two lazy screens import a component, check whether the build emits a separate chunk. Assign each new chunk to exactly one pack in `scripts/add-rpg-packs.cjs` and cover its hashed filename in `scripts/add-rpg-packs.test.cjs`. Verify ownership and size limits against the built game as well as the fixture.
