use super::*;
use town::crew::{
    Command::{Floor, Invite, Learn, Light, Pair, Seat},
    Post,
};

fn expanded(n: u8) -> Simulation {
    let mut s = stocked();
    if !s.state.base.fire_pit_built {
        crew(&mut s, Light);
    }
    for _ in 0..2 {
        s.state.resources.stone = 990.;
        crew(&mut s, Floor);
    }
    for id in 4..n {
        s.state.resources.vibes = s.state.resources.vibes_cap;
        crew(&mut s, Invite { over: false });
        tick(&mut s, 7.);
        assert_eq!(s.state.roster.total_crew, id + 1, "arrival {id}");
    }
    s.state.resources.stone = 990.;
    s.state.resources.chorus = 45.;
    let c = &mut s.state.campaign.as_mut().unwrap().town;
    c.supplies = 20;
    c.gears = 20;
    c.notes = 20;
    s.campaign_sync();
    s
}
fn add(target: Target, people: &[u8], porters: &[u8]) -> Command {
    let carriers = porters.iter().fold(0u32, |mask, id| mask | (1u32 << id));
    Command::Assemble {
        target,
        members: std::array::from_fn(|i| people.get(i).copied()),
        carriers,
    }
}
fn pledged(s: &Simulation) -> Vec<u8> {
    let people = serde_json::to_value(&state(s).town.band).unwrap();
    people["members"]
        .as_array()
        .unwrap()
        .iter()
        .filter(|p| p["trip"].as_u64().is_some())
        .map(|p| p["id"].as_u64().unwrap() as u8)
        .collect()
}

#[test]
fn the_second_floor_opens_one_signed_manifest_for_up_to_sixteen_people() {
    let mut initial = stocked();
    let small = add(Local, &[0, 1], &[2]);
    assert_eq!(state(&initial).town.dispatch.company_seats, 0);
    reject(&mut initial, small);
    crew(&mut initial, Floor);
    reject(&mut initial, small);
    let mut s = expanded(18);
    assert_eq!(state(&s).town.dispatch.company_seats, 16);
    let people = [0, 1];
    let full = (2..16).collect::<Vec<_>>();
    reject(&mut s, add(Local, &people, &[]));
    reject(&mut s, add(Local, &people, &[1]));
    reject(&mut s, add(Local, &people, &[31]));
    reject(&mut s, add(Local, &[0], &[2]));
    reject(&mut s, add(Local, &people, &(2..17).collect::<Vec<_>>()));
    let before = s.state.roster.clone();
    run(&mut s, add(Local, &people, &full));
    let untrained = quote(&s, Local);
    assert_eq!(untrained.team.size(), 16);
    assert_eq!(untrained.carriers.unwrap().packs, 8);
    assert_eq!(untrained.millis, 77400);
    assert_eq!(state(&s).town.supplies, 20);
    assert_eq!(s.state.roster, before);
    assert!(pledged(&s).is_empty());
    crew(&mut s, Learn(2));
    crew(&mut s, Learn(3));
    reject(&mut s, Command::Lead(untrained));
    let trained = quote(&s, Local);
    let mut bad = trained;
    bad.carriers.as_mut().unwrap().packs = 1;
    reject(&mut s, Command::Lead(bad));
    bad = trained;
    bad.carriers.as_mut().unwrap().roster ^= 0b1100;
    reject(&mut s, Command::Lead(bad));
    s.state.campaign.as_mut().unwrap().town.supplies = 7;
    s.campaign_sync();
    assert_eq!(route(&s, Local).draft.unwrap().hold, Some(Lock::Packs));
    reject(&mut s, Command::Lead(trained));
    s.state.campaign.as_mut().unwrap().town.supplies = 20;
    s.state.resources.stone = 0.;
    s.campaign_sync();
    let mut s = reload(&s);
    assert_eq!(quote(&s, Local), trained);
    let mut report = *Local.def();
    trained.reward(&mut report);
    assert_eq!(
        report.expected_loot.signal_scrap,
        Local.def().expected_loot.signal_scrap + 1
    );
    assert!(report.expected_loot.harmonic_residue > Local.def().expected_loot.harmonic_residue);
    assert!((report.expected_loot.stone - Local.def().expected_loot.stone * 1.56).abs() < EPS);
    run(&mut s, Command::Lead(trained));
    assert_eq!(s.expedition_assigned_crew(), 16);
    assert_eq!(s.available_expedition_crew(), 2);
    assert_eq!(state(&s).town.supplies, 12);
    assert_eq!(pledged(&s), (0..16).collect::<Vec<_>>());
    assert_eq!(state(&s).town.dispatch.candidates, vec![16, 17]);
    assert_eq!(s.crew_count(ROLE_CRYSTAL_HARMONICS), 0);
    reject(&mut s, Command::Lead(trained));
    reject(&mut s, add(Watch, &[16, 17], &[2]));
    let mut s = reload(&s);
    assert_eq!(s.expedition_assigned_crew(), 16);
    tick(&mut s, 210.);
    let last = route(&s, Local).last.as_ref().unwrap();
    assert_eq!(last.report.assigned_crew, 16);
    assert_eq!(last.brief, Some(trained));
    assert!(last.report.signal_scrap_gained >= 1);
    assert!(last.report.harmonic_residue_gained >= 1);
    assert!(pledged(&s).is_empty());
    assert_eq!(s.state.roster.crew_by_role, before.crew_by_role);
}

