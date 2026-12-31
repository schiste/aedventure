use super::super::{Action, Orders, dispatch};
use super::*;
use crate::{
    command::GameCommand,
    simulation::campaign::{crossing, town},
};
use Action::{Charter, Cross, Listen, Loft, Play, Recruit, Restore, Share, Stay, Travel};
use Command::*;
use Leadership::*;
use Post::*;
use Track::{Drummer, Synth, Vocalist};

pub(super) fn act(sim: &mut Simulation, action: Action) {
    assert!(
        sim.apply(GameCommand::Campaign { action }).accepted,
        "{action:?}"
    );
}
pub(super) fn order(sim: &mut Simulation, command: Command) {
    act(sim, Action::Town(town::Command::Crew(command)))
}
pub(super) fn rejected(sim: &mut Simulation, command: Command) {
    let before = (
        &sim.state.roster.clone(),
        &sim.state.resources.clone(),
        &state(sim).town.clone(),
        &sim.state.recruitment.clone(),
    );
    let action = Action::Town(town::Command::Crew(command));
    assert!(
        !sim.apply(GameCommand::Campaign { action }).accepted,
        "{command:?}"
    );
    assert_eq!(
        (
            &sim.state.roster,
            &sim.state.resources,
            &state(sim).town,
            &sim.state.recruitment
        ),
        before
    );
}
fn state(sim: &Simulation) -> &Campaign {
    sim.state.campaign.as_ref().unwrap()
}
pub(super) fn band(sim: &Simulation) -> &Band {
    &state(sim).town.band
}
pub(super) fn person(sim: &Simulation, id: u8) -> &Person {
    band(sim).person(id).unwrap()
}
pub(super) fn tick(sim: &mut Simulation, seconds: f64) {
    sim.apply(GameCommand::Tick { seconds });
}
pub(super) fn reload(sim: &Simulation) -> Simulation {
    Simulation::from_state(crate::import_save(&crate::export_save(&sim.state).unwrap()).unwrap())
}
pub(super) fn check(sim: &Simulation) {
    let s = &sim.state;
    let b = band(sim);
    assert_eq!(b.members.len(), usize::from(s.roster.total_crew));
    for role in ROLES {
        let count = b
            .members
            .iter()
            .filter(|p| p.role() == Some(role) && p.free())
            .count();
        assert_eq!(count, usize::from(sim.crew_count(role)), "{role}");
    }
    for p in &b.members {
        assert_eq!(b.members.iter().filter(|q| q.id == p.id).count(), 1);
        if let Some(q) = p.partner {
            assert_eq!(person(sim, q).partner, Some(p.id))
        }
        assert!(p.factor.is_finite() && p.factor > 0.);
    }
    assert!(b.size(Crystal) <= b.seats(Crystal));
    assert!(b.size(Hearth) <= b.seats(Hearth));
}
fn before() -> Simulation {
    let mut sim = crossing::arrive(crossing::Command::Start);
    act(&mut sim, Play);
    act(&mut sim, Restore);
    tick(&mut sim, 500.);
    act(&mut sim, Recruit);
    tick(&mut sim, 300.);
    for action in [Travel, Cross, Listen, Share, Loft] {
        act(&mut sim, action)
    }
    sim
}
fn staffed(vote: Action) -> Simulation {
    let mut sim = before();
    act(&mut sim, vote);
    sim.state.resources.stone = 990.;
    let c = sim.state.campaign.as_mut().unwrap();
    c.town.gears = 20;
    c.town.notes = 60;
    c.town.supplies = 20;
    sim.campaign_sync();
    check(&sim);
    sim
}
pub(super) fn ready(vote: Action) -> Simulation {
    let mut sim = staffed(vote);
    tick(&mut sim, 420.);
    if !sim.state.base.fire_pit_built {
        order(&mut sim, Light)
    }
    sim.state.resources.vibes = sim.state.resources.vibes_cap;
    sim.campaign_sync();
    sim
}

