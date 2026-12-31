use super::*;
use crate::{
    GameCommand,
    simulation::campaign::{Action, crossing, roam},
};
use Command::*;
use Work::*;

#[test]
fn specialist_and_regional_conditions_raise_extraction_grade_to_three() {
    let at = (0..grid::COUNT as u16)
        .find(|&cell| {
            super::rich(cell)
                && super::super::engine::World::default()
                    .forecast(cell, 0.)
                    .weather
                    == super::super::engine::Weather::Clear
        })
        .expect("a rich cell under clear spring skies");
    assert_eq!(super::extraction_grade(at, 0, false), 2);
    assert_eq!(super::extraction_grade(at, 1, false), 3);
    assert_eq!(super::extraction_grade(at, 0, true), 3);
}
fn apply(s: &mut Simulation, command: Command) -> bool {
    s.apply(GameCommand::Campaign {
        action: Action::Horizon(command),
    })
    .accepted
}
fn reload(s: &Simulation) -> Simulation {
    Simulation::from_state(crate::import_save(&crate::export_save(&s.state).unwrap()).unwrap())
}
fn step(s: &Simulation, to: Cell) -> Command {
    let o = s.horizon_offer().expect("walking free");
    let e = o.steps.iter().find(|e| e.to == to).unwrap();
    Command::Step {
        from: o.at,
        to,
        limit: e.limit,
    }
}
fn edge() -> Simulation {
    let mut s = crossing::arrive(crossing::Command::Start);
    let cell = s
        .state
        .hexes
        .iter()
        .position(|h| (h.q, h.r) == (2, 4))
        .unwrap();
    let now = s.foot_routes().unwrap();
    let r = now.routes[cell].as_ref().expect("reachable from Studio");
    let cmd = roam::Command::Move {
        from: now.from,
        cell,
        exposed: r.exposed,
        limit: r.limit,
        rescue: r.rescue,
    };
    assert!(
        s.apply(GameCommand::Campaign {
            action: Action::Foot(cmd)
        })
        .accepted
    );
    assert_eq!(s.state.hero_map, HexCoordState::new(2, 4));
    s
}
fn horizon(s: &Simulation) -> &Horizon {
    &s.state.campaign.as_ref().unwrap().horizon
}
fn job(s: &mut Simulation, work: Work, seconds: f64) {
    let at = id(s.state.hero_map).unwrap();
    assert!(
        apply(s, Start { at, work }),
        "{at} {work:?} {:?} {:?}",
        horizon(s),
        s.state.hero_survival
    );
    assert!(s.apply(GameCommand::Tick { seconds }).accepted);
    assert!(horizon(s).task.is_none());
}

