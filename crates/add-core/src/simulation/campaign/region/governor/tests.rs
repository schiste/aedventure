use super::super::super::{Action::Stay, GameState, town};
use super::super::{
    self as region,
    Command::{self as Regional, Charter, Envoy, Settle, Survey},
    TURN,
};
use super::*;
use crate::state::HexVisualState::{Blocked, Inactive, Stabilized};
use Action::{Ballot, Empower, Hear, Limit, Recall};
use Command::{Appoint, Order};
use Holder::{Ally, Rebel, Relay};

fn relay() -> (GameState, Campaign) {
    let mut s = GameState::new();
    for h in &mut s.hexes {
        if h.state != Blocked {
            h.state = Stabilized
        }
    }
    s.resources.bassline = 90.;
    let mut c = Campaign {
        decision: Some(Stay),
        automation: true,
        memory: 1,
        cycle: 1,
        orders: Orders::Gather,
        ..Default::default()
    };
    town::tick(&mut s, &mut c, 0., false);
    c.town.trust = 45;
    for order in [Survey(2), Settle(2)] {
        assert!(region::apply(&mut s, &mut c, order))
    }
    c.town.supplies = 20;
    (s, c)
}
fn appoint(s: &mut GameState, c: &mut Campaign) -> bool {
    region::apply(
        s,
        c,
        Regional::Governor(Appoint {
            site: 2,
            household: 0,
            generation: 1,
        }),
    )
}
fn office(c: &Campaign) -> Office {
    c.region.governor.unwrap()
}
fn order(s: &mut GameState, c: &mut Campaign, action: Action) -> bool {
    let serial = office(c).serial;
    region::apply(
        s,
        c,
        Regional::Governor(Order {
            site: 2,
            serial,
            action,
        }),
    )
}
fn save(c: &Campaign) -> Campaign {
    serde_json::from_slice(&serde_json::to_vec(c).unwrap()).unwrap()
}
fn petition() -> (GameState, Campaign) {
    let (mut s, mut c) = relay();
    assert!(appoint(&mut s, &mut c));
    region::tick(&mut s, &mut c, 2. * TURN, false);
    assert!(order(&mut s, &mut c, Empower));
    region::tick(&mut s, &mut c, 2. * TURN, true);
    assert_eq!(office(&c).stage, Dance);
    assert_eq!(c.region.dispatches[0].event, Event::Dance);
    assert!(!order(&mut s, &mut c, Ballot { away: false }));
    region::tick(&mut s, &mut c, 24. * TURN, true);
    assert_eq!(office(&c).stage, Petition);
    assert_eq!(c.region.dispatches[0].event, Event::Petition);
    assert_eq!(c.region.sites[2].holder, Relay);
    assert_eq!(office(&c).loyalty, 39);
    // Two supervised turns, four free turns, then base yield only.
    assert_eq!(c.town.supplies, 20 + 2 * 2 + 4 * 3 + 22);
    (s, c)
}

#[test]
fn promotion_requires_service_authority_and_a_covered_route() {
    let (mut s, mut c) = relay();
    c.automation = false;
    assert!(!appoint(&mut s, &mut c));
    c.automation = true;
    assert!(!region::apply(
        &mut s,
        &mut c,
        Regional::Governor(Appoint {
            site: 2,
            household: 1,
            generation: 2
        })
    ));
    assert!(!region::apply(
        &mut s,
        &mut c,
        Regional::Governor(Appoint {
            site: 255,
            household: 0,
            generation: 1
        })
    ));
    assert!(appoint(&mut s, &mut c));
    assert!(!appoint(&mut s, &mut c));
    assert!(!order(&mut s, &mut c, Empower));
    assert!(!order(&mut s, &mut c, Ballot { away: false }));
    c.orders = Orders::Watch;
    region::tick(&mut s, &mut c, 2. * TURN, true);
    assert_eq!(office(&c).turns, 0);
    assert_eq!(c.town.supplies, 22);
    region::tick(&mut s, &mut c, 2. * TURN, false);
    assert_eq!(c.town.supplies, 26);
    let cell = c.region.sites[2].cell.unwrap();
    s.hexes[cell].state = Inactive;
    region::tick(&mut s, &mut c, 8. * TURN, false);
    assert!(!order(&mut s, &mut c, Empower));
    assert_eq!(c.town.supplies, 26);
    s.hexes[cell].state = Stabilized;
    assert!(order(&mut s, &mut c, Empower));
    assert_eq!(office(&c).bonus, 2);
    assert!(order(&mut s, &mut c, Recall));
    assert!(c.region.governor.is_none());
}

