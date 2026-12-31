use super::super::{self as region, Action, Command as Regional};
use super::*;
use crate::{
    simulation::campaign::town,
    state::{GameState, HexVisualState},
};
use Action::{Charter, Seize, Stay};
use Command::*;

fn cover(s: &mut GameState, r: u8) {
    use HexVisualState::*;
    for h in &mut s.hexes {
        if h.state != Blocked {
            h.state = if h.distance <= r {
                Stabilized
            } else {
                Inactive
            }
        }
    }
}
fn world(vote: Action) -> (GameState, Campaign) {
    let mut s = GameState::new();
    s.resources.bassline = 90.;
    cover(&mut s, 6);
    let mut c = Campaign {
        decision: Some(vote),
        automation: true,
        memory: 1,
        orders: Orders::Gather,
        ..Default::default()
    };
    town::tick(&mut s, &mut c, 0., false);
    c.town.notes = 20;
    c.town.supplies = 20;
    region::sync(&s, &mut c);
    (s, c)
}
fn branch(c: &Campaign, i: usize) -> &Branch {
    c.region.sites[i].branch.as_ref().unwrap()
}
fn job(c: &Campaign) -> &Delegation {
    c.region.delegation.as_ref().unwrap()
}
fn fresh(c: &Campaign, i: usize) -> Seal {
    seal(&c.region, i).unwrap()
}
fn save(c: &Campaign) -> Campaign {
    serde_json::from_slice(&serde_json::to_vec(c).unwrap()).unwrap()
}
fn place_relay(s: &mut GameState, c: &mut Campaign, i: u8) {
    use Regional::{Fortify, Settle, Survey};
    for cmd in [Survey(i), Settle(i), Fortify(i)] {
        assert!(region::apply(s, c, cmd), "{cmd:?}")
    }
}
fn donate(s: &mut GameState, c: &mut Campaign, i: usize) {
    let mark = fresh(c, i);
    assert!(
        region::apply(s, c, Regional::Branch(Help(mark))),
        "{:?}",
        letter(c, i)
    )
}
fn plan(s: &mut GameState, c: &mut Campaign, i: usize, away: bool) {
    let proposal = Delegate {
        seal: fresh(c, i),
        away,
    };
    assert!(
        region::apply(s, c, Regional::Branch(proposal)),
        "{:?}",
        letter(c, i)
    )
}
fn reject(s: &mut GameState, c: &mut Campaign, order: Command) {
    region::sync(s, c);
    let before = (&c.region.clone(), &c.town.clone(), c.memory, c.allies);
    assert!(!region::apply(s, c, Regional::Branch(order)), "{order:?}");
    assert_eq!((&c.region, &c.town, c.memory, c.allies), before)
}

#[test]
fn signer_and_cause_travel_with_a_pending_petition_across_saves() {
    let (mut s, mut c) = world(Stay);
    cover(&mut s, 0);
    let first = c.town.witness(1);
    let second = c.town.witness(0);
    region::bell(&mut c, true, first);
    region::ballot(&mut c, false, second);
    region::sync(&s, &mut c);
    assert_eq!(c.region.pending.len(), 2);
    assert!(c.region.sites.iter().all(|s| s.branch.is_none()));
    let mut c = save(&c);
    cover(&mut s, 6);
    region::sync(&s, &mut c);
    assert!(c.region.pending.is_empty());
    assert_eq!(branch(&c, 1).origin, Founding::bell(true, first));
    assert_eq!(branch(&c, 2).origin, Founding::ballot(false, second));
    assert_eq!(branch(&c, 1).lineage, vec![0]);
    assert_eq!(branch(&c, 2).rebellions, 1);
    region::stand_down(&mut c.region);
    let next = save(&c);
    assert!(next.region.sites[1].charted);
    assert_eq!(branch(&next, 1), branch(&c, 1));
    assert_eq!(branch(&next, 2).origin, Founding::ballot(false, second));
    assert_eq!(branch(&next, 2).rebellions, 1);
    assert!(next.region.delegation.is_none())
}

