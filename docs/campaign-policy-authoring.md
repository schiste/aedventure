# Governor and Depths balance

Edit [campaign-policy.json](../packages/add-content/src/content/campaign-policy.json) and rebuild the campaign. The build validates the fields, integer bounds and encounter keys before emitting Rust constants for the worker and native host. The location sheets use the same source for costs, terms and combat previews. These profiles apply across the campaign.

## Relay governor

- `ambitionMin` and `ambitionMax` bound the stable ambition of each eligible household generation. `affinityBonus` adds loyalty on appointment when the signer and the relay’s representative have enough in common politically and spiritually.
- `supervisedYield`, `independentYield` and `skillPerYield` control the bonus above the base relay yield. The independent bonus applies during initiative, the dance and voting. A petition pays the base yield.
- `supervisedTurns` gates the grant of initiative. `freeTurns` and `danceTurns` govern how long each stage lasts and `loyaltyLoss` applies each turn of both stages. `voteTurns` governs the duration of a confirmed ballot.
- `hearingCost` is paid in supply packs and `hearingGain` adds loyalty. The Studio can hear residents once per regional turn. `renewalTrust` adds trust after a vote that keeps the relay. `rebelRank` is the minimum relay rank after secession.

To preview a faster escalation, change `freeTurns` and `danceTurns` to `1`, then appoint a resident and grant initiative after the required service. The relay petitions after two initiative turns. A binding vote still requires confirmation. Voting while away requires both explicit consent for that vote and Patrol orders.

## Depths combat

- Each `enemies` row supplies base `hp` and a three-turn `pattern` of incoming damage. `hpDepthDivisor` determines the whole HP increment per deeper floor. `damagePerDepth` applies to the enemy patterns and the named gallery guardian patterns. Each `guardians` row specifies an alternate `pattern` and `extraHp` added to base gate HP. `wildernessGateHpPerRisk` adds gate HP from the site's risk.
- `strikeFocus`, `guardFocus`, `guardDamage`, `guardBlock`, `burstMultiplier` and `burstDamage` tune the three player techniques. The Hero builds up to three focus and spends it on Burst. The worker applies equipment bonuses and cancels retaliation on a finishing blow.
- `tonicHealing` is the HP recovered per tonic. `autoHealDivisor` defines the delegated healing threshold as a fraction of maximum HP. `autoGuardIncoming` plus equipped armour is the damage threshold for delegated Guard. The delegated run checks whether the chosen move would finish the fight or need a tonic to survive.

To preview a tougher first-floor rat, change `enemies.rat.hp` from `11` to `15` and enter a fresh fight. The opening HP uses the new value and each turn displays the next hit from its authored rhythm. A saved fight retains its recorded health and announced hit. Optional field contests and wilderness rhythms have their own encounter data in [depths-field.json](../packages/add-content/src/content/depths-field.json) and [wild-rules.json](../packages/add-content/src/content/wild-rules.json).

Run `cargo test -p add-core --lib authored_` to check a different enemy profile and a faster mandate with a different hearing cost. Run `cargo test -p add-core --lib campaign` to cover the shipped defaults, refusals and saved vote. Run `npm --workspace @aedventure/add-rpg run build:types` to check the browser projections.
