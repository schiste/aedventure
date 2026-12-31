# Following a night in Touraine

[Acceptance brief](../tasks/add/world-clock-and-population.md) · [Campaign foundations](campaign-foundations.md) · [Population decisions](settlement-scarcity.md) · [Community packs](settlement-authoring.md)

## Play the evidence

At a protected relay, appoint a household, let it serve two turns and grant it autonomy. Leave on Gather. On return, open **What happened while I was away?** The dance comes before the petition. Look for the signer's name, the relay, time since departure and the earlier entry that led to each change. The appointment and grant happened before departure. Find them in Recordings.

A petition is a warning. A vote needs a separate decision. A vote authorised only in person pauses while away, including during Patrol. A vote authorised for absence still requires Patrol at the time it advances. Recall or restore supervision before it resolves to prevent that mandate deciding the relay's future. Watch protects the relay. The examples describe the current governor and existing rules. A constitutional change is a separate mechanic.

Repeat with the [Bresme drummer](musician-passage.md). The last six seconds of paid walking in Watch take 24 seconds of the absence. The return and the exchange refer to the same teacher. A second absence must never claim that event. A private birthday or a change to an unknown reed bed does not produce a public report.

## Clock and permission contract

1. The browser or shared host supplies elapsed seconds. The first accepted delivery freezes the order, work cap, rate, regional policy and last event ID. The policy on the report describes departure. Check live authority and reserves again when a decision falls due.
2. The credit curve is cumulative across deliveries. A shift that takes *w* work seconds falls *w / rate* calendar seconds into credited time. The calendar continues at full speed beyond the cap. A zero rate earns no work. Tuning consumes paid time before ordinary production. A calendar tick never spends a second production allowance.
3. A confirmed night itinerary needs Patrol and explicit consent. Split the accepted interval at the next whole second of that absence, up to six legs. Process work then check the next leg. A pending question pauses the walk. Skipped time cannot answer it. A 3 km crossing still costs one game hour on the journey clock. Its cost also advances the calendar independently of work.
4. Keep evidence in the shared public journal. An absence stores the last existing event ID, avoiding timestamp ambiguity on ties. The report shows only newer entries, including milestones that moved into the archive. Routine history retains its existing bound. Older receipts without a boundary cannot safely reconstruct a timeline. The journal stores each governor term separately by generation and relay. A new appointment starts a new chain.
5. The world runs before contact. Local shifts use absolute periods and the same season calculation as the forecast. Count every elapsed birthday when a long period spans more than one year. Local work needs no per-shift weather draw. Settlement, ecology, vault and story facts use sorted stable keys. Replay order cannot change their serialization. Imports accept earlier unordered facts and reject duplicate keys.

## Paid work and rumour

A musician can level up or reveal a work trait during a shift. Price the seconds up to the change using the previous ability, then recalculate output for the rest. The hero uses the same deadline calculation with personal efficiency. A full store gives no experience for overflow. Away from the game, singers meet upkeep while filling the store. Their paid production stops at the instant the remaining space fills at the net rate. Patrol deadlines allow one nanosecond for floating point rounding and retain any real surplus.

During an absence a new rumour can prompt a story when it spreads. Use the news time for the story cooldown. Reading a save, or sending part of an absence, gives no extra opportunity to pick a story. Active play keeps its existing story checks.

## Population and storage

The [population compiler](../crates/add-core/build_population.rs) reads the present checkpoint from the [working population model](../lore/data/population_model.json). The [allocation policy](../packages/add-content/src/content/population.json) makes the following reservations for this build.

| Pool | People | Meaning |
|---|---:|---|
| Underground cities | 800,000 | The agreed 40% of the 311 AS working total. Number and addresses remain open. |
| Bresme | 2,000 | Working count before recruitment. The Studio party comes from that community. |
| Survey capacity | 524,288 | Technical ceiling on distinct distant profiles, reserved against the remaining population. Surveying reads existing people. |
| Fifth Bucket | 4 | Four authored residents. The spring has a vote and takes no bed. |
| Unallocated outside cities | 673,708 | Space for other people, including groups whose sites are unknown. |

Reserving survey capacity against the non-city pool is a conservative implementation assumption. It makes no claim that half a million people live near the quarry. A later model can allow overlap by binding surveys and authored residents to the same identity. This is an opening budget. It does not allocate every later birth, migration or death. An atlas address, OSM building, faction or regional relay alone consumes no population.

A survey wave stores its start, period, first teacher and practice. IDs resolve aptitude without iterating over everyone. A cache holds up to 128 distinct contacts. When it fills, direct lessons move to sorted pages of 32 IDs. Each page stores the original practice and a membership mask. A learner with a wave teacher is reconstructed from that wave. Writing to a former pupil after eviction retains the same teacher and blocks a duplicate charge. The browser uses the selected profile from the engine.

Bulk local output is the number of completed periods times the number of residents plus the metalworkers' extra units per period. Courier work still resolves separately while supplies exceed the reserve, tools last and the cart has room. Once no further trip can run, count vein refills arithmetically. Staff, supply, political decisions and community ecology still run at their own boundaries. This does not claim constant time for a complete campaign return.

## Repeat the checks

- Run `cargo test -p add-core --lib -- --include-ignored` and `cargo test -p add-core --test world_packs`. The population test teaches 24,576 nonconsecutive IDs, saves, reloads and checks 524,288 individual results. The census comparison exercises 100,000 shifts, depletion, wear, repair and food reserves.
- Run `npm run check` for the worker and browser paths. The musician and governor scenarios inspect the report itself. The regional run supplies the earned starting state for the census benchmark. The benchmark separately exercises contact eviction, a refused second lesson, nine identical eight-hour returns and the large-save crash recovery route.
- The [WASM replay check](../scripts/campaign-replay-matrix.cjs) uses the earned regional save, the outbound drummer on Watch and the completed trial. Compare an hour in one delivery with five, six and ten deliveries, importing after every part. Compare every saved field except diagnostic tick notes. The numeric tolerance is one millionth, far below a unit of inventory or a second on the clock.
- Keep Watch, Gather and Patrol caps and every pack limit unchanged. Keep exact comparisons for event identity, decisions, receipts and discrete costs. Fractional production totals can accumulate floating point differences. Whole-campaign equivalence across all possible input partitions remains a test target.
