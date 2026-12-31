# Practice authoring

## Player outcome

A gardener can use knowledge from a metalworker to improve the roof garden. A neighbour can learn that invention, use it in the salvage yard or take it to another settlement. An elder who stops working retains the ability to teach. An inherited inclination, a taught practice and a claim about its cause are separate parts of a person.

## Authoritative layer

Edit [practices.json](../packages/add-content/src/content/practices.json). The Rust build reads this file and checks references and values. It produces compact tables for the simulation. The settlement, the guild and the quarry use the same local practice IDs. The browser builds titles and work summaries from the same data. The authoritative event and its receipt live in the simulation. Changing a translation leaves the computed outcome alone.

## Affected content IDs

| ID | How it can travel | Work it affects |
|---|---|---|
| `method.turns` | Training, individual study, teaching and letters to a quarry | Belfry, music and quarry |
| `method.brass` | Controlled comparisons or a lesson | School and music |
| `method.rest` | Mixed repertoire or archive | School, belfry and music |
| `method.return` | Specialist arrangement or a pupil at Bresme | Belfry and music |
| `method.mulch` | Field lesson, visiting teacher or exchange | Garden |
| `method.tempering` | A quarry witness or another practitioner | Forge |
| `method.warm_bed` | Mix mulch and residual heat | Garden and yard |
| `method.seed_bank` | Shared nursery and mulch experience, or an archive | Supply depot |
| `method.reed_filter` | Lou’s lesson at [the Fifth Bucket](../packages/add-content/src/content/world/river.pack.json) | Garden, and quarry if selected for outbound letters |
| `method.wicking_bed` | Combine reed filtration and mulch | Garden and supply depot |

All published techniques can travel through household teaching, archives, branches and private guilds. The notebook records the first guild sender when the household studies a delivery. A branch shows the names of the practices it holds. Quarry survey waves carry the configured outbound lesson. A paid interview can teach the correspondence method to the first resident at home who lacks it. The letter issue and contact number are attached to the discovery.

## Acceptance scenarios

1. Give the first gardener straw mulch. Let a second resident learn how to recover heat. The household gathering uses different inherited dispositions and the two methods to teach the first gardener how to build a heated nursery. The next garden quote and paid shift both increase by one unit on top of the original mulch benefit. These three work practices alone give no music bonus.
2. Teach the invention to the second resident. The record identifies the teacher and generation. A repeat spends no notes. The new pupil's yard benefits, and the original forge benefit remains available. Save and reload, then compare the receipt.
3. Give the two original techniques to an archive. Only one invention can emerge per exchange. A later exchange can combine nursery and mulch into a seed library. Two people can reproduce that second recipe if both know its prerequisites and their profiles satisfy the shared condition.

4. Meet Lou at the Fifth Bucket with a free household and at least two standing reeds. Pay one reed to learn the filter. Back at the Studio, bring that practice and straw mulch to a gathering with different dispositions, or take both to a branch with a reading room. The wicking bed adds one unit at either the garden or the depot. Both river techniques are original proposals.

## Editing the data

- Append new rows. Keep published IDs, `bit` values and row order stable. The ten published addresses run from 1 to 512. The next is 1024. The last of 32 addresses is 2147483648. Pass method IDs in pack expressions such as `["knows","any","method.reed_filter"]`. The compiler resolves each ID to the same unsigned bit used in saves, household lessons, guild deliveries, branch archives and census waves.
- A saved source occupies the same index as its authored row. Older four-slot records and records with eight or more slots expand to the current catalog length without adding knowledge. A child can inherit a disposition. To learn a method from a retired elder, the child still needs a lesson.
- A method has an ID, a power-of-two address, English and French titles, a map of job bonuses and optional performance and quarry contributions. A work bonus needs a rested worker at the matching station. Housing takes no worker.
- A combination names at least two distinct prerequisites and a result. Its channels can include `gathering`, `ensemble` and `archive`. Tables are evaluated in order. The first matching practice the recipient lacks is eligible. A gathering compares the first inherited aptitude. An ensemble compares repertoires and also needs a shared method, successful attempts and a paid note per attempt. A mixed pair pools its knowledge. A shared pair must both know all the inputs. An archive can study surviving records in either case.
- The inheritance table defines founder profiles, the range of traits, the feeding interval and the age at succession. The culture table controls reserve, trust, time between independent attempts and pair reliability. Stability permits experimentation. Knowledge never appears as a side effect of being born.
- To try a content-only variation, change the nursery's `work` to `{"yard":2}` and remove `archive` from its channels. Rebuild and compare the gardener and salvage worker. A reading room then needs a copy from a person. Adjust the expected scenario in a disposable test fixture when intentionally changing production rules.

## Focused verification

Run `cargo test -p add-core --lib -- town::learning traditions::tests branches::tests guild::tests census::tests`. With the content package built, run `node scripts/add-content-tools.cjs explain method.reed_filter --json` to see Lou’s lesson and the wicking bed in the reverse lookup. The table compiler tests reject malformed references, duplicate addresses, invalid channels, invalid trait ranges and missing translations. The household scenario also checks four-slot history migration, repeat lessons and actual payment.

## Acceptance evidence and follow-up

The 37 focused Rust tests passed. They cover history migration, the last available bit, a paid garden shift, succession, mixed practice, Bresme, guild deliveries, branch exchanges and distant quarry waves. The content registry tests and focused browser type checks passed. Expanding beyond 32 practices would require a new save and command representation. The current two-input acoustic experiment has its own measurement model and rumours.
