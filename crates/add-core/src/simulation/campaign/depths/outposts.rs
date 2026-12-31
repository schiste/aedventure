//! Optional interiors at the far end of an actual expedition trail.
//! The evidence belongs to the surface. The interior only reads it.
use super::{CELLS, Campaign, GameState, Outcome, Route, Scene, Tile};

use super::super::horizon::frontier;
impl Route {
    pub(super) fn destination(self) -> Option<(u16, &'static str)> {
        match self {
            Self::Faluns => Some(frontier::FALUNS),
            Self::Beauval => Some(frontier::BEAUVAL),
            Self::Quay => Some(frontier::QUAY),
            _ => None,
        }
    }

    fn at_site(c: &Campaign) -> Option<Self> {
        let h = &c.horizon;
        if h.busy() || h.diverted {
            return None;
        }
        [Self::Faluns, Self::Beauval, Self::Quay]
            .into_iter()
            .find(|route| {
                let (cell, key) = route.destination().unwrap();
                h.trail.last().copied() == Some(cell)
                    && h.records.iter().any(|r| r.cell == cell && r.solved)
                    && c.inventory.contains(key)
            })
    }

    /// Before entry we can choose equipment, but only at the destination.
    /// No available site means no remote access to the Studio cave menu.
    pub(super) fn can_start(s: &GameState, c: &Campaign, requested: Option<Self>) -> bool {
        if s.active_combat.is_some() {
            return false;
        }
        if !c.horizon.outside() {
            let studio = matches!(c.scene, Scene::Departure | Scene::Retreat | Scene::Home)
                && s.roster.hero_assigned
                && s.hero_survival.location == crate::state::HeroLocationState::Studio;
            let in_person = super::Stop::here(s, c).is_some()
                && s.roster.total_crew > 0
                && c.crew_arrival <= 0.
                && !s.roster.hero_assigned
                && !s.hero_survival.exposure.fatal
                && s.hero_survival.forced_return.is_none()
                && s.hero_survival.return_journey_seconds <= 0.
                && s.active_world_action.is_none()
                && s.active_construction.is_none()
                && c.discovery.run.is_none();
            return requested.is_none_or(|r| r.destination().is_none()) && (studio || in_person);
        }
        let available = match Self::at_site(c) {
            Some(here) => requested.is_none_or(|r| r == here),
            None => requested.is_none() && super::wild::available(s, c).is_some(),
        };
        available
            && !s.roster.hero_assigned
            && !s.hero_survival.exposure.fatal
            && s.hero_survival.return_journey_seconds <= 0.
            && s.active_world_action.is_none()
            && s.active_construction.is_none()
            && c.field.walk.is_none()
            && c.discovery.run.is_none()
            && matches!(
                c.scene,
                Scene::Arrival
                    | Scene::Reply
                    | Scene::Departure
                    | Scene::Retreat
                    | Scene::Home
                    | Scene::Council
            )
    }
}

/// Run after the horizon validates the trail. Invalid interiors close without
/// banking a reward. In particular a repaired exterior save never leaves the
/// hero at the Studio with a live copy of a remote dungeon.
pub(super) fn restore(s: &mut GameState) {
    let Some(c) = s.campaign.as_ref() else { return };
    let Some(run) = &c.depths.run else { return };
    let outside = c.horizon.outside();
    let local = if let Some(w) = &run.wild {
        run.route == Route::Drift && super::wild::available(s, c).is_some_and(|site| site == w.site)
    } else if outside {
        Route::at_site(c) == Some(run.route)
    } else {
        let place = super::Stop::here(s, c);
        run.route.destination().is_none()
            && run.in_place == place.is_some()
            && run.duty.is_none_or(|stop| Some(stop) == place)
    };
    let valid = run.board.len() == CELLS
        && run.seen.len() == CELLS
        && run.trail.len() == CELLS
        && run.position < CELLS
        && run.board[run.position] != Tile::Wall
        && run.depth > 0
        && run.depth <= u32::from(u16::MAX)
        && (run.route == Route::Drift || run.route.gear() == run.prize);
    if local && valid {
        s.roster.hero_assigned = false;
        return;
    }
    let c = s.campaign.as_mut().unwrap();
    c.depths.run = None;
    c.depths.result = Outcome::Withdraw;
    s.roster.hero_assigned =
        !outside && c.field.position.is_none() && !super::super::road::at_caves(c);
}
#[cfg(test)]
mod tests {
    use super::super::{Command::*, Find, Outcome, apply, tick};
    use super::*;
    use crate::simulation::campaign::horizon::Record;
    const SITES: [Route; 3] = [Route::Faluns, Route::Beauval, Route::Quay];

    fn ready(route: Route) -> (GameState, Campaign) {
        let mut s = GameState::new();
        s.roster.hero_assigned = false;
        let mut c = Campaign {
            scene: Scene::Departure,
            ..Campaign::default()
        };
        let (cell, key) = route.destination().unwrap();
        c.horizon.trail.push(cell);
        c.inventory.insert(key.into());
        c.horizon.records.push(Record {
            cell,
            solved: true,
            ..Record::default()
        });
        (s, c)
    }