#[test]
fn changing_members_reverses_the_quote_and_booked_people_are_exclusive() {
    let mut s = expanded(11);
    crew(&mut s, Pair { a: 4, b: 5 });
    run(&mut s, add(Local, &[4, 6], &[5, 7]));
    let four = quote(&s, Local);
    assert!(four.duet > 0);
    run(&mut s, pick(Local, &[4, 6]));
    let two = quote(&s, Local);
    assert_eq!(two.duet, 0);
    assert_eq!(two.carriers, None);
    reject(&mut s, Command::Lead(four));
    assert_eq!(state(&s).town.supplies, 20);
    run(&mut s, add(Local, &[4, 6], &[5, 7]));
    assert_eq!(quote(&s, Local), four);
    crew(
        &mut s,
        Seat {
            member: 7,
            post: Post::Hearth,
        },
    );
    assert!(route(&s, Local).draft.is_none());
    reject(&mut s, Command::Lead(four));
    run(&mut s, Command::Deploy(Watch));
    run(&mut s, add(Local, &[4, 6], &[5]));
    let local = quote(&s, Local);
    run(&mut s, Command::Lead(local));
    reject(&mut s, add(Watch, &[8, 9], &[5, 10]));
    run(&mut s, add(Watch, &[8, 9], &[0, 10]));
    let other = quote(&s, Watch);
    run(&mut s, Command::Lead(other));
    assert_eq!(s.expedition_assigned_crew(), 7);
    assert_eq!(pledged(&s), vec![0, 4, 5, 6, 8, 9, 10]);
    tick(&mut s, 180.);
    assert_eq!(pledged(&s), vec![0, 8, 9, 10]);
    tick(&mut s, 900.);
    assert!(pledged(&s).is_empty());
}

#[test]
fn a_longer_party_spends_its_full_approved_repeat_price_and_honours_the_meal_reserve() {
    let mut s = expanded(12);
    let order = add(Local, &[4, 5], &[6, 7, 8, 9, 10]);
    run(&mut s, order);
    let seal = quote(&s, Local);
    assert_eq!(seal.carriers.unwrap().packs, 4);
    s.state.campaign.as_mut().unwrap().town.supplies = 13;
    run(&mut s, Command::Lead(seal));
    run(
        &mut s,
        Command::Repeat {
            target: Local,
            count: 3,
        },
    );
    assert_eq!(state(&s).town.supplies, 9);
    away(&mut s, 3600.);
    assert_eq!(state(&s).town.supplies, 9);
    assert_eq!(route(&s, Local).completed, 0);
    assert_eq!(pledged(&s), (4..11).collect::<Vec<_>>());
    act(&mut s, Action::Flywheel);
    act(&mut s, Action::Gather);
    let mut split = reload(&s);
    away(&mut s, 3600.);
    for _ in 0..4 {
        away(&mut split, 900.);
    }
    assert_eq!(route(&s, Local).completed, 2);
    assert_eq!(state(&s).town.supplies, 5);
    assert_eq!(s.state.expeditions, split.state.expeditions);
    assert_eq!(state(&s).town.supplies, state(&split).town.supplies);
    let last = route(&s, Local).last.as_ref().unwrap();
    assert!(last.stopped);
    assert_eq!(last.brief, Some(seal));
    assert!(pledged(&s).is_empty());
    let people = serde_json::to_value(&state(&s).town.band).unwrap();
    for id in 4..11 {
        assert_eq!(people["members"][id]["trips"], 2);
    }
}

