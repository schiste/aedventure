use super::super::{self as region, Command as Regional};
use super::*;
use crate::simulation::campaign::{Action as Vote, GameState, town};
use crate::state::HexVisualState::{Blocked, Inactive, Stabilized};

fn camp() -> (GameState, Campaign) {
    let mut s = GameState::new();
    s.resources.bassline = 92.;
    for hex in &mut s.hexes {
        if hex.state != Blocked {
            hex.state = Stabilized;
        }
    }
    let mut c = Campaign {
        decision: Some(Vote::Stay),
        automation: true,
        orders: Orders::Gather,
        ..Campaign::default()
    };
    town::tick(&mut s, &mut c, 0., false);
    for person in 0..2 {
        assert!(town::apply(
            &mut s,
            &mut c,
            town::Command::Assign {
                person,
                generation: 1,
                lot: None
            }
        ));
    }
    c.town.supplies = 40;
    for site in [1, 2, 3, 6, 9, 10] {
        assert!(region::apply(&mut s, &mut c, Regional::Survey(site)));
    }
    (s, c)
}

fn dissident(s: &GameState, c: &mut Campaign, site: usize) {
    branches::independence(&mut c.region, &c.town, site, false);
    c.region.sites[site].holder = Holder::Rebel;
    c.region.sites[site].rank = 2;
    region::sync(s, c);
}

fn start(
    s: &mut GameState,
    c: &mut Campaign,
    site: u8,
    action: Action,
    slot: u32,
    away: bool,
) -> bool {
    let seal = c.region.network.seal;
    region::apply(
        s,
        c,
        Regional::Network(Command::Start {
            site,
            seal,
            action,
            member: [slot, 1],
            away,
        }),
    )
}

fn order(s: &mut GameState, c: &mut Campaign, site: u8, stance: Tactic) -> bool {
    let seal = c
        .region
        .network
        .jobs
        .iter()
        .find(|job| job.site == site)
        .unwrap()
        .seal;
    region::apply(
        s,
        c,
        Regional::Network(Command::Order { site, seal, stance }),
    )
}

fn reload(c: &Campaign) -> Campaign {
    serde_json::from_slice(&serde_json::to_vec(c).unwrap()).unwrap()
}

#[test]
fn a_negotiated_border_supplies_a_third_place_and_returns_escrow_if_cut() {
    let (mut s, mut c) = camp();
    dissident(&s, &mut c, 2);
    assert!(!start(&mut s, &mut c, 3, Scout, 0, false));
    assert!(start(&mut s, &mut c, 2, Scout, 0, false));
    assert!(!c.town.escort_available(0, 1));
    assert!(!town::apply(
        &mut s,
        &mut c,
        town::Command::Assign {
            person: 0,
            generation: 1,
            lot: Some(5)
        }
    ));
    region::tick(&mut s, &mut c, 2. * TURN, false);
    assert!(c.region.network.places[2].blocked);
    assert!(!start(&mut s, &mut c, 2, Convoy, 0, false));
    assert!(start(&mut s, &mut c, 2, Treaty, 0, false));
    region::tick(&mut s, &mut c, 2. * TURN, false);
    assert_eq!(c.region.sites[2].holder, Holder::Rebel);
    assert!(start(&mut s, &mut c, 3, Scout, 0, false));
    assert!(!start(&mut s, &mut c, 2, Convoy, 0, false));
    region::tick(&mut s, &mut c, 2. * TURN, false);
    assert!(start(&mut s, &mut c, 3, Claim, 0, false));
    assert!(start(&mut s, &mut c, 3, Found, 0, false));
    let before = c.town.supplies;
    let old = c.region.network.jobs[0].seal;
    let cell = c.region.sites[2].cell.unwrap();
    c = reload(&c);
    s.hexes[cell].state = Inactive;
    region::tick(&mut s, &mut c, TURN, false);
    assert_eq!(c.town.supplies, before + 4);
    assert_eq!(c.region.dispatches[0].event, Event::Withdraw);
    assert!(c.town.escort_available(0, 1));
    assert!(!region::apply(
        &mut s,
        &mut c,
        Regional::Network(Command::Order {
            site: 3,
            seal: old,
            stance: Tactic::Retreat,
        })
    ));
    assert_eq!(c.town.supplies, before + 4);
    s.hexes[cell].state = Stabilized;
    assert!(start(&mut s, &mut c, 3, Found, 0, false));
    region::tick(&mut s, &mut c, 2. * TURN, false);
    assert_eq!(c.region.sites[3].holder, Holder::Relay);
    assert!(start(&mut s, &mut c, 2, Convoy, 0, false));
    let before = c.town.supplies;
    region::tick(&mut s, &mut c, 2. * TURN, false);
    assert_eq!(c.region.dispatches[0].event, Event::Convoy);
    assert_eq!(c.town.supplies, before + 5);
}

