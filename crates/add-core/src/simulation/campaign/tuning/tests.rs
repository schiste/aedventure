use super::super::crossing;
use super::*;
use crate::{GameCommand, export_save, import_save};
fn act(s: &mut Simulation, action: Action) -> bool {
    s.apply(GameCommand::Campaign { action }).accepted
}
fn ready() -> Simulation {
    let mut s = crossing::arrive(crossing::Command::Start);
    assert!(act(&mut s, Action::Play));
    assert!(act(&mut s, Action::Restore));
    s.apply(GameCommand::Tick { seconds: 500. });
    assert!(act(&mut s, Action::Recruit));
    s.apply(GameCommand::Tick { seconds: 300. });
    for a in [Action::Travel, Action::Cross, Action::Listen, Action::Share] {
        assert!(act(&mut s, a));
    }
    s
}
fn reload(s: &Simulation) -> Simulation {
    Simulation::from_state(import_save(&export_save(&s.state).unwrap()).unwrap())
}
fn tick(s: &mut Simulation, seconds: f64) {
    assert!(s.apply(GameCommand::Tick { seconds }).accepted)
}
#[test]
fn same_studio_after_a_timed_shutdown_and_reloads() {
    let mut s = ready();
    let before = s.tuning_offer().unwrap();
    assert!(before.earned > 0);
    assert_eq!(before.plan.away, 2);
    let known = s.state.discovered_cells.clone();
    use engine::{Entity, Role};
    let heir = Entity::Resident(1, 2);
    let elder = Entity::Resident(1, 1);
    s.state
        .campaign
        .as_mut()
        .unwrap()
        .world
        .relate(heir.clone(), Role::Predecessor, elder.clone());
    assert!(act(&mut s, Action::Tune));
    assert!(!act(&mut s, Action::Tune));
    assert!(!act(&mut s, Action::Play));
    assert_eq!(
        s.tuning_offer().unwrap().plan.phase,
        Some(recovery::Phase::Evacuating)
    );
    let mut whole = s.clone();
    tick(&mut s, before.plan.travel);
    assert_eq!(
        s.tuning_offer().unwrap().plan.phase,
        Some(recovery::Phase::Silence)
    );
    assert_eq!(s.state.resources.bassline, 0.);
    assert_eq!(s.state.power.bassline_generation_per_second, 0.);
    assert_eq!(s.state.bubble.reach_from_base, 0);
    assert_eq!(s.state.bubble.stabilized_hexes, 0);
    let mut s = reload(&s);
    assert!(s.state.campaign.as_ref().unwrap().tuning.silent());
    assert_eq!(s.tuning_offer().unwrap().mastery, before.earned);
    tick(&mut s, before.plan.shutdown + 1.);
    let mut s = reload(&s);
    assert_eq!(
        s.tuning_offer().unwrap().plan.phase,
        Some(recovery::Phase::Restart)
    );
    let left = s.tuning_offer().unwrap().plan.left;
    tick(&mut s, left);
    let mut s = reload(&s);
    assert_eq!(
        s.tuning_offer().unwrap().plan.phase,
        Some(recovery::Phase::Returning)
    );
    assert!(s.bresme_access().unwrap().recruit_ready);
    tick(&mut s, before.plan.travel);
    tick(&mut whole, before.plan.duration);
    for game in [&whole, &s] {
        let after = game.tuning_offer().unwrap();
        assert_eq!(after.plan.phase, None);
        let world = &game.state.campaign.as_ref().unwrap().world;
        assert_eq!(world.target(&heir, Role::Predecessor), Some(&elder));
        assert_eq!(after.plan.returns, 1);
        assert_eq!(after.current, before.next);
        assert_eq!(after.mastery, before.earned);
        assert!((game.state.resources.bassline - before.plan.target).abs() < 1e-6);
        assert_eq!(game.state.roster.total_crew, 2);
        assert!(
            known
                .iter()
                .all(|i| game.state.discovered_cells.contains(i))
        );
        assert!(game.bresme_access().unwrap().recruit_ready);
        assert_eq!(game.state.campaign.as_ref().unwrap().orders, Orders::Watch);
    }
}
#[test]
fn no_uncovered_evacuation_and_no_fake_mastery_from_menu_time() {
    let mut s = ready();
    let base = s.tuning_offer().unwrap();
    s.state.resources.bassline = 0.;
    let previous = s.state.campaign.clone();
    assert!(!act(&mut s, Action::Tune));
    assert_eq!(previous, s.state.campaign);
    assert!(!act(&mut s, Action::Mastering(Command::Shelter)));
    s.state.resources.stone = 8.;
    assert!(act(&mut s, Action::Mastering(Command::Shelter)));
    assert_eq!(s.state.resources.stone, 0.);
    assert!(act(&mut s, Action::Mastering(Command::SendFirst)));
    assert!(!act(&mut s, Action::Tune));
    assert!(act(&mut s, Action::Mastering(Command::KeepLocal)));
    assert!(act(&mut s, Action::Tune));
    assert!(s.state.campaign.as_ref().unwrap().tuning.silent());
    assert!(
        s.apply(GameCommand::RunOfflineCatchup {
            elapsed_seconds: 7200.
        })
        .accepted
    );
    let q = s.tuning_offer().unwrap();
    assert_eq!(q.current, base.next);
    assert_eq!(q.plan.returns, 1);
    assert!(q.next >= q.current);
    assert_eq!(q.attendance, 0.);
    assert_eq!(s.state.campaign.as_ref().unwrap().last_offline, 45.);
    assert_eq!(q.points[0], 0);
    assert_eq!(q.points[2], 0);
    assert_eq!(q.points[6], 0);
}
#[test]
fn investment_focus_and_restoration_share_one_quote() {
    let mut s = ready();
    assert!(!act(&mut s, Action::Mastering(Command::Focus(Mode::Reach))));
    s.state.base.workshop_built = true;
    s.state.processing.workshop_tooling_level = 4;
    s.state.resources.harmonics = 3.;
    let t = &mut s.state.campaign.as_mut().unwrap().tuning;
    t.bank(2);
    t.bank(1);
    assert!(!act(&mut s, Action::Mastering(Command::Refine)));
    s.campaign_sync();
    assert!(act(&mut s, Action::Mastering(Command::Refine)));
    assert!(!act(&mut s, Action::Mastering(Command::Refine)));
    assert!(act(&mut s, Action::Mastering(Command::Master)));
    assert!(!act(&mut s, Action::Mastering(Command::Master)));
    assert!(!act(&mut s, Action::Tune));
    tick(&mut s, 120.);
    let old = s.tuning_offer().unwrap();
    assert!(act(&mut s, Action::Mastering(Command::Focus(Mode::Reach))));
    let quote = s.tuning_offer().unwrap();
    assert!(quote.plan.target < old.plan.target);
    assert_eq!(quote.points[4], 16);
    assert_eq!(quote.next, old.next);
    assert!(quote.plan.block.is_none(), "{:?}", quote.plan);
    assert!(act(&mut s, Action::Tune));
    tick(&mut s, quote.plan.duration + 1.);
    let mut s = reload(&s);
    let next = s.tuning_offer().unwrap();
    assert_eq!(next.plan.mode, Mode::Reach);
    assert_eq!(next.plan.costs, quote.plan.next_costs);
    assert_eq!(next.current, quote.next);
    assert_eq!(next.refinement, 1);
    assert_eq!(next.investment, 0);
    assert_eq!(next.depth, 0);
    assert_eq!(next.shells, vec![Room::Bench]);
    assert_eq!(s.state.processing.workshop_tooling_level, 0);
    assert!(!s.state.base.workshop_built);
    let repair = Action::Mastering(Command::Restore(Room::Bench));
    assert!(!act(&mut s, repair));
    assert!(!act(&mut s, Action::Tune));
    s.state.resources.chorus = f64::from(next.shell_price);
    assert!(act(&mut s, repair));
    assert!(!act(&mut s, repair));
    assert!(s.state.base.workshop_built);
    assert_eq!(s.state.resources.chorus, 0.);
}
#[test]
fn cycle_uniques_prevent_replay_and_multipliers_do_not_reward_spam() {
    let mut a = Tuning::default();
    a.peak = 4;
    assert!(a.review(0, true));
    assert!(!a.review(0, true));
    assert!(a.points(1)[5] > 0);
    a.best_peak = 4;
    a.best_methods = 1;
    a.best_fairs = 1;
    assert_eq!(a.points(1), [0; 7]);
    let once = a.after(100);
    a.mastery = 25;
    assert_eq!(once, a.after(75));
    a.clock(1e9, true);
    assert_eq!(a.points(1), [0; 7]);
}

