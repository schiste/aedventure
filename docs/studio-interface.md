# The quiet Studio

## Player outcome
Step into a silent room, follow the sound under the floor, then hear the Crystal for the first time. At each step see a passage and its decision together. Keep the hero, next move and map instruments clear of the page.

## Authoritative layer and affected content
Use [routing](add-capability-map.md). The add-core chapter owns the opening, crystal, Play, production and Bubble. Keep the Studio sight ring, fear and the [six 3 km decisions](hex-world.md) intact. In 4067c9c the trip from Bresme (6,0) to Studio Echo (0,3) cost six game hours. One more click on Play could grant up to four Bassline before investigation. The legacy phase-0 simulation and construction.removing_moss give the first *unattended* output after clearing the Crystal. Legacy staffing could start earlier. For Chapter I use completion of that same project for both staffed and unattended sound, the drum and Bubble growth. Keep Quick start as the explicit tutorial skip. Story belongs in add-content. The Chapter I interface owns layout and reads the worker's facts.

## Scenarios and focused verification
On the normal route, inspect before moving. No Bassline, play, coverage outline or Bubble forecast on arrival, through investigation, exploration or during cleaning. Test interruption, reload and offline time. After cleaning, immediately see that the drum increases stored Bassline. The next decision is gathering Stone or restoring the Studio. Compare expanded and folded pages on short phones and desktop. Show the controls and scale in the lower right of the usable map, including with a tall sheet. Leave access to details and preserve story agency and physical controls at both zoom levels.

Run the shared design checks, chapter Rust tests, Studio, prologue, interface and mouse browser checks, then verify the combined build. Follow up on physical phones and ask a new player what will happen on the next beat.

## What the two starts mean

- **New game** starts with a buried Crystal. Lift the floorboard, follow the wire and remove the moss. Finish construction before displaying Bassline, the drum, the Bubble boundary, orders or recordings. Studio sight still extends to its six neighbours. Only the Studio hex gives shelter during this phase. A pre-update save with unfinished cleaning loses any premature Bassline, Bubble progress and drum cooldown on load.
- **Quick start** is an explicit setting for skipping the Studio tutorial after walking the road. It retains the earlier short route. A later cycle and the classic game also retain their own production rules.
- **Beat the drum** and **Battre du tambour** trigger the original play command. A single strike adds up to four Bassline, never beyond storage capacity. The cooldown lasts twelve seconds. Assigning the Hero to the Crystal is a separate continuous job.

Compare [legacy phase zero](../legacy/add/documentation/phase-0-simulation-spec.md), [onboarding beats](../packages/add-content/src/content/story/arcs/base-onboarding.ts) and [the Studio implementation](../crates/add-core/src/simulation/campaign/opening.rs). The new unified start time for both forms of production is a Chapter I decision.

## Adding a Chapter I control

Use the [shared library](../apps/add-rpg/src/browser/campaign/design/elements.tsx) anywhere under the chapter entry. A feature supplies behaviour, translated content and state. Compose existing primitives inside the feature. When a new reusable variant is needed, add it to the library first. All map drawings use the same SVG primitives. Canvas rendering and illustration coordinates are artwork.

```tsx
import * as UI from "./design/elements"

<UI.Primary disabled={!ready()} onClick={act}>
  <UI.Strong>{title()}</UI.Strong>
  <UI.Hint>{duration()}</UI.Hint>
</UI.Primary>
```

[Tokens](../apps/add-rpg/src/browser/campaign/design/tokens.css) define the spacing scale, colours, type steps and radii. Use the same safe-area edge for dock and page, the page gutter to align text and controls, and a 44 px minimum for the primary controls. Fluid margins can interpolate between approved endpoints. Use [geometry bindings](../apps/add-rpg/src/browser/campaign/design/geometry.ts) for data-driven dimensions such as progress, the live map scale and camera transforms. Keep stylesheets inside the shared design directory, including the ones loaded on demand.

The [source check](../scripts/campaign-design-check.cjs) scans every Chapter I feature, including unopened routes. The Vite build, dev server, ADD UI profile and repository verification all run the check. It rejects intrinsic JSX outside the shared library, direct DOM styling, unmanaged stylesheets, unknown classes, raw spacing and common styling escapes. Run `npm run design:check` and `npm run smoke:layout:built` after a change. The latter requires a built game. Repeat with `-- --webkit`. Review the actual pixels as well. A valid token can still put a button under a long line of French.
