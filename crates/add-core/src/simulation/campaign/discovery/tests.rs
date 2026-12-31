use super::{Verb, Verb::*, WORLD, covered, offer};
use crate::{
    GameCommand,
    simulation::{
        Simulation,
        campaign::{Action, Campaign, crossing, roam::Command},
    },
    state::{HexCoordState, HexVisualState},
};

fn apply(s: &mut Simulation, action: Action) -> bool {
    s.apply(GameCommand::Campaign { action }).accepted
}

fn arrive() -> Simulation {
    crossing::arrive(crossing::Command::Start)
}

fn reload(s: &Simulation) -> Simulation {
    let save = crate::export_save(&s.state).unwrap();
    Simulation::from_state(crate::import_save(&save).unwrap())
}

fn campaign(s: &Simulation) -> &Campaign {
    s.state.campaign.as_ref().unwrap()
}

fn cell(s: &Simulation, q: i8, r: i8) -> usize {
    s.state
        .hexes
        .iter()
        .position(|h| (h.q, h.r) == (q, r))
        .unwrap()
}

fn studio(s: &Simulation) -> usize {
    cell(s, 0, 3)
}

// The same projected route flags a player must confirm, including the cost
// of returning home. Do not have the tests bypass consent or teleport.
fn journey(s: &Simulation, cell: usize) -> Action {
    let now = serde_json::to_value(s.foot_routes().unwrap()).unwrap();
    let route = &now["routes"][cell];
    Action::Foot(Command::Move {
        from: now["from"].as_u64().unwrap() as usize,
        cell,
        exposed: route["exposed"].as_bool().unwrap(),
        limit: route["limit"].as_bool().unwrap(),
        rescue: route["rescue"].as_bool().unwrap(),
    })
}

fn walk_local(s: &Simulation, section: usize) -> Action {
    Action::Foot(Command::Local {
        parent: studio(s),
        from: campaign(s).field.local.unwrap_or(22),
        section,
        exposed: false,
        limit: false,
    })
}

fn visit(s: &mut Simulation, section: usize) {
    let step = walk_local(s, section);
    assert!(apply(s, step), "{step:?}");
    assert_eq!(campaign(s).field.local, Some(section));
}

fn claim(parent: usize, section: usize, verb: Verb) -> Action {
    Action::Foot(Command::Discover {
        parent,
        section,
        verb,
    })
}

fn use_here(s: &mut Simulation, verb: Verb) {
    let parent = campaign(s).field.position.unwrap_or_else(|| studio(s));
    let local = campaign(s).field.local.unwrap();
    assert!(
        apply(s, claim(parent, local, verb)),
        "{verb:?} at {parent}/{local}"
    );
}

#[test]
fn studio_arrival_and_each_claim_belong_to_one_actual_address() {
    let mut s = arrive();
    let home = studio(&s);
    let far = cell(&s, -1, 3);
    let start = s.state.clock_seconds;
    let cart = claim(home, 21, Strip);
    let old = claim(home, 22, Chart);
    assert!(campaign(&s).discovery.empty());
    assert_eq!(
        serde_json::to_value(s.foot_routes().unwrap()).unwrap()["discovery"]["section"],
        22
    );
    assert!(!apply(&mut s, cart));
    assert!(!apply(&mut s, claim(far, 15, Strip)));
    assert!(!apply(&mut s, claim(home, WORLD, Chart)));
    assert!(!apply(&mut s, claim(home, usize::MAX, Strip)));
    assert_eq!(s.state.clock_seconds, start);
    visit(&mut s, 21);
    assert_eq!(s.state.clock_seconds, start + 10.);
    assert!(!apply(&mut s, old));
    assert!(!apply(&mut s, claim(home, 21, Chart)));
    assert!(apply(&mut s, cart));
    assert!(!apply(&mut s, cart));
    let mut s = reload(&s);
    assert_eq!(campaign(&s).field.local, Some(21));
    assert_eq!(campaign(&s).discovery.wire, 2);
    assert!(!apply(&mut s, cart));
    assert!(offer(&s.state, home, 21).choices.is_empty());
    assert_eq!(campaign(&s).discovery.done.len(), 1);
}

