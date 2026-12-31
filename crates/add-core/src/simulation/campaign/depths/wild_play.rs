use super::super::{Command::*, Outcome, Route, Scene, apply, retune, tick};
use super::*;
fn arrive(at: Cell) -> (GameState, Campaign) {
    let mut s = GameState::new();
    s.roster.total_crew = 1;
    s.roster.hero_assigned = false;
    s.hero_map = grid::xy(at);
    let mut c = Campaign {
        scene: Scene::Departure,
        ..Campaign::default()
    };
    c.horizon.trail.push(at);
    c.horizon.records.push(Record {
        cell: at,
        visits: 1,
        surveyed: true,
        searched: true,
        ..Record::default()
    });
    (s, c)
}
fn catalog() -> BTreeMap<Family, Cell> {
    let s = GameState::new();
    let mut out = BTreeMap::new();
    for at in 0..grid::COUNT as Cell {
        if let Some(key) = family(&s, at) {
            out.entry(key).or_insert(at);
        }
    }
    out
}

#[test]
fn the_complete_atlas_has_sparse_independent_signs_and_no_duplicate_landmarks() {
    let s = GameState::new();
    let mut counts = BTreeMap::new();
    let mut seeds = BTreeSet::new();
    let mut total = 0;
    for at in 0..grid::COUNT as Cell {
        let Some(key) = family(&s, at) else { continue };
        total += 1;
        *counts.entry(key).or_insert(0) += 1;
        assert!(grid::walkable(&s, at));
        assert!(grid::local(&s, at).is_none());
        assert!(!horizon::reserved_for_story(at));
        for n in 0..6 {
            assert!(!grid::adjacent(at, n).is_some_and(|p| family(&s, p).is_some()));
        }
        let (s, mut c) = arrive(at);
        let site = available(&s, &c).unwrap();
        assert!(seeds.insert(site.seed()));
        assert_eq!(site.family, key);
        c.inventory.insert(site.item);
        let site = available(&s, &c).unwrap();
        assert!(site.unlocked);
        let mut run = Run::new(Route::Drift, site.seed(), &s, &c.depths);
        run.begin_wild(&c.depths, site, true);
        for guaranteed in [Tile::Fork, Tile::Gate, Tile::Niche] {
            let positions = run
                .board
                .iter()
                .enumerate()
                .filter(|(_, t)| **t == guaranteed)
                .map(|p| p.0)
                .collect::<Vec<_>>();
            assert_eq!(positions.len(), 1, "{at} {guaranteed:?}");
            run.auto = true;
            run.fork = true;
            assert!(
                maze::path(&run, positions[0]).is_some(),
                "{at} {guaranteed:?}"
            );
        }
    }
    eprintln!(
        "Wilderness map {total} {counts:?}, first samples {:?}",
        catalog()
    );
    assert_eq!(counts.len(), 10);
    assert!((1500..=2500).contains(&total));
    assert!(counts.values().all(|n| *n > 8));
}

#[test]
fn a_hint_is_not_a_survey_and_cannot_bypass_named_story_or_crew_gates() {
    let (at, quiet) = (catalog()[&Relay], true);
    let (mut s, mut c) = arrive(at);
    let action = Scout { at, quiet };
    c.horizon.records[0].surveyed = false;
    assert!(
        !wilderness_offer(&s, &c, at, &c.horizon.records[0])
            .unwrap()
            .surveyed
    );
    assert!(!apply(&mut s, &mut c, action));
    c.horizon.records[0].surveyed = true;
    c.horizon.diverted = true;
    assert!(!apply(&mut s, &mut c, action));
    c.horizon.diverted = false;
    s.roster.total_crew = 0;
    assert!(!apply(&mut s, &mut c, action));
    s.roster.total_crew = 1;
    assert!(!apply(&mut s, &mut c, Scout { at: at + 1, quiet }));
    assert!(!apply(&mut s, &mut c, Enter(Route::Drift)));
    assert!(apply(&mut s, &mut c, action));
    assert!(apply(&mut s, &mut c, Withdraw));
    assert!(!s.roster.hero_assigned);
    assert_eq!(s.hero_survival.echo_scars, 0);
    for at in [25846, 25847, 26526, 9312, 24388, 23905, 77] {
        let (mut s, mut c) = arrive(at);
        assert!(!apply(&mut s, &mut c, Scout { at, quiet }));
    }
}