#[test]
fn the_strongest_matching_calibration_tool_only_changes_restart() {
    let mut game = ready();
    let base = game.tuning_offer().unwrap();
    game.state
        .campaign
        .as_mut()
        .unwrap()
        .inventory
        .extend(["item.tours_fork", "item.depths_needle", "item.brass_spring"].map(String::from));
    let quote = game.tuning_offer().unwrap();
    assert_eq!(quote.plan.affinity, Some(("item.tours_fork", 15)));
    assert_eq!(quote.earned, base.earned);
    assert_eq!(quote.plan.next_costs, base.plan.next_costs);
    assert!((quote.plan.rate - base.plan.rate * 1.15).abs() < 1e-8);
    assert!(quote.plan.duration < base.plan.duration);
}

fn drummer() -> Simulation {
    let mut s = ready();
    s.state.campaign.as_mut().unwrap().decision = Some(Action::Stay);
    s.campaign_sync();
    // Give the existing reservation fixture one taught drummer and one
    // stowed, worn field find. The browser test earns its own first lesson.
    let mut state = serde_json::to_value(s.state.campaign.as_ref().unwrap()).unwrap();
    let player = &mut state["town"]["band"]["members"][0]["rehearsal"];
    player["methods"] = 1.into();
    player["sources"][0] = serde_json::json!({"teacher":[0,1]});
    state["equipment"] = serde_json::json!({"pieces":[{"serial":42,"slot":"arms","origin":417,"equipped":false,"wear":1}]});
    s.state.campaign = Some(serde_json::from_value(state).unwrap());
    s.campaign_sync();
    let key = (8, 1);
    assert!(act(
        &mut s,
        Action::Mastering(Command::Place(key, Some(true)))
    ));
    s
}
fn exchange(s: &mut Simulation, who: Key, item: Option<usize>) -> bool {
    act(s, Action::Mastering(Command::Exchange(Some((who, item)))))
}
#[test]
fn drummer_keeps_identity_health_and_provenance_across_both_legs() {
    use engine::{Entity, Outcome, Role};
    let mut s = drummer();
    let person = Entity::Worker(0, 1);
    let custody = |s: &Simulation| {
        s.state
            .campaign
            .as_ref()
            .unwrap()
            .world
            .target(&Entity::Gear(42), Role::Custodian)
            .cloned()
    };
    let snapshot =
        |s: &Simulation| serde_json::to_value(s.state.campaign.as_ref().unwrap()).unwrap();
    assert!(exchange(&mut s, (8, 1), Some(42)));
    assert_eq!(custody(&s), Some(Entity::Bag));
    let plan = s.tuning_offer().unwrap().plan;
    assert!(plan.block.is_none(), "{:?}", plan.block);
    assert!(act(&mut s, Action::Tune));
    assert!(!act(&mut s, Action::Tune));
    let mut whole = reload(&s);
    tick(&mut whole, plan.duration);
    let mut s = reload(&s);
    assert_eq!(custody(&s), Some(person.clone()));
    assert!(!act(
        &mut s,
        Action::Kit(super::super::equipment::Command::Wear(0))
    ));
    tick(&mut s, plan.travel);
    let mut s = reload(&s);
    let c = s.state.campaign.as_ref().unwrap();
    assert!(matches!(
        c.world.target(&person, Role::AssignedTo),
        Some(Entity::Cell(_))
    ));
    assert_eq!(
        snapshot(&s)["town"]["notebook"]["visit"]["teacher"],
        serde_json::json!([8, 1])
    );
    assert_eq!(
        snapshot(&s)["town"]["band"]["members"][0]["rehearsal"]["methods"],
        1
    );
    // Split Watch deliveries across the silence, restart and return.
    for _ in 0..2 {
        let left = s.tuning_offer().unwrap().plan.left;
        assert!(
            s.apply(GameCommand::RunOfflineCatchup {
                elapsed_seconds: 4. * left
            })
            .accepted
        );
        s = reload(&s);
        assert_eq!(custody(&s), Some(person.clone()));
    }
    // The restart outlasts the first Watch allowance. Replaying a chunk
    // must not finish the loan or hand out the lesson while still away.
    let restart = s.tuning_offer().unwrap().plan;
    assert_eq!(restart.phase, Some(recovery::Phase::Restart));
    assert!(restart.lesson.is_none());
    assert_eq!(s.state.campaign.as_ref().unwrap().last_offline, 45.);
    tick(&mut s, restart.left);
    let mut s = reload(&s);
    assert_eq!(
        s.tuning_offer().unwrap().plan.phase,
        Some(recovery::Phase::Returning)
    );
    assert_eq!(custody(&s), Some(person.clone()));
    tick(&mut s, plan.travel);
    let mut s = reload(&s);
    assert_eq!(custody(&s), Some(Entity::Bag));
    let after = snapshot(&s);
    let player = &after["town"]["band"]["members"][0];
    assert_eq!(player["rehearsal"]["methods"], 1025);
    assert_eq!(player["rehearsal"]["sources"][10], "bresme");
    assert_eq!(
        player["rehearsal"]["sources"][0],
        serde_json::json!({"teacher":[0,1]})
    );
    assert_eq!(player["exposure"], plan.strain);
    assert_eq!(
        player["recovery"].as_f64(),
        Some(f64::from(plan.recovery_seconds))
    );
    assert_eq!(
        after["tuning"]["lesson"],
        snapshot(&whole)["tuning"]["lesson"]
    );
    assert_eq!(after["equipment"]["pieces"][0]["wear"], 2);
    assert_eq!(after["equipment"]["pieces"][0]["origin"], 417);
    assert_eq!(after["equipment"]["pieces"].as_array().unwrap().len(), 1);
    assert!(!exchange(&mut s, (8, 1), None));
    tick(&mut s, 100.);
    let c = s.state.campaign.as_ref().unwrap();
    assert!(c.world.target(&person, Role::AssignedTo).is_none());
    let events: Vec<_> = c
        .world
        .events
        .iter()
        .chain(&c.world.archive)
        .filter(|e| matches!(e.outcome, Outcome::Exchange(_)))
        .collect();
    assert_eq!(events.len(), 1);
    assert!(events[0].cause.is_some());
    assert!(events[0].participants.contains(&Entity::Gear(42)));
    assert_eq!(snapshot(&s)["equipment"]["pieces"][0]["wear"], 2);
}

