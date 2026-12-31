use super::*;
mod companies;
use crate::{
    command::GameCommand,
    simulation::{
        Simulation,
        campaign::{Action, town},
    },
};
use Target::*;

fn act(sim: &mut Simulation, action: Action) {
    assert!(
        sim.apply(GameCommand::Campaign { action }).accepted,
        "{action:?}"
    );
}
fn run(sim: &mut Simulation, command: Command) {
    act(sim, Action::Town(town::Command::Dispatch(command)));
}
fn reject(sim: &mut Simulation, command: Command) {
    let before = (
        &sim.state.roster.clone(),
        &sim.state.resources.clone(),
        &state(sim).town.clone(),
    );
    let action = Action::Town(town::Command::Dispatch(command));
    assert!(!sim.apply(GameCommand::Campaign { action }).accepted);
    assert_eq!(
        (&sim.state.roster, &sim.state.resources, &state(sim).town),
        before
    );
}
fn state(sim: &Simulation) -> &Campaign {
    sim.state.campaign.as_ref().unwrap()
}
fn route(sim: &Simulation, t: Target) -> &Route {
    &state(sim).town.dispatch.routes[t as usize]
}
fn send(sim: &mut Simulation, target: Target, extra: bool) {
    let o = route(sim, target).offers[usize::from(extra)];
    assert_eq!(o.hold, None, "{target:?}: {o:?}");
    run(
        sim,
        Command::Send {
            target,
            extra,
            team: o.team,
        },
    );
}
fn tick(sim: &mut Simulation, seconds: f64) {
    sim.apply(GameCommand::Tick { seconds });
}
fn away(sim: &mut Simulation, elapsed_seconds: f64) {
    sim.apply(GameCommand::RunOfflineCatchup { elapsed_seconds });
}
fn studio(vote: Action) -> Simulation {
    use Action::*;
    let mut sim = crossing::arrive(crossing::Command::Start);
    act(&mut sim, Play);
    act(&mut sim, Restore);
    tick(&mut sim, 500.);
    act(&mut sim, Recruit);
    tick(&mut sim, 300.);
    for action in [Travel, Cross, Listen, Share, Loft, vote] {
        act(&mut sim, action)
    }
    tick(&mut sim, 420.);
    sim
}
fn stocked() -> Simulation {
    let mut sim = studio(Action::Stay);
    let s = &mut sim.state;
    s.resources.stone = 990.;
    s.resources.water = 20.;
    s.resources.chorus = 45.;
    let m = &mut s.resonance.materials;
    m.echo_shards = 12;
    m.signal_scrap = 12;
    m.harmonic_residue = 12;
    let c = s.campaign.as_mut().unwrap();
    c.town.supplies = 20;
    c.town.gears = 20;
    c.town.notes = 20;
    c.town.tech.push(Clockwork);
    c.inventory.extend([
        super::super::evening::WHISTLE.into(),
        super::super::evening::GAUGE.into(),
    ]);
    sim.campaign_sync();
    sim
}
fn reload(s: &Simulation) -> Simulation {
    Simulation::from_state(crate::import_save(&crate::export_save(&s.state).unwrap()).unwrap())
}

#[test]
fn crew_really_leave_the_crystal_and_cannot_be_allocated_twice() {
    let mut sim = studio(Action::Stay);
    let prior = sim.state.roster.crew_by_role.clone();
    let shifts = state(&sim).town.residents.clone();
    let forecast = route(&sim, Local).offers[0];
    assert_eq!(forecast.team.harmonics, 1);
    let rate = sim.state.power.harmonics_generation_per_second;
    send(&mut sim, Local, false);
    assert_eq!(sim.expedition_assigned_crew(), 1);
    assert_eq!(sim.available_expedition_crew(), 0);
    assert!(sim.state.power.harmonics_generation_per_second < rate);
    assert_eq!(state(&sim).town.residents, shifts);
    assert!(
        !sim.apply(GameCommand::Campaign {
            action: Action::Overtone
        })
        .accepted
    );
    assert_eq!(route(&sim, Local).offers[0].hold, Some(Lock::Busy));
    reject(
        &mut sim,
        Command::Send {
            target: Local,
            extra: false,
            team: forecast.team,
        },
    );
    reject(
        &mut sim,
        Command::Repeat {
            target: Local,
            count: 3,
        },
    );
    let mut sim = reload(&sim);
    let before = route(&sim, Local).job.clone();
    away(&mut sim, 10000.);
    assert_eq!(route(&sim, Local).job, before);
    assert_eq!(sim.available_expedition_crew(), 0);
    tick(&mut sim, 120.);
    assert_eq!(sim.state.roster.crew_by_role, prior);
    assert_eq!(route(&sim, Local).completed, 1);
    assert_eq!(sim.state.expeditions.completed_reports.len(), 1);
    assert_eq!(sim.state.resonance.materials.signal_scrap, 1);
    assert!(sim.state.hero_progress.synth_xp > 0. || sim.state.hero_progress.synth_level > 1);
    assert!((0.9..=1.1).contains(&sim.state.resources.water));
    assert!(sim.state.resources.stone >= 80.);
    act(&mut sim, Action::Overtone);
}