#[test]
fn no_shortcuts_or_remote_expeditions() {
    let mut s = crossing::arrive(crossing::Command::Prologue);
    assert!(s.horizon_offer().is_none());
    assert!(!apply(
        &mut s,
        Start {
            at: 23905,
            work: Investigate
        }
    ));
    let mut s = edge();
    let from = id(s.state.hero_map).unwrap();
    assert!(!apply(
        &mut s,
        Command::Step {
            from,
            to: 9312,
            limit: false
        }
    ));
    assert!(!apply(
        &mut s,
        Command::Step {
            from,
            to: 65535,
            limit: false
        }
    ));
    let now = s.state.clock_seconds;
    let cmd = step(&s, 24388);
    assert!(apply(&mut s, cmd));
    assert_eq!(s.state.hero_map, xy(24388));
    assert!(s.state.discovered_cells.contains(&xy(24388)));
    assert!(s.foot_routes().is_none());
    assert!(!apply(&mut s, cmd));
    let mut s = reload(&s);
    assert_eq!(s.state.hero_map, xy(24388));
    assert_eq!(horizon(&s).trail, [24388]);
    assert!(s.state.discovered_cells.contains(&xy(24388)));
    assert_eq!(now + 60., s.state.clock_seconds);
    let back = step(&s, from);
    assert!(apply(&mut s, back));
    assert!(horizon(&s).trail.is_empty());
    assert!(s.foot_routes().is_some());
    assert_eq!(s.state.hero_map, xy(from));
    assert_eq!(now + 120., s.state.clock_seconds);
}
#[test]
fn bel_air_search_pauses_on_close_and_relic_is_unique() {
    let mut s = edge();
    let at = 24388;
    let cmd = step(&s, at);
    assert!(apply(&mut s, cmd));
    assert!(!apply(&mut s, Start { at, work: Explore }));
    assert!(apply(
        &mut s,
        Start {
            at,
            work: Investigate
        }
    ));
    assert!(s.apply(GameCommand::Tick { seconds: 2. }).accepted);
    let mut s = reload(&s);
    let old = horizon(&s).clone();
    assert!(
        s.apply(GameCommand::RunOfflineCatchup {
            elapsed_seconds: 7200.
        })
        .accepted
    );
    assert_eq!(horizon(&s), &old);
    assert_eq!(s.state.hero_map, xy(at));
    assert!(s.apply(GameCommand::Tick { seconds: 3. }).accepted);
    assert!(horizon(&s).task.is_none());
    assert_eq!(horizon(&s).packs, 1);
    assert!(!apply(&mut s, Answer { at, choice: 1 }));
    job(&mut s, Explore, 10.);
    assert!(
        s.state
            .campaign
            .as_ref()
            .unwrap()
            .inventory
            .contains("item.postal_roll")
    );
    assert!(apply(&mut s, Answer { at, choice: 0 }));
    assert_eq!(horizon(&s).reading(at).attempts, 1);
    assert!(apply(&mut s, Answer { at, choice: 1 }));
    assert!(!apply(&mut s, Answer { at, choice: 1 }));
    assert!(
        s.state
            .campaign
            .as_ref()
            .unwrap()
            .inventory
            .contains("item.bel_air_stamp")
    );
    assert!(apply(&mut s, Train(Lesson::Sustain)));
    assert!(!apply(&mut s, Train(Lesson::Sustain)));
    s.state.hero_survival.viral_load_ratio = 0.36;
    job(&mut s, Rest, 12.);
    assert_eq!(s.state.hero_survival.viral_load_ratio, 0.);
    let stock = s.horizon_offer().unwrap().stock;
    for _ in 0..stock {
        let grade = s.horizon_offer().unwrap().harvest_grade;
        let packs = horizon(&s).packs;
        job(&mut s, Harvest, 7.);
        assert_eq!(horizon(&s).packs, packs + u16::from(grade));
    }
    let before = s.state.campaign.as_ref().unwrap().world.clone();
    assert!(!apply(&mut s, Start { at, work: Harvest }));
    assert_eq!(s.state.campaign.as_ref().unwrap().world, before);
    // Ecological growth uses the calendar, even when Watch grants
    // less than a single harvest period of camp production.
    assert!(
        s.apply(GameCommand::RunOfflineCatchup {
            elapsed_seconds: 86400.
        })
        .accepted
    );
    assert!(s.state.campaign.as_ref().unwrap().last_offline < 360.);
    assert!(s.horizon_offer().unwrap().stock > 0);
}

#[test]
fn camp_on_the_wrong_shore_or_out_of_breath() {
    let mut s = edge();
    let from = id(s.state.hero_map).unwrap();
    let at = 24388;
    let cmd = step(&s, at);
    assert!(apply(&mut s, cmd));
    let mut bad = s.state.clone();
    bad.campaign.as_mut().unwrap().horizon.trail.push(9312);
    let fallback = Simulation::from_state(bad);
    assert_eq!(fallback.state.hero_map, xy(from));
    assert!(!horizon(&fallback).outside());
    s.state.hero_survival.viral_load_ratio = 0.999;
    s.state.hero_survival.exposure.proving_restore_available = false;
    assert!(!apply(
        &mut s,
        Command::Step {
            from: at,
            to: from,
            limit: true
        }
    ));
    let deadline = s.state.campaign.as_ref().unwrap().world.elapsed
        + s.horizon_offer().unwrap().rescue.unwrap();
    let before = s.state.hero_survival.echo_scars;
    assert!(apply(&mut s, Rescue { at }));
    assert_eq!(s.state.campaign.as_ref().unwrap().world.elapsed, deadline);
    assert_eq!(s.state.hero_survival.echo_scars, before + 1);
    assert_eq!(s.state.hero_map, xy(from));
    assert!(!horizon(&s).outside());
}

