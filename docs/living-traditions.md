# Who still knows the tune?

[People and inheritance](individuals.md) · [Task brief](../tasks/add/living-traditions.md) · [Simulation scale](simulation-scale.md) · [Authored settlements](settlement-authoring.md) · [The drummer's journey](musician-passage.md)

## Play it

In the Common Yard, train one resident in Staggered turns. Open the rehearsal notebook and give someone else a lesson. Select these two people under **Compare two people**. Try a rehearsal. Each attempt costs a note. With two good takes the pair can publish a refinement. Check the authors under **How the methods changed**. Have a third person who already learned Staggered turns take a lesson with one author. The original teacher stays on record. Only the people who learned the new edition benefit.

Change the experiment. Give the performers overlapping but different repertoires. Two people who both know Staggered turns can bring different experience of gardening and the forge. Their performances are less reliable but a heated nursery becomes possible. Even two people who learned the same parts may find different uses for them. Look for the school's habit after repeated successes. An unsuccessful attempt never establishes a custom.

On the river, meet the Fifth Bucket, learn the reed filter and return after a local discovery. Under **Life here**, find the author and the shift when the current local edition appeared. Spend a supply on the new weave when the council is at peace. The person who learned the original filter brings home a local adaptation. An independent experiment with the filter and the old nursery can still yield a wicking bed.

## Rules and boundaries

These numbers and effects are proposed game balance. They add no historical claim about the people of Touraine.

| What changes | When | What survives |
|---|---|---|
| Dispositions | Named births and authored family compilation use [one inheritance rule](../crates/add-core/src/simulation/campaign/town/inheritance.rs). The Studio has two dispositions and the river has three. | A fixed identity fixes the draw. Siblings differ even with identical parental profiles. Neither the teacher, the claim, the method nor an edition comes from this draw. |
| A claim | A witness repeats it or an experiment changes the evidence | A retelling retains the first witness. An edition does not prove an explanation. The notebook can still disagree with the performer. |
| Practice | A paid meeting, a teacher, a feast or idle time under [the authored conditions](../packages/add-content/src/content/practices.json) | Teaching copies only what the named generation holds. A first source survives later upgrades. Retired teachers can still teach while present. |
| A custom | Each successful Studio lesson, apprenticeship demonstration, set of good takes, a feast that transmits a technique, a returning adaptation or a local discovery | The tendency moves one step between −3 for refinement and +3 for experimentation. At magnitude two, compatible rehearsals gain one chance in six, up to six. Compatible river work gains one research point. |
| An edition | Two good takes under current tuning can refine a common method if no new catalogue entry is discovered. The pair must share the same edition. If nobody here holds a later one, specialists can reconstruct a recorded revision. | The archive keeps authors and generations even if every copy disappears. Reading the archive never grants a method. |
| River research | Local shifts with supplies and at least two eligible teachers with the current edition | Skill, inherited curiosity, local cohesion and contact contribute. A diverse school favours a curious author, a specialist school a practised hand. Every third stable cycle a holder can demonstrate the latest copy to another practitioner. |

The Studio uses two bit masks per practitioner. Each technique has one original and at most three revisions. Studio pairs can produce the first two refinements, leaving space for a return from elsewhere. The school stores up to three authorship records per technique. A holder's edition affects only jobs where that method has an effect. Musical editions also contribute to the band. The catalogue still controls the set of combinable methods. Housing and institution-level succession remain different from individual birth.

An authored rule can use `["adapt", "any", "method.reed_filter"]`. The current community must match the location and method. It must have been met, have stores, have published and retain a demonstrator. An eligible Studio pupil must be present in the register, know the method and be free of escort duty. The transaction rolls back its price if these conditions fail. The learner stores the source locally. The archive keeps the external teacher's stable key and discovery cycle. Outside the settlement, the local report withholds the school and resident records.

The census remains an aggregate simulation. It does not roll traits for every person on every shift. A relay or an authored community does not create an extra population pool.

## Verification

Run `cargo test -p add-core --lib campaign`. The paired school tests keep knowledge fixed and vary aptitude, then hold the people fixed and change custom. A second test retires an author, reloads, teaches both a successor and an older pupil and rejects a duplicate lesson. Another depletes a community one point short of discovery, restores food, then checks the author and the first recipient.

Run `npm run check` to exercise the French phone rehearsal, two-way learning, both dungeons, the political and workshop routes, interrupted delivery, pack ceilings and the shared world. [The settlement walkthrough](../scripts/settlement-smoke.cjs) forks a real visit to test the revised filter independently of the wicking bed.
