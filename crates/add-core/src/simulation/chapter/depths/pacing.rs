//! Test what the player experiences, not just the generator's tile counts.
use super::*;

#[test]
fn first_floor_audit() {
    let (state, depths) = (GameState::new(), Depths::default());
    let mut no_enemy = 0;
    let mut adjacent = 0;
    let mut no_detour = 0;
    let mut too_soon = 0;
    let mut wins = [0; 5];
    let mut exit_hp = Vec::new();
    let mut duration = Vec::new();
    for seed in 0..1000 {
        let mut r = Run::new(Route::Drift, seed, &state, &depths);
        r.auto = true;
        let mut last_hit = false;
        let mut any_pair = false;
        let mut foes = 0;
        let mut steps = 0;
        for turns in 1..=160 {
            let from = r.position;
            let before = r.hp;
            r.automatic(0);
            if from != r.position {
                steps += 1;
                let harm = r.fight.is_some() || r.hp < before;
                if harm && steps <= 2 {
                    too_soon += 1;
                }
                any_pair |= harm && last_hit;
                last_hit = harm;
                if r.fight.as_ref().is_some_and(|f| f.kind != Tile::Gate) {
                    foes += 1;
                }
            }
            if r.hp == 0 || r.cleared() {
                duration.push(turns);
                break;
            }
        }
        no_enemy += usize::from(foes == 0);
        adjacent += usize::from(any_pair);
        no_detour += usize::from(!r.board.contains(&Tile::Cache));
        exit_hp.push(r.hp);
        for (i, total) in wins.iter_mut().enumerate() {
            if i > 0 {
                r.deeper();
                r.auto = true;
                for _ in 0..160 {
                    r.automatic(0);
                    if r.hp == 0 || r.cleared() {
                        break;
                    }
                }
            }
            if !r.cleared() {
                break;
            }
            *total += 1;
        }
    }
    duration.sort();
    exit_hp.sort();
    println!(
        "1000 seeds: too early {too_soon}, no enemy {no_enemy}, consecutive harm {adjacent}, no optional cache {no_detour}, cumulative wins {wins:?}, median HP {}, median turns {}, p95 turns {}",
        exit_hp[500], duration[500], duration[950]
    );
    assert_eq!(duration.len(), 1000);
    assert_eq!((too_soon, no_enemy, adjacent, no_detour), (0, 0, 0, 0));
    assert_eq!(wins[0], 1000);
    assert!(wins[3] < wins[2] && wins[2] < wins[1]);
    assert!(duration[950] <= 60, "95th percentile exceeded 45 seconds");
}

#[test]
fn parry_cannot_be_chained_forever() {
    let mut r = Run::new(Route::Drift, 1, &GameState::new(), &Depths::default());
    r.fight = Some(Fight::new(Tile::Rat, 1));
    assert!(r.turn(Command::Guard, 0));
    assert!(r.turn(Command::Guard, 0));
    assert_eq!(r.focus, 3);
    let charged = r.clone();
    assert!(!r.turn(Command::Guard, 0));
    assert_eq!(r, charged);
    assert!(r.turn(Command::Burst, 0));
    assert_eq!(r.focus, 0);
    assert!(r.fight.is_none());
}

/// Replay the same route with manual combat interventions. Keeping the
/// movement policy fixed isolates the value of reading enemy intent.
#[test]
fn active_guard_and_burst_policy_audit() {
    let wins = replay(&Depths::default(), true);
    assert_eq!(wins[0], 1000);
}

/// Equipment is a separate variable. Match layout, treatment of tonics
/// and movement while changing the chosen relic or combat policy.
#[test]
fn same_routes_with_banked_equipment() {
    let mut reached_five = false;
    for gear in [Gear::Mallet, Gear::Cloak, Gear::Flask] {
        let mut d = Depths {
            equipped: Some(gear),
            ..Depths::default()
        };
        *d.relics.rank(gear) = 3;
        for active in [false, true] {
            let wins = replay(&d, active);
            reached_five |= wins[4] > 0;
            assert_eq!(wins[0], 1000);
        }
    }
    assert!(
        reached_five,
        "no tested loadout crossed the fifth threshold"
    );
}

fn replay(depths: &Depths, active: bool) -> [usize; 5] {
    let state = GameState::new();
    let armor = depths.bonus(Gear::Cloak);
    let mut wins = [0; 5];
    let mut times = Vec::new();
    let mut hp = Vec::new();
    for seed in 0..1000 {
        let mut r = Run::new(Route::Drift, seed, &state, depths);
        for (i, total) in wins.iter_mut().enumerate() {
            if i > 0 {
                r.deeper();
            }
            for turns in 1..=160 {
                if !active {
                    r.auto = true;
                    r.automatic(armor);
                } else if r.hp <= r.max_hp / 3 && r.tonics > 0 {
                    assert!(r.step(Command::Heal, armor));
                } else if let Some(f) = &r.fight {
                    let command = if r.attack >= f.hp {
                        Command::Strike
                    } else if r.focus == 3 {
                        Command::Burst
                    } else {
                        Command::Guard
                    };
                    assert!(r.step(command, armor));
                } else {
                    r.auto = true;
                    r.automatic(armor);
                    r.auto = false;
                }
                if r.hp == 0 || r.cleared() {
                    if i == 0 {
                        times.push(turns);
                        hp.push(r.hp);
                    }
                    break;
                }
            }
            if !r.cleared() {
                break;
            }
            *total += 1;
        }
    }
    hp.sort();
    times.sort();
    println!(
        "Gear {:?}, active {active}, cumulative wins {wins:?}, median first floor HP {}, median actions {}",
        depths.equipped, hp[500], times[500]
    );
    wins
}
