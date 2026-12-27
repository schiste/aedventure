//! Only a clear view writes to the permanent world atlas. Drawing blurred
//! neighbours, reading a clue or projecting sound through a hex cannot do so.
use super::{GameState, HexCoordState};
use crate::state::cube_distance;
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
    s.discovered_cells.extend(
        s.hexes
            .iter()
            .filter(|h| cube_distance(at.q, at.r, h.q, h.r) <= radius)
            .map(|h| HexCoordState::new(h.q, h.r)),
    );
}

impl Vision {
    pub(crate) fn see_from_hero(self, s: &mut GameState, at: HexCoordState) {
        reveal(s, at, self.hero_radius);
    }
}

pub(super) fn observe(s: &mut GameState) {
    let Some(c) = &mut s.chapter else { return };
    if c.crossing.as_ref().is_some_and(|x| x.active) {
        c.vision.studio_radius = None;
    } else {
        c.vision.studio_radius.get_or_insert(STUDIO_SIGHT);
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
    let Some(c) = &mut s.chapter else { return };
    c.inventory.insert(LINDQUIST_MAP.into());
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
            chapter::{Action, Chapter, crossing::Command::*, field, roam},
        },
    };
    use serde_json::{Value, json};

    fn act(s: &mut Simulation, action: Action) {
        assert!(
            s.apply(GameCommand::Chapter { action }).accepted,
            "{action:?}"
        );
    }
    fn chapter(s: &Simulation) -> &Chapter {
        s.state.chapter.as_ref().unwrap()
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
    fn old_slot(s: &Simulation) -> Value {
        let mut slot: Value = serde_json::from_str(&export_save(s.state()).unwrap()).unwrap();
        let chapter = slot["chapter"].as_object_mut().unwrap();
        chapter.remove("inventory");
        chapter.remove("vision");
        slot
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
            assert_eq!(chapter(&s).opening.is_some(), command == Prologue);
            assert!(chapter(&s).inventory.contains(LINDQUIST_MAP));
            let mut seen = BTreeSet::from([HexCoordState::survivor_cave()]);
            assert_eq!(s.state.discovered_cells, seen);
            let mut from = 0;
            for to in [1, 8, 3, 9, 10, 6] {
                assert_eq!(chapter(&s).vision.studio_radius, None);
                assert!(chapter(&s).crossing.as_ref().unwrap().scared_of_everything);
                act(&mut s, Action::Crossing(Go { from, to }));
                seen.insert(s.state.hero_map);
                if to == 6 {
                    seen.extend(studio_view());
                }
                assert_eq!(s.state.discovered_cells, seen);
                s = reload(&s);
                assert_eq!(s.state.discovered_cells, seen);
                from = to;
            }
            assert_eq!(chapter(&s).vision.studio_radius, Some(1));
            assert!(s.foot_routes().is_some());
        }
    }

    #[test]
    fn an_old_page_or_active_trail_keeps_its_memory_and_pays_no_time() {
        for page in [0, 1] {
            let mut slot = old_slot(&start(Action::Crossing(Prologue)));
            slot["chapter"]["crossing"]["page"] = json!(page);
            // Old fog included adjacent cells. Never erase an existing mark.
            slot["discoveredCells"] = json!([{"q":6,"r":0},{"q":5,"r":1},{"q":-2,"r":1}]);
            let mut s = restore_save(&slot.to_string());
            assert!(chapter(&s).opening.is_some());
            assert_eq!(s.state.clock_seconds, 0.);
            assert_eq!(s.state.hero_map, HexCoordState::survivor_cave());
            assert_eq!(s.state.discovered_cells.len(), 3);
            assert!(
                s.state
                    .discovered_cells
                    .contains(&HexCoordState::new(-2, 1))
            );
            assert!(chapter(&s).inventory.contains(LINDQUIST_MAP));
            let current = serde_json::to_value(chapter(&s)).unwrap();
            assert!(current["crossing"].get("page").is_none());
            assert_eq!(current["inventory"], json!(["item.lindquist_map"]));
            assert_eq!(
                current["vision"],
                json!({"heroRadius":0,"studioRadius":null})
            );
            act(&mut s, Action::Crossing(Go { from: 0, to: 1 }));
            let mut trail = old_slot(&s);
            trail["chapter"]["crossing"]["scaredOfEverything"] = json!(false);
            trail["chapter"]["crossing"]["page"] = Value::Null;
            let again = restore_save(&trail.to_string());
            assert_eq!(again.state.clock_seconds, 60.);
            assert_eq!(again.state.discovered_cells, s.state.discovered_cells);
            assert_eq!(again.state.hero_map, HexCoordState::new(5, 0));
            assert!(
                chapter(&again)
                    .crossing
                    .as_ref()
                    .unwrap()
                    .scared_of_everything
            );
        }
    }

    #[test]
    fn a_studio_investigation_in_progress_resumes_without_another_crossing() {
        use crate::simulation::chapter::opening::Command::Investigate;
        let mut s = start(Action::Crossing(Prologue));
        act(&mut s, Action::Crossing(Direct));
        act(&mut s, Action::Opening(Investigate));
        tick(&mut s, 2.);
        let mut slot = old_slot(&s);
        slot["chapter"]["crossing"]["page"] = Value::Null;
        let mut resumed = restore_save(&slot.to_string());
        assert_eq!(resumed.state.hero_map, HexCoordState::base());
        assert_eq!(resumed.state.clock_seconds, s.state.clock_seconds);
        assert_eq!(
            resumed.state.active_world_action,
            s.state.active_world_action
        );
        assert!(chapter(&resumed).opening.is_some());
        assert_eq!(chapter(&resumed).vision.studio_radius, Some(1));
        assert!(chapter(&resumed).inventory.contains(LINDQUIST_MAP));
        tick(&mut resumed, 11.);
        assert!(resumed.state.base.tutorial_investigated);
        assert!(resumed.state.active_world_action.is_none());
    }

    #[test]
    fn old_studio_confirmation_converts_to_one_arrival_without_replaying() {
        let mut s = start(Action::Crossing(Prologue));
        let mut from = 0;
        for to in [1, 8, 3, 4, 9, 5] {
            act(&mut s, Action::Crossing(Go { from, to }));
            from = to;
        }
        let mut shortcut = reload(&s);
        act(&mut shortcut, Action::Crossing(Direct));
        assert_eq!(
            (
                shortcut.state.resources.chorus,
                shortcut.state.resources.bassline
            ),
            (2., 7.)
        );
        let mut slot = old_slot(&shortcut);
        slot["chapter"]["crossing"]["active"] = json!(true);
        slot["chapter"]["crossing"]["direct"] = json!(false);
        slot["resources"]["chorus"] = json!(0.);
        slot["resources"]["bassline"] = json!(4.);
        let at_door = restore_save(&slot.to_string());
        assert_eq!(at_door.state.hero_map, HexCoordState::base());
        for s in [&at_door, &reload(&at_door)] {
            let crossing = chapter(s).crossing.as_ref().unwrap();
            assert!(!crossing.scared_of_everything && !crossing.active);
            assert!(s.foot_routes().is_some());
            assert_eq!(s.state.clock_seconds, shortcut.state.clock_seconds);
            assert_eq!(
                (s.state.resources.chorus, s.state.resources.bassline),
                (2., 7.)
            );
            assert_eq!(chapter(s).vision.studio_radius, Some(1));
        }
    }

    #[test]
    fn sound_cannot_chart_a_hex_but_each_leg_of_a_manual_journey_does() {
        let mut s = start(Action::Begin);
        assert_eq!(s.state.discovered_cells, studio_view());
        tick(&mut s, 900.);
        assert!(s.state.bubble.stabilized_ring >= 3);
        assert_eq!(s.state.discovered_cells, studio_view());
        let target = index(&s, 6, 0);
        let routes = serde_json::to_value(s.foot_routes().unwrap()).unwrap();
        let r = &routes["routes"][target];
        let mut expected = studio_view();
        let path = r["path"].as_array().unwrap();
        assert_eq!(path.len(), 7);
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
        assert_eq!(chapter(&away).vision.studio_radius, Some(1));
        assert_eq!(away.state.hero_map, HexCoordState::survivor_cave());
    }

    #[test]
    fn timed_scout_records_intermediate_cells_before_return_even_on_one_tick() {
        let mut s = start(Action::Begin);
        act(&mut s, Action::Play);
        act(&mut s, Action::Restore);
        tick(&mut s, 500.);
        act(&mut s, Action::Recruit);
        tick(&mut s, 300.);
        assert_eq!(s.state.discovered_cells, studio_view());
        let target = index(&s, 3, 1);
        let quotes = serde_json::to_value(field::plans(&s.state).unwrap()).unwrap();
        let plan = &quotes[target];
        let mut expected = studio_view();
        for cell in plan["path"].as_array().unwrap() {
            expected.insert(location(&s, cell.as_u64().unwrap() as usize));
        }
        assert!(expected.len() >= 9);
        act(
            &mut s,
            Action::Field(field::Command::Walk {
                cell: target,
                exposed: plan["exposed"].as_bool().unwrap(),
            }),
        );
        tick(&mut s, plan["seconds"].as_f64().unwrap() + 1.);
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
        assert_eq!(chapter(&s).cycle, 2);
        assert!(chapter(&s).inventory.contains(LINDQUIST_MAP));
        assert_eq!(reload(&s).state.discovered_cells, before);
    }
}
