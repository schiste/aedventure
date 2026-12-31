use super::super::tests::{act, band, check, order, person, ready, rejected, reload, tick};
use super::*;
use crate::{command::GameCommand, simulation::campaign::Action};
use Command::*;

fn queue() -> Simulation {
    let mut sim = ready(Action::Stay);
    for beds in [20, 31] {
        sim.state.resources.stone = 900.;
        order(&mut sim, Floor);
        assert_eq!(sim.state.base.bunks_capacity, beds);
    }
    assert!(band(&sim).batch.is_none(), "first recruit stays manual");
    order(&mut sim, Invite { over: false });
    tick(&mut sim, 1.);
    assert_eq!(band(&sim).next, 5);
    act(&mut sim, Action::Flywheel);
    sim.state
        .campaign
        .as_mut()
        .unwrap()
        .town
        .tech
        .push(super::super::super::Clockwork);
    sim.state.resources.vibes = sim.state.resources.vibes_cap;
    sim.campaign_sync();
    sim
}
fn book(sim: &Simulation, count: u8, permission: Option<bool>) -> Booking {
    let b = band(sim);
    let list = b.batch.as_ref().unwrap();
    Booking {
        serial: list.serial,
        first: b.next,
        count,
        quote: list.totals[count as usize - 1],
        instant: b.instant.min(u16::from(count)) as u8,
        standing: permission.map(|away| Standing { reserve: 25, away }),
    }
}
fn receipt(sim: &Simulation) -> &Receipt {
    band(sim).intake.as_ref().unwrap()
}
fn away(sim: &mut Simulation, elapsed_seconds: f64) {
    sim.apply(GameCommand::RunOfflineCatchup { elapsed_seconds });
}
fn unplug(sim: &mut Simulation) {
    for h in &mut sim.state.hexes {
        h.state = crate::state::HexVisualState::Inactive
    }
    sim.refresh_objectives();
    sim.campaign_sync();
}

#[test]
fn ten_one_time_charges_ten_concurrent_passengers_and_no_hidden_assignment() {
    let mut sim = queue();
    let b = band(&sim);
    let terms = b.batch.as_ref().unwrap();
    assert_eq!(terms.maximum, 10);
    assert_eq!(terms.scheduled, 25);
    let ten = book(&sim, 10, None);
    assert_eq!(ten.quote, 1434);
    let too_many = book(&sim, 11, None);
    rejected(&mut sim, Enroll(too_many));
    rejected(&mut sim, Enroll(Booking { first: 4, ..ten }));
    rejected(&mut sim, Enroll(Booking { quote: 10, ..ten }));
    rejected(&mut sim, Enroll(Booking { instant: 10, ..ten }));
    let roles = sim.state.roster.crew_by_role.clone();
    order(&mut sim, Enroll(ten));
    rejected(&mut sim, Enroll(ten));
    rejected(&mut sim, Invite { over: false });
    assert_eq!(receipt(&sim).paid, 1434);
    assert_eq!(sim.state.resources.vibes, 66.);
    assert_eq!(band(&sim).passengers.len(), 10);
    assert!(band(&sim).passengers.iter().all(|p| p.remaining == 6.));
    tick(&mut sim, 2.);
    let mut sim = reload(&sim);
    assert_eq!(band(&sim).passengers[9].remaining, 4.);
    assert_eq!(band(&sim).members.len(), 5);
    tick(&mut sim, 4.);
    assert_eq!(receipt(&sim).stop, Some(End::Done));
    assert_eq!(receipt(&sim).arrived, 10);
    assert_eq!(sim.state.roster.crew_by_role, roles);
    assert_eq!(band(&sim).members.len(), 15);
    assert!(band(&sim).passengers.is_empty());
    assert_eq!(sim.state.base.free_bunks, 15);
    for id in 5..15 {
        assert_eq!(person(&sim, id).post, Post::Reserve);
    }
    check(&sim)
}

#[test]
fn the_two_earliest_travellers_reach_the_studio_before_the_gate_drops() {
    let mut sim = queue();
    // Two more instant arrivals remain, the last three walk parallel.
    sim.state.clock_seconds = 225.;
    assert_eq!(sim.instant_recruits_available(), 3);
    sim.state.clock_seconds = 230.;
    sim.campaign_sync();
    let five = book(&sim, 5, None);
    assert_eq!(five.instant, 2);
    order(&mut sim, Enroll(five));
    assert_eq!(band(&sim).passengers[0].remaining, 1.);
    assert_eq!(band(&sim).passengers[1].remaining, 1.);
    assert_eq!(band(&sim).passengers[2].remaining, 6.);
    tick(&mut sim, 1.);
    let mut sim = reload(&sim);
    assert_eq!(receipt(&sim).arrived, 2);
    assert_eq!(band(&sim).passengers[0].id, 7);
    let before = sim.state.resources.vibes;
    unplug(&mut sim);
    assert_eq!(receipt(&sim).stop, Some(End::Road));
    assert_eq!(receipt(&sim).lost, 3);
    assert_eq!(band(&sim).lost, 3);
    assert_eq!(sim.state.resources.vibes, before);
    let mut sim = reload(&sim);
    tick(&mut sim, 180.);
    assert_eq!(band(&sim).members.len(), 7);
    assert_eq!(band(&sim).lost, 3);
    assert_eq!(band(&sim).next, 10);
    assert!(band(&sim).person(9).is_none());
    check(&sim);
}