    #[test]
    fn both_local_evidence_and_the_right_cell_are_required() {
        for route in SITES {
            let (mut s, mut c) = ready(route);
            let (cell, key) = route.destination().unwrap();
            let original = c.depths.clone();
            for wrong in SITES
                .into_iter()
                .filter(|r| *r != route)
                .chain([Route::Drift])
            {
                assert!(!apply(&mut s, &mut c, Enter(wrong)));
            }
            c.horizon.trail.push(cell + 1);
            assert!(!apply(&mut s, &mut c, Enter(route)));
            c.horizon.trail.pop();
            c.horizon.records[0].solved = false;
            assert!(!apply(&mut s, &mut c, Enter(route)));
            c.horizon.records[0].solved = true;
            c.inventory.remove(key);
            assert!(!apply(&mut s, &mut c, Enter(route)));
            c.inventory.insert(key.into());
            c.horizon.encounter = Some(1);
            assert!(!apply(&mut s, &mut c, Enter(route)));
            c.horizon.encounter = None;
            c.horizon.diverted = true;
            assert!(!apply(&mut s, &mut c, Enter(route)));
            c.horizon.diverted = false;
            assert_eq!(original, c.depths);
            assert!(apply(&mut s, &mut c, Enter(route)));
            assert!(apply(&mut s, &mut c, Withdraw));
            assert_eq!(c.horizon.trail, vec![cell]);
            assert!(!s.roster.hero_assigned);
            c.horizon.trail.clear();
            s.roster.hero_assigned = true;
            assert!(!apply(&mut s, &mut c, Enter(route)));
        }
    }

    fn seek(s: &mut GameState, c: &mut Campaign, route: Route) {
        assert!(apply(s, c, Enter(route)));
        assert!(apply(s, c, Seek));
        tick(s, c, 120., false);
        assert_eq!(c.depths.run.as_ref().unwrap().find, Find::Decide);
    }

    #[test]
    fn bank_or_use_once_without_teleporting_the_party() {
        for route in SITES {
            for choice in [Pack, Use] {
                let (mut s, mut c) = ready(route);
                let (cell, key) = route.destination().unwrap();
                let roster = s.roster.clone();
                let position = s.hero_map;
                let survival = s.hero_survival.clone();
                let mut expected = c.horizon.clone();
                seek(&mut s, &mut c, route);
                assert!(apply(&mut s, &mut c, choice));
                assert!(apply(&mut s, &mut c, Auto));
                tick(&mut s, &mut c, 120., false);
                let run = c
                    .depths
                    .run
                    .as_ref()
                    .expect("gallery exit should be possible without a loadout");
                println!(
                    "{route:?} {cell} {choice:?} HP={} haul={}",
                    run.hp, run.haul
                );
                assert!(run.cleared());
                assert_eq!(c.horizon, expected);
                assert!(apply(&mut s, &mut c, Bank));
                assert_eq!(s.roster, roster);
                assert_eq!(s.hero_survival, survival);
                assert_eq!(s.hero_map, position);
                assert!(c.inventory.contains(key));
                assert_eq!(c.depths.last_prize, (choice == Pack).then(|| route.gear()));
                expected.frontier.keeper_return = route == Route::Beauval;
                if route == Route::Quay && choice == Use {
                    expected.notes += 3;
                }
                assert_eq!(c.horizon, expected);
                assert!(!apply(&mut s, &mut c, Bank));
                assert_eq!(c.horizon, expected);
            }
        }
    }

    #[test]
    fn a_direct_exit_forfeits_the_find_but_the_next_floor_can_recover_it() {
        for route in SITES {
            let (mut s, mut c) = ready(route);
            assert!(apply(&mut s, &mut c, Enter(route)));
            assert!(apply(&mut s, &mut c, Auto));
            tick(&mut s, &mut c, 120., false);
            let run = c.depths.run.as_ref().unwrap();
            assert!(run.cleared(), "{route:?}");
            assert_eq!(run.find, Find::Hidden);
            assert!(apply(&mut s, &mut c, Deeper));
            let run = c.depths.run.as_ref().unwrap();
            assert_eq!(run.route, route);
            assert_eq!(
                run.board
                    .iter()
                    .filter(|&&tile| tile == Tile::Niche)
                    .count(),
                1
            );
            assert!(apply(&mut s, &mut c, Withdraw));
            assert_eq!(*c.depths.relics.rank(route.gear()), 0);
            assert!(!s.roster.hero_assigned);
        }
    }