#[test]
fn the_same_family_can_sign_a_peace_without_war_and_keep_its_first_story() {
    let (mut s, mut c) = world(Seize);
    assert_eq!(branch(&c, 1).origin, Founding::loft(false, &c.town));
    let before = c.town.clone();
    let mark = fresh(&c, 1);
    donate(&mut s, &mut c, 1);
    reject(&mut s, &mut c, Help(mark));
    assert_eq!(c.region.sites[1].rank, 1);
    donate(&mut s, &mut c, 1);
    assert_eq!(c.region.sites[1].holder, Ally);
    assert_eq!(branch(&c, 1).talks, 2);
    assert_eq!(c.allies, 1);
    donate(&mut s, &mut c, 1);
    let paid = fresh(&c, 1);
    assert_eq!(branch(&c, 1).credit, 3);
    assert_eq!(c.town.supplies, before.supplies - 3);
    assert_eq!(c.town.food, before.food - 3);
    assert_eq!(c.town.scrap, before.scrap - 2);
    assert_eq!(c.town.notes, before.notes - 1);
    reject(&mut s, &mut c, Help(paid));
    let memory = c.memory;
    let trust = c.town.trust;
    assert!(issue(&mut c, Archive(paid)));
    reject(&mut s, &mut c, Archive(paid));
    assert_eq!(c.memory, memory + 2);
    assert_eq!(c.town.trust, trust + 3);
    let record = save(&c);
    assert_eq!(branch(&record, 1).records, 1);
    assert_eq!(branch(&record, 1).origin, Founding::loft(false, &c.town));
    assert_eq!(branch(&record, 1).credit, 0);
}

#[test]
fn delegation_replaces_trade_obeys_away_permission_and_holds_after_a_finite_return() {
    let (mut s, mut c) = world(Seize);
    let start = c.town.supplies;
    plan(&mut s, &mut c, 1, false);
    assert_eq!(job(&c).total, 3);
    assert_eq!(c.region.policy, Policy::Trade);
    region::tick(&mut s, &mut c, 1200., true);
    assert_eq!(job(&c).sent, 0);
    assert_eq!(start, c.town.supplies);
    region::tick(&mut s, &mut c, 60., false);
    assert_eq!(job(&c).sent, 1);
    assert!(region::apply(
        &mut s,
        &mut c,
        Regional::Policy(Policy::Hold)
    ));
    assert_eq!(job(&c).stop, Some(End::Cancel));
    plan(&mut s, &mut c, 1, true);
    c.orders = Orders::Watch;
    region::tick(&mut s, &mut c, 180., true);
    assert_eq!(job(&c).sent, 0);
    assert_eq!(job(&c).total, 2);
    let mut c = save(&c);
    c.orders = Orders::Gather;
    region::tick(&mut s, &mut c, 60., true);
    assert_eq!(c.region.sites[1].holder, Ally);
    assert!(job(&c).truce);
    region::tick(&mut s, &mut c, 7200., true);
    assert_eq!(job(&c).stop, Some(End::Done));
    assert_eq!(job(&c).sent, 2);
    assert_eq!(job(&c).offline, 2);
    assert_eq!(job(&c).paid, job(&c).limit);
    assert_eq!(c.region.policy, Policy::Hold);
    assert_eq!(c.town.supplies, start - 3);
    assert_eq!(branch(&c, 1).deals, 0);
    assert_eq!(
        c.memory, 1,
        "ordinary Trade never ran after the final order"
    );
}