#[test]
fn recall_rounds_up_by_quarter_after_five_percent_and_pays_only_on_arrival() {
    let mut sim = studio(Action::Charter);
    send(&mut sim, Local, false);
    let mut j = route(&sim, Local).job.clone().unwrap();
    for (gone, lag) in [
        (0., 60.),
        (5., 65.),
        (6., 90.),
        (30., 90.),
        (30.01, 120.),
        (60., 120.),
        (61., 150.),
        (90., 150.),
        (91., 180.),
    ] {
        j.remaining = 120. - gone;
        assert!((j.lag() - lag).abs() < EPS, "at {gone}");
    }
    tick(&mut sim, 30.);
    run(&mut sim, Command::Recall(Local));
    reject(&mut sim, Command::Recall(Local));
    tick(&mut sim, 89.5);
    assert_eq!(state(&sim).town.departed_crew(), 1);
    assert!(sim.state.expeditions.completed_reports.is_empty());
    let mut sim = reload(&sim);
    tick(&mut sim, 0.5);
    assert_eq!(state(&sim).town.departed_crew(), 0);
    let report = &sim.state.expeditions.completed_reports[0];
    assert!((report.stone_gained - 19.8).abs() < EPS);
    assert_eq!(report.signal_scrap_gained, 0);
    assert_eq!(route(&sim, Local).completed, 0);
    assert_eq!(sim.state.expeditions.total_clues, 0);
}

#[test]
fn an_outpost_needs_supplies_a_live_road_and_power() {
    let mut sim = stocked();
    reject(&mut sim, Command::Deploy(Local));
    reject(&mut sim, Command::Deploy(Ruins));
    reject(&mut sim, Command::Refit(Watch));
    let before = sim.state.power.active_upkeep_per_second;
    run(&mut sim, Command::Deploy(Watch));
    assert_eq!(sim.state.resources.stone, 910.);
    assert_eq!(sim.state.resonance.materials.echo_shards, 11);
    assert_eq!(state(&sim).town.supplies, 18);
    assert!(route(&sim, Watch).online);
    assert!((sim.state.power.active_upkeep_per_second - before - TEMPORARY).abs() < EPS);
    reject(&mut sim, Command::Deploy(Watch));
    let index = route(&sim, Watch).cell.unwrap();
    let h = &sim.state.hexes[index];
    assert_eq!((h.q, h.r), (3, 1));
    let original = sim.hero_recovery_rate_multiplier();
    sim.state.hero_map = HexCoordState::new(3, 1);
    sim.state.roster.hero_assigned = false;
    assert_eq!(sim.hero_recovery_rate_multiplier(), 2. * original);
    sim.state.hero_map = HexCoordState::base();
    sim.state.roster.hero_assigned = true;
    run(&mut sim, Command::Power(Watch));
    assert_eq!(state(&sim).town.outpost_upkeep(), 0.);
    assert_eq!(route(&sim, Watch).offers[0].hold, Some(Lock::Paused));
    run(&mut sim, Command::Power(Watch));
    send(&mut sim, Watch, false);
    reject(&mut sim, Command::Power(Watch));
    tick(&mut sim, 50.);
    let lag = route(&sim, Watch).recall;
    sim.state.resources.chorus = 0.;
    sim.campaign_sync();
    assert_eq!(
        route(&sim, Watch).job.as_ref().unwrap().reason,
        Reason::Power
    );
    assert_eq!(route(&sim, Watch).job.as_ref().unwrap().remaining, lag);
    assert_eq!(state(&sim).town.outpost_upkeep(), 0.);
    tick(&mut sim, lag);
    assert_eq!(
        route(&sim, Watch).last.as_ref().unwrap().reason,
        Reason::Power
    );
    assert!(route(&sim, Watch).online);
    tick(&mut sim, Watch.lifespan());
    assert!(!route(&sim, Watch).deployed);
    assert!(!route(&sim, Watch).online);
}

