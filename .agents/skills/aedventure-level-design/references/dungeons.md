# Dungeon design field guide

Use this when adding a route, moving a reward, tuning a fight, or evaluating
automated play in the Bresme. Begin with a sentence a player could say about
a choice. For example, “I can take a hit on this short path or spend extra
turns walking around to pick up a second tonic.” Build both paths, make the
consequences legible before commitment, then test the decision.

## Survey the level before drawing it

- Trace start → tuning fork → locked gate on the actual movement graph. A
  connected final map can still strand a player before obtaining the key.
  Block the gate first and require a route to the key. Test the reverse leg
  separately. Check the first step, first visible hazard, and final approach.
- Mark all threats on the route the automated Hero really follows. Measure
  floors with no ordinary enemy, adjacent hits, no optional loot, and
  unavoidable traps. Count unique tiles and repeated visits separately.
- A loop earns its space when its arms change exposure, information, time
  or reward. Remove the threat and recompute reachability. If there is no
  remaining path, it is a toll. If the alternate path is identical in cost
  and payoff, it is scenery. Keep at least one decision visible before harm.
- Prefer teaching in the opening, a moment to recover after danger, and a
  recognisable signal before the guardian. Vary the route while keeping each rule legible.
  Compare procedural floors with individually authored exceptions.

Run `cargo test -p add-core --lib depths -- --nocapture` to audit the
generator against replayable seeds. Record parameters and distributions
before making changes. These are engineering checks. Human observation is
needed to judge clarity, surprise, and enjoyment.

## Revise after the route audit

Randomly sprinkling nine features over forty-four connected stones left
85 of 1,000 shortest runs without ordinary combat, 373 with consecutive
harm, and 196 with both caches on the automated path. Placing two fights
against actual first visits fixed all three in the initial corpus. But it
also produced an almost fixed itinerary. A pass that checks only counts
can remove all the interesting decisions. Add the following checks.

1. For a candidate shortcut, wall off its danger cell, recompute *both*
   legs with the correct lock rules, and find a detour-only reward site.
   Price the alternate route in steps, headroom and foregone loot. Check
   that the revised route still works after other features are populated.
2. Run the default AI, a greedy walker and a defender. Assess time, worst
   run of harm, carried resources, unbanked reward, and where each policy
   would stop. Evaluate at least one deeper floor with inherited health.
3. Try repeating the safest combat action indefinitely. Check its damage,
   focus production and cap. A blocker that also attacks without limit
   can make every other button a cosmetic choice. Display restrictions
   and next-turn damage before the player spends a turn.

## Pick an approach from design history

Use these as questions to ask of an original design. The cited works are
reading or play references. Their maps, writing and assets are outside the
implementation.

| Tradition or reference | Design question | Bresme application |
| --- | --- | --- |
| Early tabletop exploration turns, including the 1974 Dungeons & Dragons rules | What does another room cost in light, time, supplies or exposure? | Log extra turns and the loss of Hero production while away. A longer route can matter to an idle economy even without a torch timer. |
| Jennell Jaquays, *The Caverns of Thracia* (1979) | Can a party approach, withdraw or return by another route? | Remove a choke and prove a different path reaches a meaningful reward. Verify the return leg with the gate still locked. |
| Rogue (1980), NetHack and Brogue | Does a learned rule transfer when geometry changes? | Keep trap, spring and key marks stable. Change where the player must interpret them. Test the first unexplained death without sound. |
| Spelunky (2008 and 2012) and Derek Yu's *Spelunky* (2016) | What must be constructively guaranteed before decorations and hazards? | Generate the mission path and options first. Rerun the same solver after populating the room. Keep authored exceptions in data. |
| Mike Booth, *The AI Systems of Left 4 Dead* (2009) | Where does intensity crest, and when can it subside? | Measure consecutive threats, healing opportunities and time from the first hit to the next decision. Never secretly increase damage after the player accepts an intent. |
| Joris Dormans, *Adventures in Level Design* (2010) | How does a mission dependency map to a walkable space? | Key before gate is a mission invariant. The location, approach and optional supply loop can vary. Test both representations. |
| Into the Breach (2018) | Can a player calculate a safe next turn from visible information? | Preview damage after armour. Mark finishing attacks because a defeated foe cannot answer. Check an exact-health tie. |
| Slay the Spire (2019), Hades (2020) | Why pursue a detour or start again after a loss? | Compare an extra tonic against damage and time. Separate temporary pack, permanent relic and permanent scar on the choice screen. |
| Gillian Smith and Jim Whitehead, *Analyzing the Expressive Range of a Level Generator* (2010) | Where does a generator concentrate its outcomes? | Plot turns against losses or optional loot across seeds. Inspect the tails and dense clusters. A thousand different strings can express the same tactic. |
| Ahmed Khalifa et al., *PCGRL* (2020) and quality-diversity search | Could offline search reveal rare edge cases? | Collect one counterexample per duration × exposure bin. Keep the cheapest valid reproducer. Always rerun the Rust rules. No learned model or generation service is needed during play. |