#[test]
fn exchange_rechecks_generation_route_equipment_and_consent() {
    let mut s = drummer();
    let before = s.state.campaign.clone();
    assert!(!exchange(&mut s, (8, 2), None));
    assert!(!exchange(&mut s, (9, 1), None));
    assert!(!exchange(&mut s, (8, 1), Some(404)));
    assert_eq!(before, s.state.campaign);
    assert!(exchange(&mut s, (8, 1), Some(42)));
    assert!(!exchange(&mut s, (8, 1), Some(42)));
    assert!(act(
        &mut s,
        Action::Kit(super::super::equipment::Command::Wear(0))
    ));
    let mut s = reload(&s);
    assert!(matches!(
        s.tuning_offer().unwrap().plan.block,
        Some(recovery::Block::Exchange)
    ));
    let before = s.state.campaign.clone();
    assert!(!act(&mut s, Action::Tune));
    assert_eq!(before, s.state.campaign);
    assert!(act(&mut s, Action::Mastering(Command::Exchange(None))));
    assert!(act(
        &mut s,
        Action::Mastering(Command::Place((8, 1), Some(false)))
    ));
    assert!(!exchange(&mut s, (8, 1), None));
    assert!(act(
        &mut s,
        Action::Mastering(Command::Place((8, 1), Some(true)))
    ));
    assert!(exchange(&mut s, (8, 1), None));
    let plan = s.tuning_offer().unwrap().plan;
    assert_eq!(plan.extra_strain, engine::rules().strain);
    s.state.resources.bassline = 0.;
    assert!(!act(&mut s, Action::Tune));
    assert!(s.tuning_offer().unwrap().plan.lesson.is_none());
}