#[test]
fn parallel_routes_reserve_actual_roles_queue_bounded_returns_and_leave_discoveries() {
    let mut sim = stocked();
    run(&mut sim, Command::Deploy(Watch));
    run(&mut sim, Command::Refit(Watch));
    let before = sim.state.discovered_cells.len();
    let base = sim.state.roster.crew_by_role.clone();
    send(&mut sim, Watch, false);
    send(&mut sim, Local, true);
    assert_eq!(sim.expedition_assigned_crew(), 3);
    assert_eq!(sim.available_expedition_crew(), 0);
    assert_eq!(sim.state.roster.crew_by_role.values().sum::<u8>(), 1);
    reject(
        &mut sim,
        Command::Repeat {
            target: Watch,
            count: 4,
        },
    );
    run(
        &mut sim,
        Command::Repeat {
            target: Watch,
            count: 1,
        },
    );
    act(&mut sim, Action::Flywheel);
    act(&mut sim, Action::Gather);
    away(&mut sim, 3600.);
    assert_eq!(route(&sim, Watch).completed, 2);
    assert_eq!(route(&sim, Local).completed, 1);
    assert_eq!(sim.state.expeditions.total_dungeon_leads, 2);
    assert_eq!(sim.state.roster.crew_by_role, base);
    assert!(route(&sim, Watch).online);
    assert!(sim.state.discovered_cells.len() > before);
    assert_eq!(state(&sim).town.outpost_upkeep(), PERMANENT);
    run(&mut sim, Command::Deploy(Ruins));
    send(&mut sim, Ruins, false);
    let duration = route(&sim, Ruins).job.as_ref().unwrap().duration;
    tick(&mut sim, duration);
    let post = route(&sim, Ruins);
    assert_eq!(
        post.completed, 1,
        "{post:?} state {:?} power {:?}",
        sim.state.bubble, sim.state.power
    );
    assert!(post.job.as_ref().unwrap().resting);
    assert_eq!(sim.expedition_assigned_crew(), 2);
    assert!(sim.state.expeditions.total_wounds > 0);
    tick(&mut sim, 120.);
    assert_eq!(sim.expedition_assigned_crew(), 0);
    assert_eq!(sim.state.roster.crew_by_role, base);
    for _ in 0..3 {
        act(
            &mut sim,
            Action::Mastering(crate::simulation::campaign::tuning::Command::Shelter),
        );
    }
    act(&mut sim, Action::Tune);
    tick(&mut sim, 1.);
    assert!(state(&sim).tuning.silent());
    assert_eq!(state(&sim).town.outpost_upkeep(), 0.);
    assert_eq!(state(&sim).town.departed_crew(), 0);
    tick(&mut sim, 900.);
    assert_eq!(route(&sim, Watch).completed, 2);
    assert_eq!(route(&sim, Ruins).completed, 1);
    assert!(route(&sim, Watch).permanent);
}

