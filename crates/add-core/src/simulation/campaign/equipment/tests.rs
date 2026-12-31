use super::super::{
    Action, crossing,
    horizon::{
        self, Record,
        grid::{self, xy},
    },
};
use super::*;
use crate::{GameCommand, export_save, import_save};
use Command::*;
fn kit(s: &mut Simulation, cmd: Command) -> bool {
    s.apply(GameCommand::Campaign {
        action: Action::Kit(cmd),
    })
    .accepted
}
fn tick(s: &mut Simulation, seconds: f64) {
    s.apply(GameCommand::Tick { seconds });
}
fn get(s: &Simulation) -> &Equipment {
    &s.state.campaign.as_ref().unwrap().equipment
}
fn wild(cell: u16) -> Simulation {
    let mut s = crossing::arrive(crossing::Command::Start);
    let at = s
        .state
        .hexes
        .iter()
        .position(|h| (h.q, h.r) == (2, 4))
        .unwrap();
    let c = s.state.campaign.as_mut().unwrap();
    c.field.position = Some(at);
    c.horizon.trail.push(cell);
    c.horizon.records.push(Record {
        cell,
        settled: false,
        searched: true,
        surveyed: true,
        visits: 1,
        ..Default::default()
    });
    c.horizon.packs = 5;
    s.state.roster.hero_assigned = false;
    s.state.hero_map = xy(cell);
    s.campaign_sync();
    s
}
#[test]
fn the_cache_cannot_be_farmed_or_resolved_offline() {
    let mut s = wild(24388);
    assert!(!kit(&mut s, Challenge { at: 9312 }));
    assert!(kit(&mut s, Challenge { at: 24388 }));
    assert!(!kit(&mut s, Cycle));
    assert!(kit(&mut s, Attack));
    assert!(!kit(&mut s, Attack));
    assert!(
        !s.apply(GameCommand::Campaign {
            action: Action::Horizon(horizon::Command::Resolve {
                at: 24388,
                face: true
            })
        })
        .accepted
    );
    let before = get(&s).bout.clone();
    s.apply(GameCommand::RunOfflineCatchup {
        elapsed_seconds: 7200.,
    });
    assert_eq!(get(&s).bout, before);
    let mut loaded = Simulation::from_state(import_save(&export_save(&s.state).unwrap()).unwrap());
    assert_eq!(get(&loaded).bout, before);
    assert!(kit(&mut loaded, Leave));
    assert!(!kit(&mut loaded, Challenge { at: 24388 }));
    assert!(get(&loaded).retreat.is_some());
    s.state.campaign.as_mut().unwrap().automation = true;
    assert!(kit(&mut s, Cycle));
    tick(&mut s, 120.);
    assert_eq!(get(&s).won, Some(24388));
    assert_eq!(get(&s).usable(Necklace), 1);
    assert!(!kit(&mut s, Challenge { at: 24388 }));
    assert_eq!(s.state.campaign.as_ref().unwrap().horizon.notes, 2);
}
#[test]
fn wound_collapse_has_exactly_one_cost() {
    let mut s = wild(24388);
    s.state.hero_survival.wounds.wound_units_taken = 17;
    assert!(kit(&mut s, Challenge { at: 24388 }));
    tick(&mut s, 240.);
    assert_eq!(get(&s).defeat, Some(24388));
    tick(&mut s, 240.);
    assert_eq!(s.state.hero_survival.echo_scars, 1);
    assert_eq!(s.state.campaign.as_ref().unwrap().horizon.packs, 4);
    assert!(!s.state.hero_survival.exposure.fatal);
    assert!(!kit(&mut s, Attack));
    assert_eq!(grid::id(s.state.hero_map), Some(24388));
}
#[test]
fn four_pockets_and_repair_target_follow_the_hero() {
    let mut s = wild(24388);
    let c = s.state.campaign.as_mut().unwrap();
    let e = c.scars.effects();
    let eq = &mut c.equipment;
    assert_eq!(eq.used(), 0);
    for _ in 0..2 {
        assert!(eq.stash(Supply::Glue, &e));
        assert!(eq.stash(Supply::Bandage, &e));
    }
    assert!(!eq.stash(Supply::Bandage, &e));
    eq.add(Head, &e);
    eq.add(Arms, &e);
    eq.pieces[0].wear = 1;
    eq.pieces[1].wear = 5;
    s.state.hero_survival.wounds.wound_units_taken = 2;
    assert!(kit(&mut s, Patch(1)));
    assert_eq!(get(&s).pieces[1].wear, 2);
    assert_eq!(get(&s).pieces[0].wear, 1);
    assert!(!kit(&mut s, Bind));
    tick(&mut s, 1.);
    assert!(kit(&mut s, Bind));
    assert_eq!(s.state.hero_survival.wounds.wound_units_taken, 1);
    assert!(kit(&mut s, Challenge { at: 24388 }));
    assert!(kit(&mut s, Bind));
    assert!(kit(&mut s, Patch(0)));
    assert!(!kit(&mut s, Stow(0)));
    assert_eq!(get(&s).used(), 0);
}
#[test]
fn a_consequence_is_local_and_never_automatic() {
    let mut s = wild(25846);
    let c = s.state.campaign.as_mut().unwrap();
    c.equipment.trapped = true;
    for _ in 0..10 {
        assert!(c.equipment.add(Ring, &c.scars.effects()));
    }
    let mut copy = s.clone();
    assert!(!kit(
        &mut s,
        Release {
            at: 25847,
            risk: true
        }
    ));
    assert!(kit(
        &mut s,
        Release {
            at: 25846,
            risk: true
        }
    ));
    assert_eq!(get(&s).worn(Ring), 9);
    assert_eq!(get(&s).owns(Ring), 10);
    assert!(!kit(
        &mut s,
        Release {
            at: 25846,
            risk: true
        }
    ));
    assert!(kit(
        &mut copy,
        Release {
            at: 25846,
            risk: false
        }
    ));
    assert_eq!(get(&copy).worn(Ring), 10);
    assert_eq!(copy.state.campaign.as_ref().unwrap().horizon.packs, 3);
}

