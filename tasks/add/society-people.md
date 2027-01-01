# The teacher belongs to a place

## Player outcome
Come back to the Fifth Bucket and recognise who taught a younger resident. A respected elder can teach even when heavy gathering has ended. A poor season can interrupt that transmission. A novice needs to learn before contributing a discovery.

## Authoritative layer
The [capability map](../../docs/add-capability-map.md) and [living traditions](../../docs/living-traditions.md) place the common individual rules in the Rust campaign. The settlement compiler supplies each person’s fixed identity and inherited dispositions. Local shifts settle work, lessons and innovation against those profiles. The existing bilingual Life here panel reads the resulting copies, teachers and authors only on a visit. Keep the sparse authored record as the only save authority.

## Affected content IDs
All authored residents and local methods. The example is river.town, river.lou, river.pip and method.reed_filter from river.commons. Legacy reference is the existing [settlement guide](../../docs/settlement-authoring.md). No new IDs.

## Acceptance scenarios
1. Order a knowledgeable elder to teach during a food shortage. No apprentice gains a method or edition. Restore supplies and see the same teacher recognised.
2. One teacher and a fresh pupil cannot finish a publication on their first shift. A later shared shift can do so. The first source survives later copies.
3. No teaching from a missing practitioner even when an old copy remains. Visiting, split time, a reload and unseen time agree.
4. Refuse ambiguous teacher identifiers during compilation. Preserve whole-school authorship and local household secrecy on a valid visit.

## Focused verification
Run `cargo test -p add-core --lib campaign::composition::society` and `cargo test -p add-core --test world_packs`. The built settlement browser replay covers the same village and its two dungeons.

## Acceptance evidence
Two denial scenarios failed before the change. An elder taught during a shortage and two residents with old copies advanced an edition with no living holder. Seven focused settlement tests passed after integration, including pre-contact continuity, a split calendar, a reload after an elder’s lesson, an apprentice’s 16th birthday, the contrasting school and a first publication within twenty ordinary shifts. All nine compiler tests passed including the ambiguous teacher rejection. The player-facing check is the Life here panel in the existing settlement browser replay.

The school compares the widest spread in curiosity or sociability among teachers who hold the current edition. A matching group favours the most practised hand. A group with contrasting dispositions favours the most curious experimenter. A successful lesson settles at the end of the shift. The pupil can use that knowledge from the following shift. A missing edition remains in the historical record and requires a living demonstration to spread. A place that loses every practicing holder still needs a future recovery story.

## Likely follow-up
Author richer conversations about why one family improves a recipe and another experiments with it. No change to geography or travel costs.

## Scope guard
One campaign, existing content pack and shared rule set. Keep work tied to local shifts. No new polling or legacy runtime dependency.