#[test]
fn an_island_of_light_cannot_support_a_post_or_complete_a_job_twice() {
    let mut sim = stocked();
    run(&mut sim, Command::Deploy(Watch));
    run(&mut sim, Command::Refit(Watch));
    send(&mut sim, Watch, false);
    tick(&mut sim, 30.);
    let lag = route(&sim, Watch).recall;
    let marker = route(&sim, Watch).cell.unwrap();
    let mut c = sim.state.campaign.take().unwrap();
    let old = sim.state.hexes.clone();
    for h in &mut sim.state.hexes {
        if h.distance == 1 {
            h.state = HexVisualState::Inactive
        }
    }
    assert_eq!(sim.state.hexes[marker].state, HexVisualState::Stabilized);
    sync(&sim.state, &mut c);
    let post = &c.town.dispatch.routes[1];
    let j = post.job.as_ref().unwrap();
    assert_eq!(j.reason, Reason::Cover);
    assert!(!post.covered && !post.online);
    assert!((j.remaining - lag).abs() < EPS);
    assert!(post.permanent);
    sim.state.hexes = old;
    sim.state.campaign = Some(c);
    sim.campaign_sync();
    assert!(route(&sim, Watch).online);
    assert_eq!(
        route(&sim, Watch).job.as_ref().unwrap().reason,
        Reason::Cover
    );
    tick(&mut sim, lag + 20.);
    assert_eq!(sim.state.expeditions.completed_reports.len(), 1);
    assert_eq!(route(&sim, Watch).completed, 0);
    assert_eq!(sim.expedition_assigned_crew(), 0);
    assert_eq!(sim.state.expeditions.total_clues, 0);
}

#[test]
fn watch_holds_gather_spares_packs_and_tuning_requires_a_recall() {
    let mut sim = stocked();
    run(&mut sim, Command::Deploy(Watch));
    run(&mut sim, Command::Refit(Watch));
    act(&mut sim, Action::Flywheel);
    send(&mut sim, Watch, false);
    run(
        &mut sim,
        Command::Repeat {
            target: Watch,
            count: 3,
        },
    );
    let before = route(&sim, Watch).job.clone();
    let power_before = sim.state.resources.chorus;
    away(&mut sim, 86400.);
    assert_eq!(route(&sim, Watch).job, before);
    assert!(sim.state.resources.chorus >= power_before);
    sim.state.campaign.as_mut().unwrap().town.supplies = 2;
    act(&mut sim, Action::Gather);
    away(&mut sim, 3600.);
    assert_eq!(route(&sim, Watch).completed, 1);
    assert!(route(&sim, Watch).last.as_ref().unwrap().stopped);
    assert_eq!(state(&sim).town.supplies, 2);
    assert_eq!(sim.expedition_assigned_crew(), 0);
    send(&mut sim, Watch, false);
    let members = sim.state.roster.total_crew;
    assert!(
        !sim.apply(GameCommand::Campaign {
            action: Action::Tune
        })
        .accepted
    );
    assert!(route(&sim, Watch).job.is_some());
    run(&mut sim, Command::Recall(Watch));
    tick(&mut sim, 120.);
    assert_eq!(sim.expedition_assigned_crew(), 0);
    crate::simulation::campaign::tuning::test_recovery(&mut sim);
    tick(&mut sim, 900.);
    assert_eq!(sim.state.roster.total_crew, members);
    assert!(route(&sim, Watch).permanent);
    assert!(route(&sim, Watch).deployed);
    assert!(!state(&sim).town.dispatch.hidden());
}

#[test]
fn split_and_continuous_absence_settle_the_same_crew_and_reports() {
    let mut sim = stocked();
    run(&mut sim, Command::Deploy(Watch));
    run(&mut sim, Command::Refit(Watch));
    act(&mut sim, Action::Flywheel);
    act(&mut sim, Action::Gather);
    send(&mut sim, Watch, false);
    run(
        &mut sim,
        Command::Repeat {
            target: Watch,
            count: 2,
        },
    );
    let mut short = reload(&sim);
    away(&mut sim, 3600.);
    for _ in 0..4 {
        away(&mut short, 900.)
    }
    assert_eq!(sim.state.expeditions, short.state.expeditions);
    assert_eq!(sim.state.roster, short.state.roster);
    assert_eq!(state(&sim).town.supplies, state(&short).town.supplies);
    assert_eq!(state(&sim).town.departed_crew(), 0);
    assert_eq!(sim.state.expeditions.completed_reports.len(), 3);
    assert_eq!(sim.state.discovered_cells, short.state.discovered_cells);
    assert_eq!(
        sim.state.resonance.materials,
        short.state.resonance.materials
    );
}

