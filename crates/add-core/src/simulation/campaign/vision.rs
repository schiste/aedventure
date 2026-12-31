//! Only a clear view writes to the permanent world atlas. Drawing blurred
//! neighbours, reading a clue or projecting sound through a hex cannot do so.
use super::horizon::grid;
use super::{GameState, HexCoordState, crossing::Crossing};
use crate::game_data::STATION_RESEARCH_BOOTH;
use crate::state::HexState;
use serde::{Deserialize, Serialize};
use std::collections::BTreeSet;

const LINDQUIST_MAP: &str = "item.lindquist_map";
const STUDIO_SIGHT: u8 = 1;

pub(super) fn heirlooms() -> BTreeSet<String> {
    BTreeSet::from([LINDQUIST_MAP.into()])
}

/// Each source is independent of the Bubble and its current power budget.
/// A tool can enlarge the Hero's view without changing Studio sight or vice versa.
#[derive(Debug, Copy, Clone, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct Vision {
    pub hero_radius: u8,
    pub studio_radius: Option<u8>,
}

fn reveal(s: &mut GameState, at: HexCoordState, radius: u8) {
    // All coordinates here come from a valid grid cell. Terrain that blocks
    // movement is still visible, including the ridge next to the Studio.
    if radius == 0 {
        s.discovered_cells.insert(at);
        return;
    }
    // A sight radius can straddle the original disk or the map boundary.
    // Enumerate the tiny axial neighbourhood rather than filtering all
    // 38,400 cells. Water counts as visible ground even without a route.
    let radius = i16::from(radius.min(6));
    for dq in -radius..=radius {
        for dr in (-radius).max(-dq - radius)..=radius.min(-dq + radius) {
            let other = HexCoordState {
                q: at.q.saturating_add(dq),
                r: at.r.saturating_add(dr),
            };
            if grid::id(other).is_some() {
                s.discovered_cells.insert(other);
            }
        }
    }
}

impl Vision {
    pub(crate) fn see_from_hero(self, s: &mut GameState, at: HexCoordState) {
        reveal(s, at, self.hero_radius);
    }
}

/// Called only on a committed 3 km arrival. A visible neighbour may still
/// be a first visit. The opening journal uses stop IDs, not world indices.
pub(super) fn visit(
    diary: &mut Vec<usize>,
    crossing: Option<&Crossing>,
    hexes: &[HexState],
    index: usize,
) {
    let Some(h) = hexes.get(index) else { return };
    if h.distance == 0 || diary.contains(&index) {
        return;
    }
    if crossing.is_some_and(|x| x.active || x.visited.iter().any(|&id| x.stops[id] == (h.q, h.r))) {
        return;
    }
    diary.push(index);
}

pub(super) fn observe(s: &mut GameState) {
    let Some(c) = &mut s.campaign else { return };
    if c.crossing.as_ref().is_some_and(|x| x.active) {
        c.vision.studio_radius = None;
        c.vision.hero_radius = 0;
    } else {
        let listening = s.base.research_booth_built
            && s.stations
                .get(STATION_RESEARCH_BOOTH)
                .is_some_and(|st| st.is_powered);
        c.vision.studio_radius = Some(STUDIO_SIGHT + u8::from(listening));
        let marsh = c
            .horizon
            .trail
            .last()
            .is_some_and(|&at| super::horizon::archive::active(c, at, 5));
        c.vision.hero_radius = c.equipment.sight() + u8::from(marsh);
    }
    let sight = c.vision;
    sight.see_from_hero(s, s.hero_map);
    if let Some(radius) = sight.studio_radius {
        reveal(s, HexCoordState::base(), radius);
    }
}

