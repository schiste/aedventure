# Let the player follow each footstep

## Player outcome
See Lindquist cross a hex before learning what is there. Have time to stop a long walk and distinguish the diary entry from the next offer.

## Authoritative layer
Rust owns routes, exposure, fog, local sites, sight and the game clock. Campaign travel, preferences and expedition own playback and dispatch. A pace change applies at the next departure.

## Affected content IDs
Existing crossing.go, foot.move, foot.local, horizon.local and horizon.itinerary commands. No new content or save fields. Consulted the legacy exploration rules in mechanics/specifications.md, the six road stops and docs/journey-timing.md.

## Acceptance scenarios
1. At standard speed a world hour takes two seconds. Each local dry edge lasts at least 800 ms. The same saved move costs 60 or 10 minutes respectively on all three settings.
2. A held key, interrupted journey or a pace change cannot skip an arrival. Changing zoom never grants discoveries.
3. Sight, earned place labels and subhex access respect the worker reply. The whole old road remains legible.

## Focused verification
Built pace, menu, arrival, zoom, crossing and sight smoke tests. Check core replay and production bundles with unchanged pack budgets.

## Acceptance evidence
In Chromium the real timer recorded 2016–2065 ms for four world steps, 820–833 ms for two local steps, and 4036 ms for the final two-edge walk. The second-leg probe observed the original sight and saved position before arrival. The French and English mouse walks opened the diary and the separate inspection disclosure without spending time. The 375 px phone test withheld Saint-Roch through a preview and Escape, then showed it on arrival. The opening arc, long town and landscape replays explicitly use the one-second test setting. They issue full six-edge commands with 12-second action deadlines. The pace, mouse, zoom, crossing and input replays use the new default. Physical iPhone timing remains a follow-up.

## Likely follow-up
Tune reading comfort with playtesters. No changes to the economics of offline time.