#[test]
fn a_dark_post_recalls_the_entire_party_without_extra_materials() {
    let mut s = expanded(12);
    run(&mut s, Command::Deploy(Watch));
    run(&mut s, add(Watch, &[4, 5], &[6, 7, 8, 9, 10]));
    let seal = quote(&s, Watch);
    run(&mut s, Command::Lead(seal));
    run(
        &mut s,
        Command::Repeat {
            target: Watch,
            count: 1,
        },
    );
    tick(&mut s, 15.);
    s.state.resources.chorus = 0.;
    s.campaign_sync();
    let job = route(&s, Watch).job.as_ref().unwrap();
    assert_eq!(job.reason, Reason::Power);
    assert_eq!(job.repeats, 0);
    let mut s = reload(&s);
    assert_eq!(pledged(&s), (4..11).collect::<Vec<_>>());
    tick(&mut s, 360.);
    let last = route(&s, Watch).last.as_ref().unwrap();
    assert_eq!(last.report.assigned_crew, 7);
    assert_eq!(last.reason, Reason::Power);
    assert_eq!(last.report.harmonic_residue_gained, 0);
    assert_eq!(route(&s, Watch).completed, 0);
    assert!(pledged(&s).is_empty());
}

#[test]
fn the_infirmary_keeps_every_assigned_seat_and_credits_the_party_once() {
    let mut s = expanded(18);
    // Two deployments, a refit and the first Watch run consume 13 packs.
    s.state.campaign.as_mut().unwrap().town.supplies = 22;
    crew(&mut s, Learn(1));
    run(&mut s, Command::Deploy(Watch));
    run(&mut s, Command::Refit(Watch));
    send(&mut s, Watch, false);
    tick(&mut s, 720.);
    for _ in 0..3 {
        if route(&s, Ruins).covered {
            break;
        }
        act(&mut s, Action::Storage);
        tick(&mut s, 180.);
    }
    run(&mut s, Command::Deploy(Ruins));
    // Three named seats on the ruins route leave room for thirteen porters.
    reject(
        &mut s,
        add(
            Ruins,
            &[1, 4, 5],
            &(6..18).chain([0, 2]).collect::<Vec<_>>(),
        ),
    );
    let ids = (6..18).collect::<Vec<_>>();
    run(&mut s, add(Ruins, &[1, 4, 5], &ids));
    let seal = quote(&s, Ruins);
    let walk = 2. * HOUR * f64::from(route(&s, Ruins).steps);
    assert!(f64::from(seal.millis) / 1000. > walk);
    assert_eq!(seal.carriers.unwrap().packs, 9);
    run(&mut s, Command::Lead(seal));
    tick(&mut s, f64::from(seal.millis) / 1000.);
    let r = route(&s, Ruins);
    let last = r.last.as_ref().unwrap();
    let wounds = last.report.wounds;
    assert_eq!(last.report.assigned_crew, 15);
    assert!(wounds > 0);
    assert!(r.job.as_ref().unwrap().resting);
    assert_eq!(r.job.as_ref().unwrap().remaining, 30. * f64::from(wounds));
    let records = serde_json::to_value(&state(&s).town.band).unwrap()["members"].clone();
    assert_eq!(records[17]["trips"], 1);
    let mut s = reload(&s);
    assert_eq!(pledged(&s).len(), 15);
    reject(&mut s, pick(Local, &[17]));
    reject(&mut s, Command::Recall(Ruins));
    tick(&mut s, 30. * f64::from(wounds));
    assert!(pledged(&s).is_empty());
    assert_eq!(route(&s, Ruins).completed, 1);
    let after = serde_json::to_value(&state(&s).town.band).unwrap();
    assert_eq!(after["members"][17]["trips"], 1);
    assert_eq!(after["members"][17]["earned"], records[17]["earned"]);
}

#[test]
fn the_porter_can_be_the_limiting_traveller() {
    let mut s = expanded(6);
    run(&mut s, add(Local, &[0, 1], &[4]));
    let quoted = quote(&s, Local);
    s.state
        .campaign
        .as_mut()
        .unwrap()
        .town
        .band
        .person_mut(4)
        .unwrap()
        .exposure = 99;
    s.campaign_sync();
    let draft = route(&s, Local).draft.unwrap();
    assert_eq!(draft.brief.limiting, 4);
    assert_eq!(draft.hold, Some(Lock::Exposure));
    let before = state(&s).town.supplies;
    reject(&mut s, Command::Lead(quoted));
    reject(&mut s, Command::Lead(draft.brief));
    assert_eq!(state(&s).town.supplies, before);
    assert!(pledged(&s).is_empty());
}