fn crew(sim: &mut Simulation, cmd: town::crew::Command) {
    act(sim, Action::Town(town::Command::Crew(cmd)));
}
fn pick(target: Target, ids: &[u8]) -> Command {
    Command::Prepare {
        target,
        extra: ids.len() > usize::from(target.def().required_crew),
        members: std::array::from_fn(|i| ids.get(i).copied()),
    }
}
fn quote(sim: &Simulation, target: Target) -> guides::Brief {
    let q = route(sim, target).draft.unwrap();
    assert_eq!(q.hold, None, "{q:?}");
    q.brief
}

#[test]
fn the_guide_on_the_manifest_leads_only_a_complete_and_available_party() {
    use town::crew::{Command::*, Post, Trade};
    let mut sim = stocked();
    let before = sim.state.roster.clone();
    reject(&mut sim, pick(Local, &[]));
    reject(&mut sim, pick(Local, &[1, 1]));
    reject(&mut sim, pick(Local, &[255]));
    reject(&mut sim, pick(Local, &[1, 0, 3]));
    reject(&mut sim, pick(Ruins, &[2]));
    run(&mut sim, pick(Local, &[0, 1]));
    let raw = quote(&sim, Local);
    assert_eq!(before, sim.state.roster);
    assert_eq!(raw.craft, None);
    assert_eq!(raw.duet, 0);
    crew(&mut sim, Learn(0));
    crew(&mut sim, Pair { a: 0, b: 1 });
    reject(&mut sim, Command::Lead(raw));
    assert_eq!(route(&sim, Local).offers[1].duration, 90.);
    let trained = quote(&sim, Local);
    assert!(trained.duet > 0);
    assert!(trained.millis < 90000);
    assert_eq!(trained.craft, Some(Trade::Digger));
    let mut forged = trained;
    forged.team.bass = 0;
    reject(&mut sim, Command::Lead(forged));
    forged = trained;
    forged.millis = 1;
    reject(&mut sim, Command::Lead(forged));
    if !sim.state.base.fire_pit_built {
        crew(&mut sim, Light);
    }
    crew(
        &mut sim,
        Seat {
            member: 0,
            post: Post::Hearth,
        },
    );
    assert!(route(&sim, Local).draft.is_none());
    reject(&mut sim, Command::Lead(trained));
    reject(&mut sim, pick(Local, &[0]));
    crew(
        &mut sim,
        Seat {
            member: 0,
            post: Post::Reserve,
        },
    );
    assert_eq!(state(&sim).town.dispatch.candidates[0], 0);
    run(&mut sim, pick(Local, &[0, 1]));
    let q = quote(&sim, Local);
    assert_eq!(q.team.free, 1);
    assert_eq!(q.team.chorus, 1);
    let mut sim = reload(&sim);
    run(&mut sim, Command::Lead(q));
    assert_eq!(sim.expedition_assigned_crew(), 2);
    assert!(!state(&sim).town.dispatch.candidates.contains(&0));
    reject(&mut sim, pick(Watch, &[0]));
    reject(&mut sim, Command::Lead(q));
    let mut sim = reload(&sim);
    assert_eq!(route(&sim, Local).job.as_ref().unwrap().brief, Some(q));
    run(&mut sim, Command::Recall(Local));
    tick(&mut sim, 60.);
    let receipt = route(&sim, Local).last.as_ref().unwrap();
    assert_eq!(receipt.report.stone_gained, 0.);
    assert_eq!(receipt.reason, Reason::Manual);
    assert!(state(&sim).town.dispatch.candidates.contains(&0));
    reject(&mut sim, Command::Lead(q));
}

#[test]
fn a_trained_guide_stays_with_repeats_and_watch_keeps_the_cargo_unpaid() {
    use town::crew::{Command::*, Trade};
    let mut sim = stocked();
    sim.state.resources.stone = 0.;
    let prior = sim.state.roster.crew_by_role.clone();
    crew(&mut sim, Learn(0));
    run(&mut sim, pick(Local, &[0]));
    let order = quote(&sim, Local);
    assert_eq!(order.craft, Some(Trade::Digger));
    run(&mut sim, Command::Lead(order));
    run(
        &mut sim,
        Command::Repeat {
            target: Local,
            count: 2,
        },
    );
    away(&mut sim, 3600.);
    assert_eq!(route(&sim, Local).completed, 0);
    assert_eq!(route(&sim, Local).job.as_ref().unwrap().remaining, 120.);
    let mut sim = reload(&sim);
    tick(&mut sim, 120.);
    let first = route(&sim, Local);
    assert_eq!(first.last.as_ref().unwrap().brief, Some(order));
    assert!(first.last.as_ref().unwrap().report.stone_gained >= 149.);
    assert_eq!(
        first.job.as_ref().unwrap().team.members,
        [Some(0), None, None]
    );
    act(&mut sim, Action::Flywheel);
    act(&mut sim, Action::Gather);
    away(&mut sim, 3600.);
    let route = route(&sim, Local);
    assert_eq!(route.completed, 3);
    assert!(route.job.is_none());
    assert_eq!(route.last.as_ref().unwrap().brief, Some(order));
    assert_eq!(sim.state.roster.crew_by_role, prior);
    assert!(sim.state.resources.stone >= 449.);
}