#[test]
fn search_plus_an_object_or_a_skill_unlocks_one_real_tool_in_each_family() {
    for (f, at) in catalog() {
        let (mut s, mut c) = arrive(at);
        let site = available(&s, &c).unwrap();
        assert!(!site.unlocked);
        c.inventory.insert(site.item.clone());
        assert!(available(&s, &c).unwrap().unlocked);
        c.horizon.records[0].searched = false;
        assert!(!available(&s, &c).unwrap().unlocked);
        c.horizon.records[0].searched = true;
        c.inventory.remove(&site.item);
        match site.skill {
            Skill::Theory => c.horizon.theory = site.rank,
            Skill::Tempo => c.horizon.tempo = site.rank,
            Skill::Stamina => c.horizon.stamina = site.rank,
        }
        assert!(available(&s, &c).unwrap().unlocked);
        let enter = Scout { at, quiet: true };
        assert!(apply(&mut s, &mut c, enter));
        assert!(apply(&mut s, &mut c, Seek));
        let old = c.depths.clone();
        tick(&mut s, &mut c, 3600., true);
        assert_eq!(old, c.depths);
        tick(&mut s, &mut c, 120., false);
        assert_eq!(c.depths.run.as_ref().unwrap().find, Find::Decide);
        assert!(apply(&mut s, &mut c, Pack));
        assert!(apply(&mut s, &mut c, Withdraw));
        assert!(c.depths.wild.tools.is_empty());
        assert!(apply(&mut s, &mut c, enter));
        assert_eq!(c.depths.run.as_ref().unwrap().seed, site.seed());
        assert!(apply(&mut s, &mut c, Seek));
        tick(&mut s, &mut c, 120., false);
        assert!(apply(&mut s, &mut c, Pack));
        assert!(apply(&mut s, &mut c, Auto));
        tick(&mut s, &mut c, 120., false);
        assert!(
            apply(&mut s, &mut c, Bank),
            "failed first descent {at} {f:?}"
        );
        assert!(!apply(&mut s, &mut c, Bank));
        assert!(c.depths.wild.tools.contains(&f));
        assert!(c.depths.last_prize.is_none());
        assert_eq!(retune(&c.depths).wild.tools, c.depths.wild.tools);
        assert!(!s.roster.hero_assigned);
        assert_eq!(s.hero_map, grid::xy(at));
        assert_eq!(c.horizon.trail, vec![at]);
        assert_eq!(available(&s, &c).unwrap().returns, 1);
        assert_ne!(available(&s, &c).unwrap().seed(), site.seed());
    }
}
#[test]
fn alarm_decisions_share_one_layout_and_real_consequences() {
    let at = catalog()[&Span];
    let (mut s, mut c) = arrive(at);
    s.resources.chorus = 20.;
    assert!(apply(&mut s, &mut c, Scout { at, quiet: false }));
    let loud = c.depths.run.as_ref().unwrap().clone();
    assert!(loud.haul > 0);
    assert!(apply(&mut s, &mut c, Sound));
    assert_eq!(
        c.depths.run.as_ref().unwrap().wild.as_ref().unwrap().noise,
        4
    );
    assert!(apply(&mut s, &mut c, Hide));
    assert!(!apply(&mut s, &mut c, Hide));
    assert_eq!(
        c.depths.run.as_ref().unwrap().wild.as_ref().unwrap().noise,
        1
    );
    assert!(apply(&mut s, &mut c, Withdraw));
    assert_eq!(c.depths.result, Outcome::Withdraw);
    assert!(apply(&mut s, &mut c, Scout { at, quiet: true }));
    let r = c.depths.run.as_mut().unwrap();
    assert_eq!(r.haul, 0);
    assert_eq!(r.board, loud.board);
    let mut quiet = r.wild.as_ref().unwrap().clone();
    let mut raid = loud.wild.unwrap();
    assert!(quiet.enter(Tile::Rat, 1));
    assert!(!raid.enter(Tile::Rat, 1));
    let mut f = Fight::new(Tile::Gate, 1);
    quiet.intent(&mut f, 1);
    let light = f.incoming;
    raid.intent(&mut f, 1);
    assert!(f.incoming > light);
    for _ in 0..20 {
        assert!(apply(&mut s, &mut c, Auto));
        tick(&mut s, &mut c, 120., false);
        if c.depths.run.is_none() {
            break;
        }
        assert!(apply(&mut s, &mut c, Deeper));
    }
    assert_eq!(c.depths.result, Outcome::Scar);
    assert_eq!(s.hero_survival.echo_scars, 1);
    assert!(!s.roster.hero_assigned);
    assert_eq!(c.horizon.trail, vec![at]);
}

