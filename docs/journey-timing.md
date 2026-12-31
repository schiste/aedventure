# A walk you can follow

## ADD brief

**Outcome.** From Studio Echo, press Down and Right together. The Hero should follow one southeast edge, take about two seconds to get there and spend exactly one game hour. A tap and an arrow should have the same cost. A player can read Bubble reach and the current input mode at once.

**Authority.** The [world contract](hex-world.md) and [continuous map](continuous-world.md) still govern scale and play. Rust owns the ordered path, charge, access, exposure, claims and save. The browser's `campaign/travel.ts` owns the timing of a manual order. The worker checks the command at arrival and can refuse it if its quote has changed. See the [capability map](add-capability-map.md) and [discoveries](discoveries.md).

**IDs.** Chapter I, Hero, tile.base_core, tile.survivor_cave, crossing.go, foot.move, foot.local, foot.discover, travel, repeat, share, keep and return. Existing coordinates, saved keys and the offline policies keep their meanings.

**Acceptance.** Opposite arrows spend nothing. Down and Right in either order cost one step. Pressing another arrow, tapping again or holding a key during travel cannot start a second order. Inspecting, opening or dismissing the menu and changing orientation do not buy a move. A blocked road must still deny access at ring two. At ring three the protected approach and the return each cost six hours. Resuming a current save keeps the same crew and coverage.

**Verification.** Run `npm run smoke:pace:built`, `npm run smoke:input:built`, `npm run smoke:landscape:built`, `npm run smoke:interface:built`, `npm run docs:check` and `npm run verify`. The built journeys also accept `-- --webkit`. Follow up with physical keyboards, iPhone touch input and a player trying to read the local step at normal speed.

## One movement decision

| Order | Game cost | Default playback time |
| --- | --- | --- |
| Local dry edge | 500 m, 10 minutes | 0.8 seconds |
| World edge or opening road | 3 km, 1 hour | 2 seconds |
| Two world edges | 6 km, 2 hours | 4 seconds |
| Studio to Bresme along the short road | 18 km, 6 hours | 12 seconds |
| Emergency return | Twice the ordinary cost and one scar | 4 seconds per world edge |

Each departure snapshots the walking speed for the progress bar and animation. Use the cost of the quoted route, including detours. The existing game clock has 60 units per game hour. The Studio, automation, crew and offline simulation retain their independent timers. Leaving the grotto costs no time. Each of the six road steps needs a decision. Settings offer one, two or four seconds per world hour and remember an explicit choice. At the two reading speeds each 500 m leg takes at least 0.8 or 1.6 seconds respectively, both near home and on the outer survey. Automatic itineraries allow one or two seconds between legs. The one-second test setting retains exact scaling including 1/6 second per local dry edge and a 270 ms itinerary pause. Accelerating production or changing the injury model would change the balance and invalidate earlier saves. Rendering frames and receiving the worker reply can add latency to the target.

A short single key press resolves on release. Holding an arrow for 120 ms commits that direction. Press a second arrow within that window for the corresponding diagonal. Opposite pairs cancel. The keyboard latches the chord until release. Repeats and new movement orders during transit are discarded. Left and Right cover the horizontal edges, Up and Down alone alternate diagonals, and Shift changes the preferred diagonal. At the edge of a detailed parent, the local keyboard stops. Select another world hex to travel on the larger scale.

During a manual move the Hero follows the quoted points and the place actions wait. The next step unlocks on the corresponding worker reply. Reduced motion keeps the wait and skips the interpolation. A reload before submission returns to the departure. A completed turn is charged and saved once. Ordinary idle time still runs where the chapter allows it. A route across an unsafe boundary still asks for the existing confirmation.

## Screen review

| What I need now | Where it lives | What stays available |
| --- | --- | --- |
| Can the Studio support this route? | Bassline and Bubble share a readout with income, ring, threshold and contraction. | Touch it for full reserves, caps and production. |
| Will my tap move me? | Taps select a place, including a repeated tap. Walk confirms the quoted cost. | Arrow keys take individual steps. The eye or I switches the arrows to inspection. |
| Where am I? | The target finds the Hero. The frame toggles the overview. The ruler tracks the camera. | Zoom reveals sites in place. The magnifier has the detailed land and water survey and source references. |
| What can I do here? | The selected place owns its text, decisions, risks and return. | Expand the caption for more field information. The close button frees the map. A lead appears after a discovery or when its action is locked. |
| What happens when I leave? | The flag opens orders and the book opens the journal and portable saves. | The three-dot menu holds Belongings, local saves, settings, tools and control help. Dismissing it cannot send a movement command. |

Older design passes are recorded in [the integrated audits](design-audits.md). The camera, 127 world cells and the 25 detailed parents remain one world. Geographic names yield space to the hand-drawn local markers. The player can still inspect the empty yard before the first residents arrive.
