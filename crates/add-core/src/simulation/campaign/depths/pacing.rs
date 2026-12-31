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

/// Earn the loadout via real route commitments before comparing policies.
/// Every trial starts on the same board with no Hero XP or polish.
fn collect_relics() -> Depths {
    let mut state = GameState::new();
    state.objectives.recruitment_enabled = true;
    state.roster.hero_assigned = true;
    let mut campaign = Campaign {
        scene: Scene::Departure,
        ..Campaign::default()
    };
    assert!(!apply(
        &mut state,
        &mut campaign,
        Command::Equip(Gear::Cloak)
    ));
    let mut elapsed = 0;
    for (route, gear) in [
        (Route::Drift, Gear::Mallet),
        (Route::Bells, Gear::Cloak),
        (Route::Well, Gear::Flask),
    ] {
        for rank in 1..=3 {
            let old = campaign.depths.equipped;
            assert!(apply(&mut state, &mut campaign, Command::Enter(route)));
            assert!(!apply(&mut state, &mut campaign, Command::Equip(gear)));
            assert!(apply(&mut state, &mut campaign, Command::Auto));
            for _ in 0..160 {
                tick(&mut state, &mut campaign, 0.75, false);
                elapsed += 1;
                if !campaign.depths.run.as_ref().unwrap().auto {
                    break;
                }
            }
            assert!(apply(&mut state, &mut campaign, Command::Bank));
            assert_eq!(campaign.depths.equipped, old.or(Some(gear)));
            assert_eq!(*campaign.depths.relics.rank(gear), rank);
            assert!(apply(&mut state, &mut campaign, Command::Equip(gear)));
            let saved = serde_json::to_string(&campaign.depths).unwrap();
            campaign.depths = serde_json::from_str(&saved).unwrap();
            assert_eq!(campaign.depths.equipped, Some(gear));
        }
        println!(
            "Acquired {gear:?} rank 3 after {} banks and {elapsed} automatic actions",
            campaign.depths.clears
        );
    }
    assert_eq!(campaign.depths.clears, 9);
    retune(&campaign.depths)
}