#[test]
fn route_break_target_mismatch_shortages_and_forged_ids_never_redirect_the_budget() {
    let (mut s, mut c) = world(Charter);
    let seal = fresh(&c, 1);
    reject(&mut s, &mut c, Help(Seal { site: 255, ..seal }));
    reject(
        &mut s,
        &mut c,
        Help(Seal {
            serial: 999,
            ..seal
        }),
    );
    reject(&mut s, &mut c, Help(Seal { rank: 2, ..seal }));
    c.orders = Orders::Watch;
    reject(&mut s, &mut c, Delegate { seal, away: true });
    c.orders = Orders::Patrol;
    c.region.target = Some(2);
    reject(&mut s, &mut c, Delegate { seal, away: true });
    c.region.target = None;
    c.town.supplies = u32::from(c.region.reserve) + 2;
    reject(&mut s, &mut c, Delegate { seal, away: true });
    c.town.supplies += 1;
    plan(&mut s, &mut c, 1, true);
    assert!(!region::apply(&mut s, &mut c, Regional::Target(Some(2))));
    c.town.supplies = u32::from(c.region.reserve);
    region::tick(&mut s, &mut c, 240., true);
    assert_eq!(job(&c).stop, Some(End::Reserves));
    assert_eq!(c.region.policy, Policy::Hold);
    c.town.supplies = 30;
    plan(&mut s, &mut c, 1, true);
    c.town.scrap = 0;
    region::tick(&mut s, &mut c, 60., true);
    assert_eq!(job(&c).stop, Some(End::Stores));
    c.town.scrap = 20;
    plan(&mut s, &mut c, 1, true);
    cover(&mut s, 2);
    region::sync(&s, &mut c);
    assert_eq!(job(&c).stop, Some(End::Road));
    assert_eq!(c.region.policy, Policy::Hold);
    reject(&mut s, &mut c, Help(seal));
    cover(&mut s, 6);
    region::tick(&mut s, &mut c, 240., true);
    assert_eq!(c.town.supplies, 30);
    assert_eq!(branch(&c, 1).delivered, 0);
}

#[test]
fn a_daughter_inherits_the_studio_line_and_a_wall_needs_real_neighbours() {
    let (mut s, mut c) = world(Charter);
    c.town.supplies = 70;
    place_relay(&mut s, &mut c, 2);
    for _ in 0..3 {
        donate(&mut s, &mut c, 1)
    }
    let seal = fresh(&c, 1);
    let neighbour = Neighbour { site: 2, rank: 2 };
    reject(
        &mut s,
        &mut c,
        Sponsor {
            seal,
            neighbour: Neighbour { site: 2, rank: 1 },
        },
    );
    reject(
        &mut s,
        &mut c,
        Reinforce {
            seal,
            neighbour: Neighbour { site: 0, rank: 1 },
        },
    );
    assert!(issue(&mut c, Sponsor { seal, neighbour }));
    reject(&mut s, &mut c, Sponsor { seal, neighbour });
    assert_eq!(branch(&c, 1).credit, 0);
    assert_eq!(branch(&c, 2).credit, 1);
    assert_eq!(branch(&c, 2).origin.cause, Cause::Daughter);
    assert_eq!(branch(&c, 2).lineage, vec![0, 1]);
    assert_eq!(c.region.sites[2].holder, Ally);
    assert_eq!(c.region.sites[2].rank, 2);
    place_relay(&mut s, &mut c, 3);
    for _ in 0..2 {
        donate(&mut s, &mut c, 2)
    }
    let seal = fresh(&c, 2);
    let next = Neighbour { site: 3, rank: 2 };
    assert!(issue(
        &mut c,
        Reinforce {
            seal,
            neighbour: next
        }
    ));
    assert_eq!(c.region.sites[3].rank, 3);
    assert_eq!(branch(&c, 2).labour, 1);
    for _ in 0..3 {
        donate(&mut s, &mut c, 2)
    }
    let seal = fresh(&c, 2);
    assert!(issue(
        &mut c,
        Sponsor {
            seal,
            neighbour: Neighbour { site: 3, rank: 3 }
        }
    ));
    assert_eq!(branch(&c, 3).lineage, vec![0, 1, 2]);
}

#[test]
fn defection_carries_the_studio_record_through_peace_capture_and_a_second_rebellion() {
    let (mut s, mut c) = world(Stay);
    c.town.supplies = 99;
    place_relay(&mut s, &mut c, 2);
    assert_eq!(c.region.sites[2].holder, Relay);
    for _ in 0..6 {
        region::campaign(&mut c)
    }
    assert_eq!(branch(&c, 2).origin.cause, Cause::Mutiny);
    let id = branch(&c, 2).serial;
    assert!(region::apply(
        &mut s,
        &mut c,
        Regional::Policy(Policy::March)
    ));
    for _ in 0..2 {
        assert!(region::apply(&mut s, &mut c, Regional::Strike(2)))
    }
    assert_eq!(c.region.sites[2].holder, Relay);
    assert_eq!(branch(&c, 2).raids, 2);
    for _ in 0..3 {
        region::campaign(&mut c)
    }
    assert_eq!(branch(&c, 2).rebellions, 2);
    assert!(region::apply(
        &mut s,
        &mut c,
        Regional::Policy(Policy::Hold)
    ));
    for _ in 0..2 {
        assert!(region::apply(&mut s, &mut c, Regional::Envoy(2)))
    }
    assert!(region::apply(&mut s, &mut c, Regional::Exchange(2)));
    assert_eq!(branch(&c, 2).deals, 1);
    assert_eq!(branch(&c, 2).serial, id);
    assert_eq!(branch(&c, 2).talks, 2);
}