#[test]
fn a_mended_mill_works_while_the_hero_is_away_and_obeys_the_offline_cap() {
    let mut s = arrive();
    let home = studio(&s);
    let repair = claim(home, 8, Repair);
    visit(&mut s, 8);
    assert_eq!(offer(&s.state, home, 8).choices, [(Repair, Some("wire"))]);
    assert!(!apply(&mut s, repair));
    visit(&mut s, 21);
    use_here(&mut s, Strip);
    visit(&mut s, 8);
    assert!(apply(&mut s, repair));
    assert!(!apply(&mut s, repair));
    let walk = journey(&s, cell(&s, 0, 2));
    assert!(apply(&mut s, walk));
    let supplies = campaign(&s).town.supplies;
    let away = GameCommand::RunOfflineCatchup {
        elapsed_seconds: 3600.,
    };
    s.apply(away.clone());
    let mut s = reload(&s);
    assert_eq!(s.state.hero_map, HexCoordState::new(0, 2));
    let j = &campaign(&s).discovery;
    assert!(j.lamp);
    assert_eq!(j.wire, 1);
    assert_eq!(j.mills, [home]);
    assert_eq!((j.delivered, j.elapsed), (0, 45.));
    s.apply(away.clone());
    assert_eq!(campaign(&s).discovery.delivered, 0);
    let id = campaign(&s).absence.id;
    assert!(
        !s.apply(GameCommand::Campaign {
            action: Action::Acknowledge(id + 1)
        })
        .accepted
    );
    assert!(
        s.apply(GameCommand::Campaign {
            action: Action::Acknowledge(id)
        })
        .accepted
    );
    assert!(
        !s.apply(GameCommand::Campaign {
            action: Action::Acknowledge(id)
        })
        .accepted
    );
    s.apply(away);
    assert_eq!(campaign(&s).discovery.delivered, 1);
    assert_eq!(campaign(&s).town.supplies, supplies + 1);
    assert_eq!(s.state.hero_map, HexCoordState::new(0, 2));
}

#[test]
fn a_world_mill_rechecks_light_when_repairing_and_while_producing() {
    let mut s = arrive();
    visit(&mut s, 21);
    use_here(&mut s, Strip);
    s.apply(GameCommand::Tick { seconds: 800. });
    let mill = cell(&s, 3, 2);
    let walk = journey(&s, mill);
    assert!(apply(&mut s, walk));
    assert!(covered(&s.state, mill));
    let repair = claim(mill, WORLD, Repair);
    // Break the cover between quoting the offer and dispatching it.
    assert_eq!(offer(&s.state, mill, WORLD).choices, [(Repair, None)]);
    s.state.hexes[mill].state = HexVisualState::Inactive;
    assert!(!apply(&mut s, repair));
    assert_eq!(campaign(&s).discovery.wire, 2);
    s.campaign_sync();
    assert!(apply(&mut s, repair));
    let mut c = s.state.campaign.take().unwrap();
    let stock = c.town.supplies;
    super::tick(&s.state, &mut c, 89.);
    s.state.hexes[mill].state = HexVisualState::Inactive;
    super::tick(&s.state, &mut c, 3600.);
    assert_eq!((c.discovery.elapsed, c.town.supplies), (89., stock));
    s.state.hexes[mill].state = HexVisualState::Stabilized;
    super::tick(&s.state, &mut c, 1.);
    assert_eq!((c.discovery.delivered, c.town.supplies), (1, stock + 1));
}