#[test]
fn a_teacher_returns_a_real_clue_and_a_healer_halves_recovery_after_a_wound() {
    use town::crew::Command::Learn;
    let mut sim = stocked();
    crew(&mut sim, Learn(3));
    let h = &mut sim.state.campaign.as_mut().unwrap().horizon;
    h.at(9312).visits = 1; // Named Paris site must stay untouched.
    let sketch = (24390..24600)
        .find(|&cell| !crate::simulation::campaign::horizon::reserved_for_story(cell))
        .unwrap();
    h.at(sketch).visits = 1;
    run(&mut sim, pick(Local, &[3]));
    let order = quote(&sim, Local);
    run(&mut sim, Command::Lead(order));
    tick(&mut sim, 180.);
    assert_eq!(route(&sim, Local).last.as_ref().unwrap().report.clues, 1);
    assert_eq!(sim.state.expeditions.total_clues, 1);
    let saved = reload(&sim);
    let world = &state(&saved).world;
    let (yield_grade, cause) = world.harvest(sketch, 0, false, false, 0.);
    assert_eq!(yield_grade.result, 2);
    let report = world.events.iter().find(|e| Some(e.id) == cause).unwrap();
    let trip = world
        .events
        .iter()
        .find(|e| Some(e.id) == report.cause)
        .unwrap();
    assert!(
        trip.participants
            .iter()
            .any(|e| matches!(e, crate::simulation::campaign::engine::Entity::Worker(3, _)))
    );
    assert_eq!(
        route(&sim, Local).last.as_ref().unwrap().investigation,
        Some(sketch)
    );
    assert!(
        !state(&sim)
            .horizon
            .records
            .iter()
            .find(|r| r.cell == 9312)
            .unwrap()
            .surveyed
    );
    crew(&mut sim, Learn(1));
    run(&mut sim, Command::Deploy(Watch));
    run(&mut sim, Command::Refit(Watch));
    send(&mut sim, Watch, false);
    tick(&mut sim, 720.);
    // The automatic Watch party borrows the Synth. Check actual field
    // cover before sending a second party beyond the listening post.
    for _ in 0..3 {
        if route(&sim, Ruins).covered {
            break;
        }
        act(&mut sim, Action::Storage);
        tick(&mut sim, 180.);
    }
    assert_eq!(route(&sim, Ruins).lock, None);
    run(&mut sim, Command::Deploy(Ruins));
    run(&mut sim, pick(Ruins, &[1, 0]));
    let order = quote(&sim, Ruins);
    run(&mut sim, Command::Lead(order));
    tick(&mut sim, f64::from(order.millis) / 1000.);
    let r = route(&sim, Ruins);
    let n = r.last.as_ref().unwrap().report.wounds;
    assert!(n > 0);
    assert!(r.job.as_ref().unwrap().resting);
    assert_eq!(r.job.as_ref().unwrap().remaining, 30. * f64::from(n));
    reject(&mut sim, pick(Local, &[1]));
    tick(&mut sim, 30. * f64::from(n));
    assert!(route(&sim, Ruins).job.is_none());
    assert!(!state(&sim).town.dispatch.candidates.contains(&1));
    let recovery = state(&sim).town.band.person(1).unwrap().recovery;
    assert_eq!(recovery, f64::from(order.strain));
    tick(&mut sim, recovery + 1.);
    assert!(state(&sim).town.dispatch.candidates.contains(&1));
}