    #[test]
    fn the_decoy_is_single_use_and_the_whistle_only_delays_the_first_hit() {
        let (mut s, mut c) = ready(Route::Faluns);
        seek(&mut s, &mut c, Route::Faluns);
        assert!(apply(&mut s, &mut c, Use));
        let r = c.depths.run.as_mut().unwrap();
        r.fork = true;
        r.arrive(r.board.iter().position(|&t| t == Tile::Gate).unwrap());
        assert!(r.cleared() && !r.decoy && r.fight.is_none());
        r.deeper();
        r.fork = true;
        r.arrive(r.board.iter().position(|&t| t == Tile::Gate).unwrap());
        assert_eq!(r.fight.as_ref().unwrap().incoming, 13);
        let (mut s, mut c) = ready(Route::Beauval);
        seek(&mut s, &mut c, Route::Beauval);
        assert!(apply(&mut s, &mut c, Use));
        let r = c.depths.run.as_mut().unwrap();
        r.fork = true;
        r.arrive(r.board.iter().position(|&t| t == Tile::Gate).unwrap());
        let hp = r.hp;
        assert_eq!(r.fight.as_ref().unwrap().incoming, 0);
        assert!(r.turn(Strike, 0));
        assert_eq!(r.hp, hp);
        assert_eq!(r.fight.as_ref().unwrap().incoming, 6);
    }

    #[test]
    fn a_lost_case_costs_no_gear_or_crew_but_an_opted_in_floor_can_scar() {
        for depth in [1, 2] {
            let (mut s, mut c) = ready(Route::Quay);
            let scars = s.hero_survival.echo_scars;
            let evidence = c.inventory.clone();
            let trail = c.horizon.clone();
            seek(&mut s, &mut c, Route::Quay);
            assert!(apply(&mut s, &mut c, Use));
            let r = c.depths.run.as_mut().unwrap();
            r.depth = depth;
            r.fork = true;
            r.hp = 1;
            r.arrive(r.board.iter().position(|&t| t == Tile::Gate).unwrap());
            assert!(apply(&mut s, &mut c, Strike));
            assert!(!s.roster.hero_assigned);
            assert!(!c.depths.active());
            assert_eq!(c.horizon, trail);
            assert_eq!(c.inventory, evidence);
            assert_eq!(s.hero_survival.echo_scars, scars + u16::from(depth > 1));
        }
    }

    #[test]
    fn the_equipped_relic_changes_its_own_turn_of_play() {
        for route in SITES {
            let (mut s, mut c) = ready(route);
            *c.depths.relics.rank(route.gear()) = 2;
            assert!(apply(&mut s, &mut c, Equip(route.gear())));
            assert!(apply(&mut s, &mut c, Enter(route)));
            let r = c.depths.run.as_mut().unwrap();
            r.focus = 0;
            r.hp = r.max_hp - 9;
            r.fork = true;
            r.arrive(r.board.iter().position(|&t| t == Tile::Gate).unwrap());
            r.fight.as_mut().unwrap().hp = 1;
            assert_eq!(
                r.technique(Guard).unwrap().0,
                if route == Route::Faluns { 3 } else { 1 }
            );
            assert!(r.turn(Guard, 0));
            assert!(r.cleared());
            assert_eq!(r.hp, r.max_hp - if route == Route::Beauval { 3 } else { 9 });
            assert_eq!(r.haul, if route == Route::Quay { 5 } else { 3 });
        }
    }

    #[test]
    fn first_field_report_and_tribunal_voucher_share_the_same_capped_payout() {
        use super::super::TraceAction::{Close, Open, Watch};
        for (prior, notes, expected) in
            [(0, 0, 4), (1, 0, 3), (0, u16::MAX - 1, 1), (3, u16::MAX, 0)]
        {
            let (mut s, mut c) = ready(Route::Quay);
            c.horizon.notes = notes;
            assert!(apply(&mut s, &mut c, Enter(Route::Quay)));
            for action in [Open, Watch, Close] {
                assert!(apply(&mut s, &mut c, Trace(action)));
            }
            let (id, _) = c
                .depths
                .run
                .as_ref()
                .unwrap()
                .trace
                .as_ref()
                .unwrap()
                .report()
                .unwrap();
            c.depths.archive.insert(id, prior);
            assert!(apply(&mut s, &mut c, Seek));
            tick(&mut s, &mut c, 120., false);
            assert!(apply(&mut s, &mut c, Use));
            assert!(apply(&mut s, &mut c, Auto));
            tick(&mut s, &mut c, 120., false);
            assert!(apply(&mut s, &mut c, Bank));
            assert_eq!(c.depths.last_notes, expected);
            assert_eq!(c.horizon.notes, notes + expected);
            assert_eq!(c.depths.study(id), (prior + 1).min(3));
        }
    }

    #[test]
    fn reload_honours_the_surface_and_never_awards_invalid_claims() {
        for route in SITES {
            let (mut s, mut c) = ready(route);
            seek(&mut s, &mut c, route);
            let decision = c.depths.clone();
            s.campaign = Some(c);
            restore(&mut s);
            assert_eq!(s.campaign.as_ref().unwrap().depths, decision);
            s.campaign.as_mut().unwrap().horizon.trail.push(13);
            restore(&mut s);
            let c = s.campaign.as_mut().unwrap();
            assert!(c.depths.run.is_none());
            assert!(!s.roster.hero_assigned);
            assert_eq!(c.depths.result, Outcome::Withdraw);
            assert_eq!(*c.depths.relics.rank(route.gear()), 0);
        }
    }
}