/// Old saves did not carry the map as an item. Rebuild only actual journal
/// visits as a lower bound. Keep any older, more extensive explored area.
pub(crate) fn restore(s: &mut GameState) {
    if s.base.tutorial_investigated {
        super::opening::keep_wire_tag(s);
    }
    let Some(c) = &mut s.campaign else { return };
    c.inventory.insert(LINDQUIST_MAP.into());
    // Keep the first occurrence of each valid index, never infer visits
    // from sight or from the destination of an unfinished field trip.
    for i in std::mem::take(&mut c.diary) {
        visit(&mut c.diary, c.crossing.as_ref(), &s.hexes, i);
    }
    if let Some(crossing) = &c.crossing {
        for &id in &crossing.visited {
            let (q, r) = crossing.stops[id];
            s.discovered_cells.insert(HexCoordState::new(q, r));
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::{
        GameCommand, export_save, import_save,
        simulation::{
            Simulation,
            campaign::{
                Action, Campaign,
                crossing::{self, Command::*},
                field, roam,
            },
        },
    };

    fn act(s: &mut Simulation, action: Action) {
        assert!(
            s.apply(GameCommand::Campaign { action }).accepted,
            "{action:?}"
        );
    }
    fn campaign(s: &Simulation) -> &Campaign {
        s.state.campaign.as_ref().unwrap()
    }
    fn tick(s: &mut Simulation, seconds: f64) {
        assert!(s.apply(GameCommand::Tick { seconds }).accepted);
    }
    fn start(action: Action) -> Simulation {
        let mut s = Simulation::new();
        act(&mut s, action);
        s
    }
    fn restore_save(raw: &str) -> Simulation {
        Simulation::from_state(import_save(raw).unwrap())
    }
    fn reload(s: &Simulation) -> Simulation {
        restore_save(&export_save(s.state()).unwrap())
    }
    fn studio_view() -> BTreeSet<HexCoordState> {
        [(0, 3), (1, 3), (1, 2), (0, 2), (-1, 3), (-1, 4), (0, 4)]
            .map(|(q, r)| HexCoordState::new(q, r))
            .into()
    }
    fn location(s: &Simulation, i: usize) -> HexCoordState {
        let h = &s.state.hexes[i];
        HexCoordState::new(h.q, h.r)
    }
    fn index(s: &Simulation, q: i8, r: i8) -> usize {
        s.state
            .hexes
            .iter()
            .position(|h| (h.q, h.r) == (q, r))
            .unwrap()
    }
    #[test]
    fn both_starts_reveal_only_bresme_and_gain_studio_sight_on_the_last_step() {
        for command in [Start, Prologue] {
            let mut s = start(Action::Crossing(command));
            assert_eq!(s.state.hexes.len(), 127);
            assert_eq!(campaign(&s).opening.is_some(), command == Prologue);
            assert!(campaign(&s).inventory.contains(LINDQUIST_MAP));
            let mut seen = BTreeSet::from([HexCoordState::survivor_cave()]);
            assert_eq!(s.state.discovered_cells, seen);
            act(&mut s, Action::Crossing(Leave));
            assert_eq!(s.state.discovered_cells, seen);
            let mut from = 0;
            for to in [1, 8, 3, 9, 10, 6] {
                assert_eq!(campaign(&s).vision.studio_radius, None);
                assert!(campaign(&s).crossing.as_ref().unwrap().scared_of_everything);
                act(&mut s, Action::Crossing(Go { from, to }));
                seen.insert(s.state.hero_map);
                if to == 6 {
                    seen.extend(studio_view());
                }
                assert_eq!(s.state.discovered_cells, seen);
                s = reload(&s);
                assert_eq!(s.state.discovered_cells, seen);
                assert!(campaign(&s).diary.is_empty());
                from = to;
            }
            assert_eq!(campaign(&s).vision.studio_radius, Some(1));
            assert!(s.foot_routes().is_some());
        }
    }

    #[test]
    fn a_studio_investigation_in_progress_resumes_without_another_crossing() {
        use crate::simulation::campaign::opening::Command::Investigate;
        let mut s = crossing::arrive(Prologue);
        act(&mut s, Action::Opening(Investigate));
        tick(&mut s, 2.);
        let mut resumed = reload(&s);
        assert_eq!(resumed.state.hero_map, HexCoordState::base());
        assert_eq!(resumed.state.clock_seconds, s.state.clock_seconds);
        assert_eq!(
            resumed.state.active_world_action,
            s.state.active_world_action
        );
        assert!(campaign(&resumed).opening.is_some());
        assert_eq!(campaign(&resumed).vision.studio_radius, Some(1));
        assert!(campaign(&resumed).inventory.contains(LINDQUIST_MAP));
        tick(&mut resumed, 11.);
        assert!(resumed.state.base.tutorial_investigated);
        assert!(resumed.state.active_world_action.is_none());
    }

    #[test]
    fn sound_cannot_chart_a_hex_but_each_leg_of_a_manual_journey_does() {
        let mut s = crossing::arrive(Start);
        let mut expected = s.state.discovered_cells.clone();
        tick(&mut s, 900.);
        assert!(s.state.bubble.stabilized_ring >= 3);
        assert_eq!(s.state.discovered_cells, expected);
        let target = index(&s, -3, 3);
        let routes = serde_json::to_value(s.foot_routes().unwrap()).unwrap();
        let r = &routes["routes"][target];
        let path = r["path"].as_array().unwrap();
        assert_eq!(path.len(), 4);
        for id in path {
            expected.insert(location(&s, id.as_u64().unwrap() as usize));
        }
        act(
            &mut s,
            Action::Foot(roam::Command::Move {
                from: routes["from"].as_u64().unwrap() as usize,
                cell: target,
                exposed: r["exposed"].as_bool().unwrap(),
                limit: r["limit"].as_bool().unwrap(),
                rescue: r["rescue"].as_bool().unwrap(),
            }),
        );
        assert_eq!(s.state.discovered_cells, expected);
        let away = reload(&s);
        assert_eq!(away.state.discovered_cells, expected);
        assert_eq!(campaign(&away).vision.studio_radius, Some(1));
        assert_eq!(away.state.hero_map, location(&s, target));
    }

    #[test]
    fn timed_scout_records_intermediate_cells_before_return_even_on_one_tick() {
        let mut s = crossing::arrive(Start);
        let mut expected = s.state.discovered_cells.clone();
        act(&mut s, Action::Play);
        act(&mut s, Action::Restore);
        tick(&mut s, 500.);
        act(&mut s, Action::Recruit);
        tick(&mut s, 300.);
        assert_eq!(s.state.discovered_cells, expected);
        let target = index(&s, -3, 3);
        let quotes = serde_json::to_value(field::plans(&s.state).unwrap()).unwrap();
        let plan = &quotes[target];
        let path: Vec<usize> = serde_json::from_value(plan["path"].clone()).unwrap();
        let visits = &path[1..];
        let before = expected.len();
        for cell in plan["path"].as_array().unwrap() {
            expected.insert(location(&s, cell.as_u64().unwrap() as usize));
        }
        assert!(expected.len() >= before + 2);
        act(
            &mut s,
            Action::Field(field::Command::Walk {
                cell: target,
                exposed: plan["exposed"].as_bool().unwrap(),
            }),
        );
        assert!(campaign(&s).diary.is_empty());
        // Recalling a scout partway down the road must not write the
        // destination. Crossing a boundary commits only that leg.
        let mut recalled = reload(&s);
        tick(&mut recalled, 59.);
        assert!(campaign(&recalled).diary.is_empty());
        tick(&mut recalled, 1.);
        assert_eq!(campaign(&recalled).diary, visits[..1]);
        act(&mut recalled, Action::Field(field::Command::Recall));
        tick(&mut recalled, 60.);
        assert_eq!(recalled.state.hero_map, HexCoordState::base());
        assert_eq!(campaign(&recalled).diary, visits[..1]);
        tick(&mut s, plan["seconds"].as_f64().unwrap() + 1.);
        assert_eq!(campaign(&s).diary, visits);
        assert_eq!(s.state.hero_map, HexCoordState::base());
        assert_eq!(s.state.discovered_cells, expected);
        let mut s = reload(&s);
        for a in [Action::Travel, Action::Cross, Action::Listen, Action::Share] {
            act(&mut s, a);
        }
        let before = s.state.discovered_cells.clone();
        assert!(before.contains(&HexCoordState::survivor_cave()));
        act(&mut s, Action::Tune);
        assert_eq!(s.state.discovered_cells, before);
        assert_eq!(campaign(&s).cycle, 2);
        assert_eq!(campaign(&reload(&s)).diary, visits);
        assert!(campaign(&s).inventory.contains(LINDQUIST_MAP));
        assert_eq!(reload(&s).state.discovered_cells, before);
    }
}