#[test]
fn the_only_frontier_relay_keeps_prior_signatures_when_a_second_family_arrives() {
    let (mut s, mut c) = world(Seize);
    // Take the loft doors with a siege, then fill every other frontier.
    donate(&mut s, &mut c, 1);
    let original = fresh(&c, 1);
    assert!(region::apply(
        &mut s,
        &mut c,
        Regional::Policy(Policy::March)
    ));
    assert!(region::apply(&mut s, &mut c, Regional::Strike(1)));
    assert!(region::apply(
        &mut s,
        &mut c,
        Regional::Policy(Policy::Hold)
    ));
    c.region.sites[1].branch.as_mut().unwrap().records = 2;
    for site in &mut c.region.sites[2..] {
        site.holder = Ally;
    }
    let second = c.town.witness(2);
    region::ballot(&mut c, false, second);
    region::sync(&s, &mut c);
    let b = branch(&c, 1);
    assert_ne!(b.serial, original.serial);
    assert_eq!(b.origin, Founding::loft(false, &c.town));
    assert_eq!(b.arrivals, vec![(0, Founding::ballot(false, second))]);
    assert_eq!(b.rebellions, 2);
    assert_eq!(b.records, 2);
    assert_eq!(b.delivered, 1);
    assert_eq!(b.raids, 1);
    assert_eq!(branch(&save(&c), 1), b);
    reject(&mut s, &mut c, Help(original));
}

#[test]
fn a_rebellious_branch_with_unspent_favours_needs_an_envoy_before_claiming() {
    let (mut s, mut c) = world(Seize);
    c.town.supplies = 999;
    // Twice bring the rebels within reach of peace, take the branch by
    // force and let it revolt again. It still owes both paid favours.
    for _ in 0..2 {
        donate(&mut s, &mut c, 1);
        assert!(region::apply(
            &mut s,
            &mut c,
            Regional::Policy(Policy::March)
        ));
        assert!(region::apply(&mut s, &mut c, Regional::Strike(1)));
        for _ in 0..3 {
            region::campaign(&mut c)
        }
        assert!(region::apply(
            &mut s,
            &mut c,
            Regional::Policy(Policy::Hold)
        ));
    }
    donate(&mut s, &mut c, 1);
    let id = fresh(&c, 1);
    assert_eq!(id.credit, 3);
    assert_eq!(letter(&c, 1).unwrap().hold, Some(Hold::Envoy));
    reject(&mut s, &mut c, Archive(id));
    reject(&mut s, &mut c, Help(id));
    assert!(region::apply(&mut s, &mut c, Regional::Envoy(1)));
    let mark = fresh(&c, 1);
    assert_eq!(letter(&c, 1).unwrap().hold, Some(Hold::Full));
    assert!(issue(&mut c, Archive(mark)));
    assert_eq!(branch(&c, 1).records, 1);
}

#[test]
fn founding_household_affinity_is_derived_from_existing_creed_and_politics() {
    let (_s, mut c) = world(Charter);
    let signer = c.town.witness(2);
    place(&mut c.region, 2, Founding::ballot(true, signer));
    assert!(diplomatic_affinity(&c.region, &c.town, 2));
}

#[test]
fn a_reading_room_needs_both_local_work_and_trade() {
    let (mut s, mut c) = world(Charter);
    let site = &mut c.region.sites[1];
    let b = site.branch.as_mut().unwrap();
    b.records = 1;
    b.deals = 1;
    assert!(!b.reading_room());
    dealt(&mut c.region, 1);
    region::sync(&s, &mut c);
    assert!(branch(&c, 1).reading_room());
    let quote = c.region.sites[1]
        .offers
        .iter()
        .find(|q| q.command == Regional::Exchange(1))
        .unwrap();
    assert_eq!(quote.memory, 3);
    cover(&mut s, 0);
    region::sync(&s, &mut c);
    assert!(!region::apply(&mut s, &mut c, Regional::Exchange(1)));
}