#[test]
fn council_keeps_pair_and_real_rates_then_focus_uses_one_grace_window() {
    let mut sim = before();
    rejected(&mut sim, Learn(0));
    rejected(&mut sim, Invite { over: false });
    assert!(
        serde_json::to_value(&state(&sim).town)
            .unwrap()
            .get("band")
            .is_none()
    );
    act(&mut sim, Stay);
    check(&sim);
    assert_eq!(band(&sim).members.len(), 4);
    for role in ROLES {
        assert_eq!(sim.crew_weight(role), f64::from(sim.crew_count(role)))
    }
    let hero = sim.state.roster.hero_role_id.clone();
    order(
        &mut sim,
        Focus {
            member: 0,
            track: Synth,
        },
    );
    check(&sim);
    assert_eq!(person(&sim, 0).grace, GRACE);
    tick(&mut sim, 9.);
    let mut sim = reload(&sim);
    order(
        &mut sim,
        Focus {
            member: 0,
            track: Drummer,
        },
    );
    rejected(
        &mut sim,
        Focus {
            member: 0,
            track: Vocalist,
        },
    );
    tick(&mut sim, 179.);
    rejected(
        &mut sim,
        Focus {
            member: 0,
            track: Synth,
        },
    );
    tick(&mut sim, 1.);
    order(
        &mut sim,
        Focus {
            member: 0,
            track: Vocalist,
        },
    );
    rejected(
        &mut sim,
        Focus {
            member: 0,
            track: Synth,
        },
    );
    assert_eq!(person(&sim, 0).grace, 0.);
    assert_eq!(sim.state.roster.hero_role_id, hero);
    check(&sim);
    let ally = staffed(Charter);
    assert_eq!(band(&ally).members.len(), 2);
    assert_eq!(band(&ally).next, 4);
    assert_eq!(ally.state.recruitment.total_recruited_this_run, 4);
}

#[test]
fn lessons_and_class_progress_increase_only_active_class_and_stored_share() {
    let mut sim = staffed(Stay);
    assert_eq!(person(&sim, 0).voice.traits[1], None);
    let before = person(&sim, 0).clone();
    order(&mut sim, Learn(0));
    order(&mut sim, Learn(0));
    let p = person(&sim, 0);
    assert_eq!(p.earned, before.earned + 50.);
    assert_eq!(p.levels, [1, 0, 0]);
    assert!(p.voice.traits[1].is_some());
    assert_eq!(p.needed, sim.xp_to_next_level(1));
    assert_eq!(p.base, sim.class_level_multiplier(1));
    assert_eq!(p.trade + p.traits, 30);
    assert_eq!(state(&sim).town.gears, 18);
    assert_eq!(state(&sim).town.notes, 54);
    assert!(sim.crew_weight(ROLES[0]) > 1.3);
    order(
        &mut sim,
        Focus {
            member: 0,
            track: Synth,
        },
    );
    assert_eq!(person(&sim, 0).factor, 1.);
    order(
        &mut sim,
        Focus {
            member: 0,
            track: Drummer,
        },
    );
    let earned = person(&sim, 0).earned;
    sim.state.resources.bassline = sim.state.resources.bassline_cap;
    tick(&mut sim, 5.);
    assert_eq!(
        person(&sim, 0).earned,
        earned,
        "overflow cannot award work XP"
    );
    sim.state.resources.bassline *= 0.5;
    let old = sim.state.resources.bassline;
    tick(&mut sim, 5.);
    let gain = person(&sim, 0).earned - earned;
    assert!(
        gain > 0. && gain < sim.state.resources.bassline - old,
        "no passive share or Hero XP"
    );
    order(
        &mut sim,
        Seat {
            member: 0,
            post: Reserve,
        },
    );
    let earned = person(&sim, 0).earned;
    tick(&mut sim, 5.);
    assert_eq!(person(&sim, 0).earned, earned);
    check(&sim);
}

