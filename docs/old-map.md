# The old map

## Player outcome
Leave Bresme with a reason to follow the road. Learn what is within sight, follow the folded map through the fog, and wake Studio Echo through the original first session. Save a branch locally and return to it.

## Authoritative layer
The [routing guide](add-capability-map.md) assigns road edges, walking, costs, early production and durable discoveries to add-core. The ADD worker hands the campaign projection to the browser. The browser owns presentation, camera, menu and storage slots. Add-content owns bilingual copy, map clues and their conditions.

## Affected content IDs
Chapter I, crossing, Studio Echo (0,3), Bresme (6,0), the mill, orchard, Crystal bands, fire pit, and first recruits. Follow [the world](hex-world.md), [first crossing](first-crossing.md), [discoveries](discoveries.md), the original opening cinematic and [legacy first session](../legacy/add/documentation/first-session-balance.md). The paper route, exact wording and new sight rules are chapter proposals.

## Acceptance scenarios
1. Reject a neighboring shortcut across fields without charging the Hero. Offer the next marked stop only. Save at the ford and continue.
2. Walk six 3 km turns from Bresme for six game hours. A previous build went from Studio (0,3) at 360 clock units to (0,4) at 420 on a down-right chord. Keep one hour per step.
3. Check sight before and after walking. Nearby land is indistinct, distant land hidden. Remember earned clues without granting access through the Bubble.
4. Save, leave, load, and resume the current journey. Run the new opening through recruitment. Check a small phone, a rotated screen, keyboard input and reduced motion.

## Focused verification
Run `cargo test -p add-core --lib campaign`, `node scripts/campaign-prologue-smoke.cjs`, `npm run docs:check` and `npm run verify`. Follow up with physical iPhone checks, first-time player pacing and dev-only admin gating.

## Playing the release

A new game starts [inside the grotto](grotto.md) on the world map. Choose **Step into daylight**. Consult Old map or open Belongings. The six red marks are the only way forward. Scared of everything voices Lindquist’s reasons for staying on the path. Backtracking, shortcuts and side trips remain unavailable until Studio Echo. Confirm each walk or use a directional key. The default playback takes a second for each game hour. Reloading retains completed steps within this build.

Investigate the Studio, explore the grounds, wait for the return, clear the moss, scavenge Stone, restore Studio Echo, staff Chorus, build the Fire Pit and tend it. The two arrivals from Bresme share a single invitation. The quoted cost is 56 Vibes and 12 Bassline, two bunks and at least three sheltered steps to the caves. One test strategy tended the fire for 220 seconds before returning to Bassline. The browser replay with Watch reports brought the pair home in 740.5 credited seconds, with a reload during cleanup. Wall time varies with assignments, exposure, drum strikes and offline limits. The legacy notes describe one recruit. This implementation preserves the chapter's pair and charges the first two catalog prices.

The Hero can see their current hex. Unexplored neighbors are blurred. Distant unknown terrain is hidden. Reaching Studio Echo removes the road restriction and adds a permanent view of the Studio and its six neighbors. Previously seen ground stays sharp with a light wash and retains its details. Bubble protection and sight have separate sources. Explore → Map notes explains the evidence. HEX_CLUES in add-content supports a story state, a road stop, an object, an event or a skill. Nine entries point at existing locations. The lamp and mill repair mark different places. The archive teaches chart reading. A clue never spends resources, overrides the travel quote or grants protection. Road preferences among routes of equal length and safety use the compiled OSM survey. Adjacent steps retain their original price. Consult [the geography notes](living-touraine.md) for what the data can and cannot establish.

The three dots open the same game menu at every stop and after arrival. There are three named local saves, autosave and previous-save recovery. Opening a named slot resumes at its saved moment. Autosave still applies the existing return rules. Settings → Quick start opts a new game into the earlier abbreviated Studio progression. A resumed game keeps its current stop. Pre-v1 builds can start fresh. This version uses a new local save key and leaves the previous version’s files in place. Admin contains local inspection and a temporary reveal. Dev shows worker activity and saved chapter fields. Settings controls language, audio levels, movement playback, reduced motion and story type size. It grants no server privileges. The reveal ends on reload. No cloud account is used for saves.

## Checks
Use `npm run smoke:menu:built`, `npm run smoke:prologue:built`, `npm run smoke:studio:built`, `npm run smoke:discovery:built` and `npm run smoke:pace:built`. Add `-- --webkit` to exercise WebKit. The older checks choose Quick start, with full-map display for cartographic and overview inspections. The first-time tests leave those settings off.