#[test]
fn active_and_delegated_choices_balance_over_the_real_atlas() {
    let s = GameState::new();
    let mut runs = 0;
    let mut wins = [0, 0];
    let mut survivors = [0, 0];
    let mut haul = [0u32, 0];
    let mut gear = 0;
    for at in 0..grid::COUNT as Cell {
        if family(&s, at).is_none() {
            continue;
        }
        runs += 1;
        let (s, c) = arrive(at);
        let site = available(&s, &c).unwrap();
        for quiet in [true, false] {
            let slot = usize::from(!quiet);
            let mut r = Run::new(Route::Drift, site.seed(), &s, &c.depths);
            r.begin_wild(&c.depths, site.clone(), quiet);
            r.auto = true;
            for level in 1..=2 {
                for _ in 0..160 {
                    if r.hp == 0 || r.cleared() {
                        break;
                    }
                    r.automatic(0)
                }
                assert!(r.hp == 0 || r.cleared(), "stuck {at} {quiet} at {level}");
                if !r.cleared() {
                    break;
                }
                if level == 1 {
                    wins[slot] += 1;
                    haul[slot] += r.haul;
                } else {
                    survivors[slot] += 1
                }
                r.deeper();
                r.auto = true;
            }
        }
        let mut d = Depths::default();
        d.wild.tools.extend([
            Burrow, Roots, Pipes, Quarry, Reed, Cove, Press, Ferry, Span, Relay,
        ]);
        let mut r = Run::new(Route::Drift, site.seed(), &s, &d);
        r.begin_wild(&d, site, false);
        r.auto = true;
        for _ in 0..160 {
            if r.hp == 0 || r.cleared() {
                break;
            }
            r.automatic(0)
        }
        gear += usize::from(r.cleared());
    }
    eprintln!(
        "Wilderness pacing, {runs} floors. Quiet then raid. First {wins:?}, second {survivors:?}, haul if banked {haul:?}, fully equipped raids {gear}"
    );
    assert!(wins[0] > wins[1] && wins[0] * 100 >= runs * 92);
    assert!(haul[1] > haul[0]);
    assert!(gear > wins[1]);
    // The raid can pay well but remains measurably dangerous before
    // acquiring tools. Quiet observation should still be worth doing.
    assert!((runs * 75..=runs * 95).contains(&(wins[1] * 100)));
    assert!(haul[1] < haul[0] * 2);
    assert!(survivors[0] < wins[0] && survivors[1] < wins[1]);
}

#[test]
fn spending_a_find_changes_a_run_and_duplicates_pay_memory_once() {
    let at = catalog()[&Quarry];
    let (mut s, mut c) = arrive(at);
    c.horizon.stamina = 4;
    let enter = Scout { at, quiet: true };
    assert!(apply(&mut s, &mut c, enter));
    assert!(apply(&mut s, &mut c, Seek));
    tick(&mut s, &mut c, 120., false);
    let before = c.depths.run.as_ref().unwrap().clone();
    assert!(apply(&mut s, &mut c, Use));
    assert!(!apply(&mut s, &mut c, Pack));
    let r = c.depths.run.as_ref().unwrap();
    assert_eq!(r.wild.as_ref().unwrap().noise, 0);
    assert_eq!(
        r.wild.as_ref().unwrap().passes,
        before.wild.unwrap().passes + 1
    );
    assert_eq!(r.hp, (before.hp + 12).min(r.max_hp));
    assert!(apply(&mut s, &mut c, Auto));
    tick(&mut s, &mut c, 120., false);
    assert!(apply(&mut s, &mut c, Bank));
    assert!(c.depths.wild.tools.is_empty());
    c.depths.wild.tools.insert(Quarry);
    assert!(apply(&mut s, &mut c, enter));
    assert!(apply(&mut s, &mut c, Seek));
    tick(&mut s, &mut c, 120., false);
    let old = c.depths.run.as_ref().unwrap().haul;
    assert!(apply(&mut s, &mut c, Pack));
    assert_eq!(c.depths.run.as_ref().unwrap().haul, old + 2);
    assert!(!apply(&mut s, &mut c, Pack));
    assert!(!apply(&mut s, &mut c, Use));
    assert!(apply(&mut s, &mut c, Withdraw));
    assert_eq!(c.depths.wild.tools.len(), 1);
}

#[test]
fn an_alternate_room_template_remaps_only_the_selected_floor_and_tiles() {
    let profile = Profile {
        transform: &[
            (Tile::Trap, Tile::Glass, false),
            (Tile::Rat, Tile::Reverb, true),
        ],
        item: "item.seed_bag",
        rank: 1,
        skill: Skill::Theory,
        risk: 1,
        subject: Population::Road,
        pattern: [1, 3, 7],
        deep: Deep::Alert,
    };
    assert_eq!(profile.tile(Tile::Trap, false), Tile::Glass);
    assert_eq!(profile.tile(Tile::Trap, true), Tile::Glass);
    assert_eq!(profile.tile(Tile::Rat, false), Tile::Rat);
    assert_eq!(profile.tile(Tile::Rat, true), Tile::Reverb);
    assert_eq!(profile.tile(Tile::Gate, true), Tile::Gate);
}
