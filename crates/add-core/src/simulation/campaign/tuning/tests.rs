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
