# Author a vault at a campaign hex

Add an object to the optional `vaults` array of a [world pack](world-authoring.md). Keep the pack’s `entities` and `rules` arrays, even when empty. The Hero enters from the location sheet. Each fork shows two different rooms. Picking a room commits the approach and determines the next fork. Each run has a reproducible layout derived from the vault ID, expedition count and rooms chosen. Quoting an offer or reloading a save preserves the current fork and enemy.

This example opens a three-room expedition to a winch. A strike finishes a weakened winch before it can reply. A braced attack takes more turns but absorbs its counter. A bridge costs one vigor. With only two tile types both are always offered. Add a third to vary which paths appear.

```json
{
  "id": "example.well",
  "name": ["Well shaft", "Puits"],
  "location": [0,4],
  "when": [["gte","crew",1]],
  "story": ["The wet rope leads below.", "La corde mouillée descend dans le puits."],
  "enter": ["Climb down", "Descendre"],
  "depth": 3,
  "vigor": 4,
  "tiles": [
    {
      "id": "bridge",
      "name": ["Footbridge", "Passerelle"],
      "story": ["The planks sag.", "Les planches ploient."],
      "moves": [{"id":"cross","label":["Cross","Traverser"],"risk":1}]
    },
    {
      "id": "winch",
      "name": ["Loose winch", "Treuil branlant"],
      "story": ["The handle swings back.", "La manivelle revient brusquement."],
      "enemy": {"health":4,"attack":2},
      "moves": [
        {"id":"strike","label":["Strike","Frapper"],"damage":2},
        {"id":"brace","label":["Brace","Se caler"],"damage":1,"guard":2}
      ]
    }
  ],
  "claim": ["Bring back the memory", "Rapporter le souvenir"],
  "reward": [["add","memory",1]]
}
```

## Tiles and moves

Each vault takes 2–128 tile types, a depth of 2–128 rooms and a starting vigor of 1–10,000. A tile has a unique local ID, bilingual name, bilingual description and at least one move. To reuse an entire tile, put its qualified ID (for example `"example.well.winch"`) in another vault’s `tiles` array. The defining pack must be present in the same build. Stable IDs identify the room and moves when their declaration order changes.

A move takes a local `id` and bilingual `label`. Its optional `when`, `requires`, `locked` and `effects` fields use ordinary world rule syntax. Effects apply each time the move succeeds. Use a one-time trait or pay a cost when a recurring move gives a benefit. Describe campaign payments and rewards in the move label. If a transfer would exceed capacity or overdraft an account, the entire turn is denied.

On a peaceful tile one successful move clears the room. A tile with an `enemy` takes positive `health` and nonnegative `attack`. Every combat move takes positive `damage` and may include `guard`. Each surviving enemy deals the greater of zero and attack minus guard. The final hit draws no counter. A move’s optional `risk` always consumes that much vigor, including on a finishing hit. The offered move displays damage, possible counter and any unconditional vigor loss. Hit, guard, risk and enemy attributes take integers up to 10,000.

## Entrances, exits and settlement rewards

Vault `when` conditions govern entry. The compiler hides other story choices at that hex while the Hero is inside. The original overworld coordinates still determine which location sheet offers the expedition. Leaving the hex suspends its choices until the Hero comes back. Ordinary campaign interruptions pause access under the same rules as other authored activities.

A living Hero can retreat before claiming the prize. Vigor reaching zero leaves only a return to the entrance. In either case, payments and effects from completed turns persist. A new entry starts a fresh expedition. After surviving the last room, claiming applies `reward`, increases the clear count and closes the vault in a single transaction. Optional bilingual `claim` and `retreat` labels can name the prize and the destination. Gate a once-only prize using `["eq","example.well.clears",0]` on entry, or use ordinary trait tests for a separate one-time settlement delivery.

Ordinary rules can test the traits `<vault>.runs`, `.clears`, `.active`, `.depth` (rooms completed this run), `.vigor` and `.health` (remaining enemy health). Vault rewards can set or add to any declared settlement trait, update a real campaign account or teach a practice. Optional vault `links` use the same one-hop names as entity links. Keep technical run state owned by the expedition. The published command IDs end in `.enter`, `.left.<tile>`, `.right.<tile>`, `.move.<tile>.<move>`, `.exit`, `.recover` and `.claim`.