// This intentionally uses only legal commands. It exercises distant visits
// without writing a trail, a flag, a resource or an answer into a save.
fn journey_to(s: &Simulation, start: Cell, goal: Cell) -> Vec<Cell> {
    let mut prev = vec![Cell::MAX; grid::COUNT];
    let mut q = std::collections::VecDeque::from([start]);
    prev[usize::from(start)] = start;
    while let Some(i) = q.pop_front() {
        if i == goal {
            break;
        }
        for n in 0..6 {
            let Some(v) = grid::adjacent(i, n) else {
                continue;
            };
            let parent = &mut prev[usize::from(v)];
            if *parent != Cell::MAX
                || grid::local(&s.state, v).is_some()
                || !grid::walkable(&s.state, v)
            {
                continue;
            }
            *parent = i;
            q.push_back(v);
        }
    }
    let mut at = goal;
    let mut result = vec![];
    while at != start {
        assert_ne!(at, Cell::MAX, "isolated landmark {goal}");
        result.push(at);
        at = prev[usize::from(at)];
    }
    result.reverse();
    result
}
#[test]
#[ignore = "full 36-stop road test, including every check point and a reverse walk"]
fn never_edit_a_save_on_the_way_to_all_thirty_six() {
    let mut s = edge();
    let anchor = id(s.state.hero_map).unwrap();
    let mut last = anchor;
    let mut legs = 0usize;
    let mut camps = 0;
    let mut confronted = 0;
    for &(goal, ref key, code, _) in sites() {
        let path = journey_to(&s, last, goal);
        for to in path {
            let now = id(s.state.hero_map).unwrap();
            let cmd = step(&s, to);
            assert!(apply(&mut s, cmd), "leg {legs}, {now} to {to}");
            legs += 1;
            let at = id(s.state.hero_map).unwrap();
            assert_eq!(to, at);
            if horizon(&s).encounter.is_some() {
                confronted += 1;
                // Solve on-site if possible. Avoid spending our last meals
                // for a chance encounter on the way.
                let face = at == goal || horizon(&s).packs >= 6;
                assert!(apply(&mut s, Resolve { at, face }), "encounter {at}");
            }
            if s.state.hero_survival.viral_load_ratio >= 0.72 && !horizon(&s).diverted {
                if !horizon(&s).reading(at).surveyed {
                    job(&mut s, Investigate, 5.)
                }
                if horizon(&s).packs == 0 {
                    job(&mut s, Harvest, 7.)
                }
                job(&mut s, Rest, 12.);
                camps += 1;
            }
            assert!(!s.state.hero_survival.exposure.fatal);
        }
        let at = id(s.state.hero_map).unwrap();
        assert_eq!(at, goal);
        if !horizon(&s).reading(at).surveyed {
            job(&mut s, Investigate, 5.);
        }
        if !horizon(&s).reading(at).searched {
            job(&mut s, Explore, 10.);
        }
        assert!(
            apply(
                &mut s,
                Answer {
                    at,
                    choice: answer(code)
                }
            ),
            "failed {key}"
        );
        s = reload(&s);
        assert!(s.state.campaign.as_ref().unwrap().inventory.contains(key));
        assert_eq!(id(s.state.hero_map), Some(goal));
        assert!(s.state.discovered_cells.contains(&xy(goal)));
        assert!(horizon(&s).reading(at).solved);
        last = goal;
    }
    let trail = horizon(&s).trail.clone();
    for &to in trail.iter().rev().skip(1).chain(std::iter::once(&anchor)) {
        let cmd = step(&s, to);
        assert!(apply(&mut s, cmd), "failed to follow breadcrumbs to {to}");
        if horizon(&s).encounter.is_some() {
            assert!(apply(&mut s, Resolve { at: to, face: true }));
        }
        if to != anchor && s.state.hero_survival.viral_load_ratio >= 0.7 {
            if !horizon(&s).reading(to).surveyed {
                job(&mut s, Investigate, 5.)
            }
            job(&mut s, Rest, 12.);
        }
    }
    s = reload(&s);
    assert!(s.foot_routes().is_some());
    assert_eq!(id(s.state.hero_map), Some(anchor));
    assert_eq!(horizon(&s).records.iter().filter(|r| r.solved).count(), 36);
    eprintln!(
        "{} outward legs, {} home, {} camps, {} hazards on the way, {} records, {} bytes in save",
        legs,
        trail.len(),
        camps,
        confronted,
        horizon(&s).records.len(),
        crate::export_save(&s.state).unwrap().len()
    );
}