#[test]
fn bond_and_fire_posts_require_actual_seats_and_shared_work() {
    let mut sim = ready(Stay);
    order(&mut sim, Pair { a: 0, b: 2 });
    assert_eq!(person(&sim, 0).bond, 20);
    assert_eq!(person(&sim, 2).bond, 20);
    rejected(&mut sim, Pair { a: 0, b: 1 });
    order(
        &mut sim,
        Seat {
            member: 0,
            post: Hearth,
        },
    );
    assert_eq!(person(&sim, 2).bond, 0);
    assert_eq!(sim.crew_weight(ROLES[0]), 0.);
    order(
        &mut sim,
        Seat {
            member: 2,
            post: Hearth,
        },
    );
    assert_eq!(person(&sim, 2).bond, 20);
    rejected(
        &mut sim,
        Seat {
            member: 1,
            post: Hearth,
        },
    );
    check(&sim);
    let mut other = reload(&sim);
    use crate::simulation::campaign::engine::{Entity, Role};
    let partner = |s: &Simulation, id| {
        state(s)
            .world
            .target(&Entity::Worker(id, 1), Role::Partner)
            .cloned()
    };
    assert_eq!(partner(&other, 2), Some(Entity::Worker(0, 1)));
    assert_eq!(partner(&other, 0), Some(Entity::Worker(2, 1)));
    order(&mut other, Unpair(2));
    assert_eq!(partner(&other, 2), None);
    assert_eq!(partner(&other, 0), None);
    sim.state.resources.vibes = 0.;
    other.state.resources.vibes = 0.;
    tick(&mut sim, 10.);
    tick(&mut other, 10.);
    assert!(sim.state.resources.vibes > other.state.resources.vibes);
    assert_eq!(person(&other, 0).partner, None);
    assert_eq!(person(&other, 2).partner, None);
    check(&other);
}
#[test]
fn travel_needs_live_gate_and_lost_intake_cannot_join_after_reload() {
    let mut sim = ready(Charter);
    assert_eq!(band(&sim).gate, None);
    assert_eq!(band(&sim).arrival, 1.);
    let cost = sim.next_recruit_cost();
    let before = sim.state.resources.vibes;
    order(&mut sim, Invite { over: false });
    assert_eq!(sim.state.resources.vibes, before - cost);
    rejected(&mut sim, Invite { over: false });
    tick(&mut sim, 1.);
    check(&sim);
    assert_eq!(person(&sim, 4).post, Reserve);
    assert_eq!(band(&sim).arrival, 6.);
    sim.state.resources.vibes = 100.;
    sim.campaign_sync();
    order(&mut sim, Invite { over: false });
    tick(&mut sim, 2.);
    let mut sim = reload(&sim);
    assert_eq!(band(&sim).ticket, Some(5));
    assert_eq!(
        sim.state.recruitment.pending_recruits[0].remaining_seconds,
        4.
    );
    for h in &mut sim.state.hexes {
        h.state = crate::state::HexVisualState::Inactive
    }
    sim.refresh_objectives();
    assert!(sim.state.recruitment.pending_recruits.is_empty());
    sim.campaign_sync();
    tick(&mut sim, 20.);
    assert_eq!(band(&sim).ticket, None);
    assert_eq!(band(&sim).lost, 1);
    assert_eq!(band(&sim).next, 6);
    assert!(band(&sim).person(5).is_none());
    check(&sim);
}

#[test]
fn overcrowding_requires_consent_watch_is_safe_and_rooms_cure_pressure() {
    let mut sim = ready(Stay);
    assert!(band(&sim).over);
    rejected(&mut sim, Invite { over: false });
    order(&mut sim, Invite { over: true });
    tick(&mut sim, 2.);
    assert_eq!(sim.state.base.missing_bunks, 1);
    tick(&mut sim, 80.);
    let loss = sim.state.base.effective_bad_vibes_rate;
    assert!(loss > 0.);
    assert_eq!(state(&sim).orders, Orders::Watch);
    let before = sim.state.resources.vibes;
    sim.apply(GameCommand::RunOfflineCatchup {
        elapsed_seconds: 7200.,
    });
    assert_eq!(sim.state.resources.vibes, before);
    let mut sim = reload(&sim);
    let chairs = band(&sim).chairs;
    order(&mut sim, Floor);
    assert_eq!(band(&sim).chairs, chairs + 4);
    assert_eq!(sim.state.base.missing_bunks, 0);
    assert_eq!(sim.state.base.bunks_capacity, 20);
    assert_eq!(sim.state.resources.vibes_cap, 700.);
    tick(&mut sim, 10.);
    assert_eq!(sim.state.base.effective_bad_vibes_rate, 0.);
    assert!(sim.state.resources.vibes > before);
    check(&sim);
}