For broader procedural methods see Shaker, Togelius and Nelson,
*Procedural Content Generation in Games* (2016). Select a constructive
pass for invariants, a bounded search for preferences and a deterministic
fallback when the search misses. Require a measurable improvement before
adopting a more complex generator.

## Derive a route budget

1. Start with a low-power Hero without relics. Write the action budget
   in movement steps, attacks, heals and real seconds. One automatic action
   costs 0.75 seconds. A provisional 45-second 95th-percentile target
   allows 60 actions. Manual movement to a distant visible cell may chain
   several steps but must stop at the first event.
2. Draw the floor as orthogonal edges. A 9 × 7 grid has twenty even-coordinate
   intersections. A spanning tree joins them with nineteen connector cells.
   Five extra connectors produce 44 open cells and 48 edges. The connected
   cycle count is 48 − 44 + 1 = 5. This says nothing about who sees a loop.
   Track the sight budget too. The current flood reaches up to four edges
   and stops at walls and the gate. A full sounding costs three Chorus.
3. For unit-cost movement, breadth-first search is sufficient. Preserve the
   production tie order of left, right, up, down. The gate is a farthest
   cell by distance from start. A shortest path to another cell cannot
   pass through that gate, since the following step would be farther.
   For an authored plan this proof need not hold. Seal the gate and test.
4. For each fork candidate with distances a from start and b from gate,
   score a + b + 2 × min(a,b). This favours two substantial legs. Inspect
   repeated cells on the concatenated path. A long walk through cleared
   corridors is different from a long course of fresh hazards.
5. Protect the first two steps and the stone before the guardian. For a
   shortcut, remove a prospective snare from the walkable graph. Solve again.
   Accept a detour through a new cache with at most eight extra steps
   (six automatic seconds). Inspect its secondary threats. Rejecting that
   route can be a sound tactical decision even when it exists.
6. Reserve the snare and cache before placing the first ordinary encounter,
   a later fight and a variable rest, risk or reward. Prefer nonadjacent
   harms. Count placements again after all passes. If no pair fits, retry
   at most twice with a deterministic seed change. Preserve a connected
   fallback. In-progress saves already contain the actual floor. Never
   rebuild their consumed cells from a newer generator.
7. For future keys, one-way drops or consumable bridges, extend the solver
   state to position × possessions × persistent switches. Dominance pruning
   only works if carrying more can never hurt. Use Dijkstra for nonnegative
   travel costs. If a potion can save a future lethal turn, retain several
   non-dominated time, health and inventory labels at a junction instead
   of flattening everything to one average cost.

## Budget fights, commitments and information

Check these formulas against `simulation/chapter/depths.rs` after balance
changes. Values describe this chapter only.

- At depth d an enemy with base health B gets B + (d − 1) × floor(B/4).
  Rat, bat and warden use B = 11, 15 and 26. Their cyclic attacks are
  [3,6,2], [3,3,7] and [4,9,6] plus 2 × (d − 1). Compute damage as
  max(0, announced attack − cloak rank − parry block). A kill cancels
  retaliation. Carry focus through kills.
- Base attack A starts at 5 before Hero or relic bonuses. Strike deals A
  and grants one focus. Parry deals one, blocks eight and grants two
  focus, capped at three. It is unavailable when full. Crescendo spends
  three to deal 3A + 2. A tonic heals up to fourteen without enemy action.
  Track wasted healing at the cap when evaluating route value.
