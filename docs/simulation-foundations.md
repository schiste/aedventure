# Chapter I simulation brief

Players can trace why a harvest, expedition or encounter ended as it did. A guide's fresh survey can improve a local harvest. The Studio keeps its history across retuning.

Rust in add-core owns elapsed production time, identities, event evidence and rule evaluation. The protocol and Recordings panel display resolved results. Balance lives in add-content/simulation.json. Existing families include town-crew, hearings, relay sites, equipment and horizon cells. No new narrative IDs. Reuse the narrative knowledge model and existing Chapter I saves.

## Acceptance

- A completed guide investigation informs the Hero. Only that cell gets a fresh report bonus. Expiry removes the bonus even after reload. The permanent survey remains.
- Offline time respects orders and never completes active work or attacks. Equal deadlines settle in campaign_tick order.
- A [Tuning](crystal-tuning.md) retains historical evidence, seat holders and generations. Test retirement independently. No reward or event for a rejected command.

Run `cargo test -p add-core --lib simulation::campaign::` and typecheck apps/add-rpg. Follow up by balancing report duration against field travel and testing late saves on mobile.

## Tuning and extension

For inherited aptitude, culture, teaching and population scheduling, see [simulation scale](simulation-scale.md).

Edit `packages/add-content/src/content/simulation.json` and rebuild the game. The Rust engine reads the embedded policy once. Existing saves resolve new quotes against that policy. Already learned reports keep their saved expiry.

| Area | How to change it | What to preserve |
| --- | --- | --- |
| Clock | Each away order sets a maximum absence and a production fraction. Watch adds time per spring. Add relative deadlines in `engine/clock.rs`. | Schedule only running tasks. Charge travel and rescue once through `travel_time`. Travel ages reports without creating production. |
| Survival | Tune strain per step, guide traits, wound timers, meals and rest in `survival`. | Both offers and returns use the same recovery rate. Partial rest survives saving. |
| Modifiers | Collect sources in `Modifiers` and resolve once to a `Calculation` receipt. | Repeating a source replaces its value by default. See the [module guide](campaign-modules.md) for phase order and other policies. |
| Knowledge | Record the observer and subject. Pass evidence through `relay` to an intended recipient. | Retelling reduces fidelity and preserves the original deadline. Permanent survey state lives in Horizon. |
| Identity | Use a seat and generation for people, cycle and site for settlements, cell for colonies and the saved serial for gear. | Preserve serials on reorder. Legacy serials use the original append order. Keep historical references distinct from current links. |
| History | Add an outcome at the point of commitment, then update the protocol and both Recordings translations. | Significant entries move into the archive. A routine cause number can outlive its entry. Never compute a payout from the visible list. |

The initial balancing choice gives a guide report 600 simulation seconds and one additional grade, capped at three. A personal survey records first-hand knowledge without that bonus. The history keeps 48 events locally. These are starting values for playtesting.