// Separate the paid-campaign circuit above from deterministic schedule
// fixtures. No campaign exposes a control that sets the random seed.
fn order_setup() -> (Simulation, [Cell; 6]) {
    let mut s = edge();
    let at = 24388;
    let cmd = step(&s, at);
    assert!(apply(&mut s, cmd));
    let c = s.state.campaign.as_mut().unwrap();
    c.inventory.insert("item.postal_roll".into());
    assert!(apply(
        &mut s,
        Mark {
            at,
            destination: Some(9312)
        }
    ));
    let mut path = [0; 6];
    path.copy_from_slice(&journey_to(&s, at, 9312)[..6]);
    (s, path)
}

#[test]
fn itinerary_orders_need_the_flywheel_and_cannot_skip_a_cell_or_spend_the_reserve() {
    use itinerary::Command::*;
    let (mut s, mut path) = order_setup();
    let at = 24388;
    let order = Itinerary(Preview {
        at,
        path,
        length: 6,
    });
    assert!(!apply(&mut s, order));
    s.state.campaign.as_mut().unwrap().automation = true;
    let original = path[0];
    path[0] = 9312;
    assert!(!apply(
        &mut s,
        Itinerary(Preview {
            at,
            path,
            length: 6
        })
    ));
    path[0] = original;
    assert!(!apply(
        &mut s,
        Itinerary(Preview {
            at,
            path,
            length: 7
        })
    ));
    let hour = 60. / s.hero_outside_time_seconds_0_to_1();
    let load = 1. - hour * 3.4;
    s.state.hero_survival.viral_load_ratio = load;
    assert!(apply(&mut s, order));
    assert_eq!(s.state.hero_survival.viral_load_ratio, load);
    let walk = horizon(&s).walk.as_ref().unwrap();
    assert!(walk.path.len() < 6 && !walk.path.is_empty());
    assert!(!apply(&mut s, Itinerary(Go { at, night: true })));
    assert!(!apply(
        &mut s,
        Command::Step {
            from: at,
            to: original,
            limit: false
        }
    ));
    assert!(apply(&mut s, Itinerary(Halt)));
    s.state.hero_survival.viral_load_ratio = 1. - hour * 1.1;
    assert!(!s.horizon_offer().unwrap().can_march);
    assert!(!apply(&mut s, order));
}
fn order_fixture(half: bool) -> (Simulation, Cell) {
    use itinerary::Command::*;
    let (mut s, path) = order_setup();
    let at = 24388;
    s.state.campaign.as_mut().unwrap().automation = true;
    for seed in 1..1000 {
        s.state.rng_seed = seed;
        assert!(apply(
            &mut s,
            Itinerary(Preview {
                at,
                path,
                length: 1
            })
        ));
        if (horizon(&s).walk.as_ref().unwrap().seconds == 30.) == half {
            return (s, path[0]);
        }
        assert!(apply(&mut s, Itinerary(Halt)));
    }
    panic!("expected both kinds of roads")
}