- Worked trace with no armour, 34 HP and zero focus against the first rat.
  Three strikes kill on turn three and take 3 + 6 = 9 damage. A strike,
  parry and burst take three damage. Two parries and a burst take zero.
  Both bursts leave zero focus for the next fight. Compare this with
  carrying three focus into a bat. Costs must be evaluated across encounters.
- For a voluntary descent with haul H and potential new haul R, a simple
  risk-neutral test is p × (H + R) versus H. With H = 6 and R = 4,
  a 60% success rate breaks even in memories alone. Add the expected scar
  cost, lost production, gear ranks and player preference separately.
  Never present a simulation frequency as the player's personal odds.
- Check every exit. Retreat loses the pack. A defeat after the first
  descent adds one lasting scar. Banking cannot be repeated. Auto stops
  before choosing depth and never spends Chorus. Offline time must not
  consume one combat action, even when automatic control was on.

## Third pass and tiny screens

The second pass produced a valid snare bypass on 996 of 1,000 seeds.
Keep seed 229 as a stress case for loops that miss the actual route.
Bounded retries took this corpus to 1,000. Treat the observed rate as a
sample. Other seeds may still need the fallback.

A successful solver run can disguise a thumb reaching past the viewport.
Measure each state at 320 × 568, 350 × 812 and a wider desktop size with
the actual shell. Probe English and French. The original panel alone
exceeded a 706-pixel phone budget by 87–153 pixels in four fixtures.
Separating relic management and hiding inactive commands fixed these, but
a smaller 462-pixel budget still overflowed by up to 157 pixels. Revisit
small screens after every pass. The built header consumed two more pixels
than the fixture and exposed another five-pixel entrance miss.

- On short phones, use the immediate objective and matching silhouette
  as the heading. Keep the full movement board at least 24 CSS pixels
  per interactive cell. Aim for 44 pixels for primary actions. A compact
  read-only board during combat may shrink further. See WCAG 2.2 criteria
  2.5.8 and 2.5.5 for the distinction and exceptions.
- Show a manual attack only when a player can act. Keep Manual, withdrawal
  and its cancellation reachable. Preserve the scar warning in full. Test
  quickly rotating the viewport mid-step and entering a map with focus
  on a tile that becomes disabled.
- Record panel top, visible height, scroll height, document width, primary
  button bounds, and the next required input. Check before and after the
  font and paint load. A zero horizontal overflow test alone misses the
  action pushed below the fold. Allow ordinary scrolling for optional
  inventory and enlarged text.

## Run a human playtest before declaring the level clear

Ask a first-time player to find a way around a snare without spending
Chorus, then repeat with a sounding and one tonic missing. Before action,
ask them to predict HP after the next turn. After the first clear ask
what would be lost if they went deeper. Interrupt a delegated fight and
ask a returning player what changed. Do this silently once and with sound
once. Record prediction, observed result, intervention, language, viewport,
seed and saved board. Never infer comprehension from a click count.

If a player misses the shortcut, observe whether the cause was unseen
geometry, a misread icon, target size, path tie-breaking or low reward.
Fix one cause and replay the same seed before testing a fresh one. Compare
an unassisted return with the first session. Keep the false prediction
in the next test brief and retain an example where a player deliberately
chose the apparently inferior route for a reason the score omitted.

## Keep the comparison honest

A first guard-and-burst probe healed between rooms but forgot tonics
during battles. It showed 440 third-floor clears per 1,000 starts. Keeping
the same healing rule as Auto throughout each fight changed that result
to 1,000. The original comparison changed two decisions at once. Preserve
this lesson when comparing tactics, equipment and navigation.

For a matched study, hold the seed, Hero bonuses, start HP, relic, heal
threshold and path tie order constant. Change one command policy. Then
keep the stronger policy constant and vary equipment or route. Report
cumulative clears with the starting cohort as denominator and conditional
clears with entrants to that floor as denominator. Record banked and
unbanked rewards separately. Watch for a policy that maximizes distance
yet takes nothing home. See the [chapter experiments](../../../../docs/chapter-depths.md)
for the current corpus and mobile checks.