#[test]
fn an_equipped_receiver_opens_one_ring_across_the_lip_and_stowing_never_erases_it() {
    let mut s = wild(24388);
    let at = grid::id(s.state.hero_map).unwrap();
    let far = grid::adjacent(at, 1).unwrap();
    assert!(!s.state.discovered_cells.contains(&xy(far)));
    let c = s.state.campaign.as_mut().unwrap();
    c.equipment.add(Head, &c.scars.effects());
    let before = s.state.bubble.clone();
    s.campaign_sync();
    for dir in 0..6 {
        let neighbor = xy(grid::adjacent(at, dir).unwrap());
        assert!(s.state.discovered_cells.contains(&neighbor));
    }
    assert_eq!(s.state.campaign.as_ref().unwrap().vision.hero_radius, 1);
    assert_eq!(s.state.bubble, before);
    assert!(kit(&mut s, Stow(0)));
    let before = s.state.campaign.as_ref().unwrap().world.clone();
    assert!(!kit(&mut s, Stow(0)));
    assert_eq!(s.state.campaign.as_ref().unwrap().world, before);
    let s = Simulation::from_state(import_save(&export_save(&s.state).unwrap()).unwrap());
    use super::super::engine::{Entity, Role};
    let world = &s.state.campaign.as_ref().unwrap().world;
    assert_eq!(
        world.target(&Entity::Gear(0), Role::Custodian),
        Some(&Entity::Bag)
    );
    assert_eq!(
        world.target(&Entity::Gear(0), Role::Owner),
        Some(&Entity::Hero)
    );
    assert_eq!(s.state.campaign.as_ref().unwrap().vision.hero_radius, 0);
    assert!(s.state.discovered_cells.contains(&xy(far)));
    assert_eq!(s.state.campaign.as_ref().unwrap().horizon.records.len(), 1);
    assert_eq!(s.state.campaign.as_ref().unwrap().horizon.notes, 0);
}
#[test]
fn the_listening_booth_requires_power_and_a_working_hero_can_build_and_repair() {
    let mut s = crossing::arrive(crossing::Command::Start);
    let at = crate::state::HexCoordState::new(0, 5);
    assert!(!s.state.discovered_cells.contains(&at));
    s.state.roster.total_crew = 2;
    s.state.base.studio_restored = true;
    s.state.base.research_booth_built = true;
    s.state.base.workshop_built = true;
    s.state.resources.chorus = 40.;
    s.state.inventory.insert(METAL.into(), 4);
    s.campaign_sync();
    tick(&mut s, 1.);
    assert_eq!(
        s.state.campaign.as_ref().unwrap().vision.studio_radius,
        Some(2)
    );
    assert!(s.state.discovered_cells.contains(&at));
    assert!(kit(&mut s, Forge(Head)));
    assert!(!kit(&mut s, Forge(Head)));
    assert_eq!(s.state.inventory.get(METAL), Some(&2));
    let c = s.state.campaign.as_mut().unwrap();
    c.equipment.pieces[0].wear = 3;
    c.town.supplies = 2;
    s.campaign_sync();
    assert_eq!(s.state.campaign.as_ref().unwrap().vision.hero_radius, 0);
    assert!(kit(&mut s, Mend(0)));
    assert_eq!(s.state.campaign.as_ref().unwrap().vision.hero_radius, 1);
    assert!(kit(&mut s, Brew(Supply::Glue)));
    assert!(kit(&mut s, Brew(Supply::Bandage)));
    assert!(!kit(&mut s, Brew(Supply::Bandage)));
    let action = Action::Workshop(super::super::workshop::Command::Power {
        room: super::super::workshop::Room::Booth,
        on: false,
    });
    assert!(s.apply(GameCommand::Campaign { action }).accepted);
    assert_eq!(
        s.state.campaign.as_ref().unwrap().vision.studio_radius,
        Some(1)
    );
    assert!(s.state.discovered_cells.contains(&at));
}

#[test]
fn field_earned_equipment_keeps_its_hex_provenance_after_save_round_trip() {
    let mut c = Campaign::default();
    assert!(c.equipment.add_from(Head, &c.scars.effects(), Some(4123)));
    let mut state = GameState::new();
    state.campaign = Some(c);
    let restored = Simulation::from_state(import_save(&export_save(&state).unwrap()).unwrap());
    assert_eq!(
        restored.state.campaign.unwrap().equipment.pieces[0].origin,
        Some(4123)
    );
}
