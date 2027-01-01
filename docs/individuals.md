# People, practice and inheritance

[Task brief](../tasks/add/individuals.md) · [Living traditions](living-traditions.md) · [Settlement authoring](settlement-authoring.md) · [Quarry orders](workshop-orders.md)

## A family experiment

At Studio Echo, pick two household members under **Compare two people**. Teach the first Staggered turns and the second a different practice. Raise the siblings. Both carers must be present and fed. Try the same family with the same two repertoires, then teach both carers exactly the same things.

At the eighth paid shift, each carer demonstrates one distinctive technique to the child who can succeed them. If several qualify, the first in catalogue order wins. If neither has a distinctive technique, neither gives this lesson. The notebook records each teacher and the edition they demonstrated. Watch while away, hunger and escort absence can postpone this moment. Lessons are opportunities during a life, entirely separate from the birth draw. These timing and balance choices are proposals.

At shift sixteen the children can succeed their carers under the existing apprenticeship conditions. They bring what they actually studied. A carer who invented a later edition can still teach it after retirement, until departure. If they resettle at a breakaway relay, contact and the local reading room matter. No Studio slot can continue taking lessons from the departed teacher by reusing an old number.

## One person in more than one role

The [individual rules](../crates/add-core/src/simulation/campaign/engine/individual.rs) are part of the existing Rust campaign. The game resolves a person's record when a decision or event needs it. A view contains one identity, two dispositions relevant to an exchange, life stage, acquired skill, known practices and availability. It has no payroll, inventory or separate save. The Hero remains distinct.

| Origin | Identity and continuity | Local responsibilities |
| --- | --- | --- |
| Common Yard and Crystal band | Seat plus generation. Band seats follow the household range. A teacher keeps this key after retirement or transfer. | Work, coverage, recovery, expedition and post restrictions remain with the original roster. |
| Authored community | World cell and permanent resident key. The compiler rejects ambiguous teacher keys across packs. | The pack supplies family and local occupations. The community clock settles tasks even before contact. |
| Distant workshops | Permanent census number in a separate namespace, including number zero. | Project one worker or a workshop of four. The aggregate calculation needs no permanent object per census number. |

A youth can learn and help, an adult can take on heavy work, an elder can teach and hold office. The current task and location still matter. The shared eligibility check rejects self-teaching, absent people, an unqualified teacher and a request for multiple techniques. A recipient must still need the technique or a newer edition. A rejected Studio lesson spends no note and changes no custom. A slot summary is insufficient evidence of an elder's presence. The Studio archive names local holders and their successors separately.

## Why the same practice can change

- **Inheritance** uses [one deterministic draw](../crates/add-core/src/simulation/campaign/town/inheritance.rs) at a named birth or when compiling an authored genealogy. Each parent supplies a value for each disposition. One value is expressed and can vary by one within bounds. A second can reappear a generation later. Studio siblings stay distinguishable. Reversing the selected pair cannot reroll the family. Knowledge, explanations, injuries and work commitments never travel through this channel.
- **Culture** changes after events. At a Studio lesson, different outside trades or a gap of at least two on either relevant disposition favours experimentation. Compare repertoires after accounting for the lesson itself. A more similar pair favours refinement. The school's direction stays within −3 to +3. A matching established custom and a teacher's practical experience can each give the pupil one proficiency point, up to six.
- **Knowledge** follows named people, editions and demonstrated techniques. An experienced elder can raise a pupil's proficiency without replacing the pupil's first source. Specialists with a shared earlier edition can recover one missing local edition per qualifying rehearsal milestone. An existing more advanced local holder, including an elder or an absent worker, blocks this shortcut. Reconstruction keeps the original authors. A lost base method still needs a source.
- **Local innovation** requires reserves and two qualified people with the current local edition. A new learner receives a copy after the work period and cannot publish it immediately. Comparison examines the widest difference in curiosity or sociability. No all-pairs search is needed. A school has to transmit each new edition to keep improving.
- **Distance** changes how much detail is held. Two paid local apprentices in a quarry can establish a technique that improves lean-ore work. A contact letter or a remote introduction cannot create that workshop custom. No census-wide update is required.

## Boundaries and checks

This change shares eligibility and learning across the four rosters. It does not create a population of fully simulated families in the census. Distant contacts still have one principal practice. Authored villages have declared families, local ageing and a finite population. A villager cannot yet take over a Studio household with the same biography. Band chairs and household jobs retain their own assignment rules. A new lifetime with only one recorded predecessor uses the founder pool for variation. Techniques and combinations still come from the authored catalogue.

The tests cover related and unrelated teachers, a missing local copy, two successions, a teacher who leaves, interrupted growth, role conflicts, a shortage at the river and a workshop after eviction. Run `cargo test -p add-core --lib -- --include-ignored`, `cargo test -p add-core --test world_packs` and the built musician, settlement and census journeys in `npm run check`.