#[test]
fn the_unassisted_lesson_belongs_to_one_return_and_never_to_a_successor() {
    let mut s = drummer();
    let mut damaged = serde_json::to_value(s.state.campaign.as_ref().unwrap()).unwrap();
    damaged["equipment"]["pieces"][0]["wear"] = 99.into();
    s.state.campaign = Some(serde_json::from_value(damaged).unwrap());
    assert!(!exchange(&mut s, (8, 1), Some(42)));
    assert!(exchange(&mut s, (8, 1), None));
    let plan = s.tuning_offer().unwrap().plan;
    assert!(act(&mut s, Action::Tune));
    tick(&mut s, plan.duration - plan.travel);
    let mut replaced = reload(&s);
    let mut row = serde_json::to_value(replaced.state.campaign.as_ref().unwrap()).unwrap();
    row["town"]["band"]["members"][0]["generation"] = 2.into();
    replaced.state.campaign = Some(serde_json::from_value(row).unwrap());
    tick(&mut replaced, plan.travel);
    assert!(replaced.tuning_offer().unwrap().plan.lesson.is_none());
    let other = serde_json::to_value(&replaced.state.campaign).unwrap();
    assert_eq!(other["town"]["band"]["members"][0]["exposure"], 0);
    assert_eq!(
        other["town"]["band"]["members"][0]["rehearsal"]["methods"],
        1
    );
    let away = GameCommand::RunOfflineCatchup {
        elapsed_seconds: plan.travel * 4.,
    };
    assert!(s.apply(away.clone()).accepted);
    let mut s = reload(&s);
    let paid = serde_json::to_value(&s.state.campaign).unwrap();
    let expected = plan.strain + plan.extra_strain;
    assert_eq!(paid["tuning"]["lesson"]["absence"], paid["absence"]["id"]);
    assert_eq!(paid["tuning"]["lesson"]["strain"], expected);
    assert_eq!(paid["town"]["band"]["members"][0]["exposure"], expected);
    assert_eq!(paid["equipment"]["pieces"][0]["wear"], 99);
    assert!(act(
        &mut s,
        Action::Acknowledge(paid["absence"]["id"].as_u64().unwrap())
    ));
    assert!(s.apply(away).accepted);
    let next = serde_json::to_value(&s.state.campaign).unwrap();
    assert_ne!(next["tuning"]["lesson"]["absence"], next["absence"]["id"]);
    assert_eq!(next["tuning"]["lesson"], paid["tuning"]["lesson"]);
}