#[test]
fn standing_orders_do_not_backfill_watch_or_spend_offline_by_default() {
    let mut sim = queue();
    let unsafe_order = book(&sim, 3, Some(true));
    rejected(&mut sim, Enroll(unsafe_order));
    let safe = book(&sim, 3, Some(false));
    order(&mut sim, Enroll(safe));
    rejected(&mut sim, Enroll(safe));
    rejected(&mut sim, Invite { over: false });
    act(&mut sim, Action::Gather);
    away(&mut sim, 3600.);
    assert_eq!(receipt(&sim).sent, 0);
    assert_eq!(receipt(&sim).paid, 0);
    let mut sim = reload(&sim);
    tick(&mut sim, 24.);
    assert_eq!(receipt(&sim).sent, 1);
    order(&mut sim, CloseBook(safe.serial));
    rejected(&mut sim, CloseBook(safe.serial));
    tick(&mut sim, 90.);
    assert_eq!(receipt(&sim).arrived, 1);
    assert_eq!(receipt(&sim).stop, Some(End::Cancel));
    assert_eq!(band(&sim).next, 6);
    let standing = book(&sim, 3, Some(true));
    order(&mut sim, Enroll(standing));
    act(&mut sim, Action::Watch);
    away(&mut sim, 3600.);
    assert_eq!(receipt(&sim).sent, 0);
    act(&mut sim, Action::Gather);
    let mut split = reload(&sim);
    away(&mut sim, 600.);
    for _ in 0..10 {
        away(&mut split, 60.);
    }
    assert_eq!(receipt(&sim).stop, Some(End::Done));
    assert_eq!(receipt(&sim).arrived, 3);
    assert_eq!(receipt(&sim).paid, standing.quote);
    assert_eq!(receipt(&sim).offline, standing.quote);
    assert_eq!(receipt(&sim), receipt(&split));
    assert_eq!(band(&sim).next, 9);
    assert_eq!(band(&split).next, 9);
    check(&sim);
    check(&split);
}

#[test]
fn preserving_vibes_beds_and_a_live_road_precedes_the_next_departure() {
    let mut sim = queue();
    act(&mut sim, Action::Gather);
    let mut ten = book(&sim, 10, Some(true));
    ten.standing.as_mut().unwrap().reserve = 300;
    sim.state.resources.vibes = 1.;
    sim.campaign_sync();
    let mut forged = ten;
    forged.standing.as_mut().unwrap().reserve = 42;
    rejected(&mut sim, Enroll(forged));
    order(&mut sim, Enroll(ten));
    tick(&mut sim, 144.);
    assert_eq!(receipt(&sim).sent, 0);
    sim.state.resources.vibes = 370.;
    let mut stop = reload(&sim);
    stop.state.base.bunks_capacity = 6;
    tick(&mut stop, 24.);
    assert_eq!(receipt(&stop).stop, Some(End::Beds));
    let mut lost = reload(&sim);
    lost.state.campaign.as_mut().unwrap().town.tech.clear();
    tick(&mut lost, 24.);
    assert_eq!(receipt(&lost).stop, Some(End::Authority));
    tick(&mut sim, 48.);
    assert_eq!(receipt(&sim).sent, 1);
    assert!(sim.state.resources.vibes >= 300.);
    unplug(&mut sim);
    assert_eq!(receipt(&sim).stop, Some(End::Road));
    assert_eq!(receipt(&sim).paid, 68);
    assert_eq!(band(&sim).next, 6);
}

#[test]
fn referrals_require_a_story_and_only_draw_from_future_eligible_people() {
    let mut s = queue();
    rejected(&mut s, Referral(9));
    let b = band(&s);
    assert_eq!(b.recommend(None), None);
    let mut count = [0u32; LIMIT];
    let begin = usize::from(b.next) + 1;
    let total: u32 = REFERRALS[begin..].iter().map(|&w| u32::from(w)).sum();
    assert!(total > 0);
    for seed in 0..total {
        let id = b.recommend(Some(seed)).unwrap();
        assert!(id > b.next);
        count[id as usize] += 1;
    }
    for i in begin..LIMIT {
        assert_eq!(count[i], u32::from(REFERRALS[i]));
    }
    let mut changed = b.clone();
    let candidate = b.recommend(Some(11)).unwrap();
    changed.guest = Some((b.next, candidate));
    assert_eq!(changed.recommend(Some(11)), None);
    let mut order: Vec<u8> = (0..LIMIT as u8).map(|id| changed.cast_id(id)).collect();
    assert_eq!(order[b.next as usize], candidate);
    assert_eq!(order[candidate as usize], b.next);
    order.sort_unstable();
    assert_eq!(order, (0..LIMIT as u8).collect::<Vec<_>>());
}