#[test]
fn itinerary_halfway_is_persistent_and_only_one_charge_or_gift_is_possible() {
    use itinerary::Command as Order;
    let (mut s, to) = order_fixture(true);
    let at = 24388;
    let now = s.state.clock_seconds;
    let visits = horizon(&s).records.len();
    let first = Itinerary(Order::Arrive {
        from: at,
        to,
        second: false,
    });
    let last = Itinerary(Order::Arrive {
        from: at,
        to,
        second: true,
    });
    assert!(!apply(&mut s, first));
    assert!(apply(&mut s, Itinerary(Order::Go { at, night: false })));
    assert!(!apply(&mut s, last));
    assert!(apply(&mut s, first));
    assert_eq!(now + 30., s.state.clock_seconds);
    assert_eq!(visits, horizon(&s).records.len());
    assert_eq!(id(s.state.hero_map), Some(at));
    let mut s = reload(&s);
    assert!(!apply(&mut s, first));
    assert!(!apply(&mut s, last));
    let help = Itinerary(Order::Answer { at, help: true });
    let pass = Itinerary(Order::Answer { at, help: false });
    if !apply(&mut s, help) {
        assert!(apply(&mut s, pass));
    }
    assert!(!apply(&mut s, help));
    assert!(!apply(&mut s, pass));
    assert_eq!(visits, horizon(&s).records.len());
    let mut s = reload(&s);
    assert!(apply(&mut s, last));
    assert!(!apply(&mut s, last));
    assert_eq!(id(s.state.hero_map), Some(to));
    assert_eq!(now + 60., s.state.clock_seconds);
    assert!(horizon(&s).reading(to).traveller);
    assert!(horizon(&s).walk.is_none());
}
#[test]
fn itinerary_offline_requires_both_patrol_and_consent_and_never_overshoots() {
    use itinerary::Command::*;
    let (s, to) = order_fixture(false);
    let at = 24388;
    for night in [false, true] {
        let mut s = reload(&s);
        let c = s.state.campaign.as_mut().unwrap();
        c.memory = 1;
        c.orders = super::super::Orders::Patrol;
        assert!(apply(&mut s, Itinerary(Go { at, night })));
        let mut s = reload(&s);
        for _ in 0..2 {
            assert!(
                s.apply(GameCommand::RunOfflineCatchup {
                    elapsed_seconds: 7200.
                })
                .accepted
            );
            assert_eq!(id(s.state.hero_map), Some(if night { to } else { at }));
        }
        assert_eq!(horizon(&s).walk.is_some(), !night);
        assert_eq!(horizon(&s).receipt.is_some(), night);
    }
}

#[test]
fn district_visits_survive_without_search_or_remote_rewards() {
    let mut s = edge();
    let at = 24388;
    let cmd = step(&s, at);
    assert!(apply(&mut s, cmd));
    job(&mut s, Investigate, 5.);
    s.state.hero_survival.viral_load_ratio = 0.;
    let district = s.horizon_offer().unwrap().district.unwrap();
    let from = district.here;
    let to = 32;
    let route = district.paths[to].as_ref().unwrap();
    let limit = route.limit;
    let search = Search { at, section: to };
    let walk = Local {
        at,
        from,
        to,
        limit,
    };
    assert!(!apply(&mut s, search));
    assert!(!apply(
        &mut s,
        Local {
            at: at + 1,
            from,
            to,
            limit
        }
    ));
    assert!(!apply(
        &mut s,
        Local {
            at,
            from,
            to,
            limit: !limit
        }
    ));
    assert!(horizon(&s).addresses.is_empty());
    assert!(apply(&mut s, walk));
    let mut s = reload(&s);
    assert!(!apply(&mut s, walk));
    let expected: Vec<_> = route
        .path
        .iter()
        .filter(|slot| district.sites.contains(slot))
        .map(|&slot| usize::from(at) * 64 + slot)
        .collect();
    assert!(expected.contains(&(usize::from(at) * 64 + to)));
    assert_eq!(horizon(&s).addresses, expected);
    assert!(horizon(&s).reading(at).finds.is_empty());
    assert!(apply(&mut s, search));
    assert!(!apply(&mut s, search));
    let retuned = horizon(&s).clone().retune();
    assert_eq!(retuned.addresses, expected);
    assert_eq!(retuned.reading(at).finds, [to]);
}

#[test]
fn the_half_kilometre_quote_includes_the_same_scar_as_the_walk() {
    let mut s = edge();
    let at = 24388;
    let cmd = step(&s, at);
    assert!(apply(&mut s, cmd));
    job(&mut s, Investigate, 5.);
    s.state.campaign.as_mut().unwrap().scars = serde_json::from_value(serde_json::json!({
        "stacks":{"echo_scar_salt_and_snow":2}
    }))
    .unwrap();
    s.state.hero_survival.echo_scars = 2;
    s.state.hero_survival.viral_load_ratio = 0.25;
    let o = s.horizon_offer().unwrap().district.unwrap();
    let (to, p) = o
        .paths
        .iter()
        .enumerate()
        .find_map(|(i, x)| {
            x.as_ref()
                .filter(|v| v.seconds > 0. && v.allowed)
                .map(|p| (i, p))
        })
        .unwrap();
    let command = Local {
        at,
        from: o.here,
        to,
        limit: p.limit,
    };
    assert!(apply(&mut s, command));
    assert!((s.state.hero_survival.viral_load_ratio - p.load).abs() < 1e-10);
}