#[test]
fn named_workers_accumulate_strain_recover_before_redeployment_and_restore_from_save() {
    let mut sim = stocked();
    run(&mut sim, pick(Local, &[0, 1]));
    let plan = quote(&sim, Local);
    let initial_rate = sim.state.power.bassline_generation_per_second;
    run(&mut sim, Command::Lead(plan));
    assert!(sim.state.power.bassline_generation_per_second < initial_rate);
    let duration = route(&sim, Local).job.as_ref().unwrap().duration;
    tick(&mut sim, duration + 1.);
    let p = state(&sim).town.band.person(0).unwrap();
    assert!(p.exposure > 0);
    assert!(p.recovery > 0.);
    assert!(!state(&sim).town.dispatch.candidates.contains(&0));

    let mut sim = reload(&sim);
    let receipt = route(&sim, Local).last.as_ref().unwrap();
    assert_eq!(receipt.team, plan.team);
    assert!(receipt.missed_bass_rate > 0.);
    let recovery = state(&sim).town.band.person(0).unwrap().recovery;
    tick(&mut sim, recovery + 1.);
    assert_eq!(state(&sim).town.band.person(0).unwrap().recovery, 0.);
    assert!(state(&sim).town.dispatch.candidates.contains(&0));
}

#[test]
fn recalled_party_keeps_partial_exposure_until_a_safe_recovery_window() {
    let mut sim = stocked();
    run(&mut sim, pick(Local, &[0, 1]));
    let plan = quote(&sim, Local);
    run(&mut sim, Command::Lead(plan));
    tick(&mut sim, 20.);
    run(&mut sim, Command::Recall(Local));
    let wait = route(&sim, Local).job.as_ref().unwrap().remaining;
    tick(&mut sim, wait);
    let p = state(&sim).town.band.person(0).unwrap();
    assert!(p.exposure > 0);
    assert!(p.recovery > 0.);
    assert!(!state(&sim).town.dispatch.candidates.contains(&0));
    let mut sim = reload(&sim);
    let recovery = state(&sim).town.band.person(0).unwrap().recovery;
    tick(&mut sim, recovery + 1.);
    assert!(state(&sim).town.dispatch.candidates.contains(&0));
}

#[test]
fn offline_watch_never_consumes_the_named_crews_safe_recovery_window() {
    let mut sim = stocked();
    sim.state
        .campaign
        .as_mut()
        .unwrap()
        .town
        .band
        .person_mut(0)
        .unwrap()
        .recovery = 90.;
    away(&mut sim, 120.);
    assert_eq!(state(&sim).town.band.person(0).unwrap().recovery, 90.);
}

#[test]
fn a_named_exposure_change_invalidates_the_previously_quoted_party() {
    let mut sim = stocked();
    run(&mut sim, pick(Local, &[0, 1]));
    let quote = quote(&sim, Local);
    sim.state
        .campaign
        .as_mut()
        .unwrap()
        .town
        .band
        .person_mut(0)
        .unwrap()
        .exposure = 35;
    reject(&mut sim, Command::Lead(quote));
    assert!(route(&sim, Local).job.is_none());
}

#[test]
fn authored_traits_change_the_named_party_exposure_cost() {
    let mut sim = stocked();
    run(&mut sim, pick(Local, &[0, 1]));
    let selection = quote(&sim, Local);
    run(&mut sim, pick(Local, &[2, 1]));
    let steady = quote(&sim, Local);
    assert!(steady.strain < selection.strain);
}

#[test]
fn relief_is_paid_once_and_does_not_inflate_outward_progress() {
    let mut sim = stocked();
    send(&mut sim, Local, false);
    tick(&mut sim, 30.);
    let job = route(&sim, Local).job.as_ref().unwrap().id;
    let cmd = Command::Rescue { target: Local, job };
    reject(&mut sim, cmd);
    run(&mut sim, Command::Recall(Local));
    let before = state(&sim).town.supplies;
    run(&mut sim, cmd);
    let mut sim = reload(&sim);
    reject(&mut sim, cmd);
    assert_eq!(state(&sim).town.supplies, before - 2);
    let j = route(&sim, Local).job.as_ref().unwrap();
    assert_eq!((j.remaining, j.fraction), (45., 0.25));
}