#[test]
fn every_binding_vote_requires_consent_and_can_be_recalled() {
    let (mut s, mut c) = petition();
    assert!(!order(&mut s, &mut c, Ballot { away: true }));
    let stale = Order {
        site: 2,
        serial: office(&c).serial,
        action: Ballot { away: true },
    };
    assert!(order(&mut s, &mut c, Ballot { away: false }));
    c.orders = Orders::Patrol;
    region::tick(&mut s, &mut c, 33. * TURN, true);
    assert_eq!(office(&c).turns, 0);
    assert!(!region::apply(&mut s, &mut c, Regional::Governor(stale)));
    region::tick(&mut s, &mut c, 2. * TURN, false);
    assert!(order(&mut s, &mut c, Limit));
    region::tick(&mut s, &mut c, 10. * TURN, true);
    assert_eq!(c.region.sites[2].holder, Relay);
    assert_eq!(office(&c).stage, Supervised);
}

#[test]
fn only_patrol_and_an_explicit_away_vote_can_secede_while_absent() {
    let (mut s, mut c) = petition();
    c.orders = Orders::Patrol;
    assert!(order(&mut s, &mut c, Ballot { away: true }));
    for orders in [Orders::Watch, Orders::Gather] {
        c.orders = orders;
        region::tick(&mut s, &mut c, 10. * TURN, true);
        assert_eq!(office(&c).turns, 0);
    }
    c.orders = Orders::Patrol;
    let mut split = save(&c);
    region::tick(&mut s, &mut c, 3. * TURN, true);
    region::tick(&mut s, &mut split, TURN, true);
    let mut split = save(&split);
    region::tick(&mut s, &mut split, 2. * TURN, true);
    assert_eq!(split.region, c.region);
    assert!(c.region.governor.is_none());
    assert_eq!(c.region.sites[2].holder, Rebel);
    assert_eq!(c.region.dispatches[0].event, Event::Secession);
    assert_eq!(c.rebellions, 1);
    for _ in 0..2 {
        assert!(region::apply(&mut s, &mut c, Envoy(2)));
    }
    assert_eq!(c.region.sites[2].holder, Ally);
}

#[test]
fn a_personal_hearing_can_keep_the_relay_and_tuning_revokes_its_vote() {
    let (mut s, mut c) = petition();
    let reserve = c.town.supplies;
    assert!(order(&mut s, &mut c, Hear));
    assert!(!order(&mut s, &mut c, Hear));
    assert_eq!(c.town.supplies, reserve - 1);
    assert!(order(&mut s, &mut c, Ballot { away: false }));
    let mut tuned = save(&c);
    region::stand_down(&mut tuned.region);
    tuned.cycle += 1;
    region::sync(&s, &mut tuned);
    assert_eq!(tuned.region.identity(2), c.region.identity(2));
    assert_eq!(office(&tuned).stage, Supervised);
    region::tick(&mut s, &mut c, 3. * TURN, false);
    assert_eq!(c.region.sites[2].holder, Relay);
    assert_eq!(c.region.dispatches[0].event, Event::Renewed);
    assert_eq!(c.town.trust, 48);
}

#[test]
fn supporting_independence_preserves_the_named_signer_and_teaches_a_different_person() {
    let (mut s, mut c) = petition();
    assert!(c.town.share_method(0, 1));
    assert!(region::apply(&mut s, &mut c, Charter(2)));
    assert!(c.region.governor.is_none());
    assert_eq!(c.region.sites[2].holder, Ally);
    assert_eq!(c.rebellions, 0);
    let snapshot = serde_json::to_value(&c.region).unwrap();
    let founder = &snapshot["sites"][2]["branch"]["origin"];
    assert_eq!(founder["cause"], "governor");
    assert_eq!(founder["signer"]["household"], 0);
    assert_eq!(founder["methods"], 1);
    assert_eq!(c.town.methods_at(1), 0);
    for _ in 0..2 {
        assert!(region::apply(&mut s, &mut c, Regional::Exchange(2)));
    }
    assert_eq!(c.town.methods_at(1), 1);
}