#[test]
fn switching_fronts_and_reloading_preserve_the_fixed_step_and_cargo() {
    let (mut s, mut c) = camp();
    dissident(&s, &mut c, 1);
    dissident(&s, &mut c, 2);
    assert!(start(&mut s, &mut c, 1, Scout, 0, false));
    assert!(start(&mut s, &mut c, 2, Scout, 1, false));
    region::tick(&mut s, &mut c, 2. * TURN, false);
    assert!(!start(&mut s, &mut c, 1, Guard, 0, true));
    assert!(start(&mut s, &mut c, 1, Guard, 0, false));
    assert!(start(&mut s, &mut c, 2, Guard, 1, false));
    assert!(order(&mut s, &mut c, 1, Tactic::Take));
    assert!(order(&mut s, &mut c, 1, Tactic::Column));
    assert!(order(&mut s, &mut c, 1, Tactic::Move));
    region::tick(&mut s, &mut c, 2.5, false);
    assert!(order(&mut s, &mut c, 2, Tactic::Take));
    assert!(!c.region.network.jobs[0].front.as_ref().unwrap().live);
    assert!(order(&mut s, &mut c, 2, Tactic::Delegate));
    let mut other = reload(&c);
    let mut s_other = s.clone();
    let supplies = c.town.supplies;
    region::tick(&mut s, &mut c, 7.5, false);
    for _ in 0..30 {
        region::tick(&mut s_other, &mut other, 0.25, false);
    }
    assert_eq!(c.region, other.region);
    assert_eq!(c.town.supplies, supplies);
    assert_eq!(c.region.turn, 2);
    assert!(c.region.network.jobs.is_empty());
    for i in [1, 2] {
        assert!(c.region.network.open(&c.region, i));
        assert_eq!(c.region.sites[i].holder, Holder::Rebel);
        assert!(c.town.escort_available((i - 1) as u8, 1));
    }
}

#[test]
fn a_disconnect_requires_patrol_and_the_specific_escort_permission() {
    let (mut s, mut c) = camp();
    dissident(&s, &mut c, 2);
    assert!(start(&mut s, &mut c, 2, Scout, 0, false));
    region::tick(&mut s, &mut c, 2. * TURN, false);
    c.orders = Orders::Patrol;
    let available = c.town.supplies;
    assert!(start(&mut s, &mut c, 2, Guard, 0, false));
    assert!(order(&mut s, &mut c, 2, Tactic::Take));
    region::tick(&mut s, &mut c, 10., true);
    assert_eq!(c.town.supplies, available);
    assert_eq!(c.region.dispatches[0].event, Event::Withdraw);
    assert!(start(&mut s, &mut c, 2, Guard, 0, true));
    assert!(order(&mut s, &mut c, 2, Tactic::Take));
    region::tick(&mut s, &mut c, 10., true);
    assert_eq!(c.region.dispatches[0].event, Event::Corridor);
    assert_eq!(c.town.supplies, available - 3);
}

