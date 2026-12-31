# Authoring a living world

The main game opens at `/app/`. The First Resonance is the opening story. Closing a story never ends the campaign or switches the save slot, clock, worker or map. The older Classic interface remains accessible at `/app/?classic=1`.

## Try a settlement

After the first crew arrives, walk one 3 km step southeast of Studio Echo to the spring at (0, 4). [The Fifth Bucket](settlement-authoring.md) brings four inhabitants, two habitats, local elections and two procedural dungeons to the same map. It is the first complete settlement authored as one [world pack](../packages/add-content/src/content/world/river.pack.json). Its compiler supports additional communities. The [vault guide](vault-authoring.md) covers procedural rooms, reusable tile behaviours and enemy turns.

## Try a story

Recruit the first crew and return to Studio Echo. In the location sheet, open **Here and now** or **Ici et maintenant**. Answer the taps beneath the mixing desk. Breaking the brass iris floods two moss beds. Crawling to the pump preserves them for two Chorus. Backtrack before committing if you want to compare. Tend the beds, then let 12 seconds of world time pass. The intact route yields two extra supplies under the same light. Harvesting, teaching and trade are deliberate choices. The world clock can ripen the bed while you are away.

After one journey, meet the paper embassy on the same map. One of its paths trades trust for a written archive. Another teaches a household how to keep seed. Look for the learned method in that household. An ordinary order to Gather can produce the same diplomatic receipt as the gathering action offered by the growers.

These societies and their characters are original story proposals. They make no new claim about the cause of the Crystal or the history of the real places.

## Add a pack

Create a file ending in `.pack.json` in [the world directory](../packages/add-content/src/content/world/). The build discovers it by filename. The filename and array positions have no role in save identity. Keep published IDs stable. Supply English first, French second. A pack change requires a rebuild.

This complete example offers a single exchange after the crew arrives. It takes two stored Bassline and adds one Stone if there is room. Closing and reloading the game cannot buy it again.

```json
{
  "id": "sample.cooperative",
  "source": "Original proposal for a workshop visitor",
  "entities": [
    {
      "id": "sample.cutter",
      "kind": "stonecutter",
      "name": ["The stonecutter", "La tailleuse de pierre"],
      "traits": {"delivered": 0}
    }
  ],
  "rules": [
    {
      "id": "sample.tuning_stone",
      "actor": "sample.cutter",
      "story": ["She tunes paving stones by ear.", "Elle accorde les pavés à l’oreille."],
      "label": ["Trade 2 Bassline for 1 Stone", "Échanger 2 Basses contre 1 pierre"],
      "locked": ["Keep 2 Bassline and space for 1 Stone", "Garder 2 Basses et de la place pour 1 pierre"],
      "when": [["eq", "sample.cutter.delivered", 0]],
      "effects": [
        ["add", "bass", -2],
        ["add", "stone", 1],
        ["set", "sample.cutter.delivered", 1]
      ]
    }
  ]
}
```

## Rules that can be composed

| Authoring field | Behaviour |
|---|---|
| `entities` | Give a person, society, object, interior or habitat a stable ID, kind, bilingual name and named integer traits. Kind describes the entity. Its rules and links define what it does. |
| `links` | Name a relationship to another entity. A one-hop path such as `seed.cistern.waters.moss` reads and writes the actual moss beds through the cistern's water link. The compiler rejects missing targets and alias collisions. |
| `actor` | A local entity that owns the title of the interaction. |
| `location` | Omit for a staffed Studio with the Hero on site. An explicit pair `[q,r]` checks the Hero's physical world position. Selecting or zooming a tile alone cannot qualify. Opening travel, forced return, combat, Tuning and other exclusive activities take priority. |
| `when` | All conditions must hold before the player sees a choice. Use this for discoveries, prior events, mutually exclusive routes and hidden information. |
| `requires` | Further conditions for commitment. Failure keeps the choice visible and presents the bilingual `locked` message. |
| `effects` | Ordered changes on an isolated copy. An unavailable lesson, insufficient stock, overflow, full store or denied command discards the entire proposal. No partial payment. |
| `command` | Optional existing campaign action, using its normal JSON payload. It uses the same Rust handler, including access rules. For example `"gather"` or `{"workshop":{"duty":"stone"}}`. Commands cannot start a second campaign, bypass the opening or invoke another composition. |
| `repeat` | Defaults to false. Use true for a recurring choice. Add a cost, a deadline or an explicit state transition for repeated work. |
| `observe` | Pack-level list of `{command,count,when}` objects. Count successful matching campaign commands on an authored trait. Observation cannot pay out or spend resources. This lets ordinary play drive an encounter even if the player never opens the story. |

**Expressions.** A literal integer, fact name or binary array is an expression. Operators are `plus`, `minus`, `times`, `divide`, `draw`, `min`, `max`, `eq`, `ne`, `lt`, `gte`, `and` and `or`. Integer division truncates toward zero. `["draw",seed,sides]` gives a reproducible value from zero through sides minus one. Zero denominators and nonpositive draw sizes invalidate the offer. Nonzero is true. Nest expressions up to 16 levels. Use `["knows",0,"method.mulch"]` for the first household or `"any"` for any household. Authored traits are sparse signed-integer inputs with nonnegative committed values. Arithmetic overflow denies the choice.

**Live inputs.** `crew`, `population`, `trust`, `supplies`, `stone`, `memory`, `bass`, `chorus`, `reach`, `cycle`, `journeys`, `daylight`, `weather`, `season`, `allies`, `rebellions`, `automation`, `council`, `heroLevel`, `q`, `r`, `shifts`, `elapsed`, `studio`, `gather`, `patrol` and `exposure` read the current game. Weather follows the existing order from clear through storm. Seasons run from spring at zero to winter at three. Exposure is a percentage. Fractional stocks retain their fractions when whole units are exchanged.