#[test]
fn interrupted_wall_clock_dates_bresme_events_when_the_party_arrives() {
    let mut game = drummer();
    assert!(exchange(&mut game, (8, 1), None));
    let plan = game.tuning_offer().unwrap().plan;
    assert!(act(&mut game, Action::Tune));
    let start = game.state.campaign.as_ref().unwrap().world.elapsed;
    tick(&mut game, plan.duration - plan.travel);
    let mut whole = reload(&game);
    let advance = |s: &mut Simulation, elapsed_seconds| {
        assert!(
            s.apply(GameCommand::RunOfflineCatchup { elapsed_seconds })
                .accepted
        )
    };
    advance(&mut whole, 3600.);
    for dt in [4., 7., 8., 21., 3560.] {
        advance(&mut game, dt);
        game = reload(&game);
    }
    let event = |s: &Simulation| {
        s.state
            .campaign
            .as_ref()
            .unwrap()
            .world
            .events
            .iter()
            .find(|e| matches!(e.outcome, engine::Outcome::Exchange(_)))
            .unwrap()
            .clone()
    };
    assert_eq!(event(&whole), event(&game));
    let expected = start + plan.duration - plan.travel + plan.travel / 0.25;
    assert!((event(&whole).at - expected).abs() < 1e-7);
    assert_eq!(whole.state.campaign.unwrap().last_offline, 45.);
}