#[test]
fn full_intake_fits_one_ledger_without_repeating_names_or_stranding_costs() {
    let mut sim = ready(Stay);
    for bed in [20, 31] {
        sim.state.resources.stone = 990.;
        order(&mut sim, Floor);
        assert_eq!(sim.state.base.bunks_capacity, bed);
    }
    rejected(&mut sim, Floor);
    for id in 4..30 {
        sim.state.resources.vibes = sim.state.resources.vibes_cap;
        sim.campaign_sync();
        assert_eq!(band(&sim).gate, None, "{id}");
        order(&mut sim, Invite { over: false });
        tick(&mut sim, 7.);
        check(&sim);
        assert_eq!(person(&sim, id).post, Reserve);
    }
    let mut sim = reload(&sim);
    assert_eq!(band(&sim).gate, Some(Gate::Full));
    assert_eq!(sim.state.base.free_bunks, 0);
    rejected(&mut sim, Invite { over: true });
    let unique: std::collections::BTreeSet<_> =
        band(&sim).members.iter().map(|p| &p.voice.name).collect();
    assert_eq!(unique.len(), LIMIT);
    for p in &band(&sim).members {
        assert_eq!(p.voice.traits, [Some(p.side().traits[0]), None, None]);
    }
    check(&sim);
}

#[test]
fn trip_names_follow_real_posts_through_reload_and_exclusive_xp() {
    let mut sim = ready(Stay);
    let sheet = |s: &Simulation| {
        serde_json::to_value(&state(s).town).unwrap()["dispatch"]["routes"][0]["offers"][0]["team"]
            .clone()
    };
    let send = |team: serde_json::Value| {
        Action::Town(town::Command::Dispatch(dispatch::Command::Send {
            target: dispatch::Target::Local,
            extra: false,
            team: serde_json::from_value(team).unwrap(),
        }))
    };
    let before = sheet(&sim);
    assert_eq!(before["members"][0], 2);
    order(
        &mut sim,
        Seat {
            member: 3,
            post: Reserve,
        },
    );
    assert!(
        !sim.apply(GameCommand::Campaign {
            action: send(before)
        })
        .accepted
    );
    let now = sheet(&sim);
    assert_eq!(now["members"][0], 3);
    act(&mut sim, send(now));
    let old = person(&sim, 3).clone();
    assert!(old.trip.is_some());
    rejected(
        &mut sim,
        Seat {
            member: 3,
            post: Hearth,
        },
    );
    rejected(
        &mut sim,
        Focus {
            member: 3,
            track: Synth,
        },
    );
    rejected(&mut sim, Learn(3));
    rejected(&mut sim, Pair { a: 3, b: 1 });
    rejected(
        &mut sim,
        Lead {
            member: 3,
            promise: Judge,
        },
    );
    tick(&mut sim, 12.);
    let mut sim = reload(&sim);
    assert_eq!(old.trip, person(&sim, 3).trip);
    assert_eq!(old.earned, person(&sim, 3).earned);
    check(&sim);
    tick(&mut sim, 180.);
    let current = person(&sim, 3);
    assert!(current.trip.is_none());
    assert_eq!(
        current.earned,
        old.earned + sim.balance().progression.xp_per_expedition
    );
    assert_eq!(current.trips, 1);
    assert!(current.voice.traits[2].is_some());
    order(
        &mut sim,
        Seat {
            member: 3,
            post: Crystal,
        },
    );
    check(&sim);
}

