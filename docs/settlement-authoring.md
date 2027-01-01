# The Fifth Bucket

## Find the spring

Walk the six steps from the Bresme grotto to Studio Echo. Restore the Studio, invite a crew and wait for them to arrive. From the Studio at (0, 3), select the watermill one hex southeast at (0, 4). Confirm the walk. It costs one hour of travel and covers 3 km. At La Pisseuse, read Odile's account and **take a turn on the kettle**.

The settlement fits the surveyed map. La Pisseuse is [OpenStreetMap node 8402919583](https://www.openstreetmap.org/node/8402919583), © OpenStreetMap contributors, ODbL. The community and its past are proposed fiction. The field diary already wondered who had to read the name at the council. The [meeting minutes](../lore/locations/touraine/fifth_bucket.md) answer that question.

Four people vote by hitting tin. The spring has the deciding vote. Pip heard it vote twice.

| First visit | What to look for |
|---|---|
| Open **Life here** | Inspect the reed bed, eels, local stock and who is working where. Come back after a few hours of world time. |
| Meet Lou | A Studio household can learn the reed filter. A worker who has the pattern can use the safer route through the grate. |
| Descend into the sluice | Choose three rooms. A stronger blow and a guarded blow expose you to different counterattacks. Retreat preserves the settlement. Exhaustion forfeits this expedition's reward. |
| Question the vote | After the sluice, follow Pip’s evidence and visit four rooms in the court. Compare the trade rulings before committing. |
| Give the council the spoons | Read the warning first. A party for the most persuasive resident can precede a petition. You can recall the mandate before the petition. A strike blocks ordinary trade and requires evidence from the sluice to resolve. |
| Take a lesson home | With two households of different aptitudes, learn reed filtration here and mulching from the Studio nursery. Hold a feast. A household can discover a wicking bed and retain the other participant as its source. |

**World design constraint.** [Settlements are very rare](settlement-scarcity.md). Bresme’s roughly 2,000 residents are a reference for a successful underground community. In 311 AS, underground metropolises hold 40% of humanity. Count residents once, even when several factions share a city. Smaller groups can be households, work crews or expeditions with a home elsewhere. A mapped village establishes a historical place. It gives no evidence that anyone lives there in 311 AS. The Fifth Bucket is a playable authoring test. Its proximity to Studio Echo sets no precedent for settlement density.

**Population check.** Each new community draws from the [opening population](absence-and-population.md#population-and-storage). The optional integer `headcount` defaults to the length of `residents` and must cover every named person. Extra headcount reserves population only. Only listed residents have individual behaviour. The optional `populationPool` is `other` by default. Use `metropolis` for an approved underground city. The compiler reserves Studio Echo and Bresme and refuses duplicate addresses. Each home counts once regardless of entrances or factions.

**Contact history.** Follow the [isolation and first contact rule](../lore/worldbuilding/community-classification-framework.md#isolation-and-first-contact). A place name on an inherited map grants neither a current census nor a trade route. Record what each side could learn, how the news travelled and when it last arrived.

**Two places to revisit before implementation.** The Fifth Bucket currently puts four people one step from the Studio. One option is to keep both dungeons and the spring there, with the household visiting from a deeper refuge. Another is to place the household and dungeons together farther afield. The [quarry survey](../crates/add-core/src/simulation/campaign/census.rs) currently doubles its reach from 128 up to 524,288. This engineering ceiling is over a quarter of the world population. An in-world survey needs a credible source for every person it counts.

## Build another community

All names, characters, site choices and dungeons in this example are in [river.pack.json](../packages/add-content/src/content/world/river.pack.json). It is a single drop-in file in the world directory. To build a second place, copy the file to a new name ending in `.pack.json`. Replace the `river.` namespace throughout, choose a reachable dry address and change each vault's address too. Two communities cannot share an address. Keep the existing method ID when the technique is the same. Add a row to [practices.json](../packages/add-content/src/content/practices.json) for a genuinely different technique.

A minimal pack is below. It is an authoring exercise. It introduces a cooperative with an old teacher, a learner and a food exchange. It does not ship as a second village.

```json
{
  "id":"copy.cooperative",
  "source":"Original exercise in the settlement guide",
  "settlement":{
    "id":"copy.home","location":[1,3],
    "name":["The Half Loaf","Le Demi-Pain"],
    "intro":["Two bakers owe a loaf to tomorrow.","Deux boulangers doivent un pain à demain."],
    "culture":["A loaf must cool before a vote.","Le pain doit refroidir avant le vote."],
    "period":60,"stock":12,"custom":40,"mandate":0,
    "practice":"method.mulch",
    "habitats":[{"id":"copy.garden","name":["The garden","Le potager"],"population":9,"capacity":16,"growth":2}],
    "residents":[
      {"id":"copy.mentor","name":["Irène","Irène"],"age":72,"genes":[3,6,9],"ambition":35,"loyalty":80,"skill":9,"knows":true,"habitat":"copy.garden"},
      {"id":"copy.baker","name":["Camille","Camille"],"age":24,"genes":[9,7,3],"ambition":55,"loyalty":80,"skill":3,"knows":false,"habitat":"copy.garden"}
    ]
  },
  "entities":[],
  "rules":[
    {"id":"copy.arrive","actor":"copy.mentor","when":[["gte","crew",1]],
      "story":["The bakery opens yesterday.","La boulangerie ouvre hier."],
      "label":["Leave a crumb","Laisser une miette"],"effects":[["set","copy.home.met",1]]},
    {"id":"copy.loan","actor":"copy.baker","when":[["eq","copy.home.met",1],["eq","copy.baker.knows",1]],
      "story":["The first loaf tastes of rain.","Le premier pain a un goût de pluie."],
      "label":["Share the loaf","Partager le pain"],
      "requires":[["gte","copy.home.stock",4]],"locked":["Leave them four portions","Leur laisser quatre parts"],
      "effects":[["add","copy.home.stock",-1],["add","supplies",1]]}
  ]
}
```

## Time and consequences

**Contact and history.** [The world advances before discovery](settlement-scarcity.md#the-world-advances-before-discovery). Authored communities work on the existing world calendar before first contact. Set the community’s `met` trait to 1 from an explicit meeting. Only a Hero at a contacted site sees private inhabitants and the local school. The opening journey and dormant Studio retain their existing gates.

A work period is 10 to 86,400 ledger seconds. The Fifth Bucket uses 60, the cost of a single adjacent crossing. Work progresses through ordinary ticks, walking, Tuning recovery and the time actually credited by offline policy. A saved deadline belongs to the settlement. Reopening its sheet has no effect on work. Commands that refer to a superseded period are rejected.

| Input | Consequence |
|---|---|
| `habitats` | Each has population, capacity and growth. Optional `seasonality` adds four seasonal offsets. A named `nursery` at or below quarter capacity causes losses instead of growth. All patches sample cover before any patch changes. A steward can reintroduce a depleted population. |
| `residents` | A person has a home patch, age, skill, ambition, loyalty and a practice. `genes` gives gathering, curiosity and sociability on scales of 1–10. A child may specify two older local `parents` instead. Each trait inherits independently with occasional one-step variation. Knowledge needs a lesson. |
| `work` | 0 restores free choice. 1 requests harvesting, 2 care, 3 teaching, 4 council work. Loyalty and ambition affect compliance. Before age 16 a resident helps with habitat care and can learn. Elders aged 65 or more can teach after retiring from harvesting. Nobody teaches an unknown technique. `task` records what they actually did. |
| `stock` and `custom` | Each person needs one portion per period. Scarcity shifts priorities, erodes loyalty and slows research. Shared activity and encounters with Studio knowledge strengthen local custom. |
| `research` | Two eligible teachers with stores and the latest local edition contribute skill and the difference in curiosity. The school also compares sociability. Each completed threshold increases `innovation`. The first two improve the return from habitat care. Authored choices can react to any subsequent discovery. |
| `mandate` | Starts at zero. Author a visible consent action with a clear warning. Pressure, ambition, attendance, food and loyalty control dissent. The first stage at 30 is a party. Then 60 opens a petition, and 85 can produce a strike. These are separate work periods. A long authorized absence can cross several. The pack decides the actual costs and remedies through `ballot` conditions. |

The author can read these properties in any standard expression and link through a declared relationship. A rule can change named traits, spend inventory or teach an existing household. A settlement's vaults share the same record, so a clear count can unlock an investigation and an environmental shortage can block a shortcut. See the [vault guide](vault-authoring.md) for tile and combat fields.

## Check the pack

- Run `cargo test -p add-core --test world_packs` for the guide examples, identifier validation, vault movement options, missing translations and malformed communities.
- Run `npm run verify:game` to compile the native content and browser runtime, then `npm --workspace @aedventure/add-rpg run bundle`.
- Run `node scripts/settlement-smoke.cjs --worker` for the Grotto, travel, authority, teaching, simulated periods, exhaustion, both vaults and the trial. Omit `--worker` to test tapping a map hex and reloading inside a room. Add `--webkit` to switch browsers.
- Run `npm run check:living` to replay the same tests with a real regional household fixture. `WORLD_DEMO` accepts a file path for exporting a portable example when `WORLD_FIXTURE` is set. The example uses a fixed date so restoring it also exercises the normal offline cap.
- Run `node scripts/add-content-tools.cjs explain river.sluice.grate --json` to find the tile source. Use `river.lou` or `method.reed_filter` to trace the teacher or the practice.

### Capacity and scope

The compiler permits 64 individually modelled residents and 32 habitats per community. Distant regional populations still use the census model. Local parents are declared when authoring. They do not spawn an unlimited genealogy. The three inherited traits belong to the village model. Studio households retain their existing two dispositions, social relationships, succession and family system. The [shared individual rules](individuals.md) govern work, office, learning, inheritance and practice transmission. A resident acting in a `teach` instruction must hold the local method at that site. A named lesson or adaptation needs first contact and one portion per local resident in reserve. The compiler rejects ambiguous teacher identities. The resident roster and default practice are declared in the pack. A local resident cannot yet move into a Studio bed as the same person. Existing Classic and native campaign systems continue to have their own resolvers. Profile tuning, composing new stories and creating a new type of engine instruction are different tasks.