#[test]
fn a_reading_room_can_send_back_an_invention_composed_from_two_visits() {
    let (mut s, mut c) = world(Charter);
    c.region.sites[1].branch.as_mut().unwrap().records = 1;
    assert!(c.town.share_method(0, 1));
    assert!(c.town.share_method(1, 2));
    assert!(region::apply(&mut s, &mut c, Regional::Exchange(1)));
    assert_eq!(branch(&c, 1).methods, 1);
    assert!(region::apply(&mut s, &mut c, Regional::Exchange(1)));
    assert_eq!(branch(&c, 1).methods, 1 | 2 | 4);
    let mut c = save(&c);
    assert!((0..c.town.population()).all(|i| c.town.methods_at(i) & 4 == 0));
    for _ in 0..2 {
        assert!(region::apply(&mut s, &mut c, Regional::Exchange(1)));
    }
    assert_eq!(c.town.methods_at(1), 1 | 2 | 4);
}

#[test]
fn the_reading_room_keeps_a_river_lesson_and_sends_its_invention_home() {
    let (mut s, mut c) = world(Charter);
    c.region.sites[1].branch.as_mut().unwrap().records = 1;
    assert!(c.town.story_lesson(0, 256, 42));
    assert!(c.town.share_method(1, 16));
    assert!(region::apply(&mut s, &mut c, Regional::Exchange(1)));
    assert_eq!(branch(&c, 1).methods, 256);
    let mut c = save(&c);
    assert!(region::apply(&mut s, &mut c, Regional::Exchange(1)));
    assert_eq!(branch(&c, 1).methods, 16 | 256 | 512);
    assert_eq!(c.town.methods_at(1), 16 | 256);
    for _ in 0..2 {
        assert!(region::apply(&mut s, &mut c, Regional::Exchange(1)));
    }
    assert_eq!(c.town.methods_at(1), 16 | 256 | 512);
}

#[test]
fn offline_permission_stays_with_the_delegation_that_received_it() {
    let (mut s, mut c) = world(Stay);
    let first = c.town.witness(1);
    let second = c.town.witness(0);
    region::bell(&mut c, true, first);
    region::ballot(&mut c, false, second);
    region::sync(&s, &mut c);
    c.orders = Orders::Patrol;
    plan(&mut s, &mut c, 1, true);
    region::tick(&mut s, &mut c, 60., true);
    assert_eq!(job(&c).offline, 1);
    assert!(region::apply(
        &mut s,
        &mut c,
        Regional::Policy(Policy::Hold)
    ));

    // Keep Patrol, but authorize the second branch for attended deliveries only.
    plan(&mut s, &mut c, 2, false);
    let mut c = save(&c);
    let supplies = c.town.supplies;
    region::tick(&mut s, &mut c, 3600., true);
    assert_eq!(branch(&c, 1).delivered, 1);
    assert_eq!(branch(&c, 2).delivered, 0);
    assert_eq!(c.town.supplies, supplies);
    assert!(job(&c).active());

    region::tick(&mut s, &mut c, 60., false);
    assert_eq!(branch(&c, 2).delivered, 1);
    assert_eq!(job(&c).offline, 0);
    assert_eq!(c.town.supplies, supplies - 1);
}

#[test]
fn independence_ends_command_but_preserves_the_hero_and_trade() {
    use region::{Entity, Policy};
    let (mut s, mut c) = world(Stay);
    let hero = s.hero_map;
    place_relay(&mut s, &mut c, 2);
    assert!(region::apply(&mut s, &mut c, Regional::Target(Some(2))));
    assert!(region::apply(
        &mut s,
        &mut c,
        Regional::Policy(Policy::Expand)
    ));
    let stale = *c.region.sites[2]
        .offers
        .iter()
        .find(|o| o.command == Regional::Fortify(2))
        .unwrap();
    assert!(region::apply(&mut s, &mut c, Regional::Charter(2)));
    let mut c = save(&c);
    assert_eq!(c.region.holdings(), 0);
    assert!(c.region.sites[2].obeys(&Entity::Council));
    assert_eq!(c.region.policy, Policy::Hold);
    assert_eq!(c.region.target, Some(2));
    let supplies = c.town.supplies;
    assert!(!region::transact(&mut s, &mut c, stale, 0));
    assert!(!region::apply(&mut s, &mut c, stale.command));
    region::tick(&mut s, &mut c, 60., true);
    assert_eq!(c.town.supplies, supplies);
    assert!(region::apply(&mut s, &mut c, Regional::Exchange(2)));
    assert_eq!(s.hero_map, hero);
}