#[test]
fn leadership_oaths_are_permanent_trials_are_fair_and_nobody_leaves_during_absence() {
    let mut sim = ready(Stay);
    order(&mut sim, Pair { a: 0, b: 2 });
    for promise in [Judge, Manipulator, Protector, Pragmatist] {
        let mut sim = reload(&sim);
        order(&mut sim, Lead { member: 0, promise });
        rejected(
            &mut sim,
            Lead {
                member: 2,
                promise: Protector,
            },
        );
        assert_eq!(band(&sim).promise, Some(promise));
        match promise {
            Protector => {
                rejected(&mut sim, Review(0));
                assert_eq!(state(&sim).town.festival_multiplier(), 1.1);
                assert_eq!(band(&sim).members.len(), 4);
            }
            Pragmatist => {
                assert_eq!(person(&sim, 2).partner, None);
                assert_eq!(sim.state.resources.vibes, 90.);
                assert_eq!(band(&sim).members.len(), 3);
                order(&mut sim, Review(1));
                rejected(&mut sim, Review(2));
            }
            Judge | Manipulator => {
                rejected(&mut sim, Review(0));
                if promise == Judge {
                    order(&mut sim, Learn(0));
                    assert!(person(&sim, 0).reconciled);
                    rejected(&mut sim, Review(0));
                } else {
                    assert_eq!(person(&sim, 0).post, Reserve);
                    rejected(&mut sim, Learn(0));
                    order(
                        &mut sim,
                        Seat {
                            member: 0,
                            post: Crystal,
                        },
                    );
                    assert_eq!(person(&sim, 0).trial, None);
                }
                order(
                    &mut sim,
                    Seat {
                        member: 2,
                        post: Reserve,
                    },
                );
                order(&mut sim, Review(2));
                act(&mut sim, Action::Flywheel);
                act(&mut sim, Action::Gather);
                sim.apply(GameCommand::RunOfflineCatchup {
                    elapsed_seconds: 7200.,
                });
                assert_eq!(person(&sim, 2).trial, Some(0.));
                assert_eq!(band(&sim).members.len(), 4);
                order(&mut sim, Review(2));
                assert_eq!(band(&sim).members.len(), 3);
                assert_eq!(person(&sim, 0).partner, None);
            }
        }
        check(&sim);
    }
}

#[test]
fn the_fire_adds_only_complete_sets_and_never_boosts_the_self_sustaining_flame() {
    let mut sim = ready(Stay);
    order(
        &mut sim,
        Seat {
            member: 0,
            post: Hearth,
        },
    );
    order(
        &mut sim,
        Seat {
            member: 1,
            post: Hearth,
        },
    );
    let b = &mut sim.state.campaign.as_mut().unwrap().town.band;
    b.members[0].levels = [0, 5, 9];
    b.members[1].levels = [10, 5, 0];
    sim.campaign_sync();
    let bare = sim.crew_weight(ROLES[3]);
    assert_eq!(band(&sim).harmony, 0);
    sim.state.campaign.as_mut().unwrap().town.band.members[1].levels[2] = 1;
    sim.campaign_sync();
    assert_eq!(band(&sim).hearth_levels, [10, 10, 10]);
    assert_eq!(band(&sim).harmony, 10);
    assert!((sim.crew_weight(ROLES[3]) - bare * 1.1).abs() < 0.00001);
    order(
        &mut sim,
        Seat {
            member: 0,
            post: Reserve,
        },
    );
    assert_eq!(band(&sim).harmony, 0);
}

#[test]
fn the_invitation_warns_about_the_actual_first_debit_and_a_feast_only_relieves_sheltered_debt() {
    let mut sim = ready(Stay);
    let loss = band(&sim).pressure;
    assert!(loss > 10.);
    order(&mut sim, Invite { over: true });
    tick(&mut sim, 1.);
    tick(&mut sim, 1.);
    let debit = sim.state.base.effective_bad_vibes_rate / sim.state.base.bad_vibes_multiplier;
    assert!((debit - loss).abs() < 0.00001);
    sim.state.resources.vibes = -40.;
    sim.state.resources.chorus = 30.;
    sim.state.campaign.as_mut().unwrap().town.food = 20;
    sim.campaign_sync();
    act(&mut sim, Action::Town(town::Command::Festival));
    assert_eq!(sim.state.resources.vibes, -40.);
    order(
        &mut sim,
        Lead {
            member: 4,
            promise: Pragmatist,
        },
    );
    assert_eq!(sim.state.resources.vibes, -50.);
    assert_eq!(sim.state.base.missing_bunks, 0);
    act(&mut sim, Action::Town(town::Command::Festival));
    assert_eq!(sim.state.resources.vibes, 0.);
}