#[test]
fn a_new_generation_never_inherits_dangerous_powers() {
    let (mut s, mut c) = petition();
    c.orders = Orders::Patrol;
    assert!(order(&mut s, &mut c, Ballot { away: true }));
    let mut snapshot = serde_json::to_value(&c).unwrap();
    snapshot["town"]["residents"][0]["generation"] = 2.into();
    let mut changed: Campaign = serde_json::from_value(snapshot).unwrap();
    region::tick(&mut s, &mut changed, 8. * TURN, true);
    assert!(changed.region.governor.is_none());
    assert_eq!(changed.region.sites[2].holder, Relay);
    assert!(!appoint(&mut s, &mut changed));
    assert!(region::apply(
        &mut s,
        &mut changed,
        Regional::Governor(Appoint {
            site: 2,
            household: 0,
            generation: 2
        })
    ));
    assert_eq!(office(&changed).stage, Supervised);
}

#[test]
fn authored_governor_balance_changes_terms_and_keeps_ballot_consent() {
    let (mut s, mut c) = relay();
    assert!(appoint(&mut s, &mut c));
    let rules = GovernorRules {
        supervised_turns: 1,
        independent_yield: 4,
        free_turns: 1,
        dance_turns: 1,
        vote_turns: 1,
        loyalty_loss: 5,
        hearing_cost: 3,
        hearing_gain: 9,
        ..RULES
    };
    let order = |c: &mut Campaign, action| {
        let serial = office(c).serial;
        issue_with(
            c,
            Order {
                site: 2,
                serial,
                action,
            },
            &rules,
        )
    };
    assert!(!order(&mut c, Empower));
    advance_with(&mut c, false, &rules);
    assert!(order(&mut c, Empower));
    assert_eq!(office(&c).bonus, 4);
    let starting_loyalty = office(&c).loyalty;
    advance_with(&mut c, false, &rules);
    assert_eq!(office(&c).stage, Dance);
    advance_with(&mut c, false, &rules);
    assert_eq!(office(&c).stage, Petition);
    assert_eq!(office(&c).loyalty, starting_loyalty - 10);
    let supplies = c.town.supplies;
    assert!(order(&mut c, Hear));
    assert!(!order(&mut c, Hear));
    assert_eq!(c.town.supplies, supplies - 3);
    assert_eq!(office(&c).loyalty, starting_loyalty - 1);
    assert!(!order(&mut c, Ballot { away: true }));
    assert!(order(&mut c, Ballot { away: false }));
    advance_with(&mut c, true, &rules);
    assert_eq!(office(&c).turns, 0);
    advance_with(&mut c, false, &rules);
    assert_ne!(c.region.governor.map(|g| g.stage), Some(Vote));
}

#[test]
fn local_office_is_required_even_while_the_relay_stays_friendly() {
    use crate::simulation::campaign::engine::{Entity, Role};
    let (mut s, mut c) = relay();
    c.region.sites[2].authority = Some(Entity::Council);
    assert!(!appoint(&mut s, &mut c));
    c.region.sites[2].authority = Some(Entity::Hero);
    assert!(appoint(&mut s, &mut c));
    region::assignments(&c.region, &mut c.world);
    assert_eq!(
        c.world.target(&Entity::Resident(0, 1), Role::Governs),
        Some(&c.region.identity(2))
    );
    c.region.sites[2].authority = None;
    region::sync(&s, &mut c);
    assert!(c.region.governor.is_none());
    assert_eq!(c.region.sites[2].holder, Relay);
}

#[test]
fn the_authority_chain_survives_rotation_and_rejected_votes() {
    let (mut s, mut c) = petition();
    let petition = c.world.events.last().unwrap().clone();
    assert!(!order(&mut s, &mut c, Ballot { away: true }));
    assert_eq!(c.world.events.last(), Some(&petition));
    for _ in 0..100 {
        c.world
            .record(Outcome::Patrol, vec![Entity::Studio], vec![], None);
    }
    let mut c = save(&c);
    c.orders = Orders::Patrol;
    assert!(order(&mut s, &mut c, Ballot { away: true }));
    region::tick(&mut s, &mut c, 3. * TURN, true);
    let mut chain = c.world.events.last().unwrap();
    for action in [
        Event::Secession,
        Event::AwayBallot,
        Event::Petition,
        Event::Dance,
        Event::Empowered,
        Event::Appointed,
    ] {
        assert_eq!(chain.outcome, Outcome::Region(action, 0));
        assert_eq!(chain.participants, petition.participants);
        if action == Event::Appointed {
            assert_eq!(chain.cause, None);
            break;
        }
        chain = c
            .world
            .events
            .iter()
            .chain(&c.world.archive)
            .find(|e| Some(e.id) == chain.cause)
            .unwrap();
    }
}