**Effects.** Use `["add",target,expression]` on a trait or the actual memory, stone, supplies, trust, bass or chorus account. Only a declared trait can be set directly. Use `["after",trait,seconds]` to record a future world-time deadline. Test it with `["gte","elapsed",trait]`. The timer stores a deadline and inherits existing offline limits. Use `["teach",0,"method.mulch"]` to teach the first household or `"any"` to find the first eligible learner missing the practice. A learner serving as a convoy escort cannot receive a new story lesson. The story key remains attached to the practice.

## Runtime boundaries

The compiler in [build_world.rs](../crates/add-core/build_world.rs) checks identifiers, references, allowed writes, value shapes and translations. The [runtime](../crates/add-core/src/simulation/campaign/composition.rs) evaluates compiled instructions, stores only changed values and issues a revision with each choice. The browser sends the issued key and revision. It cannot supply an effect list. The runtime checks position, eligibility and funds again before committing. Two simultaneous offers share a revision. Taking one invalidates the other. The private host also checks the player and campaign revision.

| Existing content | Where to change it |
|---|---|
| Campaign prices, scene availability and upgrade increments | [37 offer rows](../packages/add-content/src/content/world/offers.json). Each row specifies scene, action, Bassline, Chorus, minimum ring or road, gate and optional storage increment. Both quote and debit use the resolved offer. |
| Inheritance, professions, discovery, teaching, archives and trade | [Practice guide](practice-authoring.md) and [practices.json](../packages/add-content/src/content/practices.json) |
| Outposts, guardians, ecology, encounter outcomes and wilderness profiles | [Frontier guide](frontier-authoring.md) and [frontier accounts](../packages/add-content/src/content/frontier-accounts.json) |
| Time, forecast, survival, relationships and price modifiers | [Campaign APIs](campaign-modules.md) and [simulation policy](../packages/add-content/src/content/simulation.json) |
| Relay governor terms and Depths combat balance | [Campaign policy guide](campaign-policy-authoring.md) and [campaign-policy.json](../packages/add-content/src/content/campaign-policy.json) |
| New location story or society | [The nursery](../packages/add-content/src/content/world/seed.pack.json) and [the paper embassy](../packages/add-content/src/content/world/pleats.pack.json) |

## Where a choice runs

The [campaign dispatcher](../crates/add-core/src/simulation/campaign.rs) owns the playable campaign. The worker and the private host both call it. A story may invoke one existing command and observe successful commands made elsewhere. The following boundaries matter when designing a new story.

| Situation | What the author controls | What the engine still owns |
|---|---|---|
| Grotto, travel, field, horizon | Tie a discovery to the Hero’s coordinates and prior events. | The fear restriction, road, travel time, visibility and return journey. A story cannot teleport the Hero out of an active crossing. |
| Studio and Bubble | Combine a work order with a payment or a lesson. Use a completed Gather as evidence for another story. | Activation, reach, survival, Tuning, risks and offline limits. |
| Crew, town and regions | Test knowledge, teach a registered practice, inspect population or observe a specific decision. | Individual inheritance and practice history, succession, mandates and census updates. |
| Equipment, expeditions and interiors | Branch on stored traits, reuse legal campaign actions or change the corresponding data tables. | Item identity, equipment checks, procedural rooms and combat resolution. An authored room can be a story state without becoming a physical dungeon tile. |
| Shared world | Send the same choice key and story revision with the host's current campaign revision and a request ID. | Membership, escrow, delivery, deduplication and recovery. No story effect grants another player's assets. |

For a concrete trace, accept `seed.knock`. The client sends the chosen key and revision. The simulation tests the location and price, debits four Bassline, updates the cistern and returns the available paths. Repeating the selection against the new room cannot debit again. A transport retry with the original request ID returns the same receipt. See `scripts/shared-world-economy.test.cjs` for the worker-to-host replay.

Classic keeps its own interface, actions and saves. Its existing narratives and the campaign’s domain-specific catalogs have not all been rewritten as world packs. Keep each price or effect in a single place. If an existing action already charges a price, invoking that action and adding the same debit to the story would charge twice.

## Verification

Run `cargo test -p add-core --test world_packs` to compile the guide’s stonecutter alongside the shipped stories and check five invalid edits. Run `npm run verify:game` to rebuild both the worker and the content package. Run `npm --workspace @aedventure/add-rpg run bundle` and `node scripts/world-content-smoke.cjs` for the local opening. Use `npm run check:living` to feed the real regional campaign into the teaching and diplomatic branches. Add `-- --webkit` to that npm command for WebKit. Run `npm run check` for the full gate.

After the content build, `node scripts/add-content-tools.cjs explain seed.school --json` shows a rule's file, consumer and dependencies. Look up `method.mulch` to find content that uses the same method.

## Where the engine sets limits

Ten registered methods currently use a 32-bit mask. New techniques can be added through [practice authoring](practice-authoring.md). Novel measurements can be composed from arithmetic and observations. A new sensor for a physical quantity the simulation does not expose still needs an engine operation.

The original Beauval field book retains its two-site wildlife survey. Each new settlement has its own connected habitats. Name a person in `residents` to simulate lived work and teaching. A story-only `actor` remains a talking role. Studio families and settlement residents exchange knowledge and use different demographic models. Regional censuses aggregate distant populations.

Use the [balance profiles](campaign-policy-authoring.md) for existing governor and combat values. Use the [vault compiler](vault-authoring.md) to create branching procedural adventures. Native Depths tile types, guild escrow, authentication and the Classic rules retain their own execution paths. Rebuild both the client and the host after changing authored rules.
