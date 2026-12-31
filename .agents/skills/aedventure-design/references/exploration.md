# Make an opening worth crossing

## Prove the route

Read the [playable world contract](../../../../docs/hex-world.md). Verify the first camera against Studio (0, 3), Bresme (6, 0), the full game's terrain and one-hour adjacent steps. Before accepting a shortcut compare its charge, exposure, final position and discovery trail against those same manual steps. A shortest walk uses six steps and covers 18 km. A phone layout can change the camera. It cannot remove a step. Keep old non-hex journal entries marked as historical and check a reload mid-route.

## Separate the object from its shortcut

For a map or keepsake, identify who made it, what they could know, and what the hero has added. Check annotations against the actual fogged route at phone size. A rumour cannot unlock a destination. Inspect the item from the shortcut and from the bag. Fold it back to the same selection, then reload immediately before and after the first acquisition. Verify an alternate start which never awards that item. See [the leaflet replay](../../../../docs/fan-map.md).

## Preserve what the game is about

Read the [creative direction](../../../../docs/add-creative-direction-interface.md), [Hero's origin](../../../../lore/characters/the_hero_origin.md), [home and region](../../../../lore/locations/touraine/README.md), [Studio](../../../../lore/locations/touraine/studio_echo.md) and [original intro](../../../../packages/add-content/src/content/cinematics.ts). Check the status of each source. A draft can suggest a texture. It cannot overturn an established event. Compare the last two releases and the earlier playable loop. Look for an action or an emotion that a previous improvement displaced. List it before cutting anything else.

In this chapter the player leaves people who need space, crosses the reach of silence and claims a place where others could live. A large painting alone cannot do this work. Protect four things through every simplification.

| Promise | Evidence on screen | Counterexample to try |
| --- | --- | --- |
| The landscape goes on without me | A visible horizon, a home, an unknown and a named destination with physical separation | Remove labels. Does the composition still suggest a way through? |
| I am responsible for this crossing | The Hero occupies a place, the player picks a path and the world reacts | Try a side road while afraid. Then take the same action after arrival. Verify the rule changes at the stated moment. |
| What happened matters | An object specific to a person reappears after a journey | Mute audio, skip a stop, come back later. Does the game invent a memory? |
| I can live with my decision | A readable risk, safe alternative, pause and clear route back | Background the game, resume the same build, interrupt a step and repeat the same command. Check for double rewards or a stranded Hero. |

## Direct scale, attention and time

1. **Establish home.** Let the player see the inhabited place, a human obligation and the thing that keeps it alive. Give a name to someone who would notice a departure. Avoid a wall of backstory.
2. **Cross the edge.** Use the player's first deliberate input to alter sensory evidence. A beat dies at the last door. A figure crosses an exposed stretch. Locate the new silence in words or a static mark too. Never rely on forced autoplay, countdowns or a sound switch.
3. **Teach the boundary.** Mark the next turn. Let the player test the verge safely and learn why the Hero refuses. Delay branching routes until the restriction lifts. After arrival, preview distance, risk and benefits before the player commits.
4. **Leave space after loss.** Give an object a job first. When its owner is gone, leave the job unfinished. Avoid loot for grief, a fake rescue fork, an achievement toast or expository dialogue over the reveal. Canon fixes the cousins' fate. Design agency around how the survivor returns.
5. **Pay off the journey.** Let the Studio change from a distant mark to a place the player can operate. Echo what they learned in a later visit, offer, route or journal. Keep the crossing available from an established save without resetting the campaign. Do not silently repeat a first-run ordeal after Tuning.
6. **Keep the world playable.** Keep the interactive map edge to edge. Place brief narration and actions together at the selected location. Fold the controls and test a route without ever opening a menu. Give the player a way to restore scale after a close-up. Represent selected, current, searched, impassable and at-risk positions independently. Keep the most relevant commitment reachable from the map without a tour through menus.

### Direct the map like a scene

Use foreground material to frame a traveler, a readable path in the middle distance and a landmark beyond. Preserve the same spatial relationships when artwork is cropped. Draw labels in the app. Keep art clear of the shortest translated choice and its touch target. Avoid disconnected rows of cards, generic progress dots and camera motion that loses the destination. On small screens recompose around the route. Hide a secondary counter before shrinking the journey. Use a single shared coordinate space for marks, hit targets, path and figure. Never turn a compressed fictional distance into a claim about a present-day road.

For fog of war distinguish the known outline, inferred signal and surveyed detail. Derive disclosure from saved travel, never a CSS reveal that leaks secret encounters through the accessibility tree. Motion may interpolate between verified states, but the model owns arrival. Reduced motion should preserve before and after. Reveal the result before the next march. A breath of quiet can be player-paced with no artificial wait.

## Test for lost meaning

Record one table per change. Compare the same seed, languages and views. Include the first phone frame before auto-scroll, the branch with the least text, the longest branch, a returning save and the first minute after reaching home.

| What to record | Why |
| --- | --- |
| First location, threat, relationship and possible destination | Tests orientation before optimizing conversion |
| First input that changes position and first lasting difference between routes | Detects a slideshow masquerading as navigation |
| Visible terrain height and width, tap targets, label overlap and camera framing after rotation | Protects physical scale even if a page fits |
| Time and decisions to useful idle income on direct and curious routes | Detects a cinematic tax on repeated play |
| Saved state at a fork, during absence, after reload, replay and Tuning | Preserves discoveries, people and lineage while the field recovers |
| Cost of the initial scene and optional art, raw and compressed | Protects the first visit on a poor connection |

### Observation protocol

Show an unfamiliar player the first screen for five seconds. Hide it. Ask where they came from, what lies ahead and who is missing. Restore the screen. Ask them to reach the Studio without coaching, then find their route again. Observe which landmark they use and whether they predict the cost of the detour. Ask a returning player to reach an upgrade directly. Record their words and the first action separately. An automated trace can disprove a design claim. Only players can tell you whether the return felt lonely, the discovery earned and the scale convincing.

## Transfer beyond the opening

Apply the same test to a cave exit, settlement split or the approach to Tours. What did that place cost to reach? What do the people expect? What can the player change by taking the longer way? If the answer is always a larger number, change one relationship, route or resource decision. Do not expand the map solely to extend travel time.

## Turn the last failure into the next test

A simpler phone view once removed the crossing. Then one-click travel played the whole journey without any decisions. Test the [current route](../../../../docs/grotto.md) at the level of individual actions.

1. Begin in the inhabited grotto. Step outside. The painting and sound should change without charging an hour. Repeat silently.
2. Select the ford twice and try the ridge. Only a deliberate step toward the ford may spend an hour. Verify distinct refusals, preserved resources and the exact coordinates after every step.
3. At the gate check the Studio before and during the final walk. Reveal its full watch radius only at arrival. Test immediate freedom to walk off the road, then check permanent discovery and the journal after reloading.
4. Rotate a 320 px French phone before selecting a step and while reading a refusal. Keep the action reachable and the Hero visible. Test the same choices if the painting fails to load.

Run `npm run smoke:crossing:built` and `npm run smoke:crossing:built -- --webkit` on a production build. Set `CAMPAIGN_SHOTS` to an existing directory to inspect the threshold, the six stops and the return. The tests verify regular-sized text on simulated displays. Retain a human check for the meaning of the silence, recognition of the cousins and comprehension of the detour.

## Read the diary and walk with the mouse

Use the [diary regression](../../../../docs/lindquist-diary.md). A desktop test that substitutes Enter for a mouse click cannot establish that the route works by mouse. At 1866 × 900 in French, hit the rendered hex and its confirmation with real mouse coordinates. Check that the map tools do not overlap the distance and that the story sits underneath the hero. Repeat in English at a narrower desktop width and on a rotated phone. Try the same selection twice before confirming. Reopen the book mid-route, turn a page with the arrow keys, then take a step. Each action needs its own consequence.

Read three consecutive arrivals aloud. Give the absurdity a local source such as the Lindquists’ sacred greetings, the Council’s idea of volunteering or a specific creature. Let the speaker be entirely serious. Preserve the cousins’ deaths and leave room for grief. A running joke should change meaning when it comes back. Keep the line in the diary identical to the line on the map in each language. Never add a visit for an observation, an interrupted walk or a heading on the paper map.

## Walk into the fog

For the [arrival check](../../../../docs/arrival-light.md), sample both edges and the centre along the travel bearing. Repeat on a diagonal and outside the opening road. Capture video separately. A full screenshot mid-step can stall WebKit long enough to miss the end of the walk. Verify position, journal and saved discoveries independently of the picture. Check a refused move, a reduced-motion walk and an interrupted crossing before judging the result.