#[test]
fn losing_the_studio_office_does_not_change_founding_history_or_end_exploration() {
    use region::{Entity, Policy};
    let (mut s, mut c) = world(Stay);
    place_relay(&mut s, &mut c, 2);
    assert!(region::apply(
        &mut s,
        &mut c,
        Regional::Policy(Policy::Expand)
    ));
    // Simulate removal by a local decision. No new risk is enabled by default.
    c.region.sites[0].authority = Some(Entity::Council);
    let mut c = save(&c);
    let supplies = c.town.supplies;
    assert!(!region::apply(&mut s, &mut c, Regional::Fortify(2)));
    assert_eq!(c.region.policy, Policy::Hold);
    assert!(c.region.founded);
    region::tick(&mut s, &mut c, 60., true);
    assert_eq!(c.region.sites[2].rank, 2);
    assert!(c.town.supplies >= supplies);
    assert!(region::apply(&mut s, &mut c, Regional::Survey(1)));
}

#[test]
fn replacing_a_relay_officer_keeps_the_alliance_but_withdraws_orders() {
    use region::{Entity, Policy};
    let (mut s, mut c) = world(Stay);
    place_relay(&mut s, &mut c, 2);
    place_relay(&mut s, &mut c, 9);
    assert!(region::apply(&mut s, &mut c, Regional::Target(Some(2))));
    assert!(region::apply(
        &mut s,
        &mut c,
        Regional::Policy(Policy::Expand)
    ));
    let officer = Entity::Resident(1, 2);
    c.region.sites[2].authority = Some(officer.clone());
    let mut c = save(&c);
    region::sync(&s, &mut c);
    assert!(c.region.sites[2].obeys(&officer));
    assert!(c.region.sites[2].connected);
    assert!(!region::apply(&mut s, &mut c, Regional::Charter(2)));
    region::tick(&mut s, &mut c, 60., true);
    assert_eq!(c.region.policy, Policy::Hold);
    assert_eq!(c.region.sites[2].rank, 2);
    assert_eq!(c.region.sites[9].rank, 2);
    assert!(region::apply(&mut s, &mut c, Regional::Fortify(9)));
}

fn retire_teacher(s: &mut GameState, c: &mut Campaign) {
    use town::Command::{Study, Succeed, Train};
    c.town.notes = 60;
    assert!(town::apply(s, c, Study(town::Tech::Apprenticeship)));
    for _ in 0..5 {
        assert!(town::apply(s, c, Train(0)));
    }
    assert!(town::apply(s, c, Succeed(0)));
    region::sync(s, c);
    assert_eq!(c.town.applicant(), Some((0, 1)));
}