#[test]
fn a_forced_isolation_cannot_be_rerolled_as_a_completed_tour() {
    let mut sim = ready(Stay);
    order(
        &mut sim,
        Lead {
            member: 0,
            promise: Manipulator,
        },
    );
    let desk = &serde_json::to_value(&state(&sim).town).unwrap()["dispatch"];
    assert_eq!(desk["available"], 3);
    for route in desk["routes"].as_array().unwrap() {
        for offer in route["offers"].as_array().unwrap() {
            assert!(
                !offer["team"]["members"]
                    .as_array()
                    .unwrap()
                    .contains(&0.into())
            );
        }
    }
}

#[test]
fn shared_rehearsals_cross_the_registers_without_inventing_experiments() {
    use town::learning::Order;
    let mut sim = staffed(Stay);
    let musician = town::HOUSEHOLDS as u8;
    let lesson = |teacher, pupil, year| {
        Action::Town(town::Command::Rehearse(Order::Teach {
            teacher,
            pupil,
            year,
            generation: 1,
            method: 2,
        }))
    };
    for brass in [false, true] {
        act(
            &mut sim,
            Action::Town(town::Command::Rehearse(Order::Trial {
                player: musician,
                generation: 1,
                red: false,
                brass,
            })),
        );
    }
    assert_eq!(person(&sim, 0).repertoire, 1);
    let notes = state(&sim).town.notes;
    let mut sim = reload(&sim);
    let reject = |sim: &mut Simulation, action| {
        assert!(!sim.apply(GameCommand::Campaign { action }).accepted)
    };
    reject(&mut sim, lesson(musician, 1, 2));
    act(&mut sim, lesson(musician, 1, 1));
    reject(&mut sim, lesson(musician, 1, 1));
    act(&mut sim, lesson(1, musician + 1, 1));
    let sim = reload(&sim);
    assert_eq!(state(&sim).town.notes, notes - 2);
    assert_eq!(person(&sim, 1).repertoire, 1);
    assert_eq!(state(&sim).town.method_strength(), 1);
    let student = serde_json::to_value(person(&sim, 1)).unwrap();
    assert_eq!(
        student["rehearsal"]["recordings"],
        serde_json::json!([0, 0, 0, 0])
    );
    assert_eq!(
        student["rehearsal"]["sources"][1]["teacher"],
        serde_json::json!([1, 1])
    );
}