#[test]
fn lost_property_needs_the_local_answer_and_both_active_jobs() {
    let mut s = edge();
    let at = 24388;
    let cmd = step(&s, at);
    assert!(apply(&mut s, cmd));
    job(&mut s, Investigate, 5.);
    job(&mut s, Explore, 10.);
    assert!(!apply(&mut s, Start { at, work: Trace }));
    assert!(apply(&mut s, Answer { at, choice: 1 }));
    assert!(!apply(&mut s, Start { at, work: Lift }));
    job(&mut s, Trace, 6.);
    assert!(apply(&mut s, Start { at, work: Lift }));
    assert!(
        s.apply(GameCommand::RunOfflineCatchup {
            elapsed_seconds: 18000.
        })
        .accepted
    );
    let mut s = reload(&s);
    assert!(horizon(&s).archive.is_empty());
    assert!(apply(&mut s, Abandon { at }));
    job(&mut s, Lift, 10.);
    assert_eq!(horizon(&s).archive[0].at, at);
    assert!(!apply(&mut s, Start { at, work: Lift }));
    assert!(!apply(&mut s, Start { at, work: Trace }));
    let h = horizon(&s).clone().retune();
    assert_eq!(h.reading(at).layer, 2);
    assert_eq!(h.archive.len(), 1);
    assert_eq!(h.archive[0].series, 3);
    assert!(
        s.state
            .campaign
            .as_ref()
            .unwrap()
            .inventory
            .contains("item.missing_property")
    );
}

#[test]
fn a_fresh_report_prices_and_explains_the_same_harvest_across_reload() {
    let mut s = edge();
    let at = 24388;
    let cmd = step(&s, at);
    assert!(apply(&mut s, cmd));
    let c = s.state.campaign.as_mut().unwrap();
    c.horizon.at(at).surveyed = true;
    let trip = c.world.record(
        Outcome::Return(0),
        vec![Entity::Expedition(c.cycle, 1)],
        vec![Entity::Studio],
        None,
    );
    c.world.report(at, trip);
    job(&mut s, Explore, 10.);
    let mut s = reload(&s);
    let quoted = s.horizon_offer().unwrap().harvest_grade;
    let before = horizon(&s).packs;
    job(&mut s, Harvest, 7.);
    let world = &s.state.campaign.as_ref().unwrap().world;
    let event = world.events.last().unwrap();
    let Outcome::Harvest(calc) = &event.outcome else {
        panic!("missing harvest receipt")
    };
    assert!(
        calc.terms
            .contains(&(super::super::engine::Source::Report, 1))
    );
    assert_eq!(calc.result, i16::from(quoted));
    assert_eq!(horizon(&s).packs, before + u16::from(quoted));
    assert!(
        world
            .events
            .iter()
            .any(|e| Some(e.id) == event.cause && e.outcome == Outcome::Report)
    );
}

#[test]
fn interrupted_wall_clock_keeps_earned_night_steps() {
    use itinerary::Command::*;
    let (mut s, to) = order_fixture(false);
    let at = 24388;
    s.state.campaign.as_mut().unwrap().orders = super::super::Orders::Patrol;
    assert!(apply(&mut s, Itinerary(Go { at, night: true })));
    let advance = |s: &mut Simulation, dt| {
        assert!(
            s.apply(GameCommand::RunOfflineCatchup {
                elapsed_seconds: dt
            })
            .accepted
        )
    };
    let mut whole = reload(&s);
    advance(&mut whole, 1.);
    let mut tenths = reload(&s);
    for _ in 0..10 {
        advance(&mut tenths, 0.1);
    }
    assert_eq!(id(tenths.state.hero_map), Some(to));
    assert_eq!(horizon(&tenths).receipt, horizon(&whole).receipt);
    for _ in 0..3 {
        advance(&mut s, 0.25);
        s = reload(&s);
        assert_eq!(id(s.state.hero_map), Some(at));
    }
    advance(&mut s, 0.25);
    assert_eq!(id(s.state.hero_map), Some(to));
    assert_eq!(horizon(&s).receipt, horizon(&whole).receipt);
    assert!((s.state.clock_seconds - whole.state.clock_seconds).abs() < 1e-7);
}