#[test]
fn an_elder_joins_dissidents_and_only_the_revised_lesson_comes_home() {
    let (mut s, mut c) = world(Seize);
    retire_teacher(&mut s, &mut c);
    let stamp = fresh(&c, 1);
    let move_home = Resettle(stamp, (0, 1));
    let before = c.town.supplies;
    assert!(region::apply(&mut s, &mut c, Regional::Branch(move_home)));
    assert_eq!(c.town.supplies, before - 1);
    assert_eq!(c.region.sites[1].holder, Rebel);
    assert_eq!(c.town.applicant(), None);
    assert_eq!(c.town.methods_at(0), 0);
    assert_eq!(branch(&c, 1).methods, 1);
    let mut c = save(&c);
    reject(&mut s, &mut c, move_home);
    let lesson = town::Command::Rehearse(town::learning::Order::Teach {
        teacher: 0,
        year: 1,
        pupil: 0,
        generation: 2,
        method: 1,
    });
    assert!(!town::apply(&mut s, &mut c, lesson));
    let record = serde_json::to_value(&c.town).unwrap();
    assert_eq!(record["notebook"]["elders"][0], 0);
    assert!(record["retired"].as_array().is_none_or(Vec::is_empty));
    assert!(!region::apply(&mut s, &mut c, Regional::Exchange(1)));
    // Pay three real requests to earn peace, then open the reading room.
    c.town.food = 20;
    for _ in 0..3 {
        donate(&mut s, &mut c, 1);
    }
    let archive = Archive(fresh(&c, 1));
    assert!(region::apply(&mut s, &mut c, Regional::Branch(archive)));
    region::tick(&mut s, &mut c, 60., false);
    assert!(region::apply(&mut s, &mut c, Regional::Exchange(1)));
    assert!(serde_json::to_value(branch(&c, 1)).unwrap()["teacher"]["pupil"].is_null());
    let mut c = save(&c);
    assert!(region::apply(&mut s, &mut c, Regional::Exchange(1)));
    let book = serde_json::to_value(&c.town).unwrap();
    assert_eq!(
        book["editions"][0],
        serde_json::json!([1, 1, 0, 1, 1, 1, 3, 1, 0])
    );
    let home = serde_json::to_value(branch(&c, 1)).unwrap();
    assert_eq!(home["teacher"]["dissident"], true);
    assert_eq!(home["teacher"]["pupil"], serde_json::json!([1, 1]));
    assert_eq!(home["teacher"]["key"], serde_json::json!([0, 1]));
    assert_eq!(home["teacher"]["practice"]["methods"], 1);
    assert!(region::apply(&mut s, &mut c, Regional::Exchange(1)));
    assert_eq!(
        serde_json::to_value(&c.town).unwrap()["editions"],
        book["editions"]
    );
    assert_eq!(c.town.applicant(), None);
}

#[test]
fn changing_the_request_or_losing_the_road_cannot_move_a_teacher() {
    let (mut s, mut c) = world(Charter);
    retire_teacher(&mut s, &mut c);
    let stamp = fresh(&c, 1);
    let order = Resettle(stamp, (0, 1));
    reject(&mut s, &mut c, Resettle(stamp, (0, 2)));
    reject(&mut s, &mut c, Resettle(stamp, (u8::MAX, 1)));
    c.town.supplies = u32::from(c.region.reserve);
    reject(&mut s, &mut c, order);
    c.town.supplies += 5;
    cover(&mut s, 0);
    reject(&mut s, &mut c, order);
    cover(&mut s, 6);
    assert!(region::apply(
        &mut s,
        &mut c,
        Regional::Policy(Policy::Trade)
    ));
    reject(&mut s, &mut c, order);
    assert_eq!(c.town.applicant(), Some((0, 1)));
    assert!(branch(&c, 1).teacher.is_none());
}

#[test]
fn an_unprintable_edition_cannot_grant_a_lesson_or_change_the_visitor() {
    let (mut s, mut c) = world(Charter);
    retire_teacher(&mut s, &mut c);
    let order = Resettle(fresh(&c, 1), (0, 1));
    assert!(region::apply(&mut s, &mut c, Regional::Branch(order)));
    assert!(c.town.share_method(1, 1));
    // Fill the catalogue using a separate visitor. The zero-method
    // successor must not gain anything from an unsuccessful proposal.
    for site in [2, 3, 4] {
        assert!(c.town.receive_edition(1, 1, (1, 1), site));
    }
    let before = c.town.clone();
    let mut teacher = branch(&c, 1).teacher.clone().unwrap();
    let original = teacher.clone();
    assert!(!teacher.send_edition(&mut c.town, 0, c.region.turn + 1, 1));
    assert_eq!(teacher, original);
    assert_eq!(c.town, before);
}

#[test]
fn an_escort_cannot_export_a_method_until_they_return() {
    let (mut s, mut c) = world(Seize);
    assert!(town::apply(
        &mut s,
        &mut c,
        town::Command::Assign {
            person: 0,
            generation: 1,
            lot: None
        }
    ));
    assert!(c.town.share_method(0, 256));
    assert!(c.town.reserve_escort(0, 1));
    let before = branch(&c, 1).methods;
    teach(&mut c.region, &mut c.town, 1);
    assert_eq!(branch(&c, 1).methods, before);
    assert!(c.town.release_escort(0, 1));
    teach(&mut c.region, &mut c.town, 1);
    assert_eq!(branch(&c, 1).methods, before | 256);
}