#[test]
fn the_vault_locks_travel_and_keeps_its_branch_and_reward_across_reload() {
    let mut s = arrive();
    let home = studio(&s);
    let door = |verb| claim(home, 38, verb);
    visit(&mut s, 38);
    assert_eq!(offer(&s.state, home, 38).choices, [(Enter, Some("ear"))]);
    assert!(!apply(&mut s, door(Enter)));
    visit(&mut s, 23);
    use_here(&mut s, Listen);
    visit(&mut s, 38);
    let memory = campaign(&s).memory;
    let walk = journey(&s, cell(&s, 0, 2));
    let local = walk_local(&s, 23);
    use_here(&mut s, Enter);
    assert!(s.campaign_offers().unwrap().is_empty());
    for stale in [
        local,
        walk,
        Action::Play,
        door(Enter),
        door(Bank),
        door(Send),
    ] {
        assert!(!apply(&mut s, stale), "accepted {stale:?}");
    }
    let mirrored = campaign(&s).discovery.run.as_ref().unwrap().mirrored;
    let (cache, song) = if mirrored {
        (Channel, Steps)
    } else {
        (Steps, Channel)
    };
    use_here(&mut s, cache);
    assert!(!apply(&mut s, door(Brace)));
    assert!(!apply(&mut s, door(Trace)));
    assert!(!apply(&mut s, door(song)));
    use_here(&mut s, Unwind);
    use_here(&mut s, song);
    let mut s = reload(&s);
    assert_eq!(campaign(&s).field.local, Some(38));
    assert_eq!(campaign(&s).discovery.run.as_ref().unwrap().room, 2);
    use_here(&mut s, Sing);
    use_here(&mut s, Return);
    assert_eq!(campaign(&s).memory, memory);
    assert!(!apply(&mut s, door(Bank)));
    use_here(&mut s, Enter);
    use_here(&mut s, song);
    use_here(&mut s, Sing);
    let mut s = reload(&s);
    use_here(&mut s, Bank);
    assert_eq!(campaign(&s).memory, memory + 1);
    assert!(campaign(&s).discovery.run.is_none());
    for verb in [Bank, Send, Return, Enter] {
        assert!(!apply(&mut s, door(verb)));
    }
    assert!(apply(&mut s, local));
}

#[test]
fn optional_cache_can_be_braced_or_traced_and_sent_home_once() {
    let mut s = arrive();
    visit(&mut s, 33);
    use_here(&mut s, Coppice);
    visit(&mut s, 28);
    use_here(&mut s, Share);
    let home = studio(&s);
    assert!(!apply(&mut s, claim(home, 28, Trade)));
    visit(&mut s, 18);
    use_here(&mut s, Archive);
    visit(&mut s, 23);
    use_here(&mut s, Listen);
    visit(&mut s, 38);
    use_here(&mut s, Enter);
    let branch = if campaign(&s).discovery.run.as_ref().unwrap().mirrored {
        Channel
    } else {
        Steps
    };
    use_here(&mut s, branch);
    for finish in [Brace, Trace] {
        let mut copy = reload(&s);
        let stock = campaign(&copy).town.supplies;
        let memory = campaign(&copy).memory;
        use_here(&mut copy, finish);
        assert_eq!(
            campaign(&copy).discovery.timber,
            if finish == Brace { 1 } else { 2 }
        );
        use_here(&mut copy, Send);
        assert_eq!(campaign(&copy).town.supplies, stock + 9);
        assert_eq!(campaign(&copy).memory, memory);
        assert!(!apply(&mut copy, claim(home, 38, Send)));
    }
}

#[test]
fn a_lamp_opens_a_wild_vault_but_cannot_send_goods_across_unlit_ground() {
    let mut s = arrive();
    visit(&mut s, 23);
    use_here(&mut s, Listen);
    let mut equipped = reload(&s);
    let wild = cell(&s, -2, 5);
    let door = |verb| claim(wild, WORLD, verb);
    let walk = journey(&s, wild);
    assert!(apply(&mut s, walk));
    assert_eq!(
        offer(&s.state, wild, WORLD).choices,
        [(Enter, Some("light"))]
    );
    assert!(!apply(&mut s, door(Enter)));

    visit(&mut equipped, 21);
    use_here(&mut equipped, Strip);
    visit(&mut equipped, 8);
    use_here(&mut equipped, Repair);
    let walk = journey(&equipped, wild);
    assert!(apply(&mut equipped, walk));
    let mut s = reload(&equipped);
    assert!(!covered(&s.state, wild));
    assert!(apply(&mut s, door(Enter)));
    let song = if campaign(&s).discovery.run.as_ref().unwrap().mirrored {
        Steps
    } else {
        Channel
    };
    assert!(apply(&mut s, door(song)));
    assert!(apply(&mut s, door(Sing)));
    let memory = campaign(&s).memory;
    assert!(!apply(&mut s, door(Send)));
    assert!(apply(&mut s, door(Bank)));
    assert_eq!(campaign(&s).memory, memory + 1);
}

fn origin(s: &Simulation, parent: usize, k: usize) -> Option<super::Source> {
    let rows = &campaign(s).discovery.located;
    rows.binary_search_by_key(&super::address(parent, k), |r| r.0)
        .ok()
        .map(|at| rows[at].1)
}