#[test]
fn same_routes_with_banked_equipment() {
    let mut reached_five = false;
    let mut d = collect_relics();
    for gear in [Gear::Mallet, Gear::Cloak, Gear::Flask] {
        d.equipped = Some(gear);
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
                    assert!(r.step(r.protect(command, armor), armor));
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

#[test]
fn surveyed_walk_audit() {
    let mut hazards = 0;
    let mut caches = 0;
    let state = GameState::new();
    for seed in 0..1000 {
        let mut r = Run::new(Route::Drift, seed, &state, &Depths::default());
        r.seen.fill(true);
        for target in [Tile::Fork, Tile::Gate] {
            let goal = r.board.iter().position(|&tile| tile == target).unwrap();
            let walk = maze::path(&r, goal).unwrap();
            for cell in walk {
                hazards += usize::from(r.board[cell] == Tile::Trap);
                caches += usize::from(r.board[cell] == Tile::Cache);
                r.board[cell] = Tile::Floor;
            }
            r.position = goal;
        }
    }
    println!("1000 surveyed walks, {hazards} snares, {caches} caches");
    assert!(hazards < 200 && caches > 1000);
}

#[test]
fn loss_with_available_tonic() {
    let mut losses = 0;
    let mut stocked = 0;
    let state = GameState::new();
    let d = collect_relics();
    assert_eq!(d.equipped, Some(Gear::Flask));
    for seed in 0..1000 {
        let mut r = Run::new(Route::Drift, seed, &state, &d);
        for floor in 1..=6 {
            if floor > 1 {
                r.deeper();
            }
            r.auto = true;
            for _ in 0..160 {
                r.automatic(0);
                if r.cleared() || r.hp == 0 {
                    break;
                }
            }
            if r.hp == 0 {
                losses += 1;
                stocked += usize::from(r.tonics > 0);
                break;
            }
        }
    }
    println!("Flask losses with unused tonic {stocked}/{losses}");
    assert_eq!(stocked, 0);
}

#[test]
fn lethal_intent_considers_finishing_blow_and_armour() {
    let mut r = Run::new(Route::Drift, 1, &GameState::new(), &Depths::default());
    r.depth = 5;
    r.fight = Some(Fight::new(Tile::Gate, 5));
    r.hp = 12; // Above one third. The next unblocked reply deals exactly 12.
    r.focus = 3;
    r.auto = true;
    let mut finishing = r.clone();
    finishing.fight.as_mut().unwrap().hp = 1;
    finishing.automatic(0);
    assert_eq!((finishing.hp, finishing.tonics), (12, 1));
    let mut armoured = r.clone();
    armoured.automatic(1);
    assert_eq!((armoured.hp, armoured.tonics), (1, 1));
    let mut parrying = r.clone();
    parrying.focus = 0;
    parrying.automatic(0);
    assert_eq!((parrying.hp, parrying.tonics), (8, 1));
    r.automatic(0);
    assert_eq!((r.hp, r.tonics, r.focus), (26, 0, 3));
    assert_eq!(r.fight.unwrap().round, 0);
}

#[test]
fn known_detour_only_and_direct_snare_commitment() {
    let mut r = Run::new(Route::Drift, 1, &GameState::new(), &Depths::default());
    r.position = 0;
    r.board.fill(Tile::Wall);
    r.seen.fill(false);
    for i in [0, 1, 2, 9, 10, 11] {
        r.board[i] = Tile::Floor;
    }
    r.board[1] = Tile::Trap;
    r.board[10] = Tile::Cache;
    r.seen[0..3].fill(true);
    assert_eq!(maze::path(&r, 2).unwrap(), [1, 2]);
    r.seen[9..12].fill(true);
    assert_eq!(maze::path(&r, 2).unwrap(), [9, 10, 11, 2]);
    let mut direct = r.clone();
    assert!(direct.step(Command::Move(1), 0));
    assert_eq!(direct.hp, direct.max_hp - 3);
    assert!(r.step(Command::Move(2), 0));
    assert_eq!((r.position, r.haul, r.tonics), (10, 2, 2));
    assert_eq!(r.hp, r.max_hp);
    let mut greedy = direct;
    greedy.board[1] = Tile::Trap;
    greedy.board[9] = Tile::Rat;
    greedy.position = 0;
    assert_eq!(maze::path(&greedy, 2).unwrap(), [1, 2]);
}

/// Compare a sequence of real destination taps with automatic walking.
/// Both cohorts pay the same three Chorus and delegate all battles.
#[test]
fn resurvey_after_each_event() {
    let mut state = GameState::new();
    let mut counts = [(0, 0, 0); 2];
    for seed in 0..1000 {
        for (manual, (snares, caches, haul)) in counts.iter_mut().enumerate() {
            let mut campaign = Campaign::default();
            campaign.depths.run = Some(Run::new(Route::Drift, seed, &state, &campaign.depths));
            state.resources.chorus = 3.;
            assert!(apply(&mut state, &mut campaign, Command::Sound));
            assert_eq!(state.resources.chorus, 0.);
            let r = campaign.depths.run.as_mut().unwrap();
            for _ in 0..160 {
                if r.cleared() {
                    break;
                }
                if manual == 0 || r.fight.is_some() || r.hp <= r.max_hp / 3 && r.tonics > 0 {
                    r.auto = true;
                    r.automatic(0);
                    r.auto = false;
                } else {
                    let target = if r.fork { Tile::Gate } else { Tile::Fork };
                    let goal = r.board.iter().position(|&x| x == target).unwrap();
                    assert!(r.step(Command::Move(goal), 0));
                }
            }
            assert!(r.cleared());
            *snares += 2 - r.board.iter().filter(|&&t| t == Tile::Trap).count();
            *caches += 2 - r.board.iter().filter(|&&t| t == Tile::Cache).count();
            *haul += r.haul;
        }
    }
    println!("Auto and manual (snares,caches,haul) after replanning {counts:?}");
    assert!(counts[1].0 < counts[0].0);
    assert!(counts[1].1 > counts[0].1);
}
