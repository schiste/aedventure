# The second pair of apprentices

## Player outcome

Raise apprentices, help them reach adulthood on paid shifts and keep their identities through their own succession. The people who retired can still teach what they learned until they leave. A different person taking over a household starts without its predecessor's strain or memories.

## Authoritative layer

The [capability map](../../docs/add-capability-map.md) and [living traditions](../../docs/living-traditions.md) place inherited dispositions and apprenticeship in the Rust campaign. The rehearsal notebook and household controls display the saved pair, their kin and actual lessons. Use the same disposition draw as authored settlements. Keep the generation on both household and band IDs.

## Affected content IDs

Existing Town Rehearse, Foster, Teach, Succeed, Apprenticeship, method.turns, Crew, practices.json inheritance, households and chair lines. Legacy references include the family arrangements in legacy/add/lore/factions/the_unplugged/faction_id_card.md and the population study. Selection rules for the game are proposed balance.

## Acceptance scenarios

1. Reversing the carers gives the same children attached to the same household keys. No arrival or reload may redraw a disposition. A stale parental key cannot start another family.
2. Before maturity, succession fails. An absent or hungry carer suspends progress. An eligible pair can resume and succeed in either order. The next pair has the correct second-generation kin.
3. No lesson or opinion comes from genetic inheritance. A third generation can consult a still-present first-generation teacher after reload. Migration removes that possibility.
4. Only the incoming resident can use the successor's identity. Neither a field injury nor a commitment to an unfinished evening project transfers. Tuning keeps living musicians.

## Focused verification

Run `cargo test -p add-core --lib campaign::town`. Check the first teacher, family, source and exposure across reloads. See the integration PR for browser evidence and size measurements.

## Acceptance evidence

All 90 town tests passed, including the four [lineage scenarios](../../crates/add-core/src/simulation/campaign/town/learning/lineage.rs). At the halfway point of paid growth each sibling can learn one technique that their own carer knows and the other does not. This initial balancing proposal picks the lowest eligible catalogue bit. The test holds the children and their lessons fixed, then adds a second trade to the carers. With the same lessons the school moves toward refinement in one case and experimentation in the other. The pupil retains the demonstrated edition across reloads. A grandparent's later edition requires another encounter. A retired teacher who has left cannot be used from a stale record.

A band chair with recorded lineage but no saved predecessor profile uses that line's founder as the available reference. Tuning keeps the living roster intact. The close-up player controls and browser checks are part of the integrating PR.

## Likely follow-up

Connect contact between remote relatives to additional mentoring opportunities and test the experience of watching a first child mature on a phone.

## Scope guard

This remains one campaign with no extra payroll, world-wide scan, live legacy requirement or forced generational change on Tuning. A household represents carers. Their relation carries no claim about historical ancestry.