#[test]
fn one_named_drummer_teaches_at_bresme_or_stays_in_the_cellar() {
    use crate::simulation::campaign::tuning::Command::{Place, Shelter};
    use town::learning::Order::KeepTeacher;
    let mut s = ready(Stay);
    act(&mut s, Action::Town(town::Command::Train(0)));
    act(
        &mut s,
        Action::Town(town::Command::Rehearse(town::learning::Order::Teach {
            teacher: 0,
            year: 1,
            pupil: 8,
            generation: 1,
            method: 1,
        })),
    );
    for _ in 0..3 {
        act(&mut s, Action::Mastering(Shelter));
    }
    let before = s.state.resources.clone();
    let old = Action::Mastering(Place((8, 2), Some(true)));
    assert!(!s.apply(GameCommand::Campaign { action: old }).accepted);
    let mut local = reload(&s);
    act(&mut local, Action::Tune);
    tick(&mut local, 70.);
    assert_eq!(local.tuning_offer().unwrap().plan.standing, 0);
    act(&mut s, Action::Mastering(Place((8, 1), Some(true))));
    assert_eq!(s.state.resources, before);
    let q = s.tuning_offer().unwrap();
    assert_eq!(q.plan.away, 1);
    act(&mut s, Action::Tune);
    let mut s = reload(&s);
    let left = s.tuning_offer().unwrap().plan.left;
    tick(&mut s, left);
    let mut s = reload(&s);
    let mastery = s.tuning_offer().unwrap().mastery;
    tick(&mut s, q.plan.duration);
    let mut s = reload(&s);
    assert_eq!(s.tuning_offer().unwrap().mastery, mastery);
    let snapshot = serde_json::to_value(&state(&s).town).unwrap();
    assert_eq!(
        snapshot["notebook"]["visit"]["teacher"],
        serde_json::json!([8, 1])
    );
    assert_eq!(
        snapshot["notebook"]["visit"]["pupil"],
        serde_json::json!([2, 1])
    );
    let mut stay = reload(&s);
    let keep = Action::Town(town::Command::Rehearse(KeepTeacher((2, 1))));
    act(&mut stay, keep);
    assert!(!stay.apply(GameCommand::Campaign { action: keep }).accepted);
    assert_eq!(
        stay.tuning_offer().unwrap().plan.food + 1,
        s.tuning_offer().unwrap().plan.food
    );
    for game in [&mut s, &mut stay] {
        game.state.resources.chorus = 3.;
        game.campaign_sync();
        act(game, Action::Town(town::Command::Invite));
        check(game);
        assert_eq!(person(game, 0).voice.name, "Solène");
        assert_eq!(state(game).town.population(), 3);
    }
    assert_eq!(state(&s).town.methods_at(2), 9);
    assert_eq!(state(&stay).town.methods_at(2), 1);
    assert_eq!(state(&stay).town.fair_generation(2), 2);
    assert!(band(&s).referral.is_none());
    let mut guest = reload(&stay);
    guest.state.resources.stone = 900.;
    order(&mut guest, Floor);
    guest.state.resources.vibes = guest.state.resources.vibes_cap;
    guest.campaign_sync();
    let recommended = band(&guest).referral.as_ref().unwrap().0;
    rejected(&mut guest, Referral(0));
    let price = band(&guest).cost;
    let before = guest.state.resources.vibes;
    order(&mut guest, Referral(recommended));
    assert_eq!(guest.state.resources.vibes, before - price);
    rejected(&mut guest, Referral(recommended));
    let mut guest = reload(&guest);
    tick(&mut guest, 7.);
    check(&guest);
    assert!(band(&guest).person(recommended).is_some());
    assert!(band(&guest).person(4).is_none());
    assert!(band(&guest).referral.is_none());
}

#[test]
fn offline_level_uses_the_same_instant_across_a_reload() {
    let mut s = staffed(Stay);
    s.state.resources.bassline = 22.;
    s.state.resources.chorus = 6.;
    s.state.resources.vibes = 80.;
    let c = s.state.campaign.as_mut().unwrap();
    c.orders = Orders::Gather;
    let drummer = c.town.band.person_mut(0).unwrap();
    drummer.xp[0] = 49.8;
    drummer.earned = 49.8;
    s.campaign_sync();
    let mut split = reload(&s);
    let advance = |s: &mut Simulation, elapsed_seconds: f64| {
        assert!(
            s.apply(GameCommand::RunOfflineCatchup { elapsed_seconds })
                .accepted
        );
    };
    advance(&mut s, 24.);
    for dt in [4., 8., 12.] {
        advance(&mut split, dt);
        split = reload(&split);
    }
    assert!(person(&s, 0).levels[0] > 0);
    for (a, b) in band(&s).members.iter().zip(&band(&split).members) {
        assert_eq!(a.levels, b.levels);
        assert!(
            (a.earned - b.earned).abs() < 1e-6,
            "{} earned {} or {}",
            a.id,
            a.earned,
            b.earned
        );
    }
    assert!((s.state.resources.bassline - split.state.resources.bassline).abs() < 1e-6);
}

#[test]
fn patrol_settles_the_last_fractional_deadline_once() {
    let mut s = staffed(Stay);
    s.state.resources.bassline = s.state.resources.bassline_cap;
    let c = s.state.campaign.as_mut().unwrap();
    c.orders = Orders::Patrol;
    c.reserve = 0;
    // Reproduce accumulated roundoff at the end of one paid period.
    c.patrol_time = crate::simulation::campaign::engine::patrol() - 0.85 - 4.5e-13;
    s.campaign_sync();
    for dt in [1., 0.01] {
        assert!(
            s.apply(GameCommand::RunOfflineCatchup {
                elapsed_seconds: dt
            })
            .accepted
        );
        assert_eq!(state(&s).last_patrols, 1);
        s = reload(&s);
    }
    assert!((state(&s).patrol_time - 0.0085).abs() < 1e-8);
}