#[test]
fn station_letters_remember_each_choice_without_conquest() {
    let (mut s, mut c) = camp();
    for site in [9, 6, 10] {
        assert!(region::apply(&mut s, &mut c, Regional::Settle(site)));
    }
    assert!(region::apply(&mut s, &mut c, Regional::Charter(10)));
    assert!(!start(&mut s, &mut c, 10, Neutral, 0, false));
    let mut capture = serde_json::to_value(&c).unwrap();
    capture["depths"]["relics"]["ticket"] = 1.into();
    c = serde_json::from_value(capture).unwrap();
    assert!(c.depths.has_ticket());
    assert!(!start(&mut s, &mut c, 10, Allied, 0, false));
    assert!(start(&mut s, &mut c, 10, Neutral, 0, false));
    region::tick(&mut s, &mut c, 2. * TURN, false);
    assert!(start(&mut s, &mut c, 10, Scout, 0, false));
    region::tick(&mut s, &mut c, 2. * TURN, false);
    assert!(start(&mut s, &mut c, 10, Treaty, 0, false));
    region::tick(&mut s, &mut c, 2. * TURN, false);
    for action in [Allied, Neutral, Allied, Neutral, Neutral] {
        assert!(start(&mut s, &mut c, 10, action, 0, false));
        region::tick(&mut s, &mut c, 2. * TURN, false);
        c = reload(&c);
    }
    assert_eq!(
        c.region.network.stations,
        [Neutral, Allied, Neutral, Allied, Neutral, Neutral]
    );
    assert_eq!(c.region.sites[10].holder, Holder::Ally);
    assert!(!start(&mut s, &mut c, 10, Neutral, 0, false));
}

#[test]
fn a_branch_keeps_its_council_through_support_embargo_and_federation() {
    let (mut s, mut c) = camp();
    dissident(&s, &mut c, 2);
    assert!(start(&mut s, &mut c, 2, Scout, 0, false));
    region::tick(&mut s, &mut c, TURN, false);
    assert!(start(&mut s, &mut c, 2, Spy, 0, false));
    let trust = c.town.trust;
    region::tick(&mut s, &mut c, TURN, true);
    assert_eq!(c.town.trust, trust);
    assert_eq!(c.region.network.places[2].politics, 0);
    region::tick(&mut s, &mut c, TURN, false);
    assert_eq!(c.region.network.places[2].politics, 2);
    assert!(!start(&mut s, &mut c, 2, Spy, 0, false));
    assert!(start(&mut s, &mut c, 2, Support, 0, false));
    region::tick(&mut s, &mut c, TURN, false);
    assert_eq!(c.region.network.places[2].politics, 3);
    let supplies = c.town.supplies;
    assert!(start(&mut s, &mut c, 2, Treaty, 0, false));
    assert_eq!(c.town.supplies, supplies - 1);
    region::tick(&mut s, &mut c, TURN, false);
    assert!(region::apply(&mut s, &mut c, Regional::Envoy(2)));
    assert!(region::apply(&mut s, &mut c, Regional::Envoy(2)));
    assert!(start(&mut s, &mut c, 2, Sanction, 0, false));
    assert!(!region::apply(&mut s, &mut c, Regional::Exchange(2)));
    c = reload(&c);
    assert!(start(&mut s, &mut c, 2, Lift, 0, false));
    assert!(region::apply(&mut s, &mut c, Regional::Exchange(2)));
    assert!(start(&mut s, &mut c, 2, Federate, 0, false));
    region::tick(&mut s, &mut c, 10. * TURN, false);
    assert_eq!(c.region.sites[2].holder, Holder::Ally);
    assert_eq!(c.region.network.places[2].passage, u32::MAX);
    assert_eq!(c.region.dispatches[0].event, Event::Federation);
}

#[test]
fn loss_of_studio_command_cancels_the_reserved_escort_once() {
    use crate::simulation::campaign::engine::{Entity, Role};
    let (mut s, mut c) = camp();
    dissident(&s, &mut c, 2);
    let initial = c.town.supplies;
    assert!(start(&mut s, &mut c, 2, Scout, 0, false));
    region::assignments(&c.region, &mut c.world);
    assert_eq!(
        c.world.target(&Entity::Resident(0, 1), Role::AssignedTo),
        Some(&c.region.identity(2))
    );
    c.region.sites[0].authority = Some(Entity::Council);
    let mut c = reload(&c);
    region::tick(&mut s, &mut c, TURN, false);
    assert!(c.region.network.jobs.is_empty());
    assert_eq!(c.region.dispatches[0].event, Event::Withdraw);
    assert_eq!(c.town.supplies, initial);
    assert!(c.town.escort_available(0, 1));
    assert!(!start(&mut s, &mut c, 2, Scout, 0, false));
    assert_eq!(c.town.supplies, initial);
}