#[test]
fn first_evidence_survives_reload_retracing_and_spending() {
    use super::Source::*;
    let mut s = arrive();
    let home = studio(&s);
    let far = cell(&s, -1, 3);
    let stale = walk_local(&s, 8);
    assert!(!apply(&mut s, claim(home, 21, Strip)));
    assert!(campaign(&s).discovery.empty());
    visit(&mut s, 21);
    assert!(!apply(&mut s, stale));
    assert_eq!(origin(&s, home, 21), Some(Walk));
    assert_eq!(origin(&s, home, 8), None);
    assert_eq!(origin(&s, home, 14), None);
    use_here(&mut s, Strip);
    assert_eq!(origin(&s, home, 8), Some(Wire));
    assert_eq!(origin(&s, far, 8), None);
    assert!(!apply(&mut s, claim(home, 8, Repair)));
    assert_eq!(origin(&s, home, 23), None);
    let mut s = reload(&s);
    for (at, action, next, source) in [
        (8, Repair, 23, Lamp),
        (23, Listen, 33, Ear),
        (33, Coppice, 28, Timber),
        (28, Share, 18, Traveller),
        (18, Archive, 38, Register),
    ] {
        visit(&mut s, at);
        assert_eq!(origin(&s, home, next), None);
        use_here(&mut s, action);
        assert_eq!(origin(&s, home, next), Some(source));
    }
    assert_eq!(origin(&s, home, 14), Some(Walk));
    assert_eq!(origin(&s, home, 8), Some(Wire));
    assert_eq!(origin(&s, home, 38), Some(Register));
    assert_eq!(origin(&s, home, 42), None);
    let records = &campaign(&s).discovery.located;
    assert!(records.windows(2).all(|pair| pair[0].0 < pair[1].0));
    assert_eq!(&campaign(&reload(&s)).discovery.located, records);
}

#[test]
fn tracking_locates_a_vault_but_cannot_replace_bell_knowledge() {
    let mut s = arrive();
    let home = studio(&s);
    for k in [15, 16, 17] {
        assert_eq!(origin(&s, home, 38), None);
        visit(&mut s, k);
        use_here(&mut s, Chart);
    }
    assert_eq!(origin(&s, home, 38), Some(super::Source::Tracking));
    visit(&mut s, 38);
    assert!(!apply(&mut s, claim(home, 38, Enter)));
    assert!(campaign(&s).discovery.run.is_none());
}

#[test]
fn crew_arrival_marks_one_local_farm_without_giving_supplies() {
    let mut s = arrive();
    let home = studio(&s);
    s.state.campaign.as_mut().unwrap().crew_arrival = 1.;
    s.apply(GameCommand::Tick { seconds: 1. });
    assert_eq!(origin(&s, home, 10), Some(super::Source::Crew));
    assert_eq!(campaign(&s).discovery.located.len(), 1);
    assert!(!apply(&mut s, claim(home, 10, Rescue)));
    assert!(campaign(&s).discovery.done.is_empty());
}

#[test]
fn the_scout_returns_with_one_spring_without_claiming_it() {
    use crate::simulation::campaign::field::{self, Command as Job};
    let mut s = arrive();
    let target = cell(&s, -1, 3);
    let mut c = s.state.campaign.take().unwrap();
    c.scene = super::super::Scene::Departure;
    c.field.endurance = 1000.;
    let state = &mut s.state;
    state.hero_survival.viral_load_ratio = 0.;
    state.hexes[target].state = HexVisualState::Stabilized;
    let job = Job::Walk {
        cell: target,
        exposed: false,
    };
    assert!(field::apply(state, &mut c, job));
    assert!(field::apply(state, &mut c, Job::Recall));
    assert!(c.discovery.empty());
    assert!(field::apply(state, &mut c, job));
    field::tick(state, &mut c, 60., false);
    assert!(c.discovery.empty());
    field::tick(state, &mut c, 60., false);
    assert_eq!(
        c.discovery.located,
        [(super::address(target, 41), super::Source::Scout)]
    );
    assert!(c.discovery.done.is_empty());
    assert!(!field::apply(state, &mut c, job));
}
